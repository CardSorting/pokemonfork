/**
 * Queue Sharding System for Enhanced Throughput
 * Distributes jobs across multiple sharded queues based on user ID, priority, and load
 */

import { getChannel, QUEUES } from './amqp';
import crypto from 'crypto';

export interface ShardConfig {
  shardCount: number;
  shardingStrategy: 'user_hash' | 'round_robin' | 'load_balanced';
  rebalanceInterval?: number;
}

export interface ShardStats {
  shardId: string;
  queueName: string;
  messageCount: number;
  consumerCount: number;
  avgProcessingTime: number;
  load: number; // 0-1 scale
}

export class QueueShardManager {
  private config: ShardConfig;
  private shards = new Map<string, string>(); // shardId -> queueName
  private shardStats = new Map<string, ShardStats>();
  private roundRobinCounter = 0;
  private lastRebalance = Date.now();

  constructor(config: ShardConfig = { shardCount: 4, shardingStrategy: 'user_hash' }) {
    this.config = config;
  }

  async initialize() {
    console.log(`[QueueSharding] 🚀 Initializing ${this.config.shardCount} shards`);
    
    const channel = await getChannel();
    
    // Create sharded queues for each main queue type
    const baseQueues = [
      QUEUES.BOOSTER_HIGH_PRIORITY,
      QUEUES.BOOSTER_NORMAL,
      QUEUES.BOOSTER_LOW_PRIORITY,
      QUEUES.SUBTASK_NAMES,
      QUEUES.SUBTASK_CARDS,
      QUEUES.SUBTASK_IMAGES
    ];

    for (const baseQueue of baseQueues) {
      for (let i = 0; i < this.config.shardCount; i++) {
        const shardId = `${baseQueue}_shard_${i}`;
        const queueName = `${baseQueue}_shard_${i}`;
        
        // Create sharded queue
        await channel.assertQueue(queueName, {
          durable: true,
          arguments: {
            'x-max-priority': 10,
            'x-message-ttl': 300000,
            'x-max-length': 500, // Smaller per shard
            'x-overflow': 'reject-publish'
          }
        });

        // Bind to exchange with shard-specific routing
        await channel.bindQueue(
          queueName, 
          'booster_exchange', 
          `${baseQueue.replace('booster_queue', 'booster').replace('subtask_', 'subtask.')}.shard.${i}`
        );

        this.shards.set(shardId, queueName);
        this.shardStats.set(shardId, {
          shardId,
          queueName,
          messageCount: 0,
          consumerCount: 0,
          avgProcessingTime: 0,
          load: 0
        });
      }
    }

    console.log(`[QueueSharding] ✅ Created ${this.shards.size} sharded queues`);
  }

  /**
   * Get the appropriate shard for a job based on sharding strategy
   */
  getShardForJob(userId: string, jobType: string, priority: string = 'normal'): string {
    const baseQueue = this.getBaseQueueName(jobType, priority);
    
    switch (this.config.shardingStrategy) {
      case 'user_hash':
        return this.getShardByUserHash(userId, baseQueue);
      case 'round_robin':
        return this.getShardByRoundRobin(baseQueue);
      case 'load_balanced':
        return this.getShardByLoad(baseQueue);
      default:
        return this.getShardByUserHash(userId, baseQueue);
    }
  }

  /**
   * Get routing key for publishing to sharded queue
   */
  getShardedRoutingKey(userId: string, jobType: string, priority: string = 'normal'): string {
    const baseQueue = this.getBaseQueueName(jobType, priority);
    const shardIndex = this.getShardIndex(userId, baseQueue);
    
    const baseRoutingKey = baseQueue
      .replace('booster_queue', 'booster')
      .replace('subtask_', 'subtask.');
    
    return `${baseRoutingKey}.shard.${shardIndex}`;
  }

  /**
   * Update shard statistics
   */
  async updateShardStats() {
    const channel = await getChannel();
    const now = Date.now();
    
    for (const [shardId, queueName] of this.shards.entries()) {
      try {
        const queueInfo = await channel.checkQueue(queueName);
        const currentStats = this.shardStats.get(shardId)!;
        
        // Calculate load (0-1 scale based on messages and consumers)
        const messageLoad = Math.min(queueInfo.messageCount / 100, 1); // Max 100 messages = full load
        const consumerRatio = queueInfo.consumerCount > 0 ? queueInfo.messageCount / queueInfo.consumerCount : 1;
        const load = Math.min((messageLoad + Math.min(consumerRatio / 10, 1)) / 2, 1);

        this.shardStats.set(shardId, {
          ...currentStats,
          messageCount: queueInfo.messageCount,
          consumerCount: queueInfo.consumerCount,
          load,
        });
      } catch (error) {
        console.warn(`[QueueSharding] Failed to update stats for shard ${shardId}:`, error);
      }
    }

    // Rebalance if needed
    if (this.config.rebalanceInterval && 
        now - this.lastRebalance > this.config.rebalanceInterval) {
      await this.rebalanceShards();
      this.lastRebalance = now;
    }
  }

  /**
   * Get shard statistics
   */
  getShardStats(): ShardStats[] {
    return Array.from(this.shardStats.values());
  }

  /**
   * Get load distribution across shards
   */
  getLoadDistribution(): { balanced: boolean; maxLoad: number; minLoad: number; avgLoad: number } {
    const stats = this.getShardStats();
    const loads = stats.map(s => s.load);
    
    const maxLoad = Math.max(...loads);
    const minLoad = Math.min(...loads);
    const avgLoad = loads.reduce((sum, load) => sum + load, 0) / loads.length;
    const balanced = (maxLoad - minLoad) < 0.3; // Consider balanced if difference < 30%

    return { balanced, maxLoad, minLoad, avgLoad };
  }

  /**
   * Rebalance shards by moving messages from high-load to low-load shards
   */
  async rebalanceShards() {
    const distribution = this.getLoadDistribution();
    
    if (distribution.balanced) {
      console.log('[QueueSharding] ✅ Shards are well balanced');
      return;
    }

    console.log(`[QueueSharding] ⚖️  Rebalancing shards (max: ${distribution.maxLoad.toFixed(2)}, min: ${distribution.minLoad.toFixed(2)})`);
    
    // For now, just log the imbalance
    // In production, you might implement message movement between shards
    const highLoadShards = Array.from(this.shardStats.values())
      .filter(s => s.load > distribution.avgLoad + 0.2)
      .sort((a, b) => b.load - a.load);
    
    const lowLoadShards = Array.from(this.shardStats.values())
      .filter(s => s.load < distribution.avgLoad - 0.2)
      .sort((a, b) => a.load - b.load);

    console.log(`[QueueSharding] 📊 High load shards: ${highLoadShards.length}, Low load shards: ${lowLoadShards.length}`);
  }

  /**
   * Purge specific shard
   */
  async purgeShard(shardId: string): Promise<number> {
    const queueName = this.shards.get(shardId);
    if (!queueName) {
      throw new Error(`Shard ${shardId} not found`);
    }

    const channel = await getChannel();
    const result = await channel.purgeQueue(queueName);
    
    console.log(`[QueueSharding] 🧹 Purged ${result.messageCount} messages from shard ${shardId}`);
    return result.messageCount;
  }

  private getBaseQueueName(jobType: string, priority: string): string {
    switch (jobType) {
      case 'booster':
        switch (priority) {
          case 'high': return QUEUES.BOOSTER_HIGH_PRIORITY;
          case 'low': return QUEUES.BOOSTER_LOW_PRIORITY;
          default: return QUEUES.BOOSTER_NORMAL;
        }
      case 'names': return QUEUES.SUBTASK_NAMES;
      case 'cards': return QUEUES.SUBTASK_CARDS;
      case 'images': return QUEUES.SUBTASK_IMAGES;
      default: return QUEUES.BOOSTER_NORMAL;
    }
  }

  private getShardByUserHash(userId: string, baseQueue: string): string {
    const hash = crypto.createHash('md5').update(userId).digest('hex');
    const shardIndex = parseInt(hash.substring(0, 8), 16) % this.config.shardCount;
    return `${baseQueue}_shard_${shardIndex}`;
  }

  private getShardByRoundRobin(baseQueue: string): string {
    const shardIndex = this.roundRobinCounter % this.config.shardCount;
    this.roundRobinCounter++;
    return `${baseQueue}_shard_${shardIndex}`;
  }

  private getShardByLoad(baseQueue: string): string {
    // Find the shard with lowest load for this queue type
    const relevantShards = Array.from(this.shardStats.values())
      .filter(s => s.queueName.startsWith(baseQueue))
      .sort((a, b) => a.load - b.load);

    if (relevantShards.length === 0) {
      return `${baseQueue}_shard_0`;
    }

    return relevantShards[0].shardId;
  }

  private getShardIndex(userId: string, baseQueue: string): number {
    const shardId = this.getShardForJob(userId, this.jobTypeFromQueue(baseQueue));
    const match = shardId.match(/_shard_(\d+)$/);
    return match ? parseInt(match[1]) : 0;
  }

  private jobTypeFromQueue(queueName: string): string {
    if (queueName.includes('subtask_names')) return 'names';
    if (queueName.includes('subtask_cards')) return 'cards';
    if (queueName.includes('subtask_images')) return 'images';
    return 'booster';
  }
}

// Singleton instance
let shardManagerInstance: QueueShardManager | null = null;

export async function getShardManager(): Promise<QueueShardManager> {
  if (!shardManagerInstance) {
    shardManagerInstance = new QueueShardManager({
      shardCount: parseInt(process.env.QUEUE_SHARD_COUNT || '4'),
      shardingStrategy: (process.env.QUEUE_SHARDING_STRATEGY as any) || 'user_hash',
      rebalanceInterval: parseInt(process.env.QUEUE_REBALANCE_INTERVAL || '300000') // 5 minutes
    });
    await shardManagerInstance.initialize();
  }
  return shardManagerInstance;
}

// Convenience functions
export async function getShardedRoutingKey(userId: string, jobType: string, priority: string = 'normal'): Promise<string> {
  const manager = await getShardManager();
  return manager.getShardedRoutingKey(userId, jobType, priority);
}

export async function updateAllShardStats() {
  const manager = await getShardManager();
  return manager.updateShardStats();
}

export async function getShardingStats() {
  const manager = await getShardManager();
  return {
    shards: manager.getShardStats(),
    distribution: manager.getLoadDistribution()
  };
}