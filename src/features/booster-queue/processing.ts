import { db } from '../../db';
import { boosterUserState, cards } from '../../db/schema';
import { boosterJobs } from '../../db/schema/booster-jobs';
import { eq } from 'drizzle-orm';
import { generateSimpleCardData } from '../generation/card-service';
import { generateAndStoreImages } from '../generation/image-service';
import { generateImagePrompt as buildImagePrompt } from '../prompts/image-prompts';
import { getRandomUniquePokemonName, getRandomUniquePokemonWithOriginal } from '../../utils/pokemon-pool';
import { robustAsync, parallelSettled } from '../../utils/async-utils';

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

export async function generateCard(jobId: number, userId: string, baseUrl: string) {
  await db.update(boosterJobs).set({ status: 'processing', updatedAt: new Date() }).where(eq(boosterJobs.id, jobId));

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
      const [created] = await db.insert(boosterUserState).values({ userId, rarityQueue, queueIndex }).returning();
      state = created as any;
    } else {
      await db.update(boosterUserState).set({ rarityQueue, queueIndex, updatedAt: new Date() }).where(eq(boosterUserState.id, state.id));
    }
  }

  const slot = (rarityQueue[queueIndex] as BoosterCardSlot) || 'common';
  const nextIndex = queueIndex + 1;

  // Orchestrated parallel processing with timeouts and fallbacks
  console.log(`[generateCard] Starting parallel processing for job ${jobId}`);
  
  const parallelTasks = [
    // Task 1: Get Pokemon name with original reference (30s timeout)
    async () => {
      return await robustAsync(
        () => getRandomUniquePokemonWithOriginal(baseUrl),
        {
          timeoutMs: 30000,
          maxRetries: 2,
          fallback: async () => {
            console.warn(`[generateCard] Using fallback Pokemon name for job ${jobId}`);
            return { uniqueName: `GeneratedMon${Date.now()}`, originalName: 'Pikachu' };
          },
          onTimeout: () => console.warn(`[generateCard] Pokemon name generation timed out for job ${jobId}`)
        }
      );
    },
    // Task 2: Pre-generate image prompt (this doesn't depend on Pokemon name yet)
    async () => {
      // We'll generate a generic prompt first, then customize it later
      return buildImagePrompt('placeholder', 11, slot, { packSlug: undefined });
    }
  ];

  const [pokemonNameResult, genericPromptResult] = await parallelSettled(parallelTasks, {
    timeoutMs: 35000
  });

  const pokemonResult = pokemonNameResult.status === 'fulfilled' 
    ? pokemonNameResult.value! 
    : { uniqueName: `FallbackMon${Date.now()}`, originalName: 'Pikachu' };

  const pokemonName = pokemonResult.uniqueName;
  const originalName = pokemonResult.originalName;

  console.log(`[generateCard] Pokemon name resolved: ${pokemonName} (inspired by ${originalName}) for job ${jobId}`);

  // Generate card data with robust timeout, using original Pokemon as reference
  const cardJson = await robustAsync(
    async () => {
      // Generate card data based on the original Pokemon, then update the name
      const baseCardData = await generateSimpleCardData(originalName);
      // Replace the name with our unique name
      baseCardData.name = pokemonName;
      return baseCardData;
    },
    {
      timeoutMs: 45000,
      maxRetries: 2,
      fallback: async () => {
        console.warn(`[generateCard] Using fallback card data for job ${jobId}`);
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
      },
      onTimeout: () => console.warn(`[generateCard] Card data generation timed out for job ${jobId}`)
    }
  );

  console.log(`[generateCard] Card data generated for job ${jobId}`);

  // Generate proper image prompt now that we have card data
  const prompt = buildImagePrompt(cardJson.name, cardJson.typeId, slot, { packSlug: undefined });

  // Generate and upload images with timeout and fallback
  let generatedImages: string[] = [];
  let generatedThumbs: string[] = [];
  let imageUrl: string | null = null;
  
  try {
    const imageResult = await robustAsync(
      () => generateAndStoreImages(prompt, 1, undefined, true),
      {
        timeoutMs: 60000, // Longer timeout for image generation
        maxRetries: 1,
        fallback: async () => {
          console.warn(`[generateCard] Image generation failed, continuing without image for job ${jobId}`);
          return { images: [], thumbs: [], stored: false, model: 'fallback' };
        },
        onTimeout: () => console.warn(`[generateCard] Image generation timed out for job ${jobId}`)
      }
    );
    
    generatedImages = imageResult.images;
    generatedThumbs = imageResult.thumbs;
    imageUrl = generatedImages[0] || null;
    
    console.log(`[generateCard] Image generation completed for job ${jobId}, got ${generatedImages.length} images`);
  } catch (error) {
    console.error(`[generateCard] Image generation failed for job ${jobId}:`, error);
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
    isPublic: true,
    userId: userId,
  }).returning();

  await db.update(boosterUserState).set({ queueIndex: nextIndex, updatedAt: new Date() }).where(eq(boosterUserState.userId, userId));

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
