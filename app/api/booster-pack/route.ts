import { NextRequest, NextResponse } from 'next/server';
import { fetchWithGracefulBackoff } from '../../../src/utils/pokedex';

type BoosterPackRequest = {
  packSize?: number;
  includeImages?: boolean;
  imageModel?: string;
  pokemonNames?: string[]; // optional override list
};

type BoosterCardSlot = 'common' | 'uncommon' | 'rare';

const DEFAULT_PACK_DISTRIBUTION: Record<BoosterCardSlot, number> = {
  common: 6,
  uncommon: 3,
  rare: 1,
};

// Legacy fallback pool (used only if external Pokédex fetch fails)
const DEFAULT_POKEMON_POOL: string[] = [
  // Gen 1 (001–151)
  'Bulbasaur','Ivysaur','Venusaur','Charmander','Charmeleon','Charizard','Squirtle','Wartortle','Blastoise','Caterpie','Metapod','Butterfree','Weedle','Kakuna','Beedrill','Pidgey','Pidgeotto','Pidgeot','Rattata','Raticate','Spearow','Fearow','Ekans','Arbok','Pikachu','Raichu','Sandshrew','Sandslash','Nidoran♀','Nidorina','Nidoqueen','Nidoran♂','Nidorino','Nidoking','Clefairy','Clefable','Vulpix','Ninetales','Jigglypuff','Wigglytuff','Zubat','Golbat','Oddish','Gloom','Vileplume','Paras','Parasect','Venonat','Venomoth','Diglett','Dugtrio','Meowth','Persian','Psyduck','Golduck','Mankey','Primeape','Growlithe','Arcanine','Poliwag','Poliwhirl','Poliwrath','Abra','Kadabra','Alakazam','Machop','Machoke','Machamp','Bellsprout','Weepinbell','Victreebel','Tentacool','Tentacruel','Geodude','Graveler','Golem','Ponyta','Rapidash','Slowpoke','Slowbro','Magnemite','Magneton','Farfetch\'d','Doduo','Dodrio','Seel','Dewgong','Grimer','Muk','Shellder','Cloyster','Gastly','Haunter','Gengar','Onix','Drowzee','Hypno','Krabby','Kingler','Voltorb','Electrode','Exeggcute','Exeggutor','Cubone','Marowak','Hitmonlee','Hitmonchan','Lickitung','Koffing','Weezing','Rhyhorn','Rhydon','Chansey','Tangela','Kangaskhan','Horsea','Seadra','Goldeen','Seaking','Staryu','Starmie','Mr. Mime','Scyther','Jynx','Electabuzz','Magmar','Pinsir','Tauros','Magikarp','Gyarados','Lapras','Ditto','Eevee','Vaporeon','Jolteon','Flareon','Porygon','Omanyte','Omastar','Kabuto','Kabutops','Aerodactyl','Snorlax','Articuno','Zapdos','Moltres','Dratini','Dragonair','Dragonite','Mewtwo','Mew',
  // Gen 2 (152–251)
  'Chikorita','Bayleef','Meganium','Cyndaquil','Quilava','Typhlosion','Totodile','Croconaw','Feraligatr','Sentret','Furret','Hoothoot','Noctowl','Ledyba','Ledian','Spinarak','Ariados','Crobat','Chinchou','Lanturn','Pichu','Cleffa','Igglybuff','Togepi','Togetic','Natu','Xatu','Mareep','Flaaffy','Ampharos','Bellossom','Marill','Azumarill','Sudowoodo','Politoed','Hoppip','Skiploom','Jumpluff','Aipom','Sunkern','Sunflora','Yanma','Wooper','Quagsire','Espeon','Umbreon','Murkrow','Slowking','Misdreavus','Unown','Wobbuffet','Girafarig','Pineco','Forretress','Dunsparce','Gligar','Steelix','Snubbull','Granbull','Qwilfish','Scizor','Shuckle','Heracross','Sneasel','Teddiursa','Ursaring','Slugma','Magcargo','Swinub','Piloswine','Corsola','Remoraid','Octillery','Delibird','Mantine','Skarmory','Houndour','Houndoom','Kingdra','Phanpy','Donphan','Porygon2','Stantler','Smeargle','Tyrogue','Hitmontop','Smoochum','Elekid','Magby','Miltank','Blissey','Raikou','Entei','Suicune','Larvitar','Pupitar','Tyranitar','Lugia','Ho-Oh','Celebi',
  // Gen 3 (252–321)
  'Treecko','Grovyle','Sceptile','Torchic','Combusken','Blaziken','Mudkip','Marshtomp','Swampert','Poochyena','Mightyena','Zigzagoon','Linoone','Wurmple','Silcoon','Beautifly','Cascoon','Dustox','Lotad','Lombre','Ludicolo','Seedot','Nuzleaf','Shiftry','Taillow','Swellow','Wingull','Pelipper','Ralts','Kirlia','Gardevoir','Surskit','Masquerain','Shroomish','Breloom','Slakoth','Vigoroth','Slaking','Nincada','Ninjask','Shedinja','Whismur','Loudred','Exploud','Makuhita','Hariyama','Azurill','Nosepass','Skitty','Delcatty','Sableye','Mawile','Aron','Lairon','Aggron','Meditite','Medicham','Electrike','Manectric','Plusle','Minun','Volbeat','Illumise','Roselia','Gulpin','Swalot','Carvanha','Sharpedo','Wailmer','Wailord'
];

// Lightweight in-memory cache for Pokédex names
let cachedSpeciesNames: string[] | null = null;
let cachedSpeciesFetchedAt = 0;
const SPECIES_CACHE_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours

function normalizePokemonDisplayName(raw: string): string {
  // Convert kebab-case to Title Case (keep special cases fairly readable)
  return raw
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
    .replace(' Nidoran♀', ' Nidoran♀')
    .replace(' Nidoran♂', ' Nidoran♂');
}

async function getAllPokemonNames(): Promise<string[]> {
  const now = Date.now();
  if (
    cachedSpeciesNames &&
    cachedSpeciesNames.length > 0 &&
    now - cachedSpeciesFetchedAt < SPECIES_CACHE_TTL_MS
  ) {
    return cachedSpeciesNames;
  }

  // Allow overriding the source (e.g., your own cached JSON) to avoid public rate limits
  const sourceUrl =
    process.env.POKEDEX_SPECIES_URL ||
    'https://pokeapi.co/api/v2/pokemon-species?limit=2000';
  try {
    const res = await fetchWithGracefulBackoff(sourceUrl, { cache: 'no-store' });
    if (!res.ok) throw new Error(`PokeAPI error: ${res.status}`);
    const data = (await res.json()) as { results?: Array<{ name: string; url: string }>; };
    const names = (data.results || []).map((r) => normalizePokemonDisplayName(r.name));

    // Basic sanity filter; ensure non-empty, unique
    const unique = Array.from(new Set(names.filter((n) => n && n.length > 0)));

    // Cache
    cachedSpeciesNames = unique;
    cachedSpeciesFetchedAt = now;
    return unique;
  } catch (err) {
    console.warn('Falling back to default Pokémon pool due to PokeAPI fetch error:', err);
    return DEFAULT_POKEMON_POOL;
  }
}

// Using shared fetchWithGracefulBackoff from utils

const IMAGE_PROMPT_TEMPLATES: string[] = [
  'Full-body illustration of {name} in a dynamic battle pose, trading card style, soft rim lighting, detailed textures, crisp edges, studio quality',
  'Cinematic portrait of {name} unleashing a signature move, motion blur, vibrant colors, high detail, dramatic rim light, digital painting',
  'Wide shot of {name} in its natural habitat, atmospheric lighting, volumetric fog, detailed environment, artstation trending, 4k',
  'Close-up of {name} with expressive eyes, shallow depth of field, bokeh background, painterly render, high detail',
  'Action scene with {name} mid-attack, energy effects, particle sparks, dynamic composition, ultra detailed',
  '{name} standing on a cliff at sunset, golden hour lighting, cinematic, scenic background, detailed clouds',
  'Studio render of {name}, three-point lighting, clean background, high contrast, ultra sharp, 8k',
  'Epic scene of {name} facing a powerful foe, dramatic lighting, high detail, intense atmosphere',
];

// Mappings to enrich prompts using generated card data
const TYPE_ID_TO_NAME: Record<number, string> = {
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

const SUBTYPE_ID_TO_NAME: Record<number, string> = {
  1: 'Basic',
  2: 'Stage 1',
  3: 'Stage 2',
  4: 'V',
  5: 'VMAX',
  6: 'VSTAR',
};

const TYPE_ENVIRONMENTS: Record<string, string[]> = {
  Grass: ['lush forest meadow', 'ancient grove', 'overgrown ruins'],
  Fire: ['volcanic cavern', 'molten lava fields', 'burning ruins'],
  Water: ['ocean shoreline', 'coral reef shallows', 'waterfall basin'],
  Lightning: ['stormy skyline', 'power substation rooftop', 'thundercloud vista'],
  Psychic: ['mystic temple', 'starry void', 'mirror dimension'],
  Fighting: ['rocky canyon', 'dojo arena', 'mountain pass'],
  Dark: ['moonlit alley', 'gothic ruins', 'shadowed forest'],
  Metal: ['industrial foundry', 'steel bridge', 'futuristic lab'],
  Dragon: ['sky archipelago', 'misty peaks', 'ancient shrine'],
  Fairy: ['enchanted glade', 'moonlit garden', 'sparkling cave'],
  Colorless: ['open plains', 'windy cliff', 'sunlit field'],
};

const TYPE_PALETTES: Record<string, string[]> = {
  Grass: ['emerald', 'moss green', 'sunlit yellow'],
  Fire: ['crimson', 'ember orange', 'golden glow'],
  Water: ['cerulean', 'teal', 'seafoam'],
  Lightning: ['electric yellow', 'cool gray', 'deep navy'],
  Psychic: ['violet', 'magenta', 'midnight blue'],
  Fighting: ['rust red', 'earth brown', 'slate gray'],
  Dark: ['black', 'indigo', 'amethyst'],
  Metal: ['steel gray', 'silver', 'cobalt'],
  Dragon: ['royal purple', 'emerald', 'sapphire'],
  Fairy: ['pastel pink', 'lavender', 'pearl'],
  Colorless: ['cream', 'warm gray', 'soft gold'],
};

const MOODS = ['heroic', 'serene', 'menacing', 'mysterious', 'triumphant', 'focused'];
const CAMERAS = [
  'low-angle, 35mm lens',
  'dynamic mid-shot, 50mm lens',
  'wide-angle action shot',
  'telephoto compression, 135mm lens',
];
const TIMES_OF_DAY = ['golden hour', 'sunrise', 'blue hour', 'night with soft moonlight', 'overcast diffused light'];
const COMPOSITIONS = ['rule of thirds', 'dynamic diagonal flow', 'centered hero portrait', 'leading lines'];
const SEASONS = ['spring blossoms', 'summer haze', 'autumn leaves', 'winter snow'];
const WEATHER = ['clear sky', 'light rain', 'thunderstorm', 'snow flurries', 'misty fog', 'dusty wind'];
const REGIONAL_VARIANTS = ['Alolan', 'Galarian', 'Hisuian', 'Paldean'];
const SPECIAL_TREATMENTS = ['watercolor wash', 'cel-shaded look', 'oil paint texture', 'hyperreal render', 'studio photo style'];

function buildDistribution(total: number): BoosterCardSlot[] {
  // If total equals default sum (10), use the default distribution exactly
  const defaultTotal =
    DEFAULT_PACK_DISTRIBUTION.common +
    DEFAULT_PACK_DISTRIBUTION.uncommon +
    DEFAULT_PACK_DISTRIBUTION.rare;

  if (total <= 0) return [];

  if (total === defaultTotal) {
    return [
      ...Array(DEFAULT_PACK_DISTRIBUTION.common).fill('common' as const),
      ...Array(DEFAULT_PACK_DISTRIBUTION.uncommon).fill('uncommon' as const),
      ...Array(DEFAULT_PACK_DISTRIBUTION.rare).fill('rare' as const),
    ];
  }

  // Scale roughly: 60% common, 30% uncommon, 10% rare
  const commons = Math.max(0, Math.floor(total * 0.6));
  const uncommons = Math.max(0, Math.floor(total * 0.3));
  let rares = Math.max(0, total - commons - uncommons);

  // Ensure at least one rare when total >= 5
  if (total >= 5 && rares === 0) {
    rares = 1;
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

function chooseRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function buildRichImagePrompt(cardData: any, slot: BoosterCardSlot): string {
  const name: string = (cardData?.name || 'Pokemon').toString();
  const typeName = TYPE_ID_TO_NAME[Number(cardData?.typeId)] || 'Colorless';
  const subtypeName = SUBTYPE_ID_TO_NAME[Number(cardData?.subtypeId)] || 'Basic';
  const moveNames: string[] = [cardData?.move1?.name, cardData?.move2?.name].filter(Boolean);
  const signatureMove = moveNames.length > 0 ? chooseRandom(moveNames) : undefined;

  const environments = TYPE_ENVIRONMENTS[typeName] || TYPE_ENVIRONMENTS.Colorless;
  const palettes = TYPE_PALETTES[typeName] || TYPE_PALETTES.Colorless;

  const mood = chooseRandom(MOODS);
  const camera = chooseRandom(CAMERAS);
  const timeOfDay = chooseRandom(TIMES_OF_DAY);
  const composition = chooseRandom(COMPOSITIONS);
  const environment = chooseRandom(environments);
  const palette = chooseRandom(palettes);
  const season = chooseRandom(SEASONS);
  const weather = chooseRandom(WEATHER);
  const treatment = chooseRandom(SPECIAL_TREATMENTS);

  // Flavor modifiers to diversify look without changing the canonical card data
  const variantBits: string[] = [];
  if (Math.random() < 0.15) variantBits.push('shiny');
  if (Math.random() < 0.12) variantBits.push(`${chooseRandom(REGIONAL_VARIANTS)} form`);
  if (Math.random() < 0.10) variantBits.push(`terastallized with ${typeName}-type crystalline crown`);
  const displayName = `${variantBits.join(' ')} ${name}`.trim().replace(/\s+/g, ' ');

  const rarityFinish =
    slot === 'rare'
      ? 'premium holofoil finish with subtle specular highlights and diffraction sparkle'
      : slot === 'uncommon'
      ? 'semi-gloss finish with soft sheen'
      : 'matte finish with crisp print texture';

  const style = `official-style Pokémon trading card illustration, ${treatment}, clean linework, high detail, soft rim light, volumetric lighting, professional digital painting, 4k`;

  const actionFragment = signatureMove
    ? `performing its signature move "${signatureMove}"`
    : 'in a dynamic ready stance';

  return [
    `${displayName} — a ${typeName}-type ${subtypeName} Pokémon — ${actionFragment}.`,
    `Scene: ${environment}, ${season}, ${weather}, ${timeOfDay}.`,
    `Mood: ${mood}. Camera: ${camera}. Composition: ${composition}.`,
    `Color palette emphasis: ${palette}.`,
    `Rendering: ${style}. Card rarity look: ${rarityFinish}.`,
  ].join(' ');
}

export async function POST(request: NextRequest) {
  try {
    const body: BoosterPackRequest = await request.json().catch(() => ({}));
    const packSize = Math.max(1, Math.min(20, Math.floor(body.packSize ?? 10)));
    const includeImages = body.includeImages !== false; // default true
    const imageModel = body.imageModel || 'imagen-4.0-generate-preview-06-06';
    const pokemonPoolRaw = body.pokemonNames?.length
      ? body.pokemonNames
      : await getAllPokemonNames();
    const pokemonPool = pokemonPoolRaw.map((n) => n.trim()).filter(Boolean);

    if (pokemonPool.length === 0) {
      return NextResponse.json({ error: 'No Pokémon names available' }, { status: 400 });
    }

    const slots = buildDistribution(packSize);
    const baseUrl = new URL('/', request.url).origin;

    const cardPromises = slots.map(async (slot, index) => {
      const pokemonName = chooseRandom(pokemonPool);
      // 1) Generate card data
      const cardRes = await fetch(`${baseUrl}/api/generate-simple-card`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pokemonName }),
        // Avoid caching server-to-server
        cache: 'no-store',
      });

      if (!cardRes.ok) {
        const errJson = await cardRes.json().catch(() => ({}));
        return {
          index,
          slot,
          pokemonName,
          error: `Card generation failed: ${errJson?.error || cardRes.statusText}`,
        };
      }

      const cardData = await cardRes.json();

      let imageDataUrl: string | null = null;
      if (includeImages) {
        const imagePrompt = buildRichImagePrompt(cardData, slot);
        const imgRes = await fetch(`${baseUrl}/api/generate-images`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: imagePrompt, numberOfImages: 1, model: imageModel }),
          cache: 'no-store',
        });
        if (imgRes.ok) {
          const imgJson = await imgRes.json();
          imageDataUrl = Array.isArray(imgJson?.images) && imgJson.images.length > 0 ? imgJson.images[0] : null;
        }
      }

      return {
        index,
        slot,
        pokemonName,
        card: cardData,
        image: imageDataUrl,
      };
    });

    const cards = await Promise.all(cardPromises);

    return NextResponse.json({
      success: true,
      openedAt: new Date().toISOString(),
      packSize: cards.length,
      cards,
    });
  } catch (error) {
    console.error('Booster pack generation error:', error);
    return NextResponse.json(
      { error: 'Failed to open booster pack. Please try again.' },
      { status: 500 },
    );
  }
}


