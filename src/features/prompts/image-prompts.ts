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
    hash |= 0; // force 32-bit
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
  'vibrant colors, clean lines',
  'dynamic and energetic',
  'detailed and intricate',
  'painterly and textured'
];

const negativePrompts =
  'no text, no words, no watermarks, not blurry, no humans, no borders, ugly, deformed, disfigured';

// --- Full coherent element selector ---
function selectCoherentElements(
  seedBase: string,
  useSeeded: boolean,
  typeId: number,
  rarity: Rarity
) {
  const palette = [
    'golden hues', 'deep blues', 'earth tones', 'neon lights',
    'muted pastels', 'high contrast monochrome', 'iridescent shimmer',
    'rich crimson', 'emerald greens', 'violet glow'
  ];

  const environments = [
    'in a mystical forest', 'on a rocky mountain peak', 'inside a crystal cave',
    'floating in cosmic space', 'deep underwater ruins', 'on a stormy battlefield',
    'ancient temple ruins', 'modern city skyline', 'volcanic landscape',
    'snowy tundra', 'desert wasteland', 'enchanted garden'
  ];

  const actions = [
    'charging forward', 'unleashing a powerful attack', 'standing majestically',
    'resting calmly', 'in mid-leap', 'emerging from shadows', 'roaring fiercely',
    'defending valiantly', 'gliding through the air', 'radiating energy'
  ];

  const atmospheres = [
    'mystical and dreamlike', 'tense and dramatic', 'serene and peaceful',
    'chaotic and explosive', 'ethereal and otherworldly', 'dark and ominous',
    'bright and cheerful', 'epic and grand', 'mysterious and cryptic'
  ];

  const cameras = [
    'dynamic low-angle shot', 'cinematic wide shot', 'dramatic close-up',
    'overhead perspective', 'dutch angle view', 'side profile emphasis',
    'three-quarter view', 'extreme long shot', 'intimate portrait framing'
  ];

  const lighting = [
    'dramatic chiaroscuro lighting', 'ethereal backlighting',
    'soft diffused glow', 'intense spotlight', 'radiant aura illumination',
    'glowing bioluminescence', 'harsh directional light', 'volumetric rays',
    'flickering dynamic light sources'
  ];

  const emotions = [
    'fierce and determined', 'calm and wise', 'playful and mischievous',
    'mysterious and enigmatic', 'powerful and commanding', 'gentle and kind',
    'angry and explosive', 'focused and precise', 'joyful and exuberant'
  ];

  const weathers = [
    'surrounded by lightning storms', 'bathed in golden sunlight',
    'in pouring rain', 'amidst swirling snow', 'under a starry night sky',
    'enveloped in mist', 'against a fiery sunset', 'beneath aurora borealis',
    'amidst falling cherry blossoms'
  ];

  const colorTones = [
    'with a palette of vibrant neon', 'rich earth tones', 'cool blues and silvers',
    'warm fiery reds and oranges', 'mystical purples and pinks', 'dark shadows with highlights',
    'metallic sheens', 'soft pastel gradients', 'high saturation primaries',
    'iridescent rainbow effects'
  ];

  const compositions = [
    'centered focus composition', 'dynamic diagonal composition',
    'asymmetrical balance', 'radial composition from focal point',
    'layered depth with foreground elements', 'silhouette emphasis',
    'rule of thirds positioning', 'minimalist composition',
    'complex interwoven elements'
  ];

  const textures = [
    'with intricate scale patterns', 'with metallic armor sheen',
    'with ethereal mist effects', 'with glowing energy trails',
    'with organic natural textures', 'with crystalline structures',
    'with fiery particle effects', 'with watery fluid dynamics',
    'with rocky rugged details'
  ];

  const backgrounds = [
    'detailed natural landscape backdrop', 'abstract energy pattern background',
    'minimalist gradient background', 'surreal dreamscape environment',
    'high-tech futuristic setting', 'ancient ruins motif',
    'celestial cosmic background', 'elemental themed environment',
    'urban stylized backdrop'
  ];

  const pick = (arr: string[], key: string, fallback = '') =>
    useSeeded ? seededPick(arr, `${key}:${seedBase}`, fallback) : chooseRandom(arr);

  return {
    environment: pick(environments, 'env'),
    action: pick(actions, 'act'),
    atmosphere: pick(atmospheres, 'atm'),
    camera: pick(cameras, 'cam'),
    lighting: pick(lighting, 'light'),
    emotion: pick(emotions, 'emo'),
    weather: pick(weathers, 'wthr'),
    colorTone: pick(colorTones, 'tone'),
    composition: pick(compositions, 'comp'),
    texture: pick(textures, 'tex'),
    background: pick(backgrounds, 'bg')
  };
}

// --- Optimized generator ---
export const generateImagePrompt = (
  pokemonName: string,
  typeId: number,
  rarity: Rarity,
  options?: PromptOptions
): string => {
  const rarityFinish =
    rarity === 'rare'
      ? 'radiant holographic foil finish, shimmering with prismatic light'
      : rarity === 'uncommon'
      ? 'subtle glossy finish with soft reflections'
      : 'classic matte finish with rich colors';

  const seedBase = `${options?.packSlug || ''}|${pokemonName}|${typeId}|${rarity}`;
  const useSeeded = Boolean(options?.packSlug);
  const el = selectCoherentElements(seedBase, useSeeded, typeId, rarity);

  // Condensed artist blending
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

  // Condensed sections
  return [
    `Full-body illustration of ${pokemonName}, ${el.emotion}, ${el.action} ${el.environment} ${el.weather}.`,
    `Depicted ${el.texture}, in ${el.colorTone}, with ${el.composition}, ${el.camera}, and ${el.lighting}.`,
    `Atmosphere is ${el.atmosphere}, background ${el.background}.`,
    `Artwork ${artistStatement}, with ${artStyleDirectives.join(', ')}.`,
    `Finish: ${rarityFinish}.`,
    `Negative: ${negativePrompts}.`
  ].join(' ');
};