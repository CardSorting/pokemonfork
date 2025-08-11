type Rarity = 'common' | 'uncommon' | 'rare';

const chooseRandom = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

const typeEnvironments: Record<number, string[]> = {
  1: ['in a lush, ancient forest', 'amidst giant, glowing mushrooms', 'in a sun-dappled jungle'],
  2: ['in a volcanic landscape', 'inside a roaring inferno', 'on a scorched battlefield'],
  3: ['in a deep ocean environment', 'near a vibrant coral reef', 'on a storm-tossed sea'],
  4: ['in a stormy field crackling with electricity', 'atop a skyscraper during a thunderstorm', 'inside a high-tech power plant'],
  5: ['in a mystical, otherworldly dimension', 'in a swirling psychic vortex', 'in a silent, meditative shrine'],
  6: ['in a rugged, mountainous dojo', 'in a brutalist, concrete training ground', 'shattering a boulder with one punch'],
  7: ['in a shadowy, mysterious alley', 'under a full moon in a haunted graveyard', 'in a neon-lit, cyberpunk city'],
  8: ['in a futuristic, metallic factory', 'in a polished chrome tunnel', 'on a floating island of scrap metal'],
  9: ['in a sky-high, celestial temple', 'soaring through a dragon-filled canyon', 'guarding a mythical, ancient ruin'],
  10: ['in an enchanted, sparkling meadow', 'dancing under a shimmering aurora', 'in a whimsical, fairy-tale castle'],
  11: ['in a vibrant, natural habitat', 'on a serene, grassy plain', 'in a bustling, modern city square'],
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

export const generateImagePrompt = (pokemonName: string, typeId: number, rarity: Rarity, options?: PromptOptions): string => {
  const rarityFinish = rarity === 'rare'
    ? 'The illustration has a radiant holographic foil finish, shimmering with energy and sparkling.'
    : rarity === 'uncommon'
    ? 'The illustration has a subtle glossy finish.'
    : 'The illustration has a classic matte print finish.';

  const environments = typeEnvironments[typeId] || typeEnvironments[11];
  const seedBase = `${options?.packSlug || ''}|${pokemonName}|${typeId}|${rarity}`;
  const useSeeded = Boolean(options?.packSlug);
  const environment = useSeeded ? seededPick(environments, `env:${seedBase}`) : chooseRandom(environments);
  const action = useSeeded ? seededPick(dynamicActions, `act:${seedBase}`) : chooseRandom(dynamicActions);
  const atmosphere = useSeeded ? seededPick(atmosphericModifiers, `atm:${seedBase}`) : chooseRandom(atmosphericModifiers);
  const camera = useSeeded ? seededPick(cameraEffects, `cam:${seedBase}`) : chooseRandom(cameraEffects);
  const lighting = useSeeded ? seededPick(lightingEffects, `lit:${seedBase}`) : chooseRandom(lightingEffects);

  // Dynamic artist selection (blend two artists 30% of the time)
  let artistStatement: string;
  const blendThreshold = useSeeded ? (hashStringToInt(`blend:${seedBase}`) % 100) / 100 : Math.random();
  if (blendThreshold < 0.3 && artistStyles.length >= 2) {
    const artist1 = useSeeded ? seededPick(artistStyles, `a1:${seedBase}`) : chooseRandom(artistStyles);
    let artist2 = useSeeded ? seededPick(artistStyles, `a2:${seedBase}`) : chooseRandom(artistStyles);
    // Ensure we don't pick the same artist twice
    while (artist1 === artist2) {
      if (useSeeded) {
        // Nudge seed to get a different pick
        artist2 = seededPick(artistStyles, `a2b:${seedBase}${artist2}`);
      } else {
        artist2 = chooseRandom(artistStyles);
      }
    }
    artistStatement = `in the blended style of ${artist1} and ${artist2}`;
  } else {
    const solo = useSeeded ? seededPick(artistStyles, `a0:${seedBase}`) : chooseRandom(artistStyles);
    artistStatement = `in the style of ${solo}`;
  }

  const mainDescription = `A full-body illustration of ${pokemonName} ${action} ${environment}.`;
  const sceneDetails = `The scene is captured with ${camera} and bathed in ${lighting}, creating a ${atmosphere} atmosphere.`;
  const artStyle = `The artwork is ${artistStatement}, featuring ${artStyleDirectives.join(', ')}.`;
  const negativePromptSection = `Negative prompts: ${negativePrompts}.`;
  const promptParts = [
    mainDescription,
    sceneDetails,
    artStyle,
    rarityFinish,
    negativePromptSection
  ].filter(Boolean) as string[];

  return promptParts.join(' ');
};
