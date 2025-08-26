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

interface GenerateCardResult {
  rarity: BoosterCardSlot;
  pokemonName: string;
  card: any;
  image: string | null;
  images: string[];
  createdCardId: number | null;
  cardEditorState: any;
}

function buildDistribution(total: number): BoosterCardSlot[] {
  // Updated for 5-card packs
  const DEFAULT = { common: 3, uncommon: 1, rare: 1 };
  const defaultTotal = DEFAULT.common + DEFAULT.uncommon + DEFAULT.rare;
  if (total <= 0) return [];
  if (total === defaultTotal || total === 5) {
    return [
      ...Array(DEFAULT.common).fill('common' as const),
      ...Array(DEFAULT.uncommon).fill('uncommon' as const),
      ...Array(DEFAULT.rare).fill('rare' as const),
    ];
  }
  // Fallback for other totals (should not be used with 5-card packs)
  const commons = Math.max(0, Math.floor(total * 0.6));
  const uncommons = Math.max(0, Math.floor(total * 0.2));
  let rares = Math.max(0, total - commons - uncommons);
  if (total >= 3 && rares === 0) rares = 1;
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

export async function generateCard(
  jobId: number,
  userId: string,
  baseUrl: string,
): Promise<GenerateCardResult> {
  console.log(`[generateCard] Starting job ${jobId} for user ${userId}`);

  try {
    // Update job status to processing
    await db
      .update(boosterJobs)
      .set({ status: 'processing', updatedAt: new Date() })
      .where(eq(boosterJobs.id, jobId));

    // Get or create user's booster state
    const existing = await db
      .select()
      .from(boosterUserState)
      .where(eq(boosterUserState.userId, userId))
      .limit(1);
    
    let state = existing[0];
    let rarityQueue = (state?.rarityQueue || null) as string[] | null;
    let queueIndex = typeof state?.queueIndex === 'number' ? state!.queueIndex : 0;
    
    if (!rarityQueue || queueIndex >= rarityQueue.length) {
      rarityQueue = buildDistribution(5);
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

    console.log(`[generateCard] Job ${jobId}: Processing ${slot} card (queue position ${queueIndex + 1}/${rarityQueue.length})`);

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
    console.log(
      `[generateCard] Building image prompt for job ${jobId}: originalName=${originalName}, typeId=${cardJson.typeId}, slot=${slot}`,
    );

    let promptResult;
    try {
      promptResult = buildImagePrompt(originalName, cardJson.typeId, slot, {
        packSlug: undefined,
      });
      console.log(
        `[generateCard] Image prompt generated successfully for job ${jobId}`,
      );
    } catch (error) {
      console.error(
        `[generateCard] Image prompt generation failed for job ${jobId}:`,
        error,
      );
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

    // Create card editor state with comprehensive validation
    let cardEditorState: any;
    try {
      console.log(`[generateCard] Creating card editor state for job ${jobId}`);

      // Validate cardJson structure
      if (!cardJson || typeof cardJson !== 'object') {
        throw new Error('Invalid cardJson structure');
      }

      // Sanitize and validate required fields
      const safeName =
        typeof cardJson.name === 'string' && cardJson.name.trim()
          ? cardJson.name.trim()
          : 'Unknown Pokemon';
      const safeCardNumber =
        typeof cardJson.cardNumber === 'string' && cardJson.cardNumber.trim()
          ? cardJson.cardNumber.trim()
          : String(Math.floor(Math.random() * 900) + 100);
      const safeTotalInSet =
        typeof cardJson.totalInSet === 'string' && cardJson.totalInSet.trim()
          ? cardJson.totalInSet.trim()
          : String(Math.floor(Math.random() * 50) + 151);
      const safeHitpoints =
        typeof cardJson.hitpoints === 'number' && cardJson.hitpoints > 0
          ? cardJson.hitpoints
          : 70;
      const safeIllustrator =
        typeof cardJson.illustrator === 'string' && cardJson.illustrator.trim()
          ? cardJson.illustrator.trim()
          : 'PlayMore TCG';
      const safeRetreatCost =
        typeof cardJson.retreatCost === 'number' && cardJson.retreatCost >= 0
          ? cardJson.retreatCost
          : 1;
      const safeTypeId =
        typeof cardJson.typeId === 'number' &&
        cardJson.typeId >= 1 &&
        cardJson.typeId <= 11
          ? cardJson.typeId
          : 11;

      // Validate image URL
      const safeImageUrl =
        typeof imageUrl === 'string' && imageUrl.trim() ? imageUrl.trim() : null;

      cardEditorState = {
        name: safeName,
        subname: '',
        backgroundImg: safeImageUrl ? { src: safeImageUrl } : undefined,
        imgLayer1: undefined,
        imgLayer2: undefined,
        customSetIconSrc: undefined,
        prevolveImgSrc: undefined,
        customTypeImgSrc: undefined,
        typeImgAmount: 1,
        cardNumber: safeCardNumber,
        totalInSet: safeTotalInSet,
        hitpoints: safeHitpoints.toString(),
        illustrator: safeIllustrator,
        weaknessAmount: 2,
        resistanceAmount: 30,
        retreatCost: safeRetreatCost,
        prevolveName: undefined,
        dexStats:
          typeof cardJson.dexStats === 'string' ? cardJson.dexStats.trim() : '',
        dexEntry:
          typeof cardJson.dexEntry === 'string' ? cardJson.dexEntry.trim() : '',
        description:
          typeof cardJson.description === 'string' && cardJson.description.trim()
            ? cardJson.description.trim()
            : 'Opened from Booster (single draw)',
        hasAbility: !!cardJson.ability,
        ability:
          cardJson.ability && typeof cardJson.ability === 'object'
            ? cardJson.ability
            : { name: '', description: '' },
        move1:
          cardJson.move1 && typeof cardJson.move1 === 'object'
            ? cardJson.move1
            : {
                name: 'Tackle',
                description: 'A basic physical attack.',
                damageAmount: '20',
                damageModifier: undefined,
                energyCost: [{ typeId: safeTypeId, amount: 1 }],
              },
        hasMove2: !!cardJson.move2,
        move2:
          cardJson.move2 && typeof cardJson.move2 === 'object'
            ? cardJson.move2
            : {
                name: 'Quick Attack',
                description: 'A swift attack that may strike first.',
                damageAmount: '30',
                damageModifier: undefined,
                energyCost: [{ typeId: safeTypeId, amount: 2 }],
              },
        baseSetId: 1,
        supertypeId:
          typeof cardJson.supertypeId === 'number' ? cardJson.supertypeId : 1,
        typeId: safeTypeId,
        subtypeId:
          typeof cardJson.subtypeId === 'number' ? cardJson.subtypeId : 1,
        rarityId: typeof cardJson.rarityId === 'number' ? cardJson.rarityId : 8, // Character Rare
        variationId:
          typeof cardJson.variationId === 'number' ? cardJson.variationId : 1,
        weaknessTypeId:
          typeof cardJson.weaknessTypeId === 'number'
            ? cardJson.weaknessTypeId
            : 3,
        resistanceTypeId:
          typeof cardJson.resistanceTypeId === 'number'
            ? cardJson.resistanceTypeId
            : undefined,
        setIconId: 1,
        rotationIconId: 1,
        rarityIconId:
          typeof cardJson.rarityId === 'number' ? cardJson.rarityId : 8, // Character Rare
        typeImgId: safeTypeId,
      };
    } catch (error) {
      console.error(
        `[generateCard] Error creating card editor state for job ${jobId}:`,
        error,
      );
      // Use emergency fallback state
      cardEditorState = {
        name: pokemonName || 'Unknown Pokemon',
        subname: '',
        backgroundImg: undefined,
        typeImgAmount: 1,
        cardNumber: String(Math.floor(Math.random() * 900) + 100),
        totalInSet: '150',
        hitpoints: '70',
        illustrator: 'PlayMore TCG',
        weaknessAmount: 2,
        resistanceAmount: 30,
        retreatCost: 1,
        dexStats: '',
        dexEntry: '',
        description: 'Opened from Booster (single draw)',
        hasAbility: false,
        ability: { name: '', description: '' },
        move1: {
          name: 'Tackle',
          description: 'A basic physical attack.',
          damageAmount: '20',
          damageModifier: undefined,
          energyCost: [{ typeId: 11, amount: 1 }],
        },
        hasMove2: true,
        move2: {
          name: 'Quick Attack',
          description: 'A swift attack that may strike first.',
          damageAmount: '30',
          damageModifier: undefined,
          energyCost: [{ typeId: 11, amount: 2 }],
        },
        baseSetId: 1,
        supertypeId: 1,
        typeId: 11,
        subtypeId: 1,
        rarityId: 8,
        variationId: 1,
        weaknessTypeId: 3,
        setIconId: 1,
        rotationIconId: 1,
        rarityIconId: 8,
        typeImgId: 11,
      };
    }

    // Prepare database insertion with comprehensive validation
    console.log(`[generateCard] Preparing database insertion for job ${jobId}`);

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

    // Safe type resolution
    const safeCardTypeId =
      typeof cardJson.typeId === 'number' &&
      cardJson.typeId >= 1 &&
      cardJson.typeId <= 11
        ? cardJson.typeId
        : 11;
    const typeString = TYPE_DISPLAY[safeCardTypeId] || 'Colorless';

    // Validate and sanitize all database values
    const dbValues = {
      name:
        typeof cardJson.name === 'string' && cardJson.name.trim()
          ? cardJson.name.trim()
          : pokemonName || 'Unknown Pokemon',
      type: typeString,
      supertype: 'Pokémon',
      rarity: 'Character Rare',
      hitpoints:
        typeof cardJson.hitpoints === 'number' && cardJson.hitpoints > 0
          ? cardJson.hitpoints
          : 70,
      illustrator:
        typeof cardJson.illustrator === 'string' && cardJson.illustrator.trim()
          ? cardJson.illustrator.trim()
          : 'PlayMore TCG',
      dexEntry:
        typeof cardJson.dexEntry === 'string'
          ? cardJson.dexEntry.trim() || null
          : null,
      description:
        typeof cardJson.description === 'string' && cardJson.description.trim()
          ? cardJson.description.trim()
          : 'Opened from Booster (single draw)',
      dexStats:
        typeof cardJson.dexStats === 'string' && cardJson.dexStats.trim()
          ? cardJson.dexStats.trim()
          : null,
      moves: {
        move1:
          cardJson.move1 && typeof cardJson.move1 === 'object'
            ? cardJson.move1
            : null,
        move2:
          cardJson.hasMove2 &&
          cardJson.move2 &&
          typeof cardJson.move2 === 'object'
            ? cardJson.move2
            : null,
      },
      ability:
        cardJson.hasAbility &&
        cardJson.ability &&
        typeof cardJson.ability === 'object'
          ? cardJson.ability
          : null,
      retreatCost:
        typeof cardJson.retreatCost === 'number' && cardJson.retreatCost >= 0
          ? cardJson.retreatCost
          : null,
      weakness:
        typeof cardJson.weaknessTypeId === 'number' && cardJson.weaknessTypeId > 0
          ? { typeId: cardJson.weaknessTypeId }
          : null,
      resistance:
        typeof cardJson.resistanceTypeId === 'number' &&
        cardJson.resistanceTypeId > 0
          ? { typeId: cardJson.resistanceTypeId }
          : null,
      imageData:
        Array.isArray(generatedImages) && generatedImages.length > 0
          ? {
              generated: generatedImages.filter(Boolean),
              thumbs: generatedThumbs.filter(Boolean),
            }
          : null,
      cardEditorState: cardEditorState,
      isPublic: true,
      userId: typeof userId === 'string' && userId.trim() ? userId : null,
    };

    // Validate userId
    if (!dbValues.userId) {
      throw new Error(`Invalid userId for job ${jobId}`);
    }

    let created;
    try {
      console.log(`[generateCard] Inserting card into database for job ${jobId}`);
      const result = await db.insert(cards).values(dbValues).returning();

      if (!result || !Array.isArray(result) || result.length === 0) {
        throw new Error('Database insert returned no results');
      }

      created = result[0];

      if (!created || !created.id) {
        throw new Error('Database insert returned invalid result');
      }

      console.log(
        `[generateCard] Successfully created card with ID ${created.id} for job ${jobId}`,
      );
    } catch (error) {
      console.error(
        `[generateCard] Database insertion failed for job ${jobId}:`,
        error,
      );
      throw new Error(
        `Failed to save card to database: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
      );
    }

    // Update booster user state with error handling
    try {
      console.log(`[generateCard] Updating booster user state for job ${jobId}`);
      await db
        .update(boosterUserState)
        .set({ queueIndex: nextIndex, updatedAt: new Date() })
        .where(eq(boosterUserState.userId, userId));

      console.log(
        `[generateCard] Successfully updated booster state to index ${nextIndex} for job ${jobId}`,
      );
    } catch (error) {
      console.error(
        `[generateCard] Failed to update booster user state for job ${jobId}:`,
        error,
      );
      // Don't throw here as the card was already created successfully
      // Log the error but continue
    }

    // Update job status to completed
    try {
      await db
        .update(boosterJobs)
        .set({
          status: 'complete',
          updatedAt: new Date(),
          completedAt: new Date(),
          result: {
            cardId: created?.id,
            rarity: slot,
            pokemonName: pokemonName,
            imageUrl: imageUrl,
            card: cardJson,
            cardEditorState: cardEditorState,
          },
        })
        .where(eq(boosterJobs.id, jobId));

      console.log(`[generateCard] Job ${jobId} marked as complete`);
    } catch (error) {
      console.error(
        `[generateCard] Failed to update job status to complete for job ${jobId}:`,
        error,
      );
      // Don't throw here as the card was already created successfully
    }

    // Return result with validation
    try {
      const result: GenerateCardResult = {
        rarity: slot,
        pokemonName: pokemonName || 'Unknown',
        card: cardJson || {},
        image: imageUrl || null,
        images: Array.isArray(generatedImages) ? generatedImages : [],
        createdCardId: created?.id || null,
        cardEditorState: cardEditorState || {},
      };

      console.log(
        `[generateCard] Successfully completed job ${jobId} with card ID ${result.createdCardId}`,
      );
      return result;
    } catch (error) {
      console.error(
        `[generateCard] Error preparing return result for job ${jobId}:`,
        error,
      );
      // Return minimal valid result
      return {
        rarity: slot || 'common',
        pokemonName: pokemonName || 'Unknown',
        card: {},
        image: null,
        images: [],
        createdCardId: created?.id || null,
        cardEditorState: {},
      };
    }
  } catch (error) {
    console.error(`[generateCard] Critical error in job ${jobId}:`, error);
    
    // Update job status to failed
    try {
      await db
        .update(boosterJobs)
        .set({
          status: 'failed',
          error: error instanceof Error ? error.message : 'Unknown error',
          updatedAt: new Date(),
        })
        .where(eq(boosterJobs.id, jobId));
      
      console.log(`[generateCard] Job ${jobId} marked as failed`);
    } catch (updateError) {
      console.error(
        `[generateCard] Failed to update job status to failed for job ${jobId}:`,
        updateError,
      );
    }
    
    // Re-throw the error to be handled by the caller
    throw error;
  }
}
