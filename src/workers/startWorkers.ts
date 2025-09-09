import { imageGenerationWorker } from './imageGenerationWorker';
import { imageEditWorker } from './imageEditWorker';

console.log('Starting image processing workers...');

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down workers...');
  await Promise.all([
    imageGenerationWorker.close(),
    imageEditWorker.close(),
  ]);
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('Shutting down workers...');
  await Promise.all([
    imageGenerationWorker.close(),
    imageEditWorker.close(),
  ]);
  process.exit(0);
});

console.log('Workers started successfully');
