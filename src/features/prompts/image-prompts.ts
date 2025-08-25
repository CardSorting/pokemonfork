// --- Types ---
type Rarity = 'common' | 'uncommon' | 'rare';
type PromptOptions = {
  packSlug?: string;
  enhanced?: boolean;
  mood?: 'epic' | 'serene' | 'mysterious' | 'dynamic';
};

// --- Utility functions ---
const chooseRandom = <T>(arr: T[]): T =>
  arr[Math.floor(Math.random() * arr.length)];

function hashStringToInt(input: string): number {
  let hash = 5381;
  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) + hash + input.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function seededPick<T>(items: T[], seedKey: string, fallback?: T): T {
  if (!items.length) return fallback as T;
  const idx = hashStringToInt(seedKey) % items.length;
  return items[idx];
}

// --- Core constants ---
const artistStyles: string[] = [
  'Mitsuhiro Arita',
  'Ken Sugimori',
  'Kagemaru Himeno',
  'Atsuko Nishida',
  'Tomokazu Komiya',
  'Yuka Morii',
  'Shinji Kanda',
  'sowsow',
  'Akira Egawa',
  'Naoki Saito',
  'Hitoshi Ariga',
  '5ban Graphics',
  'GOSSAN',
  'nagimiso',
  'Tika Matsuno',
  'Pani Kobayashi',
  '0313',
  'OKACHEKE',
  'hatachu',
  'Teeziro',
  'Souichirou Gunjima',
  'kurumitsu',
  'Shibuzoh.',
  'Narumi Sato',
];

// Enhanced mood-specific modifiers
const moodModifiers: Record<
  string,
  {
    intensity: string[];
    atmospheres: string[];
    energy: string[];
    focus: string[];
  }
> = {
  epic: {
    intensity: ['epically', 'heroically', 'legendarily', 'majestically'],
    atmospheres: [
      'grand and awe-inspiring',
      'legendary and monumental',
      'epic and dramatic',
    ],
    energy: ['overwhelming power', 'legendary force', 'epic energy'],
    focus: ['commanding attention', 'dominating the scene', 'radiating power'],
  },
  serene: {
    intensity: ['peacefully', 'tranquilly', 'serenely', 'calmly'],
    atmospheres: [
      'peaceful and harmonious',
      'tranquil and serene',
      'calm and balanced',
    ],
    energy: ['gentle energy', 'peaceful force', 'serene power'],
    focus: ['peaceful presence', 'harmonious aura', 'calm demeanor'],
  },
  mysterious: {
    intensity: ['mysteriously', 'enigmaticly', 'cryptically', 'secretively'],
    atmospheres: [
      'mysterious and enigmatic',
      'cryptic and secretive',
      'mystical and unknown',
    ],
    energy: ['mysterious energy', 'enigmatic force', 'cryptic power'],
    focus: ['mysterious presence', 'enigmatic aura', 'secretive nature'],
  },
  dynamic: {
    intensity: ['dynamically', 'energetically', 'vigorously', 'powerfully'],
    atmospheres: [
      'dynamic and energetic',
      'vigorous and powerful',
      'active and intense',
    ],
    energy: ['dynamic energy', 'vigorous force', 'powerful energy'],
    focus: ['dynamic presence', 'energetic aura', 'powerful stance'],
  },
};

const artStyleDirectives: string[] = [
  'highly detailed yet stylized rendering',
  'dynamic energy effects and elemental emphasis',
  'dramatic color harmony and depth',
  'fine collectible card illustration quality',
  'professional TCG artwork standards',
  'vibrant colors with excellent contrast',
  'clean composition with clear focal point',
];

const negativePrompts =
  'no text, no words, no watermarks, not blurry, no humans, no borders, ugly, deformed, disfigured, no branding, low quality, pixelated, distorted, oversaturated, under saturated, poor lighting, bad anatomy, extra limbs, missing limbs, floating limbs, disconnected limbs, malformed hands, blur, out of focus, long neck, long body, mutated hands and bad fingers, out of frame, blender, doll, cropped, low-res, close-up, poorly-drawn face, out of frame double, two heads, blurred, ugly, disfigured, too many limbs, deformed, repetitive, black and white, grainy, extra limbs, bad anatomy, high pass filter, airbrush, portrait, zoomed, soft light, smooth skin, closeup, deformed, extra limbs, extra fingers, mutated hands, bad anatomy, bad proportions, blind, bad eyes, ugly eyes, dead eyes, blur, vignette, out of shot, out of focus, gaussian, closeup, monochrome, grainy, noisy, text, writing, watermark, logo, oversaturation, over saturation, over shadow';

// --- Type descriptors (enhanced coherence and flow) ---
const typeDescriptors: Record<
  number,
  {
    env: string[];
    action: string[];
    atmospheres: string[];
    energy: string[];
    personality: string[];
  }
> = {
  1: {
    // Grass
    env: [
      'within lush verdant forests',
      'amidst blooming meadows',
      'surrounded by ancient trees',
    ],
    action: [
      "channeling nature's energy",
      'summoning vines and growth',
      "harnessing earth's power",
    ],
    atmospheres: [
      'natural and harmonious',
      'vibrant with life',
      'connected to the earth',
    ],
    energy: [
      'vital life force',
      'natural growth energy',
      "earth's nurturing power",
    ],
    personality: [
      'nurturing and protective',
      'growth-oriented and resilient',
      'connected to nature',
    ],
  },
  2: {
    // Fire
    env: [
      'before erupting volcanoes',
      'surrounded by blazing infernos',
      'upon scorched rocky plains',
    ],
    action: [
      'unleashing torrents of flame',
      'summoning pillars of fire',
      'charging through burning embers',
    ],
    atmospheres: [
      'fiery and destructive',
      'volatile and intense',
      'apocalyptic and fierce',
    ],
    energy: ['burning passion', 'destructive force', 'consuming power'],
    personality: [
      'passionate and intense',
      'destructive and powerful',
      'uncontrollable and fierce',
    ],
  },
  3: {
    // Water
    env: [
      'beneath crashing waves',
      'beside crystal waterfalls',
      'across endless ocean horizons',
    ],
    action: [
      'surging with tidal force',
      'weaving streams of water',
      'diving with elegance',
    ],
    atmospheres: [
      'flowing and tranquil',
      'mysterious depths',
      'calm yet powerful',
    ],
    energy: ['flowing adaptability', 'deep wisdom', 'tidal force'],
    personality: [
      'adaptable and flowing',
      'wise and mysterious',
      'calm yet powerful',
    ],
  },
  4: {
    // Lightning
    env: [
      'amidst storm-lashed skies',
      'upon crackling power grids',
      'surrounded by neon lightning arcs',
    ],
    action: [
      'channeling arcs of lightning',
      'radiating sparks',
      'launching thunderous blasts',
    ],
    atmospheres: [
      'charged and explosive',
      'electric tension',
      'high-energy intensity',
    ],
    energy: ['electric speed', 'lightning force', 'storm power'],
    personality: [
      'fast and unpredictable',
      'energetic and intense',
      'powerful and shocking',
    ],
  },
  5: {
    // Psychic
    env: [
      'within ethereal dreamscapes',
      'amidst floating crystals',
      'surrounded by psychic energy fields',
    ],
    action: [
      'projecting psychic waves',
      'manipulating reality',
      'floating with telekinetic power',
    ],
    atmospheres: [
      'mystical and otherworldly',
      'dreamlike and surreal',
      'psychically charged',
    ],
    energy: ['psychic force', 'reality-bending power', 'mind energy'],
    personality: [
      'mysterious and wise',
      'otherworldly and ethereal',
      'psychically gifted',
    ],
  },
  6: {
    // Fighting
    env: [
      'within ancient dojos',
      'amidst rocky training grounds',
      'surrounded by battle scars',
    ],
    action: [
      'executing martial arts moves',
      'charging with fighting spirit',
      'delivering powerful strikes',
    ],
    atmospheres: [
      'intense and focused',
      'disciplined and strong',
      'battle-ready and determined',
    ],
    energy: ['fighting spirit', 'martial power', 'battle force'],
    personality: [
      'disciplined and focused',
      'strong and determined',
      'battle-hardened',
    ],
  },
  7: {
    // Dark
    env: [
      'within shadowy realms',
      'amidst corrupted landscapes',
      'surrounded by darkness',
    ],
    action: [
      'manipulating shadows',
      'corrupting with dark energy',
      'emerging from the void',
    ],
    atmospheres: [
      'sinister and mysterious',
      'corrupted and malevolent',
      'dark and foreboding',
    ],
    energy: ['shadow force', 'corrupting power', 'dark energy'],
    personality: [
      'sinister and mysterious',
      'corrupted and malevolent',
      'dark and foreboding',
    ],
  },
  8: {
    // Metal
    env: [
      'within industrial complexes',
      'amidst metallic structures',
      'surrounded by steel and chrome',
    ],
    action: [
      'transforming with metallic power',
      'forging with steel strength',
      'resonating with metal energy',
    ],
    atmospheres: [
      'industrial and powerful',
      'metallic and unyielding',
      'strong and resilient',
    ],
    energy: ['metallic force', 'steel power', 'industrial energy'],
    personality: [
      'strong and resilient',
      'unyielding and determined',
      'industrial and powerful',
    ],
  },
  9: {
    // Dragon
    env: [
      'within ancient dragon lairs',
      'amidst mystical ruins',
      'surrounded by dragon energy',
    ],
    action: [
      'unleashing dragon breath',
      'soaring with majestic wings',
      'commanding ancient power',
    ],
    atmospheres: [
      'legendary and majestic',
      'ancient and powerful',
      'dragon-like and awe-inspiring',
    ],
    energy: ['dragon force', 'ancient power', 'legendary energy'],
    personality: [
      'legendary and majestic',
      'ancient and wise',
      'powerful and awe-inspiring',
    ],
  },
  10: {
    // Fairy
    env: [
      'within enchanted gardens',
      'amidst magical forests',
      'surrounded by fairy dust',
    ],
    action: [
      'casting fairy spells',
      'dancing with ethereal grace',
      'spreading magical energy',
    ],
    atmospheres: [
      'magical and enchanting',
      'ethereal and graceful',
      'whimsical and pure',
    ],
    energy: ['fairy magic', 'enchanted power', 'ethereal energy'],
    personality: [
      'magical and enchanting',
      'ethereal and graceful',
      'whimsical and pure',
    ],
  },
  11: {
    // Colorless
    env: [
      'within neutral landscapes',
      'amidst balanced environments',
      'surrounded by pure energy',
    ],
    action: [
      'channeling pure power',
      'balancing all elements',
      'manifesting universal energy',
    ],
    atmospheres: [
      'balanced and pure',
      'universal and harmonious',
      'neutral and adaptable',
    ],
    energy: ['pure force', 'balanced power', 'universal energy'],
    personality: [
      'balanced and pure',
      'universal and harmonious',
      'neutral and adaptable',
    ],
  },
  // fallback: normal/neutral
  0: {
    env: [
      'upon grassy meadows',
      'within tranquil forests',
      'beneath starlit skies',
    ],
    action: [
      'standing proudly',
      'interacting peacefully',
      'showcasing natural grace',
    ],
    atmospheres: ['calm and balanced', 'serene', 'majestic and timeless'],
    energy: ['natural force', 'peaceful power', 'timeless energy'],
    personality: [
      'natural and peaceful',
      'serene and balanced',
      'timeless and graceful',
    ],
  },
};

// --- Full coherent element selector ---
function selectCoherentElements(
  seedBase: string,
  useSeeded: boolean,
  typeId: number,
  _rarity: Rarity,
) {
  const pick = <T>(arr: T[], key: string, fallback: T) =>
    useSeeded ? seededPick(arr, key, fallback) : chooseRandom(arr);

  // Defensive lookup with comprehensive fallback chain
  let typeSet = typeDescriptors[typeId];

  if (!typeSet) {
    console.warn(
      `[selectCoherentElements] Invalid typeId ${typeId}, attempting fallbacks`,
    );
    // Try common fallbacks: Colorless (11), then default (0)
    typeSet = typeDescriptors[11] || typeDescriptors[0];

    if (!typeSet) {
      console.error(
        `[selectCoherentElements] No valid typeDescriptors found for typeId ${typeId}`,
      );
      // Create emergency fallback
      typeSet = {
        env: ['in a mystical realm'],
        action: ['standing proudly'],
        atmospheres: ['mysterious and captivating'],
        energy: ['ancient power'],
        personality: ['wise and noble'],
      };
    }
  }

  // Ensure all required properties exist with fallbacks
  // Handle backward compatibility for the atmosphere -> atmospheres property rename
  const atmospheres = typeSet.atmospheres ||
    (typeSet as any).atmosphere || ['calm and balanced'];

  typeSet = {
    env: typeSet.env || ['in a neutral environment'],
    action: typeSet.action || ['standing calmly'],
    atmospheres: atmospheres,
    energy: typeSet.energy || ['peaceful energy'],
    personality: typeSet.personality || ['serene and noble'],
  };

  // Type-specific generic elements that complement the type descriptors
  const typeSpecificGeneric: Record<
    number,
    {
      camera: string[];
      lighting: string[];
      weather: string[];
      colorTone: string[];
      composition: string[];
      texture: string[];
      background: string[];
    }
  > = {
    1: {
      // Grass
      camera: [
        "nature's perspective shot",
        'forest canopy view',
        'ground-level intimate shot',
      ],
      lighting: [
        'dappled sunlight',
        'golden forest glow',
        'natural ambient lighting',
      ],
      weather: ['under clear skies', 'amid gentle breezes', 'in soft sunlight'],
      colorTone: [
        'vibrant emerald greens',
        'rich earth tones',
        'golden sunlight accents',
      ],
      composition: [
        'rule of thirds with natural framing',
        'centered showcase with organic elements',
      ],
      texture: [
        'detailed leaf patterns',
        'rough bark textures',
        'soft moss details',
      ],
      background: [
        'lush forest backdrop',
        'meadow landscape',
        'ancient tree silhouettes',
      ],
    },
    2: {
      // Fire
      camera: [
        'dynamic action shot',
        'dramatic close-up',
        'low-angle heroic perspective',
      ],
      lighting: [
        'fiery glow',
        'dramatic orange lighting',
        'intense warm highlights',
      ],
      weather: [
        'under stormy skies',
        'amid smoke and ash',
        'in scorching heat',
      ],
      colorTone: [
        'burning orange and red',
        'fiery crimson highlights',
        'golden flame accents',
      ],
      composition: ['dynamic diagonal framing', 'centered with flame effects'],
      texture: [
        'scorched earth patterns',
        'flame-like textures',
        'charred surface details',
      ],
      background: [
        'volcanic landscape',
        'burning inferno backdrop',
        'smoldering ruins',
      ],
    },
    3: {
      // Water
      camera: [
        'flowing motion shot',
        'underwater perspective',
        'reflection-focused angle',
      ],
      lighting: [
        'aquatic blue glow',
        'underwater lighting',
        'reflective surface highlights',
      ],
      weather: [
        'amid gentle rain',
        'under cloudy skies',
        'in misty conditions',
      ],
      colorTone: ['deep ocean blues', 'crystal clear tones', 'aquatic shimmer'],
      composition: [
        'flowing diagonal lines',
        'reflection symmetry',
        'water-focused framing',
      ],
      texture: [
        'smooth water surfaces',
        'rippling wave patterns',
        'crystalline textures',
      ],
      background: ['ocean horizon', 'waterfall backdrop', 'underwater scene'],
    },
    4: {
      // Lightning
      camera: [
        'electric action shot',
        'storm perspective',
        'lightning-focused angle',
      ],
      lighting: [
        'electric blue glow',
        'storm lighting',
        'lightning flash highlights',
      ],
      weather: [
        'amid thunderstorm',
        'under storm clouds',
        'in electric atmosphere',
      ],
      colorTone: [
        'electric blue and yellow',
        'storm gray tones',
        'lightning white highlights',
      ],
      composition: [
        'dynamic zigzag framing',
        'lightning bolt symmetry',
        'storm-focused composition',
      ],
      texture: [
        'electric discharge patterns',
        'storm cloud textures',
        'lightning bolt details',
      ],
      background: [
        'stormy sky backdrop',
        'lightning storm scene',
        'electric field effects',
      ],
    },
    5: {
      // Psychic
      camera: ['ethereal perspective', 'dreamlike angle', 'mystical viewpoint'],
      lighting: ['psychic purple glow', 'ethereal lighting', 'mystical aura'],
      weather: [
        'in dreamlike atmosphere',
        'amid floating particles',
        'under mystical skies',
      ],
      colorTone: [
        'psychic purple and pink',
        'ethereal pastels',
        'mystical shimmer',
      ],
      composition: [
        'floating composition',
        'mystical symmetry',
        'dreamlike framing',
      ],
      texture: [
        'crystalline patterns',
        'ethereal textures',
        'mystical energy details',
      ],
      background: [
        'dreamscape backdrop',
        'floating crystal scene',
        'mystical realm',
      ],
    },
    6: {
      // Fighting
      camera: ['action combat shot', 'dynamic angle', 'battle perspective'],
      lighting: ['dramatic spotlighting', 'intense lighting', 'battle glow'],
      weather: [
        'under clear skies',
        'amid dust clouds',
        'in training atmosphere',
      ],
      colorTone: ['bold earth tones', 'strong contrast', 'battle-worn colors'],
      composition: [
        'dynamic action framing',
        'power stance composition',
        'battle-ready pose',
      ],
      texture: [
        'rough training surfaces',
        'battle-worn textures',
        'muscular details',
      ],
      background: ['dojo backdrop', 'training ground scene', 'battle arena'],
    },
    7: {
      // Dark
      camera: ['shadowy perspective', 'dark angle', 'sinister viewpoint'],
      lighting: ['dark moody lighting', 'shadow highlights', 'sinister glow'],
      weather: ['in darkness', 'amid shadows', 'under night skies'],
      colorTone: [
        'deep purples and blacks',
        'shadow tones',
        'sinister highlights',
      ],
      composition: ['shadowy framing', 'dark symmetry', 'sinister composition'],
      texture: ['shadow patterns', 'dark textures', 'corrupted details'],
      background: [
        'shadow realm backdrop',
        'dark landscape',
        'corrupted scene',
      ],
    },
    8: {
      // Metal
      camera: ['industrial perspective', 'metallic angle', 'steel viewpoint'],
      lighting: [
        'metallic reflections',
        'industrial lighting',
        'steel highlights',
      ],
      weather: [
        'in industrial atmosphere',
        'amid steel structures',
        'under factory skies',
      ],
      colorTone: [
        'metallic grays and silvers',
        'steel tones',
        'chrome highlights',
      ],
      composition: [
        'geometric framing',
        'industrial symmetry',
        'metallic composition',
      ],
      texture: ['metallic patterns', 'steel textures', 'industrial details'],
      background: ['factory backdrop', 'steel landscape', 'industrial scene'],
    },
    9: {
      // Dragon
      camera: ['majestic perspective', 'legendary angle', 'dragon viewpoint'],
      lighting: ['dragon fire glow', 'majestic lighting', 'legendary aura'],
      weather: [
        'in mystical atmosphere',
        'amid dragon energy',
        'under ancient skies',
      ],
      colorTone: [
        'dragon gold and red',
        'majestic tones',
        'legendary highlights',
      ],
      composition: [
        'majestic framing',
        'legendary symmetry',
        'dragon pose composition',
      ],
      texture: [
        'dragon scale patterns',
        'majestic textures',
        'legendary details',
      ],
      background: [
        'dragon lair backdrop',
        'ancient ruins scene',
        'legendary realm',
      ],
    },
    10: {
      // Fairy
      camera: ['enchanted perspective', 'magical angle', 'fairy viewpoint'],
      lighting: ['fairy dust glow', 'magical lighting', 'enchanted aura'],
      weather: [
        'in magical atmosphere',
        'amid fairy dust',
        'under enchanted skies',
      ],
      colorTone: [
        'fairy pastels and pinks',
        'magical tones',
        'enchanted highlights',
      ],
      composition: [
        'magical framing',
        'fairy symmetry',
        'enchanted composition',
      ],
      texture: ['fairy wing patterns', 'magical textures', 'enchanted details'],
      background: [
        'enchanted garden backdrop',
        'fairy realm scene',
        'magical forest',
      ],
    },
    11: {
      // Colorless
      camera: ['balanced perspective', 'neutral angle', 'pure viewpoint'],
      lighting: ['pure white glow', 'balanced lighting', 'neutral highlights'],
      weather: [
        'in pure atmosphere',
        'amid balanced elements',
        'under clear skies',
      ],
      colorTone: [
        'pure whites and grays',
        'balanced tones',
        'neutral highlights',
      ],
      composition: ['balanced framing', 'pure symmetry', 'neutral composition'],
      texture: ['pure patterns', 'balanced textures', 'neutral details'],
      background: ['pure backdrop', 'balanced landscape', 'neutral scene'],
    },
  };

  // Defensive lookup for generic elements with fallback chain
  let generic =
    typeSpecificGeneric[typeId] ||
    typeSpecificGeneric[11] ||
    typeSpecificGeneric[0];

  if (!generic) {
    console.warn(
      `[selectCoherentElements] No generic elements found for typeId ${typeId}, using emergency fallback`,
    );
    // Emergency fallback generic elements
    generic = {
      camera: ['portrait perspective'],
      lighting: ['natural lighting'],
      weather: ['clear conditions'],
      colorTone: ['balanced colors'],
      composition: ['centered composition'],
      texture: ['smooth details'],
      background: ['neutral backdrop'],
    };
  }

  // Defensive property access with graceful fallbacks
  const safeGet = <T>(arr: T[] | undefined, fallback: T): T[] =>
    Array.isArray(arr) && arr.length > 0 ? arr : [fallback];

  return {
    environment: pick(
      safeGet(typeSet.env, 'in a neutral environment'),
      `env:${seedBase}`,
      safeGet(typeSet.env, 'in a neutral environment')[0],
    ),
    action: pick(
      safeGet(typeSet.action, 'standing calmly'),
      `act:${seedBase}`,
      safeGet(typeSet.action, 'standing calmly')[0],
    ),
    atmosphere: pick(
      safeGet(typeSet.atmospheres, 'calm and balanced'),
      `atm:${seedBase}`,
      safeGet(typeSet.atmospheres, 'calm and balanced')[0],
    ),
    energy: pick(
      safeGet(typeSet.energy, 'peaceful energy'),
      `eng:${seedBase}`,
      safeGet(typeSet.energy, 'peaceful energy')[0],
    ),
    personality: pick(
      safeGet(typeSet.personality, 'serene and noble'),
      `per:${seedBase}`,
      safeGet(typeSet.personality, 'serene and noble')[0],
    ),
    camera: pick(
      safeGet(generic.camera, 'portrait perspective'),
      `cam:${seedBase}`,
      safeGet(generic.camera, 'portrait perspective')[0],
    ),
    lighting: pick(
      safeGet(generic.lighting, 'natural lighting'),
      `lit:${seedBase}`,
      safeGet(generic.lighting, 'natural lighting')[0],
    ),
    weather: pick(
      safeGet(generic.weather, 'clear conditions'),
      `wth:${seedBase}`,
      safeGet(generic.weather, 'clear conditions')[0],
    ),
    colorTone: pick(
      safeGet(generic.colorTone, 'balanced colors'),
      `col:${seedBase}`,
      safeGet(generic.colorTone, 'balanced colors')[0],
    ),
    composition: pick(
      safeGet(generic.composition, 'centered composition'),
      `cmp:${seedBase}`,
      safeGet(generic.composition, 'centered composition')[0],
    ),
    texture: pick(
      safeGet(generic.texture, 'smooth details'),
      `tex:${seedBase}`,
      safeGet(generic.texture, 'smooth details')[0],
    ),
    background: pick(
      safeGet(generic.background, 'neutral backdrop'),
      `bg:${seedBase}`,
      safeGet(generic.background, 'neutral backdrop')[0],
    ),
  };
}

// --- Optimized generator (enhanced uniqueness) ---
export const generateImagePrompt = (
  pokemonName: string,
  typeId: number,
  rarity: Rarity,
  options?: PromptOptions,
): { prompt: string; negativePrompt: string } => {
  try {
    // Input validation and sanitization
    const safePokemonName = pokemonName || 'MysteryMon';
    const safeTypeId =
      typeof typeId === 'number' && typeId >= 0 && typeId <= 11 ? typeId : 11; // Default to Colorless
    const safeRarity = (['common', 'uncommon', 'rare'] as const).includes(
      rarity,
    )
      ? rarity
      : 'common';

    console.log(
      `[generateImagePrompt] Processing: ${safePokemonName}, typeId: ${safeTypeId}, rarity: ${safeRarity}`,
    );

    const rarityFinish =
      safeRarity === 'rare'
        ? 'legendary collectible card showcase with radiant holographic foil finish, shimmering with prismatic light'
        : safeRarity === 'uncommon'
        ? 'premium glossy finish, subtle aura effects highlighting its presence'
        : 'classic matte collectible finish with timeless colors';

    const seedBase = `${
      options?.packSlug || ''
    }|${safePokemonName}|${safeTypeId}|${safeRarity}`;
    const useSeeded = Boolean(options?.packSlug);

    let el;
    try {
      el = selectCoherentElements(seedBase, useSeeded, safeTypeId, safeRarity);
    } catch (error) {
      console.error(
        '[generateImagePrompt] Error in selectCoherentElements:',
        error,
      );
      // Emergency fallback elements
      el = {
        environment: 'in a mystical realm',
        action: 'standing proudly',
        atmosphere: 'mysterious and captivating',
        energy: 'ancient power',
        personality: 'wise and noble',
        camera: 'portrait perspective',
        lighting: 'natural lighting',
        weather: 'clear conditions',
        colorTone: 'balanced colors',
        composition: 'centered composition',
        texture: 'smooth details',
        background: 'neutral backdrop',
      };
    }

    // Artist blending
    let artistStatement: string;
    const blendThreshold = useSeeded
      ? (hashStringToInt(`blend:${seedBase}`) % 100) / 100
      : Math.random();
    if (blendThreshold < 0.5 && artistStyles.length >= 2) {
      const a1 = useSeeded
        ? seededPick(artistStyles, `a1:${seedBase}`)
        : chooseRandom(artistStyles);
      let a2 = useSeeded
        ? seededPick(artistStyles, `a2:${seedBase}`)
        : chooseRandom(artistStyles);
      while (a1 === a2) {
        a2 = useSeeded
          ? seededPick(artistStyles, `a2b:${seedBase}${a2}`)
          : chooseRandom(artistStyles);
      }
      artistStatement = `blending ${a1} and ${a2}`;
    } else {
      const solo = useSeeded
        ? seededPick(artistStyles, `a0:${seedBase}`)
        : chooseRandom(artistStyles);
      artistStatement = `in the style of ${solo}`;
    }

    // Create a more coherent and type-specific prompt
    const typeNames = [
      'Grass', // 1
      'Fire', // 2
      'Water', // 3
      'Lightning', // 4
      'Psychic', // 5
      'Fighting', // 6
      'Dark', // 7
      'Metal', // 8
      'Dragon', // 9
      'Fairy', // 10
      'Colorless', // 11
    ];

    // Use safe index lookup (typeId 0 maps to index 0, typeId 1 maps to index 0, etc.)
    const getTypeName = (id: number): string => {
      if (id === 0) return typeNames[0] || 'Colorless'; // Map 0 to Grass
      if (id >= 1 && id <= 11) return typeNames[id - 1] || 'Colorless';
      return 'Colorless'; // Fallback for invalid IDs
    };

    const typeName = getTypeName(safeTypeId);

    // Enhanced rarity-specific modifiers for better coherence
    const rarityModifiers: Record<
      Rarity,
      {
        intensity: string;
        presence: string;
        effect: string;
      }
    > = {
      rare: {
        intensity: 'powerfully, dramatically, majestically',
        presence: 'commanding presence, legendary aura, mystical power',
        effect: 'radiant energy, prismatic glow, cosmic force',
      },
      uncommon: {
        intensity: 'skillfully, gracefully, elegantly',
        presence: 'notable presence, distinguished aura, refined power',
        effect: 'subtle energy, gentle glow, natural force',
      },
      common: {
        intensity: 'naturally, simply, authentically',
        presence: 'friendly presence, approachable aura, balanced power',
        effect: 'steady energy, warm glow, grounded force',
      },
    };

    const modifiers = rarityModifiers[safeRarity] || rarityModifiers['common'];
    // intensity modifier calculation removed as it's not currently used
    const presence = useSeeded
      ? seededPick(modifiers.presence.split(', '), `pre:${seedBase}`)
      : chooseRandom(modifiers.presence.split(', '));
    const effect = useSeeded
      ? seededPick(modifiers.effect.split(', '), `eff:${seedBase}`)
      : chooseRandom(modifiers.effect.split(', '));

    // Enhanced mood integration
    const mood =
      options?.mood ||
      (useSeeded
        ? seededPick(
            ['epic', 'serene', 'mysterious', 'dynamic'],
            `mood:${seedBase}`,
          )
        : chooseRandom(['epic', 'serene', 'mysterious', 'dynamic']));
    let moodMods = moodModifiers[mood] ||
      moodModifiers['serene'] || {
        intensity: ['calmly', 'peacefully'],
        atmospheres: ['calm and balanced', 'peaceful and harmonious'],
        energy: ['gentle energy', 'peaceful force'],
        focus: ['peaceful presence', 'calm demeanor'],
      }; // Enhanced fallback

    // Handle backward compatibility for atmosphere -> atmospheres property rename
    if (!moodMods.atmospheres && (moodMods as any).atmosphere) {
      moodMods = {
        ...moodMods,
        atmospheres: (moodMods as any).atmosphere,
      };
    }

    // Debug logging to identify the issue
    if (!moodMods || !moodMods.atmospheres) {
      console.error(`[generateImagePrompt] Invalid moodMods structure:`, {
        mood,
        moodMods,
        available: Object.keys(moodModifiers),
        hasOldProp: !!(moodMods as any)?.atmosphere,
      });
    }

    const moodIntensity = useSeeded
      ? seededPick(moodMods.intensity || ['calmly'], `moodInt:${seedBase}`)
      : chooseRandom(moodMods.intensity || ['calmly']);
    const moodAtmosphere = useSeeded
      ? seededPick(
          moodMods.atmospheres || ['calm and balanced'],
          `moodAtm:${seedBase}`,
        )
      : chooseRandom(moodMods.atmospheres || ['calm and balanced']);
    const moodEnergy = useSeeded
      ? seededPick(moodMods.energy || ['gentle energy'], `moodEng:${seedBase}`)
      : chooseRandom(moodMods.energy || ['gentle energy']);
    const moodFocus = useSeeded
      ? seededPick(
          moodMods.focus || ['peaceful presence'],
          `moodFocus:${seedBase}`,
        )
      : chooseRandom(moodMods.focus || ['peaceful presence']);

    // Enhanced prompt with personality and energy integration
    const prompt = [
      // Main subject and action - clear and direct with enhanced personality
      `A ${safeRarity} ${typeName.toLowerCase()} pokemon inspired card illustration featuring ${safePokemonName}, ${moodIntensity} ${
        el.action
      } ${el.environment} ${el.weather}, embodying ${el.personality}.`,

      // Visual details - focused on the Pokemon's appearance and positioning with energy
      `${safePokemonName} displays ${el.texture} with ${el.colorTone}, radiating ${el.energy}, positioned in ${el.composition} and captured from ${el.camera} perspective, illuminated by ${el.lighting}.`,

      // Atmosphere and background - setting the mood and context with enhanced focus
      `The ${moodAtmosphere} scene is enhanced by ${
        el.background
      }, creating a ${typeName.toLowerCase()} elemental environment where ${safePokemonName} is ${moodFocus} with ${moodEnergy}.`,

      // Artistic style and finish - professional card quality with enhanced presence
      `Rendered ${artistStatement} with ${artStyleDirectives.join(
        ', ',
      )}, finished with ${rarityFinish} and ${effect}, showcasing ${safePokemonName}'s ${presence}.`,
    ].join(' ');

    return {
      prompt,
      negativePrompt: negativePrompts,
    };
  } catch (error) {
    console.error(
      '[generateImagePrompt] Critical error, using emergency fallback:',
      error,
    );
    // Emergency fallback prompt
    const emergencyPrompt = `${
      pokemonName || 'MysteryMon'
    } Pokemon, standing proudly in a mystical realm, mysterious and captivating atmosphere, ancient power energy, wise and noble personality, portrait perspective, natural lighting, clear conditions, balanced colors, centered composition, smooth details, neutral backdrop, rendered in the style of Ken Sugimori with highly detailed yet stylized rendering, classic matte collectible finish with timeless colors, showcasing the Pokemon's friendly presence.`;

    return {
      prompt: emergencyPrompt,
      negativePrompt: negativePrompts,
    };
  }
};

export function getRarityPrompt(_rarity: string): string {
  return '';
}
