import type {
  ImageGenerationError,
  ImageGenerationRequest,
  ImageGenerationResponse,
} from '../types';

export class ImageGenerationService {
  private static readonly API_ENDPOINT = '/api/generate-image';

  static async generateImage(
    request: ImageGenerationRequest & { sessionId?: string },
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

  // Session management
  static async getUserSessions(limit = 20, offset = 0) {
    try {
      const response = await fetch(
        `/api/image-generation/sessions?limit=${limit}&offset=${offset}`
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch sessions');
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching sessions:', error);
      throw error instanceof Error ? error : new Error('Failed to fetch sessions');
    }
  }

  static async getSession(sessionId: string) {
    try {
      const response = await fetch(`/api/image-generation/sessions/${sessionId}`);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch session');
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching session:', error);
      throw error instanceof Error ? error : new Error('Failed to fetch session');
    }
  }

  static async updateSessionTitle(sessionId: string, title: string) {
    try {
      const response = await fetch(`/api/image-generation/sessions/${sessionId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update session');
      }

      return await response.json();
    } catch (error) {
      console.error('Error updating session:', error);
      throw error instanceof Error ? error : new Error('Failed to update session');
    }
  }

  // Generation history
  static async getUserHistory() {
    try {
      const response = await fetch('/api/image-generation/history');

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch generation history');
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching generation history:', error);
      throw error instanceof Error ? error : new Error('Failed to fetch generation history');
    }
  }

  // Image management
  static async updateImage(imageId: number, updates: { isFavorite?: boolean; isVisible?: boolean }) {
    try {
      const response = await fetch(`/api/image-generation/images/${imageId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updates),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update image');
      }

      return await response.json();
    } catch (error) {
      console.error('Error updating image:', error);
      throw error instanceof Error ? error : new Error('Failed to update image');
    }
  }

  static async deleteImage(imageId: number) {
    try {
      const response = await fetch(`/api/image-generation/images/${imageId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete image');
      }

      return await response.json();
    } catch (error) {
      console.error('Error deleting image:', error);
      throw error instanceof Error ? error : new Error('Failed to delete image');
    }
  }
}
