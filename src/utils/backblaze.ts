import crypto from 'crypto';

interface BackblazeConfig {
  applicationKeyId: string;
  applicationKey: string;
  bucketId: string;
  bucketName: string;
}

interface BackblazeAuthResponse {
  authorizationToken: string;
  apiUrl: string;
  downloadUrl: string;
}

interface BackblazeUploadUrlResponse {
  uploadUrl: string;
  authorizationToken: string;
}

interface BackblazeUploadResponse {
  fileId: string;
  fileName: string;
  contentLength: number;
  contentSha1: string;
  fileInfo: Record<string, string>;
}

class BackblazeStorage {
  private config: BackblazeConfig;
  private authToken: string | null = null;
  private apiUrl: string | null = null;
  private downloadUrl: string | null = null;

  constructor(config: BackblazeConfig) {
    this.config = config;
  }

  private async authenticate(): Promise<void> {
    const credentials = Buffer.from(
      `${this.config.applicationKeyId}:${this.config.applicationKey}`
    ).toString('base64');

    const response = await fetch('https://api.backblazeb2.com/b2api/v2/b2_authorize_account', {
      method: 'GET',
      headers: {
        'Authorization': `Basic ${credentials}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Backblaze authentication failed: ${response.statusText}`);
    }

    const data: BackblazeAuthResponse = await response.json();
    this.authToken = data.authorizationToken;
    this.apiUrl = data.apiUrl;
    this.downloadUrl = data.downloadUrl;
  }

  private async getUploadUrl(): Promise<BackblazeUploadUrlResponse> {
    if (!this.authToken || !this.apiUrl) {
      await this.authenticate();
    }

    const response = await fetch(`${this.apiUrl}/b2api/v2/b2_get_upload_url`, {
      method: 'POST',
      headers: {
        'Authorization': this.authToken!,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        bucketId: this.config.bucketId,
      }),
    });

    if (!response.ok) {
      throw new Error(`Failed to get upload URL: ${response.statusText}`);
    }

    return response.json();
  }

  public async uploadFile(
    fileBuffer: Buffer,
    fileName: string,
    contentType: string = 'application/octet-stream'
  ): Promise<string> {
    const uploadUrlData = await this.getUploadUrl();
    const sha1Hash = crypto.createHash('sha1').update(fileBuffer).digest('hex');

    const response = await fetch(uploadUrlData.uploadUrl, {
      method: 'POST',
      headers: {
        'Authorization': uploadUrlData.authorizationToken,
        'X-Bz-File-Name': encodeURIComponent(fileName),
        'Content-Type': contentType,
        'Content-Length': fileBuffer.length.toString(),
        'X-Bz-Content-Sha1': sha1Hash,
      },
      body: fileBuffer,
    });

    if (!response.ok) {
      throw new Error(`File upload failed: ${response.statusText}`);
    }

    const uploadResponse: BackblazeUploadResponse = await response.json();
    
    // Return the public download URL
    return `${this.downloadUrl}/file/${this.config.bucketName}/${fileName}`;
  }

  public async uploadBase64Image(
    base64Data: string,
    fileName: string
  ): Promise<string> {
    // Extract the base64 data without the data URL prefix
    const base64Match = base64Data.match(/^data:([^;]+);base64,(.+)$/);
    if (!base64Match) {
      throw new Error('Invalid base64 data URL format');
    }

    const mimeType = base64Match[1];
    const base64Content = base64Match[2];
    const fileBuffer = Buffer.from(base64Content, 'base64');

    return this.uploadFile(fileBuffer, fileName, mimeType);
  }
}

// Create and export a singleton instance
const backblazeConfig: BackblazeConfig = {
  applicationKeyId: process.env.BACKBLAZE_APPLICATION_KEY_ID || '',
  applicationKey: process.env.BACKBLAZE_APPLICATION_KEY || '',
  bucketId: process.env.BACKBLAZE_BUCKET_ID || '',
  bucketName: process.env.BACKBLAZE_BUCKET_NAME || '',
};

export const backblazeStorage = new BackblazeStorage(backblazeConfig);

export function validateBackblazeConfig(): void {
  const requiredVars = [
    'BACKBLAZE_APPLICATION_KEY_ID',
    'BACKBLAZE_APPLICATION_KEY',
    'BACKBLAZE_BUCKET_ID',
    'BACKBLAZE_BUCKET_NAME',
  ];

  const missing = requiredVars.filter(varName => !process.env[varName]);
  
  if (missing.length > 0) {
    throw new Error(
      `Missing required Backblaze environment variables: ${missing.join(', ')}`
    );
  }
}

export function generateImageFileName(userId: string, cardName: string, type: 'background' | 'layer'): string {
  const timestamp = Date.now();
  const randomId = crypto.randomBytes(8).toString('hex');
  const sanitizedName = cardName.replace(/[^a-zA-Z0-9-_]/g, '_').toLowerCase();
  
  return `cards/${userId}/${type}_${sanitizedName}_${timestamp}_${randomId}.jpg`;
}