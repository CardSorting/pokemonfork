import { Worker, Job } from 'bullmq';
import { GoogleGenAI } from '@google/genai';
import { imageEditQueue, ImageEditJobData, ImageEditJobResult } from '../lib/queues';
import redis from '../lib/redis';

// Initialize Google GenAI
const ai = new GoogleGenAI({
  apiKey: process.env.GOOGLE_GENAI_API_KEY,
});

export const imageEditWorker = new Worker<ImageEditJobData, ImageEditJobResult>(
  'image-editing',
  async (job: Job<ImageEditJobData, ImageEditJobResult>) => {
    const { imageUrl, editPrompt, userId, jobId } = job.data;
    
    try {
      // Update progress
      await job.updateProgress(10);
      
      // Download the image from the URL
      const imageResponse = await fetch(imageUrl);
      if (!imageResponse.ok) {
        throw new Error('Failed to fetch image');
      }
      
      await job.updateProgress(30);
      
      const imageBuffer = await imageResponse.arrayBuffer();
      const base64Image = Buffer.from(imageBuffer).toString('base64');
      
      await job.updateProgress(50);
      
      // Create the prompt for image editing
      const prompt = [
        { text: editPrompt },
        {
          inlineData: {
            mimeType: 'image/png',
            data: base64Image,
          },
        },
      ];
      
      // Generate the edited image
      const response = await ai.models.generateContent({
        model: 'gemini-2.0-flash-exp',
        contents: prompt,
      });
      
      await job.updateProgress(70);
      
      // Extract the generated image
      const candidate = response.candidates?.[0];
      if (!candidate || !candidate.content?.parts) {
        throw new Error('No image generated from Gemini');
      }
      
      let editedImageData: string | null = null;
      for (const part of candidate.content.parts) {
        if (part.inlineData && part.inlineData.data) {
          editedImageData = part.inlineData.data;
          break;
        }
      }
      
      if (!editedImageData) {
        throw new Error('No image data found in response');
      }
      
      await job.updateProgress(85);
      
      // Convert base64 to buffer and upload
      const editedImageBuffer = Buffer.from(editedImageData, 'base64');
      
      const formData = new FormData();
      formData.append('file', new Blob([editedImageBuffer], { type: 'image/png' }), `edited-${jobId}.png`);
      
      const uploadResponse = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/upload`, {
        method: 'POST',
        body: formData,
      });
      
      if (!uploadResponse.ok) {
        throw new Error('Failed to upload edited image');
      }
      
      const uploadResult = await uploadResponse.json();
      
      await job.updateProgress(100);
      
      // Return success result
      const result: ImageEditJobResult = {
        success: true,
        editedImageUrl: uploadResult.url,
        originalImageUrl: imageUrl,
      };
      
      return result;
      
    } catch (error) {
      console.error('Image editing error:', error);
      
      const result: ImageEditJobResult = {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
      
      return result;
    }
  },
  {
    connection: redis,
    concurrency: 2, // Process up to 2 jobs concurrently
  }
);

// Worker event handlers
imageEditWorker.on('completed', (job) => {
  console.log(`Image edit job ${job.id} completed`);
});

imageEditWorker.on('failed', (job, err) => {
  console.error(`Image edit job ${job?.id} failed:`, err);
});

imageEditWorker.on('error', (err) => {
  console.error('Image edit worker error:', err);
});

export default imageEditWorker;
