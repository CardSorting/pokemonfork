import { useCallback, useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import type {
  ChatMessage,
  GeneratedImage,
  ImageGenerationActions,
  ImageGenerationState,
} from '../types';
import { ImageGenerationService } from '../services/imageGenerationService';

const initialState: ImageGenerationState = {
  isGenerating: false,
  generatedImages: [],
  chatMessages: [],
  error: null,
  selectedImage: null,
};

export const useImageGeneration = (): ImageGenerationState &
  ImageGenerationActions => {
  const [state, setState] = useState<ImageGenerationState>(initialState);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const { data: session } = useSession();

  // Initialize with welcome message and load user's active session
  useEffect(() => {
    if (session?.user) {
      // Add welcome message
      const welcomeMessage: ChatMessage = {
        id: '1',
        type: 'assistant',
        content:
          "Hello! I'm your AI image generator. Describe the image you'd like me to create, and I'll generate it for you using Google's Gemini 2.5 Flash.",
        timestamp: new Date(),
      };
      
      setState(prev => ({
        ...prev,
        chatMessages: [welcomeMessage],
      }));

      // Try to load or create active session
      loadActiveSession();
    }
  }, [session?.user]);

  const loadActiveSession = useCallback(async () => {
    if (!session?.user) return;

    try {
      setIsLoadingHistory(true);
      
      // Try to get recent sessions
      const sessionsResponse = await ImageGenerationService.getUserSessions(1, 0);
      
      if (sessionsResponse.success && sessionsResponse.sessions.length > 0) {
        const latestSession = sessionsResponse.sessions[0];
        setCurrentSessionId(latestSession.sessionId);

        // Load session data with messages and images
        const sessionResponse = await ImageGenerationService.getSession(latestSession.sessionId);
        
        if (sessionResponse.success) {
          const sessionData = sessionResponse.session;
          
          // Convert database messages to chat messages
          const chatMessages = sessionData.messages.map((msg: any): ChatMessage => ({
            id: msg.id.toString(),
            type: msg.type,
            content: msg.content,
            timestamp: new Date(msg.createdAt),
          }));

          // Convert database images to generated images
          const generatedImages = sessionData.images.map((img: any): GeneratedImage => ({
            id: img.id.toString(),
            url: img.imageUrl,
            prompt: img.prompt,
            timestamp: new Date(img.createdAt),
            metadata: img.metadata,
          }));

          setState(prev => ({
            ...prev,
            chatMessages: chatMessages.length > 0 ? chatMessages : prev.chatMessages,
            generatedImages,
          }));
        }
      }
    } catch (error) {
      console.error('Failed to load active session:', error);
      // Continue with new session - don't show error to user
    } finally {
      setIsLoadingHistory(false);
    }
  }, [session?.user]);

  const addChatMessage = useCallback(
    (type: 'user' | 'assistant', content: string) => {
      const newMessage: ChatMessage = {
        id: Date.now().toString(),
        type,
        content,
        timestamp: new Date(),
      };

      setState(prev => ({
        ...prev,
        chatMessages: [...prev.chatMessages, newMessage],
      }));
    },
    [],
  );

  const setError = useCallback((error: string | null) => {
    setState(prev => ({ ...prev, error }));
  }, []);

  const setSelectedImage = useCallback((image: GeneratedImage | null) => {
    setState(prev => ({ ...prev, selectedImage: image }));
  }, []);

  const generateImage = useCallback(
    async (prompt: string) => {
      // Validate prompt
      const validation = ImageGenerationService.validatePrompt(prompt);
      if (!validation.isValid) {
        setError(validation.error || 'Invalid prompt');
        return;
      }

      const userPrompt = prompt.trim();

      setState(prev => ({
        ...prev,
        isGenerating: true,
        error: null,
      }));

      // Add user message
      addChatMessage('user', userPrompt);

      try {
        const response = await ImageGenerationService.generateImage({
          prompt: userPrompt,
          sessionId: currentSessionId || undefined,
        });

        // Update current session ID if we got a new one
        if (response.sessionId && response.sessionId !== currentSessionId) {
          setCurrentSessionId(response.sessionId);
        }

        const newImage: GeneratedImage = {
          id: response.imageId?.toString() || Date.now().toString(),
          url: response.imageUrl,
          prompt: userPrompt,
          timestamp: new Date(),
          metadata: response.metadata,
        };

        setState(prev => ({
          ...prev,
          generatedImages: [newImage, ...prev.generatedImages],
          isGenerating: false,
        }));

        // Add assistant response
        addChatMessage(
          'assistant',
          `I've generated your image: "${userPrompt}". You can find it in the gallery on the right!`,
        );
      } catch (error) {
        const errorMessage =
          error instanceof Error
            ? error.message
            : 'An error occurred while generating the image';

        setState(prev => ({
          ...prev,
          isGenerating: false,
          error: errorMessage,
        }));

        addChatMessage(
          'assistant',
          `Sorry, I encountered an error: ${errorMessage}`,
        );
      }
    },
    [addChatMessage, setError],
  );

  const downloadImage = useCallback(
    async (imageUrl: string, prompt: string) => {
      try {
        const filename = `generated-image-${prompt
          .slice(0, 30)
          .replace(/[^a-z0-9]/gi, '-')
          .toLowerCase()}-${Date.now()}.png`;
        await ImageGenerationService.downloadImage(imageUrl, filename);
      } catch (error) {
        console.error('Failed to download image:', error);
        setError('Failed to download image');
      }
    },
    [setError],
  );

  return {
    ...state,
    generateImage,
    addChatMessage,
    setError,
    setSelectedImage,
    downloadImage,
  };
};
