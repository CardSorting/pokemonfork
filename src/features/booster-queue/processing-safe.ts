import { db } from '../../db';
import { boosterUserState, cards } from '../../db/schema';
import { boosterJobs } from '../../db/schema/booster-jobs';
import { boosterDrops } from '../../db/schema/booster-drops';
import { eq, sql } from 'drizzle-orm';
import { getInProcessSpecies, DEFAULT_SPECIES_CACHE_TTL_MS } from '../../utils/pokedex';
import { generateSimpleCardData } from '../generation/card-service';
import { generateAndStoreImages } from '../generation/image-service';
import { generateImagePrompt as buildImagePrompt } from '../prompts/image-prompts';

type BoosterCardSlot = 'common' | 'uncommon' | 'rare';

type RarityWeights = { common?: number; uncommon?: number; rare?: number };

function buildDistribution(
  total: number,
  weights?: RarityWeights,
  guaranteeRareEvery?: number,
): BoosterCardSlot[] {
  const DEFAULT: Required<RarityWeights> = { common: 6, uncommon: 3, rare: 1 };
  const base = {
    common: typeof weights?.common === 'number' ? weights!.common! : DEFAULT.common,
    uncommon: typeof weights?.uncommon === 'number' ? weights!.uncommon! : DEFAULT.uncommon,
    rare: typeof weights?.rare === 'number' ? weights!.rare! : DEFAULT.rare,
  };
  if (total <= 0) return [];

  const sum = Math.max(1, base.common + base.uncommon + base.rare);
  // Proportional allocation based on weights
  let commons = Math.max(0, Math.floor((base.common / sum) * total));
  let uncommons = Math.max(0, Math.floor((base.uncommon / sum) * total));
  let rares = Math.max(0, total - commons - uncommons);

  // Optional guarantee to avoid long no-rare streaks within a queue chunk
  if (typeof guaranteeRareEvery === 'number' && guaranteeRareEvery > 0) {
    const expectedMinRares = Math.floor(total / guaranteeRareEvery);
    if (rares < expectedMinRares) rares = expectedMinRares;
    // Re-adjust commons to keep total consistent
    const over = commons + uncommons + rares - total;
    if (over > 0) {
      // Reduce commons first, then uncommons
      const reduceFromCommons = Math.min(over, commons);
      commons -= reduceFromCommons;
      const stillOver = over - reduceFromCommons;
      if (stillOver > 0) {
        const reduceFromUncommons = Math.min(stillOver, uncommons);
        uncommons -= reduceFromUncommons;
      }
    }
  } else {
    // Legacy behavior: ensure at least 1 rare in sufficiently large queues
    if (total >= 5 && rares === 0) rares = 1;
  }

  const slots: BoosterCardSlot[] = [
    ...Array(commons).fill('common'),
    ...Array(uncommons).fill('uncommon'),
    ...Array(rares).fill('rare'),
  ];

  // Shuffle
  for (let i = slots.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  return slots;
}

async function getPokemonPool(baseUrl: string): Promise<string[]> {
  const sourceUrl = process.env.POKEDEX_UPSTREAM_URL || 'https://pokeapi.co/api/v2/pokemon-species?limit=2000';
  const cachePath = process.env.POKEDEX_CACHE_PATH || `${process.cwd()}/.cache/pokedex-species.json`;
  try {
    const { names } = await getInProcessSpecies({ cachePath, ttlMs: DEFAULT_SPECIES_CACHE_TTL_MS, sourceUrl, inProcessTtlMs: 2 * 60 * 1000 });
    if (Array.isArray(names) && names.length > 0) return names;
  } catch {}
  return ['Pikachu','Charmander','Bulbasaur','Squirtle','Eevee','Gengar','Mewtwo'];
}

function chooseRandom<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }

/**
 * Thread-safe card generation with proper locking and idempotency
 */
export async function generateCardSafe(jobId: number, userId: string, baseUrl: string) {
  // First, check if this job has already been processed (idempotency check)
  const existingJob = await db.select()
    .from(boosterJobs)
    .where(eq(boosterJobs.id, jobId))
    .limit(1);
  
  if (!existingJob[0]) {
    throw new Error(`Job ${jobId} not found`);
  }
  
  if (existingJob[0].status === 'complete') {
    console.log(`[Processing] Job ${jobId} already complete, skipping`);
    return existingJob[0].result;
  }
  
  if (existingJob[0].status === 'processing') {
    // Another worker might be processing this job
    // Wait a moment and check again
    await new Promise(resolve => setTimeout(resolve, 2000));
    const recheckJob = await db.select()
      .from(boosterJobs)
      .where(eq(boosterJobs.id, jobId))
      .limit(1);
    
    if (recheckJob[0]?.status === 'complete') {
      console.log(`[Processing] Job ${jobId} completed by another worker`);
      return recheckJob[0].result;
    }
  }
  
  // Try to acquire lock by updating status to 'processing'
  // Only update if status is still 'pending' (atomic operation)
  const lockResult = await db.update(boosterJobs)
    .set({ status: 'processing', updatedAt: new Date() })
    .where(sql`${boosterJobs.id} = ${jobId} AND ${boosterJobs.status} = 'pending'`)
    .returning();
  
  if (lockResult.length === 0) {
    // Another worker grabbed this job
    console.log(`[Processing] Job ${jobId} claimed by another worker`);
    return null;
  }
  
  try {
    // Load drop configuration (if any) to influence rarity distribution
    const jobRow = existingJob[0];
    let dropQueueSize: number | undefined;
    let dropWeights: RarityWeights | undefined;
    let guaranteeRareEvery: number | undefined;
    if (jobRow.dropId != null) {
      try {
        const dropRes = await db
          .select()
          .from(boosterDrops)
          .where(eq(boosterDrops.id, jobRow.dropId))
          .limit(1);
        const drop = dropRes[0];
        const metadata = (drop as any)?.metadata as any | undefined;
        if (metadata && typeof metadata === 'object') {
          if (typeof metadata.boosterQueueSize === 'number') dropQueueSize = metadata.boosterQueueSize;
          if (metadata.rarityWeights && typeof metadata.rarityWeights === 'object') {
            dropWeights = {
              common: typeof metadata.rarityWeights.common === 'number' ? metadata.rarityWeights.common : undefined,
              uncommon: typeof metadata.rarityWeights.uncommon === 'number' ? metadata.rarityWeights.uncommon : undefined,
              rare: typeof metadata.rarityWeights.rare === 'number' ? metadata.rarityWeights.rare : undefined,
            };
          }
          if (typeof metadata.guaranteeRareEvery === 'number') guaranteeRareEvery = metadata.guaranteeRareEvery;
        }
      } catch {
        // Ignore drop metadata errors; fall back to defaults
      }
    }

    const queueSize = Math.max(1, dropQueueSize ?? 10);
    const initialQueue = buildDistribution(queueSize, dropWeights, guaranteeRareEvery);

    // Use a single database query with atomic update for user state
    // This prevents race conditions when multiple jobs for the same user run simultaneously
    const userStateResult = await db.execute(sql`
      WITH current_state AS (
        SELECT * FROM booster_user_state 
        WHERE user_id = ${userId}
        FOR UPDATE
      ),
      updated_state AS (
        INSERT INTO booster_user_state (user_id, rarity_queue, queue_index, created_at, updated_at)
        VALUES (
          ${userId},
          ${JSON.stringify(initialQueue)}::json,
          0,
          CURRENT_TIMESTAMP,
          CURRENT_TIMESTAMP
        )
        ON CONFLICT (user_id) DO UPDATE SET
          rarity_queue = CASE 
            WHEN booster_user_state.queue_index >= jsonb_array_length(booster_user_state.rarity_queue::jsonb) - 1
            THEN ${JSON.stringify(initialQueue)}::json
            ELSE booster_user_state.rarity_queue
          END,
          queue_index = CASE
            WHEN booster_user_state.queue_index >= jsonb_array_length(booster_user_state.rarity_queue::jsonb) - 1
            THEN 0
            ELSE booster_user_state.queue_index
          END,
          updated_at = CURRENT_TIMESTAMP
        RETURNING *
      )
      SELECT * FROM updated_state;
    `);
    
    const state = userStateResult.rows[0];
    const rarityQueue = state.rarity_queue as string[];
    const currentIndex = state.queue_index as number;
    const slot = (rarityQueue[currentIndex] as BoosterCardSlot) || 'common';
    
    // Now atomically increment the queue index
    await db.execute(sql`
      UPDATE booster_user_state 
      SET queue_index = queue_index + 1,
          updated_at = CURRENT_TIMESTAMP
      WHERE user_id = ${userId}
    `);
    
    // Generate the card data
    const pool = await getPokemonPool(baseUrl);
    const pokemonName = chooseRandom(pool);
    
    let cardJson = await generateSimpleCardData(pokemonName);
    
    // If this job is tied to a drop with a packSlug, use it to theme prompts
    let packSlug: string | undefined;
    try {
      if (existingJob[0].dropId != null) {
        const dr = await db.select().from(boosterDrops).where(eq(boosterDrops.id, existingJob[0].dropId)).limit(1);
        packSlug = (dr[0] as any)?.packSlug || undefined;
      }
    } catch {}

    const prompt = buildImagePrompt(cardJson.name, cardJson.typeId, slot, { packSlug });
    
    let generatedImages: string[] = [];
    let generatedThumbs: string[] = [];
    let imageUrl: string | null = null;
    try {
      const img = await generateAndStoreImages(prompt, 1, undefined, true);
      generatedImages = img.images;
      generatedThumbs = img.thumbs;
      imageUrl = generatedImages[0] || null;
    } catch {
      // keep placeholders
    }
    
    // Prepare card editor state
    const cardEditorState = {
      name: cardJson.name,
      subname: '',
      backgroundImg: imageUrl ? { src: imageUrl } : undefined,
      imgLayer1: undefined,
      imgLayer2: undefined,
      customSetIconSrc: undefined,
      prevolveImgSrc: undefined,
      customTypeImgSrc: undefined,
      typeImgAmount: 1,
      cardNumber: '001',
      totalInSet: '150',
      hitpoints: cardJson.hitpoints?.toString() || '70',
      illustrator: cardJson.illustrator || 'PlayMore TCG',
      weaknessAmount: 2,
      resistanceAmount: 30,
      retreatCost: cardJson.retreatCost || 1,
      prevolveName: undefined,
      dexStats: cardJson.dexStats || '',
      dexEntry: cardJson.dexEntry || '',
      description: cardJson.description || 'Opened from Booster (single draw)',
      hasAbility: !!cardJson.ability,
      ability: cardJson.ability || { name: '', description: '' },
      move1: cardJson.move1 || { name: 'Tackle', description: 'A basic physical attack.', damageAmount: '20', damageModifier: undefined, energyCost: [{ typeId: 11, amount: 1 }] },
      hasMove2: !!cardJson.move2,
      move2: cardJson.move2 || { name: 'Quick Attack', description: 'A swift attack that may strike first.', damageAmount: '30', damageModifier: undefined, energyCost: [{ typeId: 11, amount: 2 }] },
      baseSetId: 1,
      supertypeId: 1,
      typeId: 11,
      subtypeId: 1,
      rarityId: 5,
      variationId: 1,
      weaknessTypeId: cardJson.weaknessTypeId || 3,
      resistanceTypeId: cardJson.resistanceTypeId || undefined,
      setIconId: 1,
      rotationIconId: 1,
      rarityIconId: 1,
      typeImgId: 11,
    };
    
    // Map numeric typeId to human-readable type string for DB summary views
    const TYPE_DISPLAY: Record<number, string> = {
      1: 'Grass',
      2: 'Fire',
      3: 'Water',
      4: 'Lightning',
      5: 'Psychic',
      6: 'Fighting',
      7: 'Dark',
      8: 'Metal',
      9: 'Dragon',
      10: 'Fairy',
      11: 'Colorless',
    };
    const typeString = TYPE_DISPLAY[cardJson.typeId as number] || 'Colorless';

    // Insert the card
    const [created] = await db.insert(cards).values({
      name: cardJson.name,
      type: typeString,
      supertype: 'Pokémon',
      rarity: 'Character Rare',
      hitpoints: cardJson.hitpoints,
      illustrator: cardJson.illustrator || 'PlayMore TCG',
      dexEntry: cardJson.dexEntry,
      description: cardJson.description || 'Opened from Booster (single draw)',
      dexStats: cardJson.dexStats || null,
      moves: { move1: cardJson.move1 || null, move2: (cardJson.hasMove2 && cardJson.move2) ? cardJson.move2 : null },
      ability: cardJson.hasAbility && cardJson.ability ? cardJson.ability : null,
      retreatCost: typeof cardJson.retreatCost === 'number' ? cardJson.retreatCost : null,
      weakness: cardJson.weaknessTypeId != null ? { typeId: cardJson.weaknessTypeId } : null,
      resistance: cardJson.resistanceTypeId != null ? { typeId: cardJson.resistanceTypeId } : null,
      imageData: generatedImages.length ? { generated: generatedImages, thumbs: generatedThumbs } : null,
      cardEditorState: cardEditorState,
      isPublic: false,
      userId: userId,
    }).returning();
    
    const result = {
      rarity: slot,
      pokemonName,
      card: cardJson,
      image: imageUrl,
      images: generatedImages,
      createdCardId: created.id,
    };
    
    // Mark job as complete
    await db.update(boosterJobs)
      .set({ status: 'complete', result, updatedAt: new Date() })
      .where(eq(boosterJobs.id, jobId));
    
    return result;
    
  } catch (error) {
    // Mark job as failed
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    await db.update(boosterJobs)
      .set({ status: 'failed', error: errorMessage, updatedAt: new Date() })
      .where(eq(boosterJobs.id, jobId));
    throw error;
  }
}
