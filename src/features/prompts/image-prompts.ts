type Rarity = 'common' | 'uncommon' | 'rare';

const chooseRandom = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

// Emotion states that influence the overall mood
const emotionalStates: string[] = [
  'fierce and determined', 'serene and peaceful', 'playful and mischievous', 'wise and ancient',
  'protective and loyal', 'mysterious and enigmatic', 'energetic and spirited', 'calm and collected',
  'proud and majestic', 'curious and inquisitive', 'gentle and nurturing', 'wild and untamed',
];

// Weather conditions for environmental coherence
const weatherConditions: string[] = [
  'during a gentle rainfall', 'under clear starlit skies', 'in swirling mist', 'amid floating cherry blossoms',
  'during a thunderstorm', 'in brilliant sunshine', 'under an aurora display', 'in a snowfall',
  'during twilight hours', 'in morning dew', 'under storm clouds', 'in a sandstorm',
];

// Expanded color palettes for greater variety
const colorPalettes: Record<string, string[]> = {
  warm: ['golden amber tones', 'rich crimson highlights', 'warm sunset hues', 'bronze and copper accents', 'fiery orange gradients', 'molten lava reds'],
  cool: ['deep sapphire blues', 'silver moonlight tones', 'icy crystalline colors', 'ethereal purple shades', 'arctic frost whites', 'midnight navy depths'],
  earth: ['rich forest greens', 'warm earth browns', 'stone gray textures', 'autumn leaf colors', 'desert sand tones', 'moss and lichen greens'],
  mystical: ['iridescent rainbow effects', 'otherworldly glowing colors', 'prismatic light refractions', 'cosmic nebula hues', 'spectral aurora lights', 'dimensional portal colors'],
  monochrome: ['dramatic black and white contrast', 'sepia vintage tones', 'charcoal sketch effects', 'ink wash gradients', 'silver metallic sheen', 'obsidian darkness'],
  electric: ['brilliant yellow energy', 'crackling blue lightning', 'neon electric cyan', 'plasma discharge whites', 'storm-charged purples'],
  nature: ['vibrant leaf greens', 'blooming flower pinks', 'bark brown textures', 'morning dew sparkles', 'pollen golden mists'],
  aquatic: ['ocean blue depths', 'coral reef colors', 'seafoam greens', 'pearl white luminescence', 'tropical teal shimmers'],
  volcanic: ['magma red flows', 'ash gray clouds', 'pumice stone textures', 'sulfur yellow accents', 'ember orange glows'],
  celestial: ['starlight silver', 'cosmic purple voids', 'solar gold radiance', 'meteor trail blues', 'galaxy spiral colors'],
  toxic: ['venomous purple hues', 'acidic green tints', 'warning yellow highlights', 'corroded metal grays', 'biohazard orange'],
};

// Composition rules for better visual structure
const compositionTechniques: string[] = [
  'rule of thirds positioning', 'spiral composition leading to the subject', 'triangular balance arrangement',
  'golden ratio proportions', 'symmetrical reflection layout', 'diagonal movement lines',
  'framing with natural elements', 'foreground-midground-background layering',
];

// Texture and surface details for tactile quality
const textureDetails: string[] = [
  'with intricate scale patterns', 'showing soft fur textures', 'featuring crystalline surfaces',
  'with weathered battle scars', 'displaying metallic sheen', 'showing flowing energy auras',
  'with ancient runic markings', 'featuring translucent qualities', 'showing elemental particle effects',
];

// Background complexity levels for environmental coherence
const backgroundComplexity: Record<Rarity, string[]> = {
  common: ['simple gradient backdrop', 'minimal environmental hints', 'soft bokeh background'],
  uncommon: ['detailed environmental scene', 'atmospheric depth layers', 'rich textural backgrounds'],
  rare: ['elaborate fantasy landscape', 'multiple environmental layers', 'cinematic depth of field', 'magical particle effects'],
};

const typeEnvironments: Record<number, string[]> = {
  1: ['in a lush, ancient forest', 'amidst giant, glowing mushrooms', 'in a sun-dappled jungle', 'in a blooming flower meadow', 'within a bamboo grove', 'in a moss-covered cave'],
  2: ['in a volcanic landscape', 'inside a roaring inferno', 'on a scorched battlefield', 'in a desert of glass and flame', 'within a molten forge', 'on a fire-swept savanna'],
  3: ['in a deep ocean environment', 'near a vibrant coral reef', 'on a storm-tossed sea', 'in an underwater cavern', 'by a frozen glacier lake', 'in a tropical lagoon'],
  4: ['in a stormy field crackling with electricity', 'atop a skyscraper during a thunderstorm', 'inside a high-tech power plant', 'in a tesla coil laboratory', 'within an aurora storm', 'on an electric crystal formation'],
  5: ['in a mystical, otherworldly dimension', 'in a swirling psychic vortex', 'in a silent, meditative shrine', 'within a mind palace', 'in a floating meditation chamber', 'among levitating crystal formations'],
  6: ['in a rugged, mountainous dojo', 'in a brutalist, concrete training ground', 'shattering a boulder with one punch', 'in an ancient colosseum', 'on a warrior\'s training peak', 'in a stone circle arena'],
  7: ['in a shadowy, mysterious alley', 'under a full moon in a haunted graveyard', 'in a neon-lit, cyberpunk city', 'in a toxic waste facility', 'within a poisonous swamp', 'in a laboratory filled with green vapors'],
  8: ['in a futuristic, metallic factory', 'in a polished chrome tunnel', 'on a floating island of scrap metal', 'in a steampunk workshop', 'within a gear-filled clocktower', 'in an abandoned robot graveyard'],
  9: ['in a sky-high, celestial temple', 'soaring through a dragon-filled canyon', 'guarding a mythical, ancient ruin', 'on a floating sky island', 'within cloud formations', 'atop a wind-carved spire'],
  10: ['in an enchanted, sparkling meadow', 'dancing under a shimmering aurora', 'in a whimsical, fairy-tale castle', 'in a crystal garden', 'within a rainbow bridge', 'in a magical flower sanctuary'],
  11: ['in a vibrant, natural habitat', 'on a serene, grassy plain', 'in a bustling, modern city square', 'in a cozy cottage garden', 'on a peaceful farmland', 'in a suburban neighborhood park'],
};

const dynamicActions: string[] = [
  'unleashing a powerful attack',
  'standing majestically',
  'in a dynamic battle-ready pose',
  'leaping into action',
  'preparing a finishing move',
  'defending its territory',
  'mid-transformation',
  'emerging from the shadows',
];

const atmosphericModifiers: string[] = [
  'serene', 'menacing', 'epic', 'mysterious', 'whimsical', 'dramatic', 'eerie', 'chaotic',
];

const cameraEffects: string[] = [
  'dynamic low-angle shot', 'dramatic close-up', 'cinematic wide shot', 'action-packed motion blur', 'fisheye lens perspective',
];

const lightingEffects: string[] = [
  'golden hour lighting', 'eerie moonlight', 'dramatic backlighting', 'soft, diffused light', 'harsh, direct sunlight', 'neon-drenched glow',
];

const artistStyles: string[] = [
  // Classic & Foundational
  'Mitsuhiro Arita', 'Ken Sugimori', 'Kagemaru Himeno', 'Atsuko Nishida', 'Keiji Kinebuchi',
  // Unique & Stylized
  'Tomokazu Komiya', 'Yuka Morii', 'Shinji Kanda', 'sowsow', 'Asako Ito', 'Miki Tanaka',
  // Modern & Dynamic
  'Akira Egawa', 'Naoki Saito', 'Hitoshi Ariga', '5ban Graphics', 'NC Empire', 'PLANETA Tsuji',
  // Painterly & Soft
  'GOSSAN', 'nagimiso', 'Tika Matsuno', 'Pani Kobayashi', 'Yuu Nishida', 'kirisAki',
  // Cute & Whimsical
  '0313', 'OKACHEKE', 'hatachu', 'Teeziro', 'HYOGONOSUKE', 'Sekio',
  // Recent & Popular
  'Souichirou Gunjima', 'kurumitsu', 'Shibuzoh.', 'Narumi Sato', 'Jiro Sasumo', 'Kouki Saitou',
];

const artStyleDirectives: string[] = [
  'official Pokémon TCG art style',
  'vibrant colors, clean lines',
  'dynamic and energetic',
  'detailed and intricate',
  'painterly and textured',
];

const negativePrompts = 'no text, no words, no watermarks, not blurry, no humans, no borders, ugly, deformed, disfigured';

type PromptOptions = { packSlug?: string };

// Deterministic but name-less pack influence: derive seeded picks from existing templates
function hashStringToInt(input: string): number {
  // DJB2
  let hash = 5381;
  for (let i = 0; i < input.length; i += 1) {
    hash = ((hash << 5) + hash) + input.charCodeAt(i);
    hash |= 0; // force 32-bit
  }
  return Math.abs(hash);
}

function seededPick<T>(items: T[], seedKey: string, fallback?: T): T {
  if (!items.length) return fallback as T;
  const idx = hashStringToInt(seedKey) % items.length;
  return items[idx];
}

// Enhanced coherence system with expanded variety
function selectCoherentElements(seedBase: string, useSeeded: boolean, typeId: number, rarity: Rarity) {
  // Enhanced type-to-palette mapping with multiple options per type
  const typePaletteOptions: Record<number, (keyof typeof colorPalettes)[]> = {
    1: ['nature', 'earth', 'warm'], // Grass
    2: ['volcanic', 'warm', 'toxic'], // Fire  
    3: ['aquatic', 'cool', 'celestial'], // Water
    4: ['electric', 'cool', 'celestial'], // Electric
    5: ['mystical', 'celestial', 'toxic'], // Psychic
    6: ['earth', 'warm', 'monochrome'], // Fighting
    7: ['toxic', 'monochrome', 'mystical'], // Poison
    8: ['earth', 'monochrome', 'cool'], // Ground
    9: ['celestial', 'mystical', 'cool'], // Flying
    10: ['mystical', 'nature', 'celestial'], // Fairy
    11: ['warm', 'earth', 'nature'] // Normal
  };
  
  const availablePalettes = typePaletteOptions[typeId] || ['warm', 'cool', 'earth'];
  const paletteKey = useSeeded ? seededPick(availablePalettes, `pal:${seedBase}`) : chooseRandom(availablePalettes);
  const palette = colorPalettes[paletteKey];
  
  // Select coherent elements with cross-pollination for variety
  const environments = typeEnvironments[typeId] || typeEnvironments[11];
  
  // Introduce cross-type environment pollution for variety (10% chance)
  const crossPollinate = useSeeded ? (hashStringToInt(`cross:${seedBase}`) % 100) < 10 : Math.random() < 0.1;
  let finalEnvironments = environments;
  if (crossPollinate) {
    const otherTypeId = useSeeded ? (hashStringToInt(`other:${seedBase}`) % 11) + 1 : Math.floor(Math.random() * 11) + 1;
    if (otherTypeId !== typeId && typeEnvironments[otherTypeId]) {
      finalEnvironments = [...environments, ...typeEnvironments[otherTypeId]];
    }
  }
  
  const environment = useSeeded ? seededPick(finalEnvironments, `env:${seedBase}`) : chooseRandom(finalEnvironments);
  const action = useSeeded ? seededPick(dynamicActions, `act:${seedBase}`) : chooseRandom(dynamicActions);
  const atmosphere = useSeeded ? seededPick(atmosphericModifiers, `atm:${seedBase}`) : chooseRandom(atmosphericModifiers);
  const camera = useSeeded ? seededPick(cameraEffects, `cam:${seedBase}`) : chooseRandom(cameraEffects);
  const lighting = useSeeded ? seededPick(lightingEffects, `lit:${seedBase}`) : chooseRandom(lightingEffects);
  const emotion = useSeeded ? seededPick(emotionalStates, `emo:${seedBase}`) : chooseRandom(emotionalStates);
  const weather = useSeeded ? seededPick(weatherConditions, `wea:${seedBase}`) : chooseRandom(weatherConditions);
  const colorTone = useSeeded ? seededPick(palette, `col:${seedBase}`) : chooseRandom(palette);
  const composition = useSeeded ? seededPick(compositionTechniques, `comp:${seedBase}`) : chooseRandom(compositionTechniques);
  const texture = useSeeded ? seededPick(textureDetails, `tex:${seedBase}`) : chooseRandom(textureDetails);
  const background = useSeeded ? seededPick(backgroundComplexity[rarity], `bg:${seedBase}`) : chooseRandom(backgroundComplexity[rarity]);

  return { environment, action, atmosphere, camera, lighting, emotion, weather, colorTone, composition, texture, background };
}

export const generateImagePrompt = (pokemonName: string, typeId: number, rarity: Rarity, options?: PromptOptions): string => {
  const rarityFinish = rarity === 'rare'
    ? 'The illustration has a radiant holographic foil finish, shimmering with energy and sparkling with prismatic light.'
    : rarity === 'uncommon'
    ? 'The illustration has a subtle glossy finish with gentle light reflections.'
    : 'The illustration has a classic matte print finish with rich, saturated colors.';

  const seedBase = `${options?.packSlug || ''}|${pokemonName}|${typeId}|${rarity}`;
  const useSeeded = Boolean(options?.packSlug);
  
  // Get coherent elements that work together thematically
  const elements = selectCoherentElements(seedBase, useSeeded, typeId, rarity);

  // Dynamic artist selection with enhanced blending logic - increased variety
  let artistStatement: string;
  const blendThreshold = useSeeded ? (hashStringToInt(`blend:${seedBase}`) % 100) / 100 : Math.random();
  if (blendThreshold < 0.65 && artistStyles.length >= 2) {
    const artist1 = useSeeded ? seededPick(artistStyles, `a1:${seedBase}`) : chooseRandom(artistStyles);
    let artist2 = useSeeded ? seededPick(artistStyles, `a2:${seedBase}`) : chooseRandom(artistStyles);
    while (artist1 === artist2) {
      if (useSeeded) {
        artist2 = seededPick(artistStyles, `a2b:${seedBase}${artist2}`);
      } else {
        artist2 = chooseRandom(artistStyles);
      }
    }
    artistStatement = `masterfully blending the artistic styles of ${artist1} and ${artist2}`;
  } else {
    const solo = useSeeded ? seededPick(artistStyles, `a0:${seedBase}`) : chooseRandom(artistStyles);
    artistStatement = `in the distinctive style of ${solo}`;
  }

  // Construct the enhanced prompt with better flow and coherence
  const characterDescription = `A magnificent full-body illustration of ${pokemonName}, portrayed as ${elements.emotion},`;
  const actionAndSetting = `${elements.action} ${elements.environment} ${elements.weather}.`;
  const physicalDetails = `The Pokémon is depicted ${elements.texture}, rendered with ${elements.colorTone}.`;
  const technicalComposition = `The composition follows ${elements.composition}, captured with ${elements.camera} and illuminated by ${elements.lighting}.`;
  const atmosphericDetails = `The scene conveys a ${elements.atmosphere} mood with ${elements.background}.`;
  const artisticStyle = `The artwork is created ${artistStatement}, showcasing ${artStyleDirectives.join(', ')}.`;
  const finalDetails = `${rarityFinish}`;
  const negativePromptSection = `Negative prompts: ${negativePrompts}.`;

  const promptParts = [
    characterDescription,
    actionAndSetting,
    physicalDetails,
    technicalComposition,
    atmosphericDetails,
    artisticStyle,
    finalDetails,
    negativePromptSection
  ].filter(Boolean);

  return promptParts.join(' ');
};
