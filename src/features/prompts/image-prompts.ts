// --- Types ---
type Rarity = 'common' | 'uncommon' | 'rare';
type PromptOptions = { packSlug?: string };

// --- Utility functions ---
const chooseRandom = <T>(arr: T[]): T =>
  arr[Math.floor(Math.random() * arr.length)];

function hashStringToInt(input: string): number {
  let hash = 5381;
  for (let i = 0; i < input.length; i++) {
    hash = ((hash << 5) + hash) + input.charCodeAt(i);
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
  'Mitsuhiro Arita', 'Ken Sugimori', 'Kagemaru Himeno', 'Atsuko Nishida',
  'Tomokazu Komiya', 'Yuka Morii', 'Shinji Kanda', 'sowsow',
  'Akira Egawa', 'Naoki Saito', 'Hitoshi Ariga', '5ban Graphics',
  'GOSSAN', 'nagimiso', 'Tika Matsuno', 'Pani Kobayashi',
  '0313', 'OKACHEKE', 'hatachu', 'Teeziro',
  'Souichirou Gunjima', 'kurumitsu', 'Shibuzoh.', 'Narumi Sato'
];

const artStyleDirectives: string[] = [
  'highly detailed yet stylized rendering',
  'dynamic energy effects and elemental emphasis',
  'dramatic color harmony and depth',
  'fine collectible card illustration quality'
];

const negativePrompts =
  'no text, no words, no watermarks, not blurry, no humans, no borders, ugly, deformed, disfigured';

// --- Type descriptors (added depth by element) ---
const typeDescriptors: Record<number, { env: string[]; action: string[]; atmosphere: string[] }> = {
  1: { // Grass
    env: ['in lush verdant forests', 'amid blooming meadows', 'surrounded by ancient trees'],
    action: ['channeling nature\'s energy', 'summoning vines and growth', 'harnessing earth\'s power'],
    atmosphere: ['natural and harmonious', 'vibrant with life', 'connected to the earth']
  },
  2: { // Fire
    env: ['before erupting volcanoes', 'surrounded by blazing infernos', 'on scorched rocky plains'],
    action: ['unleashing torrents of flame', 'summoning pillars of fire', 'charging through burning embers'],
    atmosphere: ['fiery and destructive', 'volatile and intense', 'apocalyptic and fierce']
  },
  3: { // Water
    env: ['beneath crashing waves', 'by crystal waterfalls', 'in endless ocean horizons'],
    action: ['surging with tidal force', 'weaving streams of water', 'diving with elegance'],
    atmosphere: ['flowing and tranquil', 'mysterious depths', 'calm yet powerful']
  },
  4: { // Lightning
    env: ['amid storm-lashed skies', 'on crackling power grids', 'surrounded by neon lightning arcs'],
    action: ['channeling arcs of lightning', 'radiating sparks', 'launching thunderous blasts'],
    atmosphere: ['charged and explosive', 'electric tension', 'high-energy intensity']
  },
  5: { // Psychic
    env: ['in ethereal dreamscapes', 'amid floating crystals', 'surrounded by psychic energy fields'],
    action: ['projecting psychic waves', 'manipulating reality', 'floating with telekinetic power'],
    atmosphere: ['mystical and otherworldly', 'dreamlike and surreal', 'psychically charged']
  },
  6: { // Fighting
    env: ['in ancient dojos', 'amid rocky training grounds', 'surrounded by battle scars'],
    action: ['executing martial arts moves', 'charging with fighting spirit', 'delivering powerful strikes'],
    atmosphere: ['intense and focused', 'disciplined and strong', 'battle-ready and determined']
  },
  7: { // Dark
    env: ['in shadowy realms', 'amid corrupted landscapes', 'surrounded by darkness'],
    action: ['manipulating shadows', 'corrupting with dark energy', 'emerging from the void'],
    atmosphere: ['sinister and mysterious', 'corrupted and malevolent', 'dark and foreboding']
  },
  8: { // Metal
    env: ['in industrial complexes', 'amid metallic structures', 'surrounded by steel and chrome'],
    action: ['transforming with metallic power', 'forging with steel strength', 'resonating with metal energy'],
    atmosphere: ['industrial and powerful', 'metallic and unyielding', 'strong and resilient']
  },
  9: { // Dragon
    env: ['in ancient dragon lairs', 'amid mystical ruins', 'surrounded by dragon energy'],
    action: ['unleashing dragon breath', 'soaring with majestic wings', 'commanding ancient power'],
    atmosphere: ['legendary and majestic', 'ancient and powerful', 'dragon-like and awe-inspiring']
  },
  10: { // Fairy
    env: ['in enchanted gardens', 'amid magical forests', 'surrounded by fairy dust'],
    action: ['casting fairy spells', 'dancing with ethereal grace', 'spreading magical energy'],
    atmosphere: ['magical and enchanting', 'ethereal and graceful', 'whimsical and pure']
  },
  11: { // Colorless
    env: ['in neutral landscapes', 'amid balanced environments', 'surrounded by pure energy'],
    action: ['channeling pure power', 'balancing all elements', 'manifesting universal energy'],
    atmosphere: ['balanced and pure', 'universal and harmonious', 'neutral and adaptable']
  },
  // fallback: normal/neutral
  0: {
    env: ['on grassy meadows', 'in tranquil forests', 'beneath starlit skies'],
    action: ['standing proudly', 'interacting peacefully', 'showcasing natural grace'],
    atmosphere: ['calm and balanced', 'serene', 'majestic and timeless']
  }
};

// --- Full coherent element selector ---
function selectCoherentElements(
  seedBase: string,
  useSeeded: boolean,
  typeId: number,
  rarity: Rarity
) {
  const pick = <T>(arr: T[], key: string, fallback: T) =>
    useSeeded ? seededPick(arr, key, fallback) : chooseRandom(arr);

  const typeSet = typeDescriptors[typeId] || typeDescriptors[0];

  const generic = {
    camera: ['dynamic action shot', 'dramatic close-up', 'cinematic wide shot', 'low-angle heroic perspective'],
    lighting: ['golden hour glow', 'dramatic spotlighting', 'ethereal aura', 'harsh dramatic shadows'],
    weather: ['under clear skies', 'amid heavy rain', 'surrounded by lightning', 'in gentle snowfall'],
    colorTone: ['rich crimson highlights', 'cool sapphire tones', 'glowing emerald hues', 'golden accents'],
    composition: ['rule of thirds positioning', 'dynamic diagonal framing', 'centered iconic showcase'],
    texture: ['intricate scale patterns', 'smooth metallic gleam', 'soft fur detail', 'crystalline shimmer'],
    background: ['ornate collectible card backdrop', 'dreamlike watercolor wash', 'cosmic nebula patterns']
  };

  return {
    environment: pick(typeSet.env, `env:${seedBase}`, typeSet.env[0]),
    action: pick(typeSet.action, `act:${seedBase}`, typeSet.action[0]),
    atmosphere: pick(typeSet.atmosphere, `atm:${seedBase}`, typeSet.atmosphere[0]),
    camera: pick(generic.camera, `cam:${seedBase}`, generic.camera[0]),
    lighting: pick(generic.lighting, `lit:${seedBase}`, generic.lighting[0]),
    weather: pick(generic.weather, `wth:${seedBase}`, generic.weather[0]),
    colorTone: pick(generic.colorTone, `col:${seedBase}`, generic.colorTone[0]),
    composition: pick(generic.composition, `cmp:${seedBase}`, generic.composition[0]),
    texture: pick(generic.texture, `tex:${seedBase}`, generic.texture[0]),
    background: pick(generic.background, `bg:${seedBase}`, generic.background[0])
  };
}

// --- Optimized generator (enhanced uniqueness) ---
export const generateImagePrompt = (
  pokemonName: string,
  typeId: number,
  rarity: Rarity,
  options?: PromptOptions
): { prompt: string; negativePrompt: string } => {
  const rarityFinish =
    rarity === 'rare'
      ? 'legendary collectible card showcase with radiant holographic foil finish, shimmering with prismatic light'
      : rarity === 'uncommon'
      ? 'premium glossy finish, subtle aura effects highlighting its presence'
      : 'classic matte collectible finish with timeless colors';

  const seedBase = `${options?.packSlug || ''}|${pokemonName}|${typeId}|${rarity}`;
  const useSeeded = Boolean(options?.packSlug);
  const el = selectCoherentElements(seedBase, useSeeded, typeId, rarity);

  // Artist blending
  let artistStatement: string;
  const blendThreshold = useSeeded
    ? (hashStringToInt(`blend:${seedBase}`) % 100) / 100
    : Math.random();
  if (blendThreshold < 0.5 && artistStyles.length >= 2) {
    const a1 = useSeeded ? seededPick(artistStyles, `a1:${seedBase}`) : chooseRandom(artistStyles);
    let a2 = useSeeded ? seededPick(artistStyles, `a2:${seedBase}`) : chooseRandom(artistStyles);
    while (a1 === a2) {
      a2 = useSeeded ? seededPick(artistStyles, `a2b:${seedBase}${a2}`) : chooseRandom(artistStyles);
    }
    artistStatement = `blending ${a1} and ${a2}`;
  } else {
    const solo = useSeeded ? seededPick(artistStyles, `a0:${seedBase}`) : chooseRandom(artistStyles);
    artistStatement = `in the style of ${solo}`;
  }

  const prompt = [
    `Cinematic full-body illustration of the ${pokemonName}, ${el.action}, ${el.environment} ${el.weather}.`,
    `${pokemonName} is the clear focus — ${el.texture}, enhanced with ${el.colorTone}, framed in ${el.composition}, captured as a ${el.camera}, bathed in ${el.lighting}.`,
    `The scene feels ${el.atmosphere}, with ${el.background} amplifying its elemental presence.`,
    `Art direction ${artistStatement}, ${artStyleDirectives.join(', ')}.`,
    `Finish: ${rarityFinish}.`
  ].join(' ');

  return {
    prompt,
    negativePrompt: negativePrompts
  };
};
