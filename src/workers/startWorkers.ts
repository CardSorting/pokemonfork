import { imageGenerationWorker } from './imageGenerationWorker';
import { imageEditWorker } from './imageEditWorker';

console.log('🚀 Starting image processing workers...');
console.log(`📅 Started at: ${new Date().toISOString()}`);
console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
console.log(`🔗 Redis URL: ${process.env.REDIS_URL ? 'Configured' : 'Not configured'}`);

// Handle graceful shutdown
const gracefulShutdown = async (signal: string) => {
  console.log(`\n🛑 Received ${signal}, shutting down workers gracefully...`);
  
  try {
    await Promise.all([
      imageGenerationWorker.close(),
      imageEditWorker.close(),
    ]);
    console.log('✅ Workers shut down successfully');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during shutdown:', error);
    process.exit(1);
  }
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  gracefulShutdown('uncaughtException');
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  gracefulShutdown('unhandledRejection');
});

// Health check endpoint for monitoring
if (process.env.NODE_ENV === 'production') {
  const http = require('http');
  const server = http.createServer((req: any, res: any) => {
    if (req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        workers: {
          imageGeneration: 'running',
          imageEdit: 'running'
        }
      }));
    } else {
      res.writeHead(404);
      res.end('Not Found');
    }
  });
  
  const port = process.env.WORKER_PORT || 3001;
  server.listen(port, () => {
    console.log(`🏥 Health check server running on port ${port}`);
  });
}

console.log('✅ Workers started successfully');
console.log('👷 Image generation worker: Ready');
console.log('🎨 Image edit worker: Ready');
console.log('📊 Monitoring: Active');
