/**
 * Enhanced Worker Manager with Batching, Prefetch Optimization, and Auto-scaling
 */

import { getWorkerPool, getDefaultWorkerConfigs } from './worker-pool';
import { updateAllShardStats, getShardingStats } from './queue-sharding';

export interface BatchConfig {
  enabled: boolean;
  maxBatchSize: number;
  batchTimeoutMs: number;
  minBatchSize: number;
}

export interface AutoScaleConfig {
  enabled: boolean;
  minWorkers: number;
  maxWorkers: number;
  scaleUpThreshold: number; // avg load above this triggers scale up
  scaleDownThreshold: number; // avg load below this triggers scale down
  cooldownMs: number; // min time between scaling operations
}

export interface EnhancedWorkerConfig {
  batchConfig: BatchConfig;
  autoScaleConfig: AutoScaleConfig;
  prefetchOptimization: boolean;
  healthCheckInterval: number;
  statsUpdateInterval: number;
}

export class EnhancedWorkerManager {
  private config: EnhancedWorkerConfig;
  private workerPool: any = null;
  private isRunning = false;
  private healthCheckTimer: NodeJS.Timeout | null = null;
  private statsUpdateTimer: NodeJS.Timeout | null = null;
  private lastScaleOperation = 0;
  private batchProcessor: BatchProcessor | null = null;

  constructor(config?: Partial<EnhancedWorkerConfig>) {
    this.config = {
      batchConfig: {
        enabled: process.env.ENABLE_BATCH_PROCESSING === 'true',
        maxBatchSize: parseInt(process.env.MAX_BATCH_SIZE || '10'),
        batchTimeoutMs: parseInt(process.env.BATCH_TIMEOUT_MS || '5000'),
        minBatchSize: parseInt(process.env.MIN_BATCH_SIZE || '2')
      },
      autoScaleConfig: {
        enabled: process.env.ENABLE_AUTO_SCALING === 'true',
        minWorkers: parseInt(process.env.MIN_WORKERS || '2'),
        maxWorkers: parseInt(process.env.MAX_WORKERS || '8'),
        scaleUpThreshold: parseFloat(process.env.SCALE_UP_THRESHOLD || '0.7'),
        scaleDownThreshold: parseFloat(process.env.SCALE_DOWN_THRESHOLD || '0.3'),
        cooldownMs: parseInt(process.env.SCALING_COOLDOWN_MS || '300000') // 5 minutes
      },
      prefetchOptimization: process.env.ENABLE_PREFETCH_OPTIMIZATION !== 'false',
      healthCheckInterval: parseInt(process.env.HEALTH_CHECK_INTERVAL || '30000'), // 30 seconds
      statsUpdateInterval: parseInt(process.env.STATS_UPDATE_INTERVAL || '10000'), // 10 seconds
      ...config
    };
  }

  async initialize() {
    console.log('[EnhancedWorkerManager] 🚀 Initializing enhanced worker management system');
    
    // Initialize worker pool
    this.workerPool = await getWorkerPool();
    const workerConfigs = getDefaultWorkerConfigs();
    
    // Optimize prefetch settings based on config
    if (this.config.prefetchOptimization) {
      this.optimizePrefetchSettings(workerConfigs);
    }
    
    await this.workerPool.initialize(workerConfigs);
    
    // Initialize batch processor if enabled
    if (this.config.batchConfig.enabled) {
      this.batchProcessor = new BatchProcessor(this.config.batchConfig);
      await this.batchProcessor.initialize();
    }
    
    console.log('[EnhancedWorkerManager] ✅ Enhanced worker manager initialized');
  }

  async start() {
    if (this.isRunning) {
      console.log('[EnhancedWorkerManager] ⚠️  Already running');
      return;
    }

    console.log('[EnhancedWorkerManager] 🎬 Starting enhanced worker management');
    this.isRunning = true;

    // Start worker pool
    await this.workerPool.startAllWorkers();

    // Start batch processor
    if (this.batchProcessor) {
      await this.batchProcessor.start();
    }

    // Start monitoring and auto-scaling
    this.startHealthChecks();
    this.startStatsUpdates();

    console.log('[EnhancedWorkerManager] ✅ Enhanced worker management started');
  }

  async stop() {
    console.log('[EnhancedWorkerManager] 🛑 Stopping enhanced worker management');
    this.isRunning = false;

    // Stop timers
    if (this.healthCheckTimer) {
      clearInterval(this.healthCheckTimer);
      this.healthCheckTimer = null;
    }
    if (this.statsUpdateTimer) {
      clearInterval(this.statsUpdateTimer);
      this.statsUpdateTimer = null;
    }

    // Stop batch processor
    if (this.batchProcessor) {
      await this.batchProcessor.stop();
    }

    // Stop worker pool
    if (this.workerPool) {
      await this.workerPool.stopAllWorkers();
    }

    console.log('[EnhancedWorkerManager] ✅ Enhanced worker management stopped');
  }

  getStatus() {
    const poolSummary = this.workerPool?.getPoolSummary() || {};
    const shardingEnabled = process.env.ENABLE_QUEUE_SHARDING !== 'false';
    
    return {
      isRunning: this.isRunning,
      workers: poolSummary,
      batching: {
        enabled: this.config.batchConfig.enabled,
        queueSize: this.batchProcessor?.getQueueSize() || 0
      },
      autoScaling: {
        enabled: this.config.autoScaleConfig.enabled,
        lastScaleOperation: new Date(this.lastScaleOperation).toISOString()
      },
      sharding: {
        enabled: shardingEnabled
      },
      config: this.config
    };
  }

  async getAdvancedStats() {
    const workerStats = this.workerPool?.getWorkerStats() || [];
    const poolSummary = this.workerPool?.getPoolSummary() || {};
    
    let shardingStats = null;
    if (process.env.ENABLE_QUEUE_SHARDING !== 'false') {
      try {
        shardingStats = await getShardingStats();
      } catch (error) {
        console.warn('[EnhancedWorkerManager] Failed to get sharding stats:', error);
      }
    }

    return {
      timestamp: new Date().toISOString(),
      workers: {
        individual: workerStats,
        summary: poolSummary
      },
      sharding: shardingStats,
      batching: this.batchProcessor ? {
        queueSize: this.batchProcessor.getQueueSize(),
        processedBatches: this.batchProcessor.getProcessedCount(),
        avgBatchSize: this.batchProcessor.getAverageBatchSize()
      } : null
    };
  }

  private optimizePrefetchSettings(workerConfigs: any[]) {
    console.log('[EnhancedWorkerManager] 🔧 Optimizing prefetch settings');
    
    // Optimize based on worker specialization and system resources
    const cpuCount = require('os').cpus().length;
    const memoryGB = require('os').totalmem() / (1024 * 1024 * 1024);
    
    for (const config of workerConfigs) {
      // Adjust prefetch based on specialization
      if (config.specializations?.includes('images')) {
        // Images are memory intensive, lower prefetch
        config.prefetchCount = Math.max(1, Math.min(2, Math.floor(memoryGB / 4)));
      } else if (config.specializations?.includes('names')) {
        // Name generation is lighter, higher prefetch
        config.prefetchCount = Math.min(8, cpuCount * 2);
      } else if (config.specializations?.includes('cards')) {
        // Card generation is CPU intensive, moderate prefetch
        config.prefetchCount = Math.min(4, cpuCount);
      } else {
        // General workers get balanced prefetch
        config.prefetchCount = Math.min(3, Math.max(1, Math.floor(cpuCount / 2)));
      }
      
      console.log(`[EnhancedWorkerManager] 📊 ${config.workerId}: prefetch = ${config.prefetchCount}`);
    }
  }

  private startHealthChecks() {
    this.healthCheckTimer = setInterval(async () => {
      try {
        await this.performHealthCheck();
      } catch (error) {
        console.error('[EnhancedWorkerManager] Health check failed:', error);
      }
    }, this.config.healthCheckInterval);
  }

  private startStatsUpdates() {
    this.statsUpdateTimer = setInterval(async () => {
      try {
        await this.updateStats();
      } catch (error) {
        console.error('[EnhancedWorkerManager] Stats update failed:', error);
      }
    }, this.config.statsUpdateInterval);
  }

  private async performHealthCheck() {
    if (!this.isRunning) return;

    // Check worker pool health
    const poolSummary = this.workerPool.getPoolSummary();
    const activeRatio = poolSummary.activeWorkers / poolSummary.totalWorkers;
    
    if (activeRatio < 0.5) {
      console.warn(`[EnhancedWorkerManager] ⚠️  Low worker availability: ${Math.round(activeRatio * 100)}%`);
    }

    // Auto-scaling logic
    if (this.config.autoScaleConfig.enabled) {
      await this.checkAutoScaling(poolSummary);
    }
  }

  private async updateStats() {
    if (!this.isRunning) return;

    // Update shard statistics if sharding is enabled
    if (process.env.ENABLE_QUEUE_SHARDING !== 'false') {
      try {
        await updateAllShardStats();
      } catch (error) {
        console.warn('[EnhancedWorkerManager] Failed to update shard stats:', error);
      }
    }
  }

  private async checkAutoScaling(poolSummary: any) {
    const now = Date.now();
    const timeSinceLastScale = now - this.lastScaleOperation;
    
    if (timeSinceLastScale < this.config.autoScaleConfig.cooldownMs) {
      return; // Still in cooldown period
    }

    const currentWorkers = poolSummary.totalWorkers;
    const avgProcessingTime = poolSummary.avgProcessingTime || 0;
    const currentLoad = poolSummary.currentLoad || 0;
    
    // Calculate load metrics
    const loadRatio = currentLoad / Math.max(currentWorkers, 1);
    const isHighLoad = loadRatio > this.config.autoScaleConfig.scaleUpThreshold;
    const isLowLoad = loadRatio < this.config.autoScaleConfig.scaleDownThreshold;
    
    // Scale up if high load and not at max
    if (isHighLoad && currentWorkers < this.config.autoScaleConfig.maxWorkers) {
      const newWorkerCount = Math.min(
        this.config.autoScaleConfig.maxWorkers,
        currentWorkers + Math.ceil(currentWorkers * 0.5) // Scale up by 50%
      );
      
      console.log(`[EnhancedWorkerManager] ⬆️  Auto-scaling UP: ${currentWorkers} → ${newWorkerCount} (load: ${loadRatio.toFixed(2)})`);
      
      await this.workerPool.scaleWorkers(newWorkerCount);
      this.lastScaleOperation = now;
    }
    // Scale down if low load and not at min
    else if (isLowLoad && currentWorkers > this.config.autoScaleConfig.minWorkers) {
      const newWorkerCount = Math.max(
        this.config.autoScaleConfig.minWorkers,
        currentWorkers - Math.ceil(currentWorkers * 0.25) // Scale down by 25%
      );
      
      console.log(`[EnhancedWorkerManager] ⬇️  Auto-scaling DOWN: ${currentWorkers} → ${newWorkerCount} (load: ${loadRatio.toFixed(2)})`);
      
      await this.workerPool.scaleWorkers(newWorkerCount);
      this.lastScaleOperation = now;
    }
  }
}

class BatchProcessor {
  private config: BatchConfig;
  private batchQueue: any[] = [];
  private batchTimer: NodeJS.Timeout | null = null;
  private isRunning = false;
  private processedBatches = 0;
  private totalItemsProcessed = 0;

  constructor(config: BatchConfig) {
    this.config = config;
  }

  async initialize() {
    console.log('[BatchProcessor] 🚀 Initializing batch processor');
  }

  async start() {
    this.isRunning = true;
    console.log('[BatchProcessor] ✅ Batch processor started');
  }

  async stop() {
    this.isRunning = false;
    
    if (this.batchTimer) {
      clearTimeout(this.batchTimer);
      this.batchTimer = null;
    }
    
    // Process any remaining items
    if (this.batchQueue.length > 0) {
      await this.processBatch();
    }
    
    console.log('[BatchProcessor] ✅ Batch processor stopped');
  }

  addToBatch(item: any) {
    if (!this.isRunning) return false;
    
    this.batchQueue.push(item);
    
    // Process if batch is full
    if (this.batchQueue.length >= this.config.maxBatchSize) {
      this.processBatch();
    }
    // Or start timer for partial batch
    else if (this.batchQueue.length === 1) {
      this.schedulePartialBatch();
    }
    
    return true;
  }

  getQueueSize(): number {
    return this.batchQueue.length;
  }

  getProcessedCount(): number {
    return this.processedBatches;
  }

  getAverageBatchSize(): number {
    return this.processedBatches > 0 ? this.totalItemsProcessed / this.processedBatches : 0;
  }

  private schedulePartialBatch() {
    if (this.batchTimer) {
      clearTimeout(this.batchTimer);
    }
    
    this.batchTimer = setTimeout(() => {
      if (this.batchQueue.length >= this.config.minBatchSize) {
        this.processBatch();
      }
    }, this.config.batchTimeoutMs);
  }

  private async processBatch() {
    if (this.batchQueue.length === 0) return;
    
    const batch = this.batchQueue.splice(0, this.config.maxBatchSize);
    
    if (this.batchTimer) {
      clearTimeout(this.batchTimer);
      this.batchTimer = null;
    }
    
    try {
      console.log(`[BatchProcessor] 📦 Processing batch of ${batch.length} items`);
      
      // Process batch items in parallel
      await Promise.allSettled(batch.map(item => this.processItem(item)));
      
      this.processedBatches++;
      this.totalItemsProcessed += batch.length;
      
      console.log(`[BatchProcessor] ✅ Batch processed: ${batch.length} items`);
    } catch (error) {
      console.error('[BatchProcessor] ❌ Batch processing failed:', error);
    }
  }

  private async processItem(item: any) {
    // Implement actual item processing logic here
    // This would typically call the job processing functions
    console.log(`[BatchProcessor] Processing item: ${item.id}`);
  }
}

// Singleton instance
let enhancedWorkerManagerInstance: EnhancedWorkerManager | null = null;

export async function getEnhancedWorkerManager(): Promise<EnhancedWorkerManager> {
  if (!enhancedWorkerManagerInstance) {
    enhancedWorkerManagerInstance = new EnhancedWorkerManager();
    await enhancedWorkerManagerInstance.initialize();
  }
  return enhancedWorkerManagerInstance;
}

// Convenience functions for API endpoints
export async function startEnhancedWorkers() {
  const manager = await getEnhancedWorkerManager();
  return manager.start();
}

export async function stopEnhancedWorkers() {
  if (enhancedWorkerManagerInstance) {
    return enhancedWorkerManagerInstance.stop();
  }
}

export async function getEnhancedWorkerStatus() {
  if (!enhancedWorkerManagerInstance) {
    return { isRunning: false, initialized: false };
  }
  return enhancedWorkerManagerInstance.getStatus();
}

export async function getEnhancedWorkerStats() {
  if (!enhancedWorkerManagerInstance) {
    return null;
  }
  return enhancedWorkerManagerInstance.getAdvancedStats();
}