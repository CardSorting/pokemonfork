import { useCallback, useEffect, useState } from 'react';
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
  const [, setIsLoadingHistory] = useState(false);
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
      const sessionsResponse = await ImageGenerationService.getUserSessions(
        1,
        0,
      );

      if (sessionsResponse.success && sessionsResponse.sessions.length > 0) {
        const latestSession = sessionsResponse.sessions[0];
        setCurrentSessionId(latestSession.sessionId);

        // Load session data with messages and images
        const sessionResponse = await ImageGenerationService.getSession(
          latestSession.sessionId,
        );

        if (sessionResponse.success) {
          const sessionData = sessionResponse.session;

          // Convert database messages to chat messages
          const chatMessages = sessionData.messages.map(
            (msg: any): ChatMessage => ({
              id: msg.id.toString(),
              type: msg.type,
              content: msg.content,
              timestamp: new Date(msg.createdAt),
            }),
          );

          // Convert database images to generated images
          const generatedImages = sessionData.images.map(
            (img: any): GeneratedImage => ({
              id: img.id.toString(),
              url: img.imageUrl,
              prompt: img.prompt,
              timestamp: new Date(img.createdAt),
              metadata: img.metadata,
            }),
          );

          setState(prev => ({
            ...prev,
            chatMessages:
              chatMessages.length > 0 ? chatMessages : prev.chatMessages,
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

        // If we got a job ID, poll for completion
        if (response.jobId) {
          addChatMessage(
            'assistant',
            `Your image generation request has been queued. Processing "${userPrompt}"...`,
          );

          // Poll for job completion
          const jobResult = await ImageGenerationService.pollJobCompletion(
            response.jobId,
            'image-generation',
            progress => {
              // Update progress in chat
              addChatMessage(
                'assistant',
                `Generating image... ${progress}% complete`,
              );
            },
          );

          if (
            jobResult &&
            jobResult.state === 'completed' &&
            jobResult.returnvalue?.success
          ) {
            const result = jobResult.returnvalue;

            const newImage: GeneratedImage = {
              id: Date.now().toString(),
              url: result.imageUrl!,
              prompt: userPrompt,
              timestamp: new Date(),
              metadata: result.metadata,
            };

            setState(prev => ({
              ...prev,
              generatedImages: [newImage, ...prev.generatedImages],
              isGenerating: false,
            }));

            addChatMessage(
              'assistant',
              `I've generated your image: "${userPrompt}". You can find it in the gallery on the right!`,
            );
          } else {
            const errorMessage =
              jobResult?.returnvalue?.error || 'Image generation failed';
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
        } else {
          // Fallback to immediate response (shouldn't happen with new queue system)
          setState(prev => ({
            ...prev,
            isGenerating: false,
            error: 'Unexpected response format',
          }));

          addChatMessage(
            'assistant',
            'Sorry, there was an unexpected error with the response format.',
          );
        }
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
    [addChatMessage, setError, currentSessionId],
  );

  const editImage = useCallback(
    async (imageUrl: string, editPrompt: string) => {
      // Validate edit prompt
      const validation = ImageGenerationService.validatePrompt(editPrompt);
      if (!validation.isValid) {
        setError(validation.error || 'Invalid edit prompt');
        return;
      }

      setState(prev => ({
        ...prev,
        isGenerating: true,
        error: null,
      }));

      // Add user message for edit request
      addChatMessage('user', `Edit: ${editPrompt}`);

      try {
        const response = await ImageGenerationService.editImage({
          imageUrl,
          editPrompt: editPrompt.trim(),
        });

        // If we got a job ID, poll for completion
        if (response.jobId) {
          addChatMessage(
            'assistant',
            `Your image edit request has been queued. Processing "${editPrompt}"...`,
          );

          // Poll for job completion
          const jobResult = await ImageGenerationService.pollJobCompletion(
            response.jobId,
            'image-editing',
            progress => {
              // Update progress in chat
              addChatMessage(
                'assistant',
                `Editing image... ${progress}% complete`,
              );
            },
          );

          if (
            jobResult &&
            jobResult.state === 'completed' &&
            jobResult.returnvalue?.success
          ) {
            const result = jobResult.returnvalue;

            const editedImage: GeneratedImage = {
              id: Date.now().toString(),
              url: result.editedImageUrl!,
              prompt: editPrompt.trim(),
              timestamp: new Date(),
              isEditable: true,
              originalImageUrl: result.originalImageUrl,
            };

            setState(prev => ({
              ...prev,
              generatedImages: [editedImage, ...prev.generatedImages],
              isGenerating: false,
            }));

            addChatMessage(
              'assistant',
              `I've edited your image with: "${editPrompt}". The edited version is now in the gallery!`,
            );
          } else {
            const errorMessage =
              jobResult?.returnvalue?.error || 'Image editing failed';
            setState(prev => ({
              ...prev,
              isGenerating: false,
              error: errorMessage,
            }));

            addChatMessage(
              'assistant',
              `Sorry, I encountered an error while editing: ${errorMessage}`,
            );
          }
        } else {
          // Fallback to immediate response (shouldn't happen with new queue system)
          setState(prev => ({
            ...prev,
            isGenerating: false,
            error: 'Unexpected response format',
          }));

          addChatMessage(
            'assistant',
            'Sorry, there was an unexpected error with the response format.',
          );
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error
            ? error.message
            : 'An error occurred while editing the image';

        setState(prev => ({
          ...prev,
          isGenerating: false,
          error: errorMessage,
        }));

        addChatMessage(
          'assistant',
          `Sorry, I encountered an error while editing: ${errorMessage}`,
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
    editImage,
  };
};
