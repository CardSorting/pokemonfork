import { db } from '../../db';
import { boosterUserState, cards } from '../../db/schema';
import { boosterJobs } from '../../db/schema/booster-jobs';
import { eq } from 'drizzle-orm';
import { poolService } from './pool-service';
import { generateCard as originalGenerateCard } from '../booster-queue/processing';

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

export async function generateCardEnhanced(
  jobId: number,
  userId: string,
  baseUrl: string,
  packSlug?: string,
): Promise<any> {
  console.log(
    `[EnhancedGen] Starting job ${jobId} for user ${userId} (pack: ${
      packSlug || 'default'
    })`,
  );

  await db
    .update(boosterJobs)
    .set({ status: 'processing', updatedAt: new Date() })
    .where(eq(boosterJobs.id, jobId));

  // Get user's rarity queue state
  const existing = await db
    .select()
    .from(boosterUserState)
    .where(eq(boosterUserState.userId, userId))
    .limit(1);

  let state = existing[0];
  let rarityQueue = (state?.rarityQueue || null) as string[] | null;
  let queueIndex =
    typeof state?.queueIndex === 'number' ? state!.queueIndex : 0;

  if (!rarityQueue || queueIndex >= rarityQueue.length) {
    rarityQueue = buildDistribution(10);
    queueIndex = 0;
    if (!state) {
      const [created] = await db
        .insert(boosterUserState)
        .values({ userId, rarityQueue, queueIndex })
        .returning();
      state = created as any;
    } else {
      await db
        .update(boosterUserState)
        .set({ rarityQueue, queueIndex, updatedAt: new Date() })
        .where(eq(boosterUserState.id, state.id));
    }
  }

  const slot = (rarityQueue[queueIndex] as BoosterCardSlot) || 'common';
  const nextIndex = queueIndex + 1;
  const targetPack = packSlug || 'eldersigil'; // Default pack

  console.log(
    `[EnhancedGen] Job ${jobId}: Looking for ${slot} card from pack ${targetPack}`,
  );

  try {
    // Try to draw from pre-generated pool first
    const pregeneratedCardId = await poolService.drawCard(
      targetPack,
      slot,
      userId,
    );

    if (pregeneratedCardId) {
      console.log(
        `[EnhancedGen] Job ${jobId}: Using pre-generated card ${pregeneratedCardId}`,
      );

      // Get the pre-generated card
      const [card] = await db
        .select()
        .from(cards)
        .where(eq(cards.id, pregeneratedCardId))
        .limit(1);

      if (!card) {
        console.warn(
          `[EnhancedGen] Job ${jobId}: Pre-generated card ${pregeneratedCardId} not found, falling back to generation`,
        );
        return await fallbackToGeneration(
          jobId,
          userId,
          baseUrl,
          nextIndex,
          slot,
        );
      }

      // Update booster user state
      await db
        .update(boosterUserState)
        .set({ queueIndex: nextIndex, updatedAt: new Date() })
        .where(eq(boosterUserState.userId, userId));

      console.log(
        `[EnhancedGen] Job ${jobId}: Successfully used pre-generated card ${card.name}`,
      );

      // Return result in expected format
      return {
        rarity: slot,
        pokemonName: card.name,
        card: {
          name: card.name,
          hitpoints: card.hitpoints,
          typeId: getTypeIdFromString(card.type),
          // Add other necessary fields from the card
        },
        image: card.imageData ? (card.imageData as any).generated?.[0] : null,
        images: card.imageData ? (card.imageData as any).generated || [] : [],
        createdCardId: card.id,
        cardEditorState: card.cardEditorState || {},
      };
    } else {
      console.log(
        `[EnhancedGen] Job ${jobId}: No pre-generated ${slot} cards available for ${targetPack}, falling back to generation`,
      );
      return await fallbackToGeneration(
        jobId,
        userId,
        baseUrl,
        nextIndex,
        slot,
      );
    }
  } catch (error) {
    console.error(
      `[EnhancedGen] Job ${jobId}: Error using pre-generated cards:`,
      error,
    );
    return await fallbackToGeneration(jobId, userId, baseUrl, nextIndex, slot);
  }
}

async function fallbackToGeneration(
  jobId: number,
  userId: string,
  baseUrl: string,
  _nextIndex: number,
  _slot: BoosterCardSlot,
): Promise<any> {
  console.log(
    `[EnhancedGen] Job ${jobId}: Falling back to original generation`,
  );

  try {
    // Reset job status since originalGenerateCard will set it to processing again
    await db
      .update(boosterJobs)
      .set({ status: 'pending', updatedAt: new Date() })
      .where(eq(boosterJobs.id, jobId));

    // Use original generation logic
    return await originalGenerateCard(jobId, userId, baseUrl);
  } catch (error) {
    console.error(
      `[EnhancedGen] Job ${jobId}: Original generation also failed:`,
      error,
    );
    throw error;
  }
}

function getTypeIdFromString(typeString: string): number {
  const TYPE_MAP: Record<string, number> = {
    Grass: 1,
    Fire: 2,
    Water: 3,
    Lightning: 4,
    Psychic: 5,
    Fighting: 6,
    Dark: 7,
    Metal: 8,
    Dragon: 9,
    Fairy: 10,
    Colorless: 11,
  };
  return TYPE_MAP[typeString] || 11;
}
