import { generateSimpleCardData } from '../generation/card-service';
import { generateAndStoreImages } from '../generation/image-service';
import { generateImagePrompt as buildImagePrompt } from '../prompts/image-prompts';
import { getRandomUniquePokemonWithOriginal } from '../../utils/pokemon-pool';
import { robustAsync } from '../../utils/async-utils';

type BoosterCardSlot = 'common' | 'uncommon' | 'rare';

export interface GeneratedCardResult {
  name: string;
  cardData: any;
  imageUrl: string | null;
  imageData: any | null;
  cardEditorState: any;
}

export async function generateCompleteCard(
  baseUrl: string,
  raritySlot: BoosterCardSlot,
  packSlug: string,
  workerId?: string,
): Promise<GeneratedCardResult> {
  const logPrefix = `[PreGenCardGen${workerId ? `-${workerId}` : ''}]`;
  console.log(
    `${logPrefix} Starting complete card generation for ${packSlug}/${raritySlot}`,
  );

  // Step 1: Get unique Pokemon name with original reference
  const pokemonResult = await robustAsync(
    () => getRandomUniquePokemonWithOriginal(baseUrl),
    {
      timeoutMs: 30000,
      maxRetries: 2,
      fallback: async () => {
        console.warn(`${logPrefix} Using fallback Pokemon name`);
        return {
          uniqueName: `PreGenMon${Date.now()}`,
          originalName: 'Pikachu',
        };
      },
      onTimeout: () =>
        console.warn(`${logPrefix} Pokemon name generation timed out`),
    },
  );

  const pokemonName = pokemonResult.uniqueName;
  const originalName = pokemonResult.originalName;

  console.log(
    `${logPrefix} Pokemon name resolved: ${pokemonName} (inspired by ${originalName})`,
  );

  // Step 2: Generate comprehensive card data
  const cardJson = await robustAsync(
    async () => {
      // Try multiple times to get non-template data
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          console.log(
            `${logPrefix} Attempt ${attempt} to generate card data for ${originalName} -> ${pokemonName}`,
          );
          // Generate card data based on the original Pokemon, then update the name
          const baseCardData = await generateSimpleCardData(originalName);
          // Replace the name with our unique name
          baseCardData.name = pokemonName;
          return baseCardData;
        } catch (error) {
          console.warn(
            `${logPrefix} Attempt ${attempt} failed for ${originalName}:`,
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
      fallback: async () =>
        createFallbackCardData(pokemonName, raritySlot, logPrefix),
      onTimeout: () =>
        console.warn(`${logPrefix} Card data generation timed out`),
    },
  );

  console.log(`${logPrefix} Card data generated successfully`);

  // Step 3: Generate proper image prompt
  let promptResult;
  try {
    promptResult = buildImagePrompt(originalName, cardJson.typeId, raritySlot, {
      packSlug,
    });
    console.log(`${logPrefix} Image prompt generated successfully`);
  } catch (error) {
    console.error(`${logPrefix} Image prompt generation failed:`, error);
    // Fallback prompt generation with safer defaults
    promptResult = buildImagePrompt('Pikachu', 11, 'common', {
      packSlug,
    });
    console.log(`${logPrefix} Using fallback image prompt`);
  }

  // Step 4: Generate and upload images
  let generatedImages: string[] = [];
  let generatedThumbs: string[] = [];
  let imageUrl: string | null = null;
  let imageData: any = null;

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
            `${logPrefix} Image generation failed, continuing without image`,
          );
          return { images: [], thumbs: [], stored: false, model: 'fallback' };
        },
        onTimeout: () =>
          console.warn(`${logPrefix} Image generation timed out`),
      },
    );

    generatedImages = imageResult.images;
    generatedThumbs = imageResult.thumbs;
    imageUrl = generatedImages[0] || null;

    if (generatedImages.length > 0) {
      imageData = {
        generated: generatedImages,
        thumbs: generatedThumbs,
      };
    }

    console.log(
      `${logPrefix} Image generation completed, got ${generatedImages.length} images`,
    );
  } catch (error) {
    console.error(`${logPrefix} Image generation failed:`, error);
    // Continue without image
  }

  // Step 5: Create comprehensive card editor state
  const cardEditorState = createCardEditorState(
    cardJson,
    imageUrl,
    raritySlot,
    logPrefix,
  );

  console.log(
    `${logPrefix} Complete card generation finished for ${pokemonName}`,
  );

  return {
    name: pokemonName,
    cardData: cardJson,
    imageUrl,
    imageData,
    cardEditorState,
  };
}

function createFallbackCardData(
  pokemonName: string,
  raritySlot: BoosterCardSlot,
  logPrefix: string,
): any {
  console.warn(`${logPrefix} Using improved fallback card data`);

  // Create more varied fallback data
  const typeIds = [1, 2, 3, 5, 6, 7, 8, 9, 10, 11]; // Exclude Lightning (4) to avoid template match
  const randomTypeId = typeIds[Math.floor(Math.random() * typeIds.length)];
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
    rarityId: raritySlot === 'rare' ? 8 : raritySlot === 'uncommon' ? 4 : 1,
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
    ).padStart(2, '0')}" Weight: ${(Math.random() * 200 + 10).toFixed(1)} lbs`,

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
}

function createCardEditorState(
  cardJson: any,
  imageUrl: string | null,
  raritySlot: BoosterCardSlot,
  logPrefix: string,
): any {
  try {
    console.log(`${logPrefix} Creating card editor state`);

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

    return {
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

      description: 'Pre-generated card for booster packs',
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
      rarityId:
        typeof cardJson.rarityId === 'number'
          ? cardJson.rarityId
          : raritySlot === 'rare'
          ? 8
          : raritySlot === 'uncommon'
          ? 4
          : 1,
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
        typeof cardJson.rarityId === 'number'
          ? cardJson.rarityId
          : raritySlot === 'rare'
          ? 8
          : raritySlot === 'uncommon'
          ? 4
          : 1,
      typeImgId: safeTypeId,
    };
  } catch (error) {
    console.error(`${logPrefix} Error creating card editor state:`, error);
    // Use emergency fallback state
    return createEmergencyFallbackState(
      cardJson?.name || 'Unknown Pokemon',
      raritySlot,
    );
  }
}

function createEmergencyFallbackState(
  pokemonName: string,
  raritySlot: BoosterCardSlot,
): any {
  return {
    name: pokemonName,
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

    description: 'Pre-generated card for booster packs',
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
    rarityId: raritySlot === 'rare' ? 8 : raritySlot === 'uncommon' ? 4 : 1,
    variationId: 1,
    weaknessTypeId: 3,
    setIconId: 1,
    rotationIconId: 1,
    rarityIconId: raritySlot === 'rare' ? 8 : raritySlot === 'uncommon' ? 4 : 1,
    typeImgId: 11,
  };
}
