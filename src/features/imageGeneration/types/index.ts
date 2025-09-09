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
  isEditable?: boolean;
  originalImageUrl?: string;
}

export interface ImageGenerationResponse {
  success: boolean;
  imageUrl?: string;
  prompt: string;
  timestamp: string;
  imageId?: number;
  sessionId?: string;
  jobId?: string;
  status?: 'queued' | 'processing' | 'completed' | 'failed';
  message?: string;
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
  editImage: (imageUrl: string, editPrompt: string) => Promise<void>;
}

export interface ImageEditRequest {
  imageUrl: string;
  editPrompt: string;
}

export interface ImageEditResponse {
  success: boolean;
  editedImageUrl?: string;
  originalImageUrl: string;
  editPrompt: string;
  timestamp: string;
  jobId?: string;
  status?: 'queued' | 'processing' | 'completed' | 'failed';
  message?: string;
}

export interface JobStatus {
  id: string;
  name: string;
  data: any;
  progress: number;
  returnvalue?: any;
  failedReason?: string;
  processedOn?: number;
  finishedOn?: number;
  state: 'waiting' | 'active' | 'completed' | 'failed' | 'delayed' | 'paused';
}
