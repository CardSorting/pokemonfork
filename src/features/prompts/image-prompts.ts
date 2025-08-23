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

// --- Core Style Elements ---
const coreStyles = [
  'strong bold black outlines, thick clean linework, vibrant saturated colors, cel-shaded anime style, Pokemon TCG official art style',
  'heavy black ink lines, solid color fills, dynamic manga-style illustration, professional trading card game artwork',
  'crisp vector-style lines, bold defined edges, bright flat colors, official Pokemon card illustration aesthetic',
  'thick confident strokes, clean sharp borders, vivid color palette, polished digital anime art style'
];

const atmospheres = [
  'bright and energetic, playful Pokemon charm with sparkle effects',
  'mystical and magical, glowing aura, otherworldly Pokemon presence',
  'dynamic and action-packed, battle-ready intensity, powerful energy',
  'cheerful and friendly, approachable Pokemon personality, warm vibes',
  'epic and legendary, majestic creature presence, grand scale',
  'focused and determined, competitive spirit, ready for adventure'
];

const backgrounds = [
  'clean gradient background with Pokemon TCG style elements',
  'dynamic energy swirls and elemental effects, card-appropriate design',
  'stylized natural landscape, simplified for card illustration',
  'abstract geometric patterns with bold colors, trading card aesthetic',
  'minimalist background with focus on character, official Pokemon style',
  'vibrant elemental environment, clean and uncluttered composition',
  'simple atmospheric effects, perfect for Pokemon card layout',
  'bold color blocks and shapes, professional TCG background design'
];

const lightings = [
  'bright even lighting, perfect for card illustration visibility',
  'dramatic Pokemon battle lighting with strong contrast',
  'soft ambient glow highlighting the creature features',
  'dynamic action lighting with bold shadows and highlights',
  'clean studio lighting, professional TCG artwork standard',
  'magical energy illumination, vibrant and eye-catching',
  'heroic character lighting, emphasizing Pokemon personality',
  'balanced lighting for optimal card readability and impact'
];

const effects = [
  'subtle Pokemon energy sparkles, clean and not overwhelming',
  'bold elemental power effects, clearly defined and vibrant',
  'dynamic action lines and speed effects, manga-style',
  'glowing type-energy aura, appropriate for Pokemon abilities',
  'crisp magical particles, well-defined and colorful',
  'powerful battle effects, dramatic but card-appropriate',
  'clean energy emanations, professional TCG illustration style',
  'focused special attack effects, bold and impactful'
];

// --- Scene Elements ---
const environments = [
  'in a stylized forest clearing, simplified for card illustration',
  'near a dynamic waterfall with bold water effects',
  'on dramatic rocky cliffs, clean geometric shapes',
  'above ancient ruins with clear architectural lines',
  'under a starry sky with defined celestial elements',
  'within a crystal cavern, sharp faceted surfaces',
  'at mystical temple gates with bold structural design',
  'above churning seas with stylized wave patterns',
  'in a magical meadow with simplified floral elements',
  'atop a mountain peak with clean horizon lines',
  'within an enchanted grove, organized natural elements',
  'floating above a mirror lake with perfect reflections',
  'surrounded by glowing flowers, clear botanical shapes',
  'on a floating island with defined edge boundaries'
];

const actions = [
  'standing in a confident battle-ready pose, clear silhouette',
  'mid-action with dynamic movement lines, bold gesture',
  'unleashing a signature attack, dramatic but controlled',
  'displaying calm determination, heroic stance',
  'posed majestically with perfect Pokemon proportions',
  'soaring with graceful form, streamlined composition',
  'emerging with powerful presence, strong focal point',
  'channeling elemental energy, clean effect visualization',
  'in a protective defensive stance, clear body language',
  'gathering power with visible energy concentration'
];

// --- Generator ---
export const generateImagePrompt = (
  subject: string,
  rarity: Rarity,
  options?: PromptOptions
): string => {
  const seedBase = `${options?.packSlug || ''}|${subject}|${rarity}`;
  const useSeeded = Boolean(options?.packSlug);

  const pick = <T>(arr: T[], key: string, fallback: T) =>
    useSeeded ? seededPick(arr, key, fallback) : chooseRandom(arr);

  // Pick random elements for variety
  const coreStyle = pick(coreStyles, `style:${seedBase}`, coreStyles[0]);
  const atmosphere = pick(atmospheres, `atm:${seedBase}`, atmospheres[0]);
  const background = pick(backgrounds, `bg:${seedBase}`, backgrounds[0]);
  const lighting = pick(lightings, `lit:${seedBase}`, lightings[0]);
  const effect = pick(effects, `fx:${seedBase}`, effects[0]);
  const env = pick(environments, `env:${seedBase}`, environments[0]);
  const act = pick(actions, `act:${seedBase}`, actions[0]);

  // Build the prompt with Pokemon TCG focus
  const mainDescription = `${subject} ${act} ${env}, ${effect}`;
  const styleDescription = `${coreStyle}, ${atmosphere}, ${background}, ${lighting}`;
  const qualityBoost = 'official Pokemon trading card game illustration, Ken Sugimori art style influence, professional card artwork quality';
  const negativePrompt = 'no text, no words, no watermarks, blurry, soft lines, weak outlines, washed out colors, no humans, no borders, ugly, deformed, disfigured, low quality, pixelated, sketchy, unfinished, photorealistic, 3D render';

  return [
    mainDescription,
    styleDescription,
    qualityBoost,
    `Negative prompt: ${negativePrompt}`
  ].join('. ');
};