/**
 * Enhanced parallel processing system with work stealing and job coordination
 */

import { db } from '../../db';
import { boosterUserState, cards } from '../../db/schema';
import { boosterJobs } from '../../db/schema/booster-jobs';
import { eq } from 'drizzle-orm';
import { robustAsync, parallelSettled } from '../../utils/async-utils';
import type { ParallelJob, SubtaskResult } from './parallel-manager';

type BoosterCardSlot = 'common' | 'uncommon' | 'rare';

interface JobContext {
  jobId: number;
  userId: string;
  baseUrl: string;
  slot: BoosterCardSlot;
  correlationId: string;
}

interface SubtaskCoordinator {
  nameResult?: SubtaskResult;
  cardResult?: SubtaskResult;
  imageResult?: SubtaskResult;
  allCompleted: boolean;
  finalResult?: any;
}

const activeCoordinators = new Map<string, SubtaskCoordinator>();

export async function generateCardParallel(jobId: number, userId: string, baseUrl: string) {
  const startTime = Date.now();
  console.log(`[ParallelProcessing] 🚀 Starting parallel card generation for job ${jobId}`);

  try {
    // Update job status
    await db.update(boosterJobs).set({ 
      status: 'processing', 
      updatedAt: new Date() 
    }).where(eq(boosterJobs.id, jobId));

    // Get or create user state for rarity queue
    const context = await setupJobContext(jobId, userId, baseUrl);
    
    // Strategy: Submit subtasks to specialized queues and coordinate results
    const useParallelSubtasks = process.env.ENABLE_PARALLEL_SUBTASKS !== 'false';
    
    if (useParallelSubtasks) {
      return await processWithParallelSubtasks(context);
    } else {
      return await processWithWorkStealing(context);
    }

  } catch (error) {
    console.error(`[ParallelProcessing] ❌ Job ${jobId} failed:`, error);
    
    // Mark job as failed
    await db.update(boosterJobs).set({
      status: 'failed',
      error: error instanceof Error ? error.message : 'Unknown error',
      updatedAt: new Date()
    }).where(eq(boosterJobs.id, jobId));
    
    throw error;
  }
}

async function setupJobContext(jobId: number, userId: string, baseUrl: string): Promise<JobContext> {
  // Get user's rarity queue state
  const existing = await db
    .select()
    .from(boosterUserState)
    .where(eq(boosterUserState.userId, userId))
    .limit(1);

  let state = existing[0];
  let rarityQueue = (state?.rarityQueue || null) as string[] | null;
  let queueIndex = typeof state?.queueIndex === 'number' ? state!.queueIndex : 0;

  if (!rarityQueue || queueIndex >= rarityQueue.length) {
    rarityQueue = buildDistribution(10);
    queueIndex = 0;
    
    if (!state) {
      const [created] = await db.insert(boosterUserState).values({ 
        userId, 
        rarityQueue, 
        queueIndex 
      }).returning();
      state = created as any;
    } else {
      await db.update(boosterUserState).set({ 
        rarityQueue, 
        queueIndex, 
        updatedAt: new Date() 
      }).where(eq(boosterUserState.id, state.id));
    }
  }

  const slot = (rarityQueue[queueIndex] as BoosterCardSlot) || 'common';
  const correlationId = `job_${jobId}_${Date.now()}`;

  return {
    jobId,
    userId,
    baseUrl,
    slot,
    correlationId
  };
}

async function processWithParallelSubtasks(context: JobContext) {
  console.log(`[ParallelProcessing] 📋 Using parallel subtasks for job ${context.jobId}`);
  
  // Submit subtasks to specialized queues
  const { getParallelManager } = await import('./parallel-manager');
  const manager = await getParallelManager();

  // Create coordinator for this job
  const coordinator: SubtaskCoordinator = {
    allCompleted: false
  };
  activeCoordinators.set(context.correlationId, coordinator);

  // Submit all subtasks in parallel
  const subtaskPromises = [
    manager.addParallelJob({
      id: context.jobId,
      userId: context.userId,
      baseUrl: context.baseUrl,
      subtaskType: 'names',
      correlationId: context.correlationId,
      priority: 'high'
    }),
    manager.addParallelJob({
      id: context.jobId,
      userId: context.userId,
      baseUrl: context.baseUrl,
      subtaskType: 'cards',
      correlationId: context.correlationId,
      priority: 'normal',
      metadata: { slot: context.slot }
    }),
    manager.addParallelJob({
      id: context.jobId,
      userId: context.userId,
      baseUrl: context.baseUrl,
      subtaskType: 'images',
      correlationId: context.correlationId,
      priority: 'normal',
      metadata: { slot: context.slot }
    })
  ];

  const submissions = await Promise.allSettled(subtaskPromises);
  const successfulSubmissions = submissions.filter(s => s.status === 'fulfilled' && s.value).length;

  if (successfulSubmissions < 2) {
    console.warn(`[ParallelProcessing] ⚠️  Only ${successfulSubmissions}/3 subtasks submitted, falling back to work stealing`);
    activeCoordinators.delete(context.correlationId);
    return await processWithWorkStealing(context);
  }

  // Wait for results with timeout
  const result = await waitForSubtaskCompletion(context.correlationId, 120000); // 2 minute timeout
  
  if (result) {
    return await finalizeCardCreation(context, result);
  } else {
    console.warn(`[ParallelProcessing] ⏰ Subtasks timed out for job ${context.jobId}, falling back`);
    activeCoordinators.delete(context.correlationId);
    return await processWithWorkStealing(context);
  }
}

async function processWithWorkStealing(context: JobContext) {
  console.log(`[ParallelProcessing] 🔄 Using work stealing strategy for job ${context.jobId}`);
  
  // Implement work stealing: try to grab available work from other workers
  const workStealingTasks = [
    // Task 1: Pokemon name with work stealing from name queue
    async () => {
      return await stealWork('names', context) || await generatePokemonNameDirect(context);
    },
    // Task 2: Start preparing image prompt in parallel
    async () => {
      return await preparePlaceholderPrompt(context);
    }
  ];

  const [nameResult, _] = await parallelSettled(workStealingTasks, {
    timeoutMs: 35000
  });

  const pokemonName = nameResult.status === 'fulfilled' 
    ? nameResult.value 
    : `FallbackMon${Date.now()}`;

  console.log(`[ParallelProcessing] 📝 Pokemon name resolved: ${pokemonName}`);

  // Generate card data and image in parallel with work stealing
  const cardAndImageTasks = [
    async () => {
      return await stealWork('cards', { ...context, pokemonName }) || 
             await generateCardDataDirect(pokemonName, context);
    },
    async () => {
      // Try to steal image work, otherwise prepare for generation
      return await stealWork('images', { ...context, pokemonName }) ||
             await { needsGeneration: true, pokemonName };
    }
  ];

  const [cardResult, imagePrep] = await parallelSettled(cardAndImageTasks, {
    timeoutMs: 50000
  });

  const cardData = cardResult.status === 'fulfilled' ? cardResult.value : createFallbackCardData(pokemonName);
  
  // Generate image if needed
  let imageResult = null;
  if (imagePrep.status === 'fulfilled' && imagePrep.value?.needsGeneration) {
    imageResult = await generateImageDirect(cardData, context);
  } else if (imagePrep.status === 'fulfilled') {
    imageResult = imagePrep.value;
  }

  return await finalizeCardCreation(context, {
    pokemonName,
    cardData,
    imageResult
  });
}

async function stealWork(taskType: string, context: any): Promise<any> {
  // Implement work stealing by checking if other workers have completed similar tasks
  // This is a simplified implementation - in production you'd use Redis or similar
  
  try {
    const cacheKey = `work_${taskType}_${context.userId}_${Date.now() - 30000}`; // 30 second window
    
    // Check if similar work was done recently (mock implementation)
    // In real implementation, this would check a shared cache/database
    const recentWork = await checkRecentWork(taskType, context.userId);
    
    if (recentWork) {
      console.log(`[WorkStealing] 🔄 Stole ${taskType} work for job ${context.jobId}`);
      return recentWork;
    }
  } catch (error) {
    console.warn(`[WorkStealing] Failed to steal work for ${taskType}:`, error);
  }
  
  return null;
}

async function checkRecentWork(taskType: string, userId: string): Promise<any> {
  // Mock implementation - in production this would check Redis/database for recent completed work
  // that could be reused or adapted
  return null;
}

async function waitForSubtaskCompletion(correlationId: string, timeoutMs: number): Promise<any> {
  return new Promise((resolve) => {
    const timeout = setTimeout(() => {
      resolve(null);
    }, timeoutMs);

    // Check periodically for completion
    const checkInterval = setInterval(() => {
      const coordinator = activeCoordinators.get(correlationId);
      
      if (coordinator?.allCompleted) {
        clearTimeout(timeout);
        clearInterval(checkInterval);
        activeCoordinators.delete(correlationId);
        resolve(coordinator.finalResult);
      }
    }, 1000);
  });
}

// Helper functions for direct processing
async function generatePokemonNameDirect(context: JobContext): Promise<string> {
  const { getRandomUniquePokemonName } = await import('../../utils/pokemon-pool');
  return await robustAsync(
    () => getRandomUniquePokemonName(context.baseUrl),
    {
      timeoutMs: 30000,
      maxRetries: 2,
      fallback: async () => `GeneratedMon${Date.now()}`
    }
  );
}

async function generateCardDataDirect(pokemonName: string, context: JobContext) {
  const { generateSimpleCardData } = await import('../generation/card-service');
  return await robustAsync(
    () => generateSimpleCardData(pokemonName),
    {
      timeoutMs: 45000,
      maxRetries: 2,
      fallback: async () => createFallbackCardData(pokemonName)
    }
  );
}

async function generateImageDirect(cardData: any, context: JobContext) {
  const { generateAndStoreImages } = await import('../generation/image-service');
  const { generateImagePrompt } = await import('../prompts/image-prompts');
  
  const prompt = generateImagePrompt(cardData.name, cardData.typeId, context.slot, {});
  
  return await robustAsync(
    () => generateAndStoreImages(prompt, 1, undefined, true),
    {
      timeoutMs: 60000,
      maxRetries: 1,
      fallback: async () => ({ images: [], thumbs: [], stored: false, model: 'fallback' })
    }
  );
}

async function preparePlaceholderPrompt(context: JobContext) {
  // Quick task to prepare initial prompt structure
  return { prepared: true, slot: context.slot };
}

function createFallbackCardData(pokemonName: string) {
  return {
    name: pokemonName,
    subname: null,
    hitpoints: 70,
    supertypeId: 1,
    typeId: 11,
    subtypeId: 1,
    variationId: null,
    rarityId: 8,
    weaknessTypeId: 3,
    resistanceTypeId: null,
    retreatCost: 1,
    illustrator: 'PlayMore TCG',
    cardNumber: '001',
    totalInSet: '150',
    dexStats: 'Generated Pokemon',
    dexEntry: 'A mysterious Pokemon that appeared from the digital realm.',
    description: 'A unique Pokemon created by AI.',
    hasAbility: false,
    ability: null,
    move1: {
      name: 'Quick Attack',
      description: 'A swift strike.',
      damageAmount: 30,
      damageModifier: null,
      energyCost: [{ amount: 1, typeId: 11 }]
    },
    hasMove2: false,
    move2: null
  };
}

function buildDistribution(total: number): BoosterCardSlot[] {
  const DEFAULT = { common: 6, uncommon: 3, rare: 1 };
  const defaultTotal = DEFAULT.common + DEFAULT.uncommon + DEFAULT.rare;
  if (total <= 0) return [];
  if (total === defaultTotal) {
    return [
      ...Array(DEFAULT.common).fill('common' as const),
      ...Array(DEFAULT.uncommon).fill('uncommon' as const),
      ...Array(DEFAULT.rare).fill('rare' as const),
    ];
  }
  const commons = Math.max(0, Math.floor(total * 0.6));
  const uncommons = Math.max(0, Math.floor(total * 0.3));
  let rares = Math.max(0, total - commons - uncommons);
  if (total >= 5 && rares === 0) rares = 1;
  const slots: BoosterCardSlot[] = [
    ...Array(commons).fill('common'),
    ...Array(uncommons).fill('uncommon'),
    ...Array(rares).fill('rare'),
  ];
  for (let i = slots.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  return slots;
}

async function finalizeCardCreation(context: JobContext, result: any) {
  const { pokemonName, cardData, imageResult } = result;
  
  // Create card editor state and save to database
  const cardEditorState = {
    name: cardData.name,
    subname: '',
    backgroundImg: imageResult?.images?.[0] ? { src: imageResult.images[0] } : undefined,
    imgLayer1: undefined,
    imgLayer2: undefined,
    customSetIconSrc: undefined,
    prevolveImgSrc: undefined,
    customTypeImgSrc: undefined,
    typeImgAmount: 1,
    cardNumber: '001',
    totalInSet: '150',
    hitpoints: cardData.hitpoints?.toString() || '70',
    illustrator: cardData.illustrator || 'PlayMore TCG',
    weaknessAmount: 2,
    resistanceAmount: 30,
    retreatCost: cardData.retreatCost || 1,
    prevolveName: undefined,
    dexStats: cardData.dexStats || '',
    dexEntry: cardData.dexEntry || '',
    description: cardData.description || 'Opened from Booster (parallel processing)',
    hasAbility: !!cardData.ability,
    ability: cardData.ability || { name: '', description: '' },
    move1: cardData.move1 || { name: 'Tackle', description: 'A basic attack.', damageAmount: '20', energyCost: [{ typeId: 11, amount: 1 }] },
    hasMove2: !!cardData.move2,
    move2: cardData.move2 || { name: '', description: '', damageAmount: '', energyCost: [] },
    baseSetId: 1,
    supertypeId: 1,
    typeId: cardData.typeId || 11,
    subtypeId: 1,
    rarityId: 8,
    variationId: 1,
    weaknessTypeId: cardData.weaknessTypeId || 3,
    resistanceTypeId: cardData.resistanceTypeId || undefined,
    setIconId: 1,
    rotationIconId: 1,
    rarityIconId: 1,
    typeImgId: cardData.typeId || 11,
  };

  // Save card to database
  const [created] = await db.insert(cards).values({
    name: cardData.name,
    type: getTypeString(cardData.typeId),
    supertype: 'Pokémon',
    rarity: 'Character Rare',
    hitpoints: cardData.hitpoints,
    illustrator: cardData.illustrator || 'PlayMore TCG',
    dexEntry: cardData.dexEntry,
    description: cardData.description || 'Generated with parallel processing',
    dexStats: cardData.dexStats || null,
    moves: { move1: cardData.move1 || null, move2: cardData.move2 || null },
    ability: cardData.hasAbility && cardData.ability ? cardData.ability : null,
    retreatCost: cardData.retreatCost || null,
    weakness: cardData.weaknessTypeId ? { typeId: cardData.weaknessTypeId } : null,
    resistance: cardData.resistanceTypeId ? { typeId: cardData.resistanceTypeId } : null,
    imageData: imageResult?.images?.length ? { generated: imageResult.images, thumbs: imageResult.thumbs || [] } : null,
    cardEditorState: cardEditorState,
    isPublic: true,
    userId: context.userId,
  }).returning();

  // Update user state queue index
  await db.update(boosterUserState)
    .set({ 
      queueIndex: (await db.select().from(boosterUserState).where(eq(boosterUserState.userId, context.userId)).limit(1))[0].queueIndex + 1,
      updatedAt: new Date() 
    })
    .where(eq(boosterUserState.userId, context.userId));

  console.log(`[ParallelProcessing] ✅ Completed parallel card generation for job ${context.jobId}`);

  return {
    rarity: context.slot,
    pokemonName,
    card: cardData,
    image: imageResult?.images?.[0] || null,
    images: imageResult?.images || [],
    createdCardId: created.id,
  };
}

function getTypeString(typeId: number): string {
  const TYPE_DISPLAY: Record<number, string> = {
    1: 'Grass', 2: 'Fire', 3: 'Water', 4: 'Lightning', 5: 'Psychic',
    6: 'Fighting', 7: 'Dark', 8: 'Metal', 9: 'Dragon', 10: 'Fairy', 11: 'Colorless',
  };
  return TYPE_DISPLAY[typeId] || 'Colorless';
}

// Export function to handle subtask results
export function handleSubtaskResult(correlationId: string, result: SubtaskResult) {
  const coordinator = activeCoordinators.get(correlationId);
  if (!coordinator) return;

  // Store result based on type
  switch (result.subtaskType) {
    case 'names':
      coordinator.nameResult = result;
      break;
    case 'cards':
      coordinator.cardResult = result;
      break;
    case 'images':
      coordinator.imageResult = result;
      break;
  }

  // Check if all subtasks are complete
  if (coordinator.nameResult && coordinator.cardResult && coordinator.imageResult) {
    coordinator.allCompleted = true;
    coordinator.finalResult = {
      pokemonName: coordinator.nameResult.result?.pokemonName,
      cardData: coordinator.cardResult.result?.cardData,
      imageResult: coordinator.imageResult.result?.images
    };
  }
}