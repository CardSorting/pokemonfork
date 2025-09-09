export interface ChatMessage {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
  timestamp: Date;
  metadata?: {
    model?: string;
    size?: number;
  };
}

export interface ImageGenerationResponse {
  success: boolean;
  imageUrl: string;
  prompt: string;
  timestamp: string;
  imageId?: number;
  sessionId?: string;
  metadata?: {
    model: string;
    size: number;
    mimeType?: string;
  };
}

export interface ImageGenerationRequest {
  prompt: string;
}

export interface ImageGenerationError {
  error: string;
  details?: string;
}

export interface ImageGenerationState {
  isGenerating: boolean;
  generatedImages: GeneratedImage[];
  chatMessages: ChatMessage[];
  error: string | null;
  selectedImage: GeneratedImage | null;
}

export interface ImageGenerationActions {
  generateImage: (prompt: string) => Promise<void>;
  addChatMessage: (type: 'user' | 'assistant', content: string) => void;
  setError: (error: string | null) => void;
  setSelectedImage: (image: GeneratedImage | null) => void;
  downloadImage: (imageUrl: string, prompt: string) => Promise<void>;
}
