export type Job = {
  id: number;
  userId: string;
  baseUrl: string;
  priority?: number;
  type?:
    | 'full_job'
    | 'subtask_name'
    | 'subtask_card'
    | 'subtask_image'
    | 'custom_booster_pack';
  metadata?: Record<string, any>;
  timestamp?: Date;
  retries?: number;
  // Pack-related fields
  packSlug?: string;
  packId?: number;
  quantity?: number;
  purchaseId?: number;
};
