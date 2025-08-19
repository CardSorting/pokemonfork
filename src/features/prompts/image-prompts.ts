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

// --- Style add-on (injectable) ---
const styleAddon = `in a vibrant fantasy creature illustration style, with dynamic posing, clean sharp linework, bold saturated colors, and expressive personality. The rendering combines smooth digital painting with soft painterly shading for a polished yet lively look. The background should be subtle but atmospheric, with gradients, natural elements, mist, sparkles, or glowing effects that enhance the subject while keeping the focus clear. The overall aesthetic is colorful, energetic, and cinematic, balancing playful charm with dramatic flair.`;

// --- Element pools (lightweight) ---
const environments = [
  'in a tranquil forest clearing',
  'at the edge of a roaring waterfall',
  'on jagged volcanic cliffs',
  'soaring above desert ruins',
  'beneath glowing auroras in the night sky',
  'inside a crystalline cavern',
  'on a battlefield with ancient relics',
  'emerging from temple gates',
  'rising above stormy seas',
  'in a meadow under falling stars'
];

const actions = [
  'standing ready in a battle stance',
  'charging forward with energy',
  'unleashing a powerful attack',
  'radiating calm but unstoppable focus',
  'poised in a majestic pose'
];

const atmospheres = [
  'mystical and awe-inspiring',
  'tense and dramatic',
  'bright and energetic',
  'dreamlike and surreal',
  'grand and legendary'
];

// --- Generator ---
export const generateImagePrompt = (
  subject: string, // user input instead of pokemonName
  typeId: number, // can still keep if useful, or drop
  rarity: Rarity,
  options?: PromptOptions
): string => {
  const seedBase = `${options?.packSlug || ''}|${subject}|${typeId}|${rarity}`;
  const useSeeded = Boolean(options?.packSlug);

  const pick = <T>(arr: T[], key: string, fallback: T) =>
    useSeeded ? seededPick(arr, key, fallback) : chooseRandom(arr);

  const env = pick(environments, `env:${seedBase}`, environments[0]);
  const act = pick(actions, `act:${seedBase}`, actions[0]);
  const atm = pick(atmospheres, `atm:${seedBase}`, atmospheres[0]);

  return [
    `${subject} ${act} ${env}, with an atmosphere that is ${atm}.`,
    styleAddon,
    `Negative prompt: no text, no words, no watermarks, not blurry, no humans, no borders, ugly, deformed, disfigured.`
  ].join(' ');
};