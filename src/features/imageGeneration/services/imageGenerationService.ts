import type {
  ImageGenerationError,
  ImageGenerationRequest,
  ImageGenerationResponse,
} from '../types';

export class ImageGenerationService {
  private static readonly API_ENDPOINT = '/api/generate-image';

  static async generateImage(
    request: ImageGenerationRequest,
  ): Promise<ImageGenerationResponse> {
    try {
      const response = await fetch(this.API_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      });

      const data = await response.json();

      if (!response.ok) {
        const error: ImageGenerationError = {
          error: data.error || 'Failed to generate image',
          details: data.details,
        };
        throw new Error(error.error);
      }

      return data as ImageGenerationResponse;
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error(
        'An unexpected error occurred while generating the image',
      );
    }
  }

  static async downloadImage(
    imageUrl: string,
    filename?: string,
  ): Promise<void> {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = url;
      link.download = filename || `generated-image-${Date.now()}.png`;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to download image:', error);
      throw new Error('Failed to download image');
    }
  }

  static validatePrompt(prompt: string): { isValid: boolean; error?: string } {
    if (!prompt || typeof prompt !== 'string') {
      return { isValid: false, error: 'Prompt is required' };
    }

    const trimmedPrompt = prompt.trim();

    if (trimmedPrompt.length === 0) {
      return { isValid: false, error: 'Prompt cannot be empty' };
    }

    if (trimmedPrompt.length > 500) {
      return { isValid: false, error: 'Prompt must be 500 characters or less' };
    }

    return { isValid: true };
  }
}
