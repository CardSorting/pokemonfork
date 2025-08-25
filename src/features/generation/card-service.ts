import { GoogleGenAI } from '@google/genai';
import { robustAsync } from '../../utils/async-utils';

// List of canonical Pokemon names (first 151 for now, can be expanded)
const CANONICAL_POKEMON_NAMES = new Set([
  'Bulbasaur', 'Ivysaur', 'Venusaur', 'Charmander', 'Charmeleon', 'Charizard',
  'Squirtle', 'Wartortle', 'Blastoise', 'Caterpie', 'Metapod', 'Butterfree',
  'Weedle', 'Kakuna', 'Beedrill', 'Pidgey', 'Pidgeotto', 'Pidgeot',
  'Rattata', 'Raticate', 'Spearow', 'Fearow', 'Ekans', 'Arbok',
  'Pikachu', 'Raichu', 'Sandshrew', 'Sandslash', 'Nidoran♀', 'Nidorina',
  'Nidoqueen', 'Nidoran♂', 'Nidorino', 'Nidoking', 'Cleffa', 'Clefairy',
  'Clefable', 'Vulpix', 'Ninetales', 'Jigglypuff', 'Wigglytuff', 'Zubat',
  'Golbat', 'Oddish', 'Gloom', 'Vileplume', 'Paras', 'Parasect',
  'Venonat', 'Venomoth', 'Diglett', 'Dugtrio', 'Meowth', 'Persian',
  'Psyduck', 'Golduck', 'Mankey', 'Primeape', 'Growlithe', 'Arcanine',
  'Poliwag', 'Poliwhirl', 'Poliwrath', 'Abra', 'Kadabra', 'Alakazam',
  'Machop', 'Machoke', 'Machamp', 'Bellsprout', 'Weepinbell', 'Victreebel',
  'Tentacool', 'Tentacruel', 'Geodude', 'Graveler', 'Golem', 'Ponyta',
  'Rapidash', 'Slowpoke', 'Slowbro', 'Magnemite', 'Magneton', 'Farfetch\'d',
  'Doduo', 'Dodrio', 'Seel', 'Dewgong', 'Grimer', 'Muk',
  'Shellder', 'Cloyster', 'Gastly', 'Haunter', 'Gengar', 'Drowzee',
  'Hypno', 'Krabby', 'Kingler', 'Voltorb', 'Electrode', 'Exeggcute',
  'Exeggutor', 'Cubone', 'Marowak', 'Hitmonlee', 'Hitmonchan', 'Lickitung',
  'Koffing', 'Weezing', 'Rhyhorn', 'Rhydon', 'Chansey', 'Tangela',
  'Kangaskhan', 'Horsea', 'Seadra', 'Goldeen', 'Seaking', 'Staryu',
  'Starmie', 'Mr. Mime', 'Scyther', 'Jynx', 'Electabuzz', 'Magmar',
  'Pinsir', 'Tauros', 'Magikarp', 'Gyarados', 'Lapras', 'Ditto',
  'Vaporeon', 'Jolteon', 'Flareon', 'Omanyte', 'Omastar', 'Kabuto',
  'Kabutops', 'Aerodactyl', 'Snorlax', 'Articuno', 'Zapdos', 'Moltres',
  'Dratini', 'Dragonair', 'Dragonite', 'Mewtwo', 'Mew'
]);

/**
 * Check if a Pokemon name is a canonical Pokemon name
 */
function isCanonicalPokemonName(name: string): boolean {
  return CANONICAL_POKEMON_NAMES.has(name);
}

export type GeneratedCardData = {
  name: string;
  subname: string | null;
  hitpoints: number;
  supertypeId: number;
  typeId: number;
  subtypeId: number;
  variationId: number | null;
  rarityId: number | null;
  weaknessTypeId: number | null;
  resistanceTypeId: number | null;
  retreatCost: number | null;
  illustrator: string | null;
  cardNumber: string | null;
  totalInSet: string | null;
  dexStats?: string | null;
  dexEntry?: string | null;
  description?: string | null;
  hasAbility?: boolean;
  ability?: { name: string; description: string } | null;
  move1?: {
    name: string;
    description: string;
    damageAmount: number | string;
    damageModifier: string | null;
    energyCost: Array<{ amount: number; typeId: number }>;
  } | null;
  hasMove2?: boolean;
  move2?: GeneratedCardData['move1'] | null;
};

// Emergency fallback card data generators
function generateFallbackCardData(pokemonName: string): GeneratedCardData {
  console.log(
    `[generateFallbackCardData] Creating fallback card for: ${pokemonName}`,
  );

  const safeName =
    typeof pokemonName === 'string' && pokemonName.trim()
      ? pokemonName.trim()
      : 'MysteryMon';

  // Generate pseudo-random but consistent data based on name
  const nameHash = safeName
    .split('')
    .reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const seed = nameHash % 1000;

  // Type determination based on name characteristics
  const typeId = determineTypeFromName(safeName);

  return {
    name: safeName,
    subname: null,
    hitpoints: 60 + (seed % 61), // 60-120
    supertypeId: 1,
    typeId: typeId,
    subtypeId: 1,
    variationId: null,
    rarityId: 8, // Character Rare
    weaknessTypeId: getWeaknessType(typeId),
    resistanceTypeId: getResistanceType(typeId),
    retreatCost: 1 + (seed % 3), // 1-3
    illustrator: 'PlayMore TCG',
    cardNumber: String(Math.floor((seed % 900) + 100)).padStart(3, '0'), // 100-999
    totalInSet: String(151 + (seed % 50)), // 151-200
    dexStats: generateFallbackDexStats(safeName, seed),
    dexEntry: generateFallbackDexEntry(safeName, typeId),
    description: `${safeName} is a unique Pokemon discovered through AI generation.`,
    hasAbility: false,
    ability: null,
    move1: generateFallbackMove(safeName, typeId, 1, seed),
    hasMove2: true,
    move2: generateFallbackMove(safeName, typeId, 2, seed),
  };
}

function determineTypeFromName(name: string): number {
  const nameLower = name.toLowerCase();

  // Simple heuristic type determination
  if (
    nameLower.includes('fire') ||
    nameLower.includes('flame') ||
    nameLower.includes('burn')
  )
    return 2; // Fire
  if (
    nameLower.includes('water') ||
    nameLower.includes('aqua') ||
    nameLower.includes('sea')
  )
    return 3; // Water
  if (
    nameLower.includes('grass') ||
    nameLower.includes('leaf') ||
    nameLower.includes('plant')
  )
    return 1; // Grass
  if (
    nameLower.includes('electric') ||
    nameLower.includes('shock') ||
    nameLower.includes('bolt')
  )
    return 4; // Lightning
  if (
    nameLower.includes('psychic') ||
    nameLower.includes('mind') ||
    nameLower.includes('psy')
  )
    return 5; // Psychic
  if (
    nameLower.includes('fight') ||
    nameLower.includes('punch') ||
    nameLower.includes('kick')
  )
    return 6; // Fighting
  if (
    nameLower.includes('dark') ||
    nameLower.includes('shadow') ||
    nameLower.includes('night')
  )
    return 7; // Dark
  if (
    nameLower.includes('metal') ||
    nameLower.includes('steel') ||
    nameLower.includes('iron')
  )
    return 8; // Metal
  if (nameLower.includes('dragon') || nameLower.includes('draco')) return 9; // Dragon
  if (
    nameLower.includes('fairy') ||
    nameLower.includes('magic') ||
    nameLower.includes('pixie')
  )
    return 10; // Fairy

  // Default based on name hash
  const hash = name
    .split('')
    .reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return (hash % 11) + 1; // 1-11
}

function getWeaknessType(typeId: number): number {
  const weaknessMap: Record<number, number> = {
    1: 2, // Grass -> Fire
    2: 3, // Fire -> Water
    3: 4, // Water -> Lightning
    4: 6, // Lightning -> Fighting
    5: 7, // Psychic -> Dark
    6: 5, // Fighting -> Psychic
    7: 6, // Dark -> Fighting
    8: 2, // Metal -> Fire
    9: 10, // Dragon -> Fairy
    10: 8, // Fairy -> Metal
    11: 6, // Colorless -> Fighting
  };
  return weaknessMap[typeId] || 6;
}

function getResistanceType(typeId: number): number | null {
  // Only some types have resistance
  const resistanceMap: Record<number, number> = {
    2: 1, // Fire resists Grass
    3: 2, // Water resists Fire
    4: 8, // Lightning resists Metal
    8: 1, // Metal resists Grass
    9: 3, // Dragon resists Water
  };
  return resistanceMap[typeId] || null;
}

function generateFallbackDexStats(name: string, seed: number): string {
  const heights = ['1\'08"', '2\'04"', '3\'03"', '4\'07"', '5\'11"', '6\'08"'];
  const weights = ['15.4', '32.6', '68.3', '125.7', '198.4', '285.1'];

  const heightIndex = seed % heights.length;
  const weightIndex = (seed + 3) % weights.length;

  return `Height: ${heights[heightIndex]} Weight: ${weights[weightIndex]} lbs`;
}

function generateFallbackDexEntry(name: string, typeId: number): string {
  const typeNames = [
    '',
    'Grass',
    'Fire',
    'Water',
    'Lightning',
    'Psychic',
    'Fighting',
    'Dark',
    'Metal',
    'Dragon',
    'Fairy',
    'Normal',
  ];
  const typeName = typeNames[typeId] || 'Normal';

  // Check if this is a unique Pokemon name
  const isUniquePokemon = !isCanonicalPokemonName(name);

  if (isUniquePokemon) {
    // More creative templates for unique Pokemon
    const uniqueTemplates = [
      `${name} is a newly discovered ${typeName}-type Pokemon with mysterious origins and extraordinary abilities.`,
      `${name} emerged from ancient legends, wielding powerful ${typeName}-type energy in ways never seen before.`,
      `${name} possesses an otherworldly connection to ${typeName}-type forces, making it a truly unique specimen.`,
      `${name} combines ancient wisdom with modern ${typeName}-type mastery, creating a Pokemon unlike any other.`,
      `${name} channels pure ${typeName}-type essence, its very presence altering the environment around it.`,
    ];

    const hash = name
      .split('')
      .reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return uniqueTemplates[hash % uniqueTemplates.length];
  } else {
    // Original templates for canonical Pokemon
    const templates = [
      `${name} is a ${typeName}-type creature known for its mysterious abilities and gentle nature.`,
      `${name} has adapted to thrive in various environments using its ${typeName}-type powers.`,
      `${name} possesses unique ${typeName}-type abilities that set it apart from other creatures.`,
      `${name} is recognized for its distinctive appearance and loyal personality.`,
      `${name} uses ${typeName}-type energy to protect its territory and allies.`,
    ];

    const hash = name
      .split('')
      .reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return templates[hash % templates.length];
  }
}

function generateFallbackMove(
  name: string,
  typeId: number,
  moveNumber: number,
  seed: number,
) {
  const typeNames = [
    '',
    'Grass',
    'Fire',
    'Water',
    'Lightning',
    'Psychic',
    'Fighting',
    'Dark',
    'Metal',
    'Dragon',
    'Fairy',
    'Normal',
  ];
  const typeName = typeNames[typeId] || 'Normal';

  // Check if this is a unique Pokemon name
  const isUniquePokemon = !isCanonicalPokemonName(name);

  if (isUniquePokemon) {
    // More creative move names and descriptions for unique Pokemon
    const uniqueMove1Names = [
      `${name} Strike`,
      `${name} Burst`,
      `${name} Rush`,
      `${name} Pulse`,
      `${name} Surge`,
    ];
    const uniqueMove2Names = [
      `${name} Nova`,
      `${name} Tempest`,
      `${name} Cataclysm`,
      `${name} Apocalypse`,
      `${name} Genesis`,
    ];

    const uniqueMove1Descriptions = [
      `${name} channels its unique energy into a focused strike.`,
      `${name} unleashes a burst of mysterious power.`,
      `${name} rushes forward with otherworldly speed.`,
      `${name} emits a pulse of ancient energy.`,
      `${name} surges with primal force.`,
    ];

    const uniqueMove2Descriptions = [
      `${name} creates a nova of pure ${typeName} energy.`,
      `${name} summons a tempest of legendary power.`,
      `${name} triggers a cataclysm of ${typeName} force.`,
      `${name} brings forth an apocalypse of energy.`,
      `${name} awakens the genesis of ${typeName} power.`,
    ];

    const moveIndex = (seed + moveNumber) % 5;

    if (moveNumber === 1) {
      return {
        name: uniqueMove1Names[moveIndex],
        description: uniqueMove1Descriptions[moveIndex],
        damageAmount: 20 + (seed % 21), // 20-40
        damageModifier: null,
        energyCost: [{ amount: 1 + (seed % 2), typeId: typeId }], // 1-2 energy
      };
    } else {
      return {
        name: uniqueMove2Names[moveIndex],
        description: uniqueMove2Descriptions[moveIndex],
        damageAmount: 60 + (seed % 41), // 60-100
        damageModifier: null,
        energyCost: [
          { amount: 2 + (seed % 2), typeId: typeId }, // 2-3 type energy
          { amount: 1, typeId: 11 }, // 1 colorless
        ],
      };
    }
  } else {
    // Original move names and descriptions for canonical Pokemon
    const move1Names = [
      'Quick Strike',
      'Energy Burst',
      'Swift Attack',
      'Power Jab',
      'Rapid Assault',
    ];
    const move2Names = [
      'Mega Blast',
      'Ultimate Strike',
      'Power Beam',
      'Final Impact',
      'Super Charge',
    ];

    const move1Descriptions = [
      'A quick and precise attack.',
      'Strikes with focused energy.',
      'A swift offensive move.',
      'Delivers a fast strike.',
      'Attacks with great speed.',
    ];

    const move2Descriptions = [
      `Unleashes the full power of ${typeName} energy.`,
      `A devastating ${typeName}-type attack.`,
      `Channels all energy into one powerful strike.`,
      `The ultimate expression of ${typeName} power.`,
      `A finale attack using concentrated ${typeName} force.`,
    ];

    const moveIndex = (seed + moveNumber) % 5;

    if (moveNumber === 1) {
      return {
        name: move1Names[moveIndex],
        description: move1Descriptions[moveIndex],
        damageAmount: 20 + (seed % 21), // 20-40
        damageModifier: null,
        energyCost: [{ amount: 1 + (seed % 2), typeId: typeId }], // 1-2 energy
      };
    } else {
      return {
        name: move2Names[moveIndex],
        description: move2Descriptions[moveIndex],
        damageAmount: 60 + (seed % 41), // 60-100
        damageModifier: null,
        energyCost: [
          { amount: 2 + (seed % 2), typeId: typeId }, // 2-3 type energy
          { amount: 1, typeId: 11 }, // 1 colorless
        ],
      };
    }
  }
}

// Alternative simple fallback for critical failures
function generateMinimalFallbackCardData(
  pokemonName: string,
): GeneratedCardData {
  console.log(
    `[generateMinimalFallbackCardData] Creating minimal fallback for: ${pokemonName}`,
  );

  return {
    name: pokemonName || 'UnknownMon',
    subname: null,
    hitpoints: 70,
    supertypeId: 1,
    typeId: 11, // Colorless
    subtypeId: 1,
    variationId: null,
    rarityId: 8,
    weaknessTypeId: 6, // Fighting
    resistanceTypeId: null,
    retreatCost: 1,
    illustrator: 'PlayMore TCG',
    cardNumber: '001',
    totalInSet: '150',
    dexStats: 'Height: 3\'03" Weight: 65.0 lbs',
    dexEntry: `${
      pokemonName || 'MysteryMon'
    } is a mysterious creature with unknown origins.`,
    description: 'A unique Pokemon created by AI generation.',
    hasAbility: false,
    ability: null,
    move1: {
      name: 'Tackle',
      description: 'A basic physical attack.',
      damageAmount: 20,
      damageModifier: null,
      energyCost: [{ amount: 1, typeId: 11 }],
    },
    hasMove2: true,
    move2: {
      name: 'Take Down',
      description: 'A powerful ramming attack.',
      damageAmount: 50,
      damageModifier: null,
      energyCost: [{ amount: 2, typeId: 11 }],
    },
  };
}

function generateCompleteCardPrompt(pokemonName: string): string {
  // Input validation
  if (!pokemonName || typeof pokemonName !== 'string') {
    throw new Error('Pokemon name must be a non-empty string');
  }

  const safePokemonName = pokemonName.trim();
  if (safePokemonName.length === 0) {
    throw new Error('Pokemon name cannot be empty');
  }

  if (safePokemonName.length > 50) {
    throw new Error('Pokemon name is too long (max 50 characters)');
  }

  // Sanitize the name to prevent injection
  const sanitizedName = safePokemonName.replace(/["'`\\]/g, '');

  // Check if this is a unique generated Pokemon name (not a canonical Pokemon)
  const isUniquePokemon = !isCanonicalPokemonName(sanitizedName);

  return `
Generate a complete Pokemon TCG card for "${sanitizedName}". ${isUniquePokemon ? 
    `Since "${sanitizedName}" is a unique, newly discovered Pokemon, create imaginative and creative data based on its name characteristics and inferred type.` : 
    `Use your knowledge of this Pokemon to create authentic data.`}

IMPORTANT RESTRICTIONS:
- NO ABILITIES: hasAbility must be false and ability must be null
- Generate ONLY basic Pokemon with moves, no special abilities
- POKEDEX ENTRY: Never use "this Pokemon" or "this creature" - always refer to ${sanitizedName} by name
- ${isUniquePokemon ? 'For unique Pokemon, create imaginative descriptions that feel authentic and specific to the creature.' : ''}

FORBIDDEN VALUES - DO NOT USE THESE:
- dexEntry: "When several of these Pokémon gather, their electricity can build and cause lightning storms."
- dexStats: "Height: 1'04\\" Weight: 13.2 lbs"  
- cardNumber: "001"
- totalInSet: "150"
- hitpoints: 120
- typeId: 4 (unless ${pokemonName} is actually Electric-type)
- hasAbility: true (NEVER set this to true)
- ability: any non-null value (MUST be null)

Return ONLY this JSON with values specific to ${pokemonName}:

{
  "name": "${pokemonName}",
  "subname": null,
  "hitpoints": 80,
  "supertypeId": 1,
  "typeId": 1,
  "subtypeId": 1,
  "variationId": null,
  "rarityId": null,
  "weaknessTypeId": 2,
  "resistanceTypeId": null,
  "retreatCost": 2,
  "illustrator": "PlayMore TCG",
  "cardNumber": "042",
  "totalInSet": "180",
  "dexStats": "Height: 3'07\\" Weight: 64.0 lbs",
  "dexEntry": "Bulbasaur harnesses the power of plants and sunlight for its incredible strength.",
  "description": null,
  "hasAbility": false,
  "ability": null,
  "move1": {
    "name": "Vine Whip",
    "description": "A basic attack using strong vines.",
    "damageAmount": 40,
    "damageModifier": null,
    "energyCost": [{"amount": 2, "typeId": 1}]
  },
  "hasMove2": true,
  "move2": {
    "name": "Solar Beam",
    "description": "Charges energy from the sun to attack.",
    "damageAmount": 90,
    "damageModifier": null,
    "energyCost": [{"amount": 3, "typeId": 1}, {"amount": 1, "typeId": 11}]
  }
}

Replace ALL VALUES with data appropriate for ${sanitizedName}:
- hitpoints: Based on ${pokemonName}'s size/strength
- typeId: ${pokemonName}'s primary type (1=Grass, 2=Fire, 3=Water, 4=Lightning, 5=Psychic, 6=Fighting, 7=Dark, 8=Metal, 9=Dragon, 10=Fairy, 11=Colorless)
- weaknessTypeId: Type strong against ${pokemonName}
- resistanceTypeId: Type weak against ${pokemonName} (or null)
- retreatCost: Based on ${pokemonName}'s mobility
- cardNumber: Random 3-digit number
- totalInSet: Random number 150-200
- dexStats: ${sanitizedName}'s actual height/weight
- dexEntry: ${isUniquePokemon ? 
    `Creative description of ${sanitizedName} that feels authentic and specific (avoid generic references like "this Pokemon")` : 
    `Unique description of ${sanitizedName} (write about the creature directly, avoid generic references like "this Pokemon")`}
- move1/move2: ${isUniquePokemon ? 
    `Creative attacks that ${sanitizedName} would use based on its name and inferred abilities` : 
    `Attacks ${pokemonName} would actually use`}

${isUniquePokemon ? 
    `For "${sanitizedName}", analyze the name to infer its type and characteristics, then create imaginative but believable Pokemon data.` : 
    `Generate unique, accurate data for ${sanitizedName}!`}
`;
}

export async function generateSimpleCardData(
  pokemonName: string,
): Promise<GeneratedCardData> {
  const startTime = Date.now();
  console.log(
    `[generateSimpleCardData] Starting generation for: ${pokemonName}`,
  );

  // First, try the robust AI generation with comprehensive fallbacks
  try {
    return await robustAsync(() => generateCardDataWithAI(pokemonName), {
      maxRetries: 2,
      timeoutMs: 90000, // 90 seconds
      backoffMs: 3000,
      maxBackoffMs: 10000,
      fallback: async () => {
        console.warn(
          `[generateSimpleCardData] AI generation failed, using smart fallback for: ${pokemonName}`,
        );
        return generateFallbackCardData(pokemonName);
      },
      onAttempt: attempt => {
        console.log(
          `[generateSimpleCardData] Attempt ${attempt} for: ${pokemonName}`,
        );
      },
      onError: (error, attempt) => {
        console.warn(
          `[generateSimpleCardData] Attempt ${attempt} failed for ${pokemonName}:`,
          error.message,
        );
      },
      onTimeout: () => {
        console.warn(
          `[generateSimpleCardData] Timeout reached for: ${pokemonName}`,
        );
      },
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(
      `[generateSimpleCardData] All attempts failed after ${duration}ms for ${pokemonName}:`,
      error,
    );

    // Final fallback - should never fail
    try {
      return generateMinimalFallbackCardData(pokemonName);
    } catch (fallbackError) {
      console.error(
        `[generateSimpleCardData] Even minimal fallback failed for ${pokemonName}:`,
        fallbackError,
      );
      // Absolute last resort
      return {
        name: 'ErrorMon',
        subname: null,
        hitpoints: 50,
        supertypeId: 1,
        typeId: 11,
        subtypeId: 1,
        variationId: null,
        rarityId: 8,
        weaknessTypeId: 6,
        resistanceTypeId: null,
        retreatCost: 1,
        illustrator: 'PlayMore TCG',
        cardNumber: '000',
        totalInSet: '100',
        dexStats: 'Height: 2\'00" Weight: 25.0 lbs',
        dexEntry: 'A Pokemon that appeared due to a system error.',
        description: 'Emergency fallback Pokemon.',
        hasAbility: false,
        ability: null,
        move1: {
          name: 'Error',
          description: 'A mysterious move.',
          damageAmount: 10,
          damageModifier: null,
          energyCost: [{ amount: 1, typeId: 11 }],
        },
        hasMove2: false,
        move2: null,
      };
    }
  }
}

// Separate function for AI generation to enable better error handling
async function generateCardDataWithAI(
  pokemonName: string,
): Promise<GeneratedCardData> {
  try {
    console.log(
      `[generateCardDataWithAI] Starting AI generation for: ${pokemonName}`,
    );

    // Comprehensive input validation
    if (!pokemonName || typeof pokemonName !== 'string') {
      throw new Error('Pokemon name must be a non-empty string');
    }

    const safePokemonName = pokemonName.trim();
    if (!safePokemonName) {
      throw new Error('Pokemon name cannot be empty after trimming');
    }

    if (safePokemonName.length > 50) {
      throw new Error(
        `Pokemon name is too long: ${safePokemonName.length} characters (max 50)`,
      );
    }

    // Validate characters (allow letters, spaces, hyphens, apostrophes)
    if (!/^[a-zA-Z0-9\s\-']+$/.test(safePokemonName)) {
      throw new Error('Pokemon name contains invalid characters');
    }

    if (
      !process.env.GOOGLE_AI_API_KEY ||
      !process.env.GOOGLE_AI_API_KEY.trim()
    ) {
      throw new Error('Google AI API key not configured or empty');
    }

    let ai: GoogleGenAI;
    try {
      ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_AI_API_KEY });
    } catch (error) {
      throw new Error(
        `Failed to initialize Google AI client: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
      );
    }

    let prompt: string;
    try {
      prompt = generateCompleteCardPrompt(safePokemonName);
    } catch (error) {
      throw new Error(
        `Failed to generate prompt: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
      );
    }

    let response: any;
    try {
      console.log(
        `[generateCardDataWithAI] Calling Google AI for: ${safePokemonName}`,
      );
      response = await Promise.race([
        ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt,
        } as { model: string; contents: string }),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Google AI API timeout')), 60000),
        ),
      ]);
    } catch (error) {
      throw new Error(
        `Google AI API call failed: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
      );
    }

    let responseText: string;
    try {
      const textResponse = (response as { text?: string }).text;
      if (!textResponse || typeof textResponse !== 'string') {
        throw new Error('Invalid or empty response from Gemini AI');
      }
      responseText = textResponse.trim();
      if (!responseText) {
        throw new Error('Empty response text from Gemini AI');
      }
    } catch (error) {
      throw new Error(
        `Failed to extract response text: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
      );
    }

    let cleanText: string;
    try {
      const jsonStart = responseText.indexOf('{');
      const jsonEnd = responseText.lastIndexOf('}') + 1;

      if (jsonStart === -1 || jsonEnd === 0 || jsonStart >= jsonEnd) {
        throw new Error(
          `No valid JSON structure found in AI response. Response: ${responseText.substring(
            0,
            200,
          )}...`,
        );
      }

      cleanText = responseText.substring(jsonStart, jsonEnd);

      if (!cleanText || cleanText.length < 10) {
        throw new Error('Extracted JSON is too short or empty');
      }
    } catch (error) {
      throw new Error(
        `Failed to extract JSON from response: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
      );
    }

    let cardData: GeneratedCardData;
    try {
      cardData = JSON.parse(cleanText) as GeneratedCardData;
    } catch (error) {
      throw new Error(
        `Failed to parse JSON response: ${
          error instanceof Error ? error.message : 'Unknown error'
        }. JSON: ${cleanText.substring(0, 200)}...`,
      );
    }

    // Comprehensive data validation
    try {
      if (!cardData || typeof cardData !== 'object') {
        throw new Error('Parsed data is not a valid object');
      }

      // Validate required string fields
      if (
        !cardData.name ||
        typeof cardData.name !== 'string' ||
        !cardData.name.trim()
      ) {
        throw new Error('Missing or invalid name field');
      }

      // Validate required numeric fields
      if (
        typeof cardData.hitpoints !== 'number' ||
        cardData.hitpoints <= 0 ||
        cardData.hitpoints > 1000
      ) {
        throw new Error(
          `Invalid hitpoints: ${cardData.hitpoints} (must be 1-1000)`,
        );
      }

      if (
        typeof cardData.supertypeId !== 'number' ||
        cardData.supertypeId < 1 ||
        cardData.supertypeId > 10
      ) {
        throw new Error(`Invalid supertypeId: ${cardData.supertypeId}`);
      }

      if (
        typeof cardData.typeId !== 'number' ||
        cardData.typeId < 1 ||
        cardData.typeId > 11
      ) {
        throw new Error(`Invalid typeId: ${cardData.typeId} (must be 1-11)`);
      }

      // Validate moves structure
      if (cardData.move1) {
        if (!cardData.move1.name || typeof cardData.move1.name !== 'string') {
          throw new Error('Invalid move1 name');
        }
        if (
          !cardData.move1.description ||
          typeof cardData.move1.description !== 'string'
        ) {
          throw new Error('Invalid move1 description');
        }
        if (
          !Array.isArray(cardData.move1.energyCost) ||
          cardData.move1.energyCost.length === 0
        ) {
          throw new Error('Invalid move1 energyCost');
        }
      }

      console.log(
        `[generateCardDataWithAI] Data validation passed for: ${safePokemonName}`,
      );
    } catch (error) {
      throw new Error(
        `Data validation failed: ${
          error instanceof Error ? error.message : 'Unknown validation error'
        }`,
      );
    }

    // Check if AI returned template/example data instead of generating new content
    const templateChecks = [
      cardData.dexEntry ===
        'When several of these gather, their electricity can build and cause lightning storms.',
      cardData.dexEntry ===
        'This creature n is known for its incredible strength and determination in battle.',
      cardData.dexEntry ===
        'Bulbasaur is known for its incredible strength and determination in battle.',
      cardData.dexStats === `Height: 1'04" Weight: 13.2 lbs`,
      cardData.dexStats === `Height: 3'07" Weight: 64.0 lbs`,
      cardData.cardNumber === '001',
      cardData.cardNumber === '042',
      cardData.totalInSet === '150',
      cardData.totalInSet === '180',
      // Check for generic move names
      cardData.move1?.name === 'Vine Whip',
      cardData.move2?.name === 'Solar Beam',
    ];

    if (templateChecks.some(Boolean)) {
      console.warn(
        `[generateCardDataWithAI] AI returned template data for ${safePokemonName}, this indicates the AI didn't generate unique content`,
      );
      // Don't throw an error, but log it for monitoring
      // throw new Error(`AI returned template data instead of generating unique content for ${safePokemonName}`);
    }

    // Check if AI tried to generate abilities despite restrictions
    if (cardData.hasAbility === true || cardData.ability !== null) {
      console.warn(
        `[generateCardDataWithAI] AI attempted to generate abilities for ${safePokemonName}, removing them`,
      );
    }

    // Enforce booster requirements and sanitize data
    try {
      cardData.supertypeId = 1;
      cardData.rarityId = 8; // Character Rare

      // Enforce no abilities - always disable abilities
      cardData.hasAbility = false;
      cardData.ability = null;

      // Sanitize string fields
      cardData.name = cardData.name.trim();
      if (cardData.dexEntry) {
        cardData.dexEntry = cardData.dexEntry.trim();
      }
      if (cardData.dexStats) {
        cardData.dexStats = cardData.dexStats.trim();
      }

      // Ensure numeric fields are within reasonable bounds
      cardData.hitpoints = Math.max(
        30,
        Math.min(1000, Math.floor(cardData.hitpoints)),
      );

      if (
        cardData.retreatCost !== null &&
        typeof cardData.retreatCost === 'number'
      ) {
        cardData.retreatCost = Math.max(
          0,
          Math.min(5, Math.floor(cardData.retreatCost)),
        );
      }

      console.log(
        `[generateCardDataWithAI] Successfully generated card data for: ${safePokemonName}`,
      );
      return cardData;
    } catch (error) {
      throw new Error(
        `Failed to sanitize card data: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
      );
    }
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error occurred';
    console.error(
      `[generateCardDataWithAI] Critical error for ${pokemonName}:`,
      errorMessage,
    );

    // Re-throw for robustAsync to handle
    throw new Error(
      `AI card generation failed for ${pokemonName}: ${errorMessage}`,
    );
  }
}
