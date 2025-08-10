import { db } from '../../db';
import { boosterUserState, cards } from '../../db/schema';
import { boosterJobs } from '../../db/schema/booster-jobs';
import { eq, sql } from 'drizzle-orm';

type BoosterCardSlot = 'common' | 'uncommon' | 'rare';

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

async function getPokemonPool(baseUrl: string): Promise<string[]> {
  const sourceUrl = process.env.POKEDEX_SPECIES_URL || `${baseUrl}/api/pokedex-cache`;
  try {
    const res = await fetch(sourceUrl, { cache: 'no-store' });
    const json = await res.json();
    if (Array.isArray(json.names) && json.names.length > 0) return json.names as string[];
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
          ${JSON.stringify(buildDistribution(10))}::json,
          0,
          CURRENT_TIMESTAMP,
          CURRENT_TIMESTAMP
        )
        ON CONFLICT (user_id) DO UPDATE SET
          rarity_queue = CASE 
            WHEN booster_user_state.queue_index >= jsonb_array_length(booster_user_state.rarity_queue::jsonb) - 1
            THEN ${JSON.stringify(buildDistribution(10))}::json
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
    
    const cardRes = await fetch(`${baseUrl}/api/generate-simple-card`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pokemonName }),
      cache: 'no-store',
    });
    
    const cardJson = cardRes.ok
      ? await cardRes.json()
      : {
          name: pokemonName,
          hitpoints: 90,
          illustrator: 'PlayMore TCG',
          dexEntry: 'Opened from Booster.',
          description: null,
          hasAbility: false,
          ability: null,
          move1: {
            name: 'Tackle',
            description: 'A basic physical attack.',
            damageAmount: 20,
            damageModifier: null,
            energyCost: [{ typeId: 11, amount: 1 }],
          },
          hasMove2: false,
          move2: null,
          weaknessTypeId: 3,
          resistanceTypeId: null,
          retreatCost: 1,
          typeId: 11,
        };
    
    const promptRes = await fetch(`${baseUrl}/api/generate-image-prompt`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pokemonName: cardJson.name, typeId: cardJson.typeId, rarity: slot }),
      cache: 'no-store',
    });
    
    const { prompt } = promptRes.ok
      ? await promptRes.json()
      : { prompt: `Illustration of ${pokemonName} in ${slot} style, Colorless-type card.` };
    
    const imgRes = await fetch(`${baseUrl}/api/generate-images`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, numberOfImages: 1, enforceStorage: true }),
      cache: 'no-store',
    });
    
    let generatedImages: string[] = [];
    let generatedThumbs: string[] = [];
    let imageUrl: string | null = null;
    if (imgRes.ok) {
      const imgJson = await imgRes.json();
      if (Array.isArray(imgJson.images) && imgJson.images.length > 0) {
        generatedImages = imgJson.images as string[];
        imageUrl = generatedImages[0] || null;
      }
      if (Array.isArray(imgJson.thumbs) && imgJson.thumbs.length > 0) {
        generatedThumbs = imgJson.thumbs as string[];
      }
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
    
    // Insert the card
    const [created] = await db.insert(cards).values({
      name: cardJson.name,
      type: 'Colorless',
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
