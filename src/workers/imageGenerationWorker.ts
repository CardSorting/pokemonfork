import { Worker, Job } from 'bullmq';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { imageGenerationQueue, ImageGenerationJobData, ImageGenerationJobResult } from '../lib/queues';
import redis from '../lib/redis';

// Initialize Google AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export const imageGenerationWorker = new Worker<ImageGenerationJobData, ImageGenerationJobResult>(
  'image-generation',
  async (job: Job<ImageGenerationJobData, ImageGenerationJobResult>) => {
    const { prompt, userId, sessionId, jobId } = job.data;
    
    try {
      // Update progress
      await job.updateProgress(10);
      
      // Get the generative model
      const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });
      
      await job.updateProgress(30);
      
      // Generate image
      const generateResult = await model.generateContent(prompt);
      const response = await generateResult.response;
      
      await job.updateProgress(60);
      
      // Extract image data
      const imageData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      
      if (!imageData) {
        throw new Error('No image data generated');
      }
      
      await job.updateProgress(80);
      
      // Convert base64 to buffer
      const imageBuffer = Buffer.from(imageData.data, 'base64');
      
      // Upload to storage (assuming you have an upload endpoint)
      const formData = new FormData();
      formData.append('file', new Blob([imageBuffer], { type: 'image/png' }), `generated-${jobId}.png`);
      
      const uploadResponse = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/upload`, {
        method: 'POST',
        body: formData,
      });
      
      if (!uploadResponse.ok) {
        throw new Error('Failed to upload generated image');
      }
      
      const uploadResult = await uploadResponse.json();
      
      await job.updateProgress(100);
      
      // Return success result
      const result: ImageGenerationJobResult = {
        success: true,
        imageUrl: uploadResult.url,
        metadata: {
          model: 'gemini-2.0-flash-exp',
          size: imageBuffer.length,
          mimeType: 'image/png',
        },
      };
      
      return result;
      
    } catch (error) {
      console.error('Image generation error:', error);
      
      const result: ImageGenerationJobResult = {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
      
      return result;
    }
  },
  {
    connection: redis,
    concurrency: 3, // Process up to 3 jobs concurrently
  }
);

// Worker event handlers
imageGenerationWorker.on('completed', (job) => {
  console.log(`Image generation job ${job.id} completed`);
});

imageGenerationWorker.on('failed', (job, err) => {
  console.error(`Image generation job ${job?.id} failed:`, err);
});

imageGenerationWorker.on('error', (err) => {
  console.error('Image generation worker error:', err);
});

export default imageGenerationWorker;
