// --- Types ---
type Rarity = 'common' | 'uncommon' | 'rare';
type PromptOptions = { packSlug?: string };

// --- Utilities ---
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

// --- Core pools (expanded & cinematic) ---
const artistStyles: string[] = [
  'Mitsuhiro Arita', 'Ken Sugimori', 'Kagemaru Himeno', 'Atsuko Nishida',
  'Tomokazu Komiya', 'Yuka Morii', 'Shinji Kanda', 'sowsow',
  'Akira Egawa', 'Naoki Saito', 'Hitoshi Ariga', '5ban Graphics',
  'GOSSAN', 'nagimiso', 'Tika Matsuno', 'Pani Kobayashi',
  '0313', 'OKACHEKE', 'hatachu', 'Teeziro',
  'Souichirou Gunjima', 'kurumitsu', 'Shibuzoh.', 'Narumi Sato'
];

const artStyleDirectives = [
  'official Pokémon TCG art style',
  'vivid storytelling composition',
  'sharp character clarity with painterly backgrounds',
  'immersive cinematic perspective',
  'careful balance of fantasy and realism'
];

const negativePrompts =
  'no text, no words, no watermarks, not blurry, no humans, no borders, ugly, deformed, disfigured';

// --- Element pools (more dramatic) ---
function selectCoherentElements(
  seedBase: string,
  useSeeded: boolean,
  typeId: number,
  rarity: Rarity
) {
  const pick = <T>(arr: T[], key: string, fallback: T) =>
    useSeeded ? seededPick(arr, key, fallback) : chooseRandom(arr);

  const environments = [
    'in a tranquil forest clearing with glowing flora',
    'at the edge of a thundering waterfall',
    'on jagged volcanic cliffs with molten rivers',
    'soaring above an endless desert with ruins below',
    'within a storm of auroras across the night sky',
    'inside a crystalline cavern glowing with inner light',
    'on a battlefield littered with ancient relics',
    'emerging from sacred temple gates',
    'rising above an ocean whirlpool',
    'in a meadow under meteor showers'
  ];

  const actions = [
    'channeling elemental energy into a powerful strike',
    'summoning a radiant aura that warps the air',
    'leaping forward with explosive speed',
    'defending with a barrier of raw power',
    'emitting waves of energy that reshape the surroundings',
    'in a calm stance, radiating immense presence',
    'unleashing a signature attack that lights up the scene'
  ];

  const atmospheres = [
    'mystical and awe-inspiring', 'tense and dramatic',
    'grand and legendary', 'dreamlike but intense',
    'cinematic and world-shaking'
  ];

  const cameras = [
    'low-angle heroic perspective',
    'dramatic close-up with blurred background motion',
    'wide shot showing epic scale',
    'dynamic mid-action freeze frame'
  ];

  const lightings = [
    'ethereal glow from behind',
    'dramatic contrast of light and shadow',
    'radiance of elemental sparks',
    'celestial beams piercing through clouds',
    'glowing embers illuminating the scene'
  ];

  const emotions = [
    'fierce determination', 'calm but unstoppable focus',
    'playful confidence', 'mythic majesty',
    'unshakable resolve'
  ];

  const weathers = [
    'amid torrential rain and lightning',
    'surrounded by swirling firestorms',
    'bathed in falling stardust',
    'within a spiraling blizzard',
    'shrouded in heavy mist and fog'
  ];

  const colors = [
    'shimmering gold highlights',
    'deep sapphire tones',
    'luminous emerald energy',
    'crimson streaks of power',
    'iridescent prismatic light'
  ];

  const compositions = [
    'iconic centered framing for maximum impact',
    'dynamic diagonal lines adding motion',
    'rule-of-thirds dramatic balance',
    'wide composition showcasing scale',
    'tight cinematic focus on intensity'
  ];

  const textures = [
    'with radiant energy sparks',
    'surrounded by crackling elemental arcs',
    'with flowing, painterly brushstrokes',
    'detailed textures showing mythical power'
  ];

  const backgrounds = [
    'epic landscape painted with grandeur',
    'minimalist glowing aura backdrop',
    'starry cosmic field',
    'swirling elemental vortex',
    'shattered battlefield horizon'
  ];

  return {
    environment: pick(environments, `env:${seedBase}`, environments[0]),
    action: pick(actions, `act:${seedBase}`, actions[0]),
    atmosphere: pick(atmospheres, `atm:${seedBase}`, atmospheres[0]),
    camera: pick(cameras, `cam:${seedBase}`, cameras[0]),
    lighting: pick(lightings, `lit:${seedBase}`, lightings[0]),
    emotion: pick(emotions, `emo:${seedBase}`, emotions[0]),
    weather: pick(weathers, `wth:${seedBase}`, weathers[0]),
    colorTone: pick(colors, `col:${seedBase}`, colors[0]),
    composition: pick(compositions, `cmp:${seedBase}`, compositions[0]),
    texture: pick(textures, `tex:${seedBase}`, textures[0]),
    background: pick(backgrounds, `bg:${seedBase}`, backgrounds[0])
  };
}

// --- Type mapping ---
function typeDescription(typeId: number): string {
  const map: Record<number, string> = {
    1: 'a Grass-type Pokémon, drawing energy from nature',
    2: 'a Fire-type Pokémon, radiating blazing flames',
    3: 'a Water-type Pokémon, flowing with aquatic power',
    4: 'an Electric-type Pokémon, crackling with lightning',
    5: 'a Psychic-type Pokémon, glowing with psychic aura',
    6: 'a Fighting-type Pokémon, demonstrating raw strength',
    7: 'a Dark-type Pokémon, cloaked in shadows',
    8: 'a Metal-type Pokémon, gleaming with steel energy',
    9: 'a Fairy-type Pokémon, shimmering with mystical light',
    10: 'a Dragon-type Pokémon, exuding legendary might'
  };
  return map[typeId] || 'a Pokémon of mysterious typing';
}

// --- Generator ---
export const generateImagePrompt = (
  pokemonName: string,
  typeId: number,
  rarity: Rarity,
  options?: PromptOptions
): string => {
  const rarityFinish =
    rarity === 'rare'
      ? 'legendary holographic foil with radiant cosmic shimmer, refracting light in all directions'
      : rarity === 'uncommon'
      ? 'sleek semi-gloss finish with magical accents'
      : 'classic matte card finish with timeless Pokémon style';

  const seedBase = `${options?.packSlug || ''}|${pokemonName}|${typeId}|${rarity}`;
  const useSeeded = Boolean(options?.packSlug);
  const el = selectCoherentElements(seedBase, useSeeded, typeId, rarity);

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
    artistStatement = `fusion of ${a1} and ${a2}`;
  } else {
    const solo = useSeeded
      ? seededPick(artistStyles, `a0:${seedBase}`)
      : chooseRandom(artistStyles);
    artistStatement = `in the style of ${solo}`;
  }

  // Final prompt
  return [
    `Full-body illustration of the Pokémon ${pokemonName}, ${typeDescription(typeId)}.`,
    `${pokemonName} is ${el.emotion}, ${el.action} ${el.environment}, ${el.weather}.`,
    `The scene has ${el.atmosphere}, ${el.lighting}, ${el.colorTone}, ${el.composition}, captured as ${el.camera}.`,
    `Depicted ${el.texture}, with ${el.background}.`,
    `Artwork ${artistStatement}, with ${artStyleDirectives.join(', ')}.`,
    `Card presentation: ${rarityFinish}.`,
    `Negative prompt: ${negativePrompts}.`
  ].join(' ');
};