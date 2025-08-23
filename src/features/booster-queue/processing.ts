import { db } from '../../db';
import { boosterUserState, cards } from '../../db/schema';
import { boosterJobs } from '../../db/schema/booster-jobs';
import { eq } from 'drizzle-orm';
import { generateSimpleCardData } from '../generation/card-service';
import { generateAndStoreImages } from '../generation/image-service';
import { generateImagePrompt as buildImagePrompt } from '../prompts/image-prompts';
import {
  UniquePokemonResult,
  getRandomUniquePokemonWithOriginal,
} from '../../utils/pokemon-pool';
import { robustAsync } from '../../utils/async-utils';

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

// Note: getPokemonPool and chooseRandom functions removed - now using getRandomUniquePokemonName directly

export async function generateCard(
  jobId: number,
  userId: string,
  baseUrl: string,
) {
  await db
    .update(boosterJobs)
    .set({ status: 'processing', updatedAt: new Date() })
    .where(eq(boosterJobs.id, jobId));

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

  // Orchestrated parallel processing with timeouts and fallbacks
  console.log(`[generateCard] Starting parallel processing for job ${jobId}`);

  const parallelTasks: [
    () => Promise<UniquePokemonResult>,
    () => Promise<string>,
  ] = [
    // Task 1: Get Pokemon name with original reference (30s timeout)
    async () => {
      return await robustAsync(
        () => getRandomUniquePokemonWithOriginal(baseUrl),
        {
          timeoutMs: 30000,
          maxRetries: 2,
          fallback: async () => {
            console.warn(
              `[generateCard] Using fallback Pokemon name for job ${jobId}`,
            );
            return {
              uniqueName: `GeneratedMon${Date.now()}`,
              originalName: 'Pikachu',
            };
          },
          onTimeout: () =>
            console.warn(
              `[generateCard] Pokemon name generation timed out for job ${jobId}`,
            ),
        },
      );
    },
    // Task 2: Pre-generate image prompt (this doesn't depend on Pokemon name yet)
    async () => {
      // We'll generate a generic prompt first, then customize it later
      const result = buildImagePrompt('placeholder', 11, slot, {
        packSlug: undefined,
      });
      return result.prompt; // Return just the prompt string for this placeholder
    },
  ];

  // Execute tasks in parallel but handle them separately since they have different return types
  const pokemonNamePromise = parallelTasks[0]();
  const genericPromptPromise = parallelTasks[1]();

  const [pokemonNameResult] = await Promise.allSettled([
    pokemonNamePromise,
    genericPromptPromise,
  ]);

  const pokemonResult =
    pokemonNameResult.status === 'fulfilled'
      ? pokemonNameResult.value!
      : { uniqueName: `FallbackMon${Date.now()}`, originalName: 'Pikachu' };

  const pokemonName = pokemonResult.uniqueName;
  const originalName = pokemonResult.originalName;

  console.log(
    `[generateCard] Pokemon name resolved: ${pokemonName} (inspired by ${originalName}) for job ${jobId}`,
  );

  // Generate card data with robust timeout, using original Pokemon as reference
  const cardJson = await robustAsync(
    async () => {
      // Try multiple times to get non-template data
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          console.log(
            `[generateCard] Attempt ${attempt} to generate card data for ${originalName} -> ${pokemonName}`,
          );
          // Generate card data based on the original Pokemon, then update the name
          const baseCardData = await generateSimpleCardData(originalName);
          // Replace the name with our unique name
          baseCardData.name = pokemonName;
          return baseCardData;
        } catch (error) {
          console.warn(
            `[generateCard] Attempt ${attempt} failed for ${originalName}:`,
            error,
          );
          if (attempt === 3) throw error;
          // Wait a bit before retrying
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      }
      throw new Error('All attempts failed');
    },
    {
      timeoutMs: 60000, // Increased timeout for multiple attempts
      maxRetries: 1,
      fallback: async () => {
        console.warn(
          `[generateCard] Using improved fallback card data for job ${jobId}`,
        );
        // Create more varied fallback data based on the original Pokemon
        const typeIds = [1, 2, 3, 5, 6, 7, 8, 9, 10, 11]; // Exclude Lightning (4) to avoid template match
        const randomTypeId =
          typeIds[Math.floor(Math.random() * typeIds.length)];
        const randomCardNumber = String(Math.floor(Math.random() * 900) + 100); // 100-999
        const randomTotalInSet = String(Math.floor(Math.random() * 50) + 151); // 151-200

        return {
          name: pokemonName,
          subname: null,
          hitpoints: Math.floor(Math.random() * 61) + 60, // 60-120
          supertypeId: 1,
          typeId: randomTypeId,
          subtypeId: 1,
          variationId: null,
          rarityId: 8,
          weaknessTypeId:
            randomTypeId === 1
              ? 2
              : randomTypeId === 2
              ? 3
              : randomTypeId === 3
              ? 4
              : 1,
          resistanceTypeId: null,
          retreatCost: Math.floor(Math.random() * 3) + 1, // 1-3
          illustrator: 'PlayMore TCG',
          cardNumber: randomCardNumber,
          totalInSet: randomTotalInSet,
          dexStats: `Height: ${Math.floor(Math.random() * 8) + 1}'${String(
            Math.floor(Math.random() * 12),
          ).padStart(2, '0')}" Weight: ${(Math.random() * 200 + 10).toFixed(
            1,
          )} lbs`,
          dexEntry: `${pokemonName} is a mysterious Pokemon with unique abilities that set it apart from others.`,
          description: 'A unique Pokemon created by AI.',
          hasAbility: false,
          ability: null,
          move1: {
            name: 'Energy Strike',
            description: 'A powerful attack using gathered energy.',
            damageAmount: Math.floor(Math.random() * 31) + 20, // 20-50
            damageModifier: null,
            energyCost: [{ amount: 2, typeId: randomTypeId }],
          },
          hasMove2: true,
          move2: {
            name: 'Power Blast',
            description: 'An intense blast of concentrated power.',
            damageAmount: Math.floor(Math.random() * 41) + 60, // 60-100
            damageModifier: null,
            energyCost: [
              { amount: 3, typeId: randomTypeId },
              { amount: 1, typeId: 11 },
            ],
          },
        };
      },
      onTimeout: () =>
        console.warn(
          `[generateCard] Card data generation timed out for job ${jobId}`,
        ),
    },
  );

  console.log(`[generateCard] Card data generated for job ${jobId}`);

  // Generate proper image prompt using original Pokemon name for visual accuracy
  console.log(`[generateCard] Building image prompt for job ${jobId}: originalName=${originalName}, typeId=${cardJson.typeId}, slot=${slot}`);
  
  let promptResult;
  try {
    promptResult = buildImagePrompt(originalName, cardJson.typeId, slot, {
      packSlug: undefined,
    });
    console.log(`[generateCard] Image prompt generated successfully for job ${jobId}`);
  } catch (error) {
    console.error(`[generateCard] Image prompt generation failed for job ${jobId}:`, error);
    // Fallback prompt generation with safer defaults
    promptResult = buildImagePrompt('Pikachu', 11, 'common', {
      packSlug: undefined,
    });
    console.log(`[generateCard] Using fallback image prompt for job ${jobId}`);
  }

  // Generate and upload images with timeout and fallback
  let generatedImages: string[] = [];
  let generatedThumbs: string[] = [];
  let imageUrl: string | null = null;

  try {
    const imageResult = await robustAsync(
      () =>
        generateAndStoreImages(
          promptResult.prompt,
          promptResult.negativePrompt,
          1,
          undefined,
          true,
        ),
      {
        timeoutMs: 60000, // Longer timeout for image generation
        maxRetries: 1,
        fallback: async () => {
          console.warn(
            `[generateCard] Image generation failed, continuing without image for job ${jobId}`,
          );
          return { images: [], thumbs: [], stored: false, model: 'fallback' };
        },
        onTimeout: () =>
          console.warn(
            `[generateCard] Image generation timed out for job ${jobId}`,
          ),
      },
    );

    generatedImages = imageResult.images;
    generatedThumbs = imageResult.thumbs;
    imageUrl = generatedImages[0] || null;

    console.log(
      `[generateCard] Image generation completed for job ${jobId}, got ${generatedImages.length} images`,
    );
  } catch (error) {
    console.error(
      `[generateCard] Image generation failed for job ${jobId}:`,
      error,
    );
    // Continue without image
  }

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
    cardNumber: cardJson.cardNumber || '001',
    totalInSet: cardJson.totalInSet || '150',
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
    move1: cardJson.move1 || {
      name: 'Tackle',
      description: 'A basic physical attack.',
      damageAmount: '20',
      damageModifier: undefined,
      energyCost: [{ typeId: cardJson.typeId || 11, amount: 1 }],
    },
    hasMove2: !!cardJson.move2,
    move2: cardJson.move2 || {
      name: 'Quick Attack',
      description: 'A swift attack that may strike first.',
      damageAmount: '30',
      damageModifier: undefined,
      energyCost: [{ typeId: cardJson.typeId || 11, amount: 2 }],
    },
    baseSetId: 1,
    supertypeId: cardJson.supertypeId || 1,
    typeId: cardJson.typeId || 11,
    subtypeId: cardJson.subtypeId || 1,
    rarityId: cardJson.rarityId || 8, // Character Rare
    variationId: cardJson.variationId || 1,
    weaknessTypeId: cardJson.weaknessTypeId || 3,
    resistanceTypeId: cardJson.resistanceTypeId || undefined,
    setIconId: 1,
    rotationIconId: 1,
    rarityIconId: cardJson.rarityId || 8, // Character Rare
    typeImgId: cardJson.typeId || 11,
  };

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

  const [created] = await db
    .insert(cards)
    .values({
      name: cardJson.name,
      type: typeString,
      supertype: 'Pokémon',
      rarity: 'Character Rare',
      hitpoints: cardJson.hitpoints,
      illustrator: cardJson.illustrator || 'PlayMore TCG',
      dexEntry: cardJson.dexEntry,
      description: cardJson.description || 'Opened from Booster (single draw)',
      dexStats: cardJson.dexStats || null,
      moves: {
        move1: cardJson.move1 || null,
        move2: cardJson.hasMove2 && cardJson.move2 ? cardJson.move2 : null,
      },
      ability:
        cardJson.hasAbility && cardJson.ability ? cardJson.ability : null,
      retreatCost:
        typeof cardJson.retreatCost === 'number' ? cardJson.retreatCost : null,
      weakness:
        cardJson.weaknessTypeId != null
          ? { typeId: cardJson.weaknessTypeId }
          : null,
      resistance:
        cardJson.resistanceTypeId != null
          ? { typeId: cardJson.resistanceTypeId }
          : null,
      imageData: generatedImages.length
        ? { generated: generatedImages, thumbs: generatedThumbs }
        : null,
      cardEditorState: cardEditorState,
      isPublic: true,
      userId: userId,
    })
    .returning();

  await db
    .update(boosterUserState)
    .set({ queueIndex: nextIndex, updatedAt: new Date() })
    .where(eq(boosterUserState.userId, userId));

  return {
    rarity: slot,
    pokemonName,
    card: cardJson,
    image: imageUrl,
    images: generatedImages,
    createdCardId: created.id,
    cardEditorState: cardEditorState,
  };
}
