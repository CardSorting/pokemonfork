import type {
  ImageEditRequest,
  ImageEditResponse,
  ImageGenerationError,
  ImageGenerationRequest,
  ImageGenerationResponse,
  JobStatus,
} from '../types';

export class ImageGenerationService {
  private static readonly API_ENDPOINT = '/api/generate-image';
  private static readonly EDIT_API_ENDPOINT = '/api/edit-image';
  private static readonly JOB_STATUS_ENDPOINT = '/api/job-status';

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

  static async editImage(
    request: ImageEditRequest,
  ): Promise<ImageEditResponse> {
    try {
      const response = await fetch(this.EDIT_API_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      });

      const data = await response.json();

      if (!response.ok) {
        const error: ImageGenerationError = {
          error: data.error || 'Failed to edit image',
          details: data.details,
        };
        throw new Error(error.error);
      }

      return data as ImageEditResponse;
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('An unexpected error occurred while editing the image');
    }
  }

  static async getJobStatus(
    jobId: string,
    queueName = 'image-generation',
  ): Promise<JobStatus | null> {
    try {
      const response = await fetch(
        `${this.JOB_STATUS_ENDPOINT}/${jobId}?queue=${queueName}`,
      );

      if (!response.ok) {
        if (response.status === 404) {
          return null;
        }
        throw new Error('Failed to get job status');
      }

      const data = await response.json();
      return data.job;
    } catch (error) {
      console.error('Failed to get job status:', error);
      return null;
    }
  }

  static async pollJobCompletion(
    jobId: string,
    queueName = 'image-generation',
    onProgress?: (progress: number) => void,
    maxAttempts = 60,
    intervalMs = 2000,
  ): Promise<JobStatus | null> {
    let attempts = 0;

    while (attempts < maxAttempts) {
      const jobStatus = await this.getJobStatus(jobId, queueName);

      if (!jobStatus) {
        return null;
      }

      // Call progress callback if provided
      if (onProgress && jobStatus.progress !== undefined) {
        onProgress(jobStatus.progress);
      }

      // Check if job is completed or failed
      if (jobStatus.state === 'completed' || jobStatus.state === 'failed') {
        return jobStatus;
      }

      // Wait before next poll
      await new Promise(resolve => setTimeout(resolve, intervalMs));
      attempts++;
    }

    // Timeout
    return null;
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
        `/api/image-generation/sessions?limit=${limit}&offset=${offset}`,
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch sessions');
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching sessions:', error);
      throw error instanceof Error
        ? error
        : new Error('Failed to fetch sessions');
    }
  }

  static async getSession(sessionId: string) {
    try {
      const response = await fetch(
        `/api/image-generation/sessions/${sessionId}`,
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch session');
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching session:', error);
      throw error instanceof Error
        ? error
        : new Error('Failed to fetch session');
    }
  }

  static async updateSessionTitle(sessionId: string, title: string) {
    try {
      const response = await fetch(
        `/api/image-generation/sessions/${sessionId}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ title }),
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update session');
      }

      return await response.json();
    } catch (error) {
      console.error('Error updating session:', error);
      throw error instanceof Error
        ? error
        : new Error('Failed to update session');
    }
  }

  // Generation history
  static async getUserHistory() {
    try {
      const response = await fetch('/api/image-generation/history');

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.error || 'Failed to fetch generation history',
        );
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching generation history:', error);
      throw error instanceof Error
        ? error
        : new Error('Failed to fetch generation history');
    }
  }

  // Image management
  static async updateImage(
    imageId: number,
    updates: { isFavorite?: boolean; isVisible?: boolean },
  ) {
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
      throw error instanceof Error
        ? error
        : new Error('Failed to update image');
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
      throw error instanceof Error
        ? error
        : new Error('Failed to delete image');
    }
  }
}
