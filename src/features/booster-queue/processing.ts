import { db } from '../../db';
import { boosterUserState, cards } from '../../db/schema';
import { boosterJobs } from '../../db/schema/booster-jobs';
import { eq } from 'drizzle-orm';
import { boosterDrops } from '../../db/schema/booster-drops';
import { getInProcessSpecies, DEFAULT_SPECIES_CACHE_TTL_MS } from '../../utils/pokedex';
import { generateSimpleCardData } from '../generation/card-service';
import { generateAndStoreImages } from '../generation/image-service';
import { generateImagePrompt as buildImagePrompt } from '../prompts/image-prompts';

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
  const sourceUrl = process.env.POKEDEX_UPSTREAM_URL || 'https://pokeapi.co/api/v2/pokemon-species?limit=2000';
  const cachePath = process.env.POKEDEX_CACHE_PATH || `${process.cwd()}/.cache/pokedex-species.json`;
  try {
    const { names } = await getInProcessSpecies({ cachePath, ttlMs: DEFAULT_SPECIES_CACHE_TTL_MS, sourceUrl, inProcessTtlMs: 2 * 60 * 1000 });
    if (Array.isArray(names) && names.length > 0) return names;
  } catch {}
  return ['Pikachu','Charmander','Bulbasaur','Squirtle','Eevee','Gengar','Mewtwo'];
}

function chooseRandom<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }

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

  const pool = await getPokemonPool(baseUrl);
  const pokemonName = chooseRandom(pool);

  const cardJson = await generateSimpleCardData(pokemonName);

  let packSlug: string | undefined;
  try {
    const job = (await db.select().from(boosterJobs).where(eq(boosterJobs.id, jobId)).limit(1))[0];
    if (job?.dropId != null) {
      const dr = await db.select().from(boosterDrops).where(eq(boosterDrops.id, job.dropId)).limit(1);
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
    // leave empty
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
    isPublic: false,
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
  };
}
