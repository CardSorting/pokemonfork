import { PreGenerationWorker } from './worker';
import { poolService } from './pool-service';

export class PreGenerationManager {
  private worker: PreGenerationWorker | null = null;
  private isRunning = false;
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      console.log('[PreGenManager] Already running');
      return;
    }

    try {
      console.log('[PreGenManager] Starting pre-generation manager');

      this.worker = new PreGenerationWorker(this.baseUrl);
      this.isRunning = true;

      // Start the worker in background
      this.worker.start().catch(error => {
        console.error('[PreGenManager] Worker failed:', error);
        this.isRunning = false;
      });

      console.log('[PreGenManager] ✅ Pre-generation manager started');
    } catch (error) {
      console.error('[PreGenManager] Failed to start:', error);
      this.isRunning = false;
      throw error;
    }
  }

  async stop(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    console.log('[PreGenManager] Stopping pre-generation manager');
    this.isRunning = false;

    if (this.worker) {
      await this.worker.stop();
      this.worker = null;
    }

    console.log('[PreGenManager] ✅ Pre-generation manager stopped');
  }

  async getStatus(): Promise<{
    isRunning: boolean;
    workerStatus?: any;
    sharedPoolStats: any;
    packPoolStats: any[];
    totalPoolSize: number;
    slotsNeedingGeneration: any;
  }> {
    const sharedPoolStats = await poolService.getPoolStats();
    const packPoolStats = await poolService.getPackPoolStats(); // For legacy compatibility
    const totalPoolSize = await poolService.getTotalPoolSize();
    const { slotsNeeded } = await poolService.getSlotsNeedingGeneration();

    return {
      isRunning: this.isRunning,
      workerStatus: this.worker?.status,
      sharedPoolStats,
      packPoolStats,
      totalPoolSize,
      slotsNeedingGeneration: slotsNeeded,
    };
  }

  async forceFillPools(): Promise<void> {
    if (!this.worker) {
      throw new Error('Pre-generation worker not started');
    }

    console.log('[PreGenManager] Force filling pools requested');
    // The worker will automatically detect what needs to be filled
  }

  isActive(): boolean {
    return this.isRunning;
  }
}

// Singleton instance
let preGenerationManagerInstance: PreGenerationManager | null = null;

export function getPreGenerationManager(
  baseUrl?: string,
): PreGenerationManager {
  if (!preGenerationManagerInstance) {
    if (!baseUrl) {
      // Default baseUrl for server-side usage
      baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
    }
    preGenerationManagerInstance = new PreGenerationManager(baseUrl);
  }
  return preGenerationManagerInstance;
}
