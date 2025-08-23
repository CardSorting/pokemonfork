// --- Types ---
type Rarity = 'common' | 'uncommon' | 'rare';
type PromptOptions = { packSlug?: string };

// --- Utilities ---
const chooseRandom = <T>(arr: T[]): T => {
  if (!arr || !Array.isArray(arr) || arr.length === 0) {
    throw new Error('chooseRandom: Invalid array provided');
  }
  return arr[Math.floor(Math.random() * arr.length)];
};

function hashStringToInt(input: string): number {
  if (!input || typeof input !== 'string') {
    return 0;
  }
  let hash = 5381;
  for (let i = 0; i < input.length; i++) {
    hash = ((hash << 5) + hash) + input.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function seededPick<T>(items: T[], seedKey: string, fallback?: T): T {
  if (!items || !Array.isArray(items) || items.length === 0) {
    return fallback as T;
  }
  const idx = hashStringToInt(seedKey) % items.length;
  return items[idx];
}

// --- Core Style Elements ---
const coreStyles = [
  'strong bold black outlines, thick clean linework, vibrant saturated colors, cel-shaded anime style, trading card game art, smooth digital illustration',
  'heavy black ink lines, solid color fills, dynamic manga-style illustration, professional card artwork, clean vector art',
  'crisp vector-style lines, bold defined edges, bright flat colors, official card illustration aesthetic, smooth digital painting',
  'thick confident strokes, clean sharp borders, vivid color palette, polished digital anime art style, professional digital art'
];

const atmospheres = [
  'bright and energetic, playful charm with sparkle effects',
  'mystical and magical, glowing aura, otherworldly presence',
  'dynamic and action-packed, battle-ready intensity, powerful energy',
  'cheerful and friendly, approachable personality, warm vibes',
  'epic and legendary, majestic creature presence, grand scale',
  'focused and determined, competitive spirit, ready for adventure'
];

const backgrounds = [
  'clean gradient background with trading card style elements',
  'dynamic energy swirls and elemental effects, card-appropriate design',
  'stylized natural landscape, simplified for card illustration',
  'abstract geometric patterns with bold colors, trading card aesthetic',
  'minimalist background with focus on character, official card style',
  'vibrant elemental environment, clean and uncluttered composition',
  'simple atmospheric effects, perfect for card layout',
  'bold color blocks and shapes, professional TCG background design'
];

const lightings = [
  'bright even lighting, perfect for card illustration visibility',
  'dramatic battle lighting with strong contrast',
  'soft ambient glow highlighting the creature features',
  'dynamic action lighting with bold shadows and highlights',
  'clean studio lighting, professional card artwork standard',
  'magical energy illumination, vibrant and eye-catching',
  'heroic character lighting, emphasizing personality',
  'balanced lighting for optimal card readability and impact'
];

const effects = [
  'subtle energy sparkles, clean and not overwhelming',
  'bold elemental power effects, clearly defined and vibrant',
  'dynamic action lines and speed effects, manga-style',
  'glowing type-energy aura, appropriate for abilities',
  'crisp magical particles, well-defined and colorful',
  'powerful battle effects, dramatic but card-appropriate',
  'clean energy emanations, professional card illustration style',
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
  'posed majestically with perfect creature proportions',
  'soaring with graceful form, streamlined composition',
  'emerging with powerful presence, strong focal point',
  'channeling elemental energy, clean effect visualization',
  'in a protective defensive stance, clear body language',
  'gathering power with visible energy concentration'
];

// Validate that all arrays are properly defined
if (!coreStyles || !Array.isArray(coreStyles) || coreStyles.length === 0) {
  console.error('[image-prompts] coreStyles is not properly defined');
}
if (!atmospheres || !Array.isArray(atmospheres) || atmospheres.length === 0) {
  console.error('[image-prompts] atmospheres is not properly defined');
}
if (!backgrounds || !Array.isArray(backgrounds) || backgrounds.length === 0) {
  console.error('[image-prompts] backgrounds is not properly defined');
}
if (!lightings || !Array.isArray(lightings) || lightings.length === 0) {
  console.error('[image-prompts] lightings is not properly defined');
}
if (!effects || !Array.isArray(effects) || effects.length === 0) {
  console.error('[image-prompts] effects is not properly defined');
}
if (!environments || !Array.isArray(environments) || environments.length === 0) {
  console.error('[image-prompts] environments is not properly defined');
}
if (!actions || !Array.isArray(actions) || actions.length === 0) {
  console.error('[image-prompts] actions is not properly defined');
}

// --- Generator ---
export const generateImagePrompt = (
  subject: string,
  rarity: Rarity,
  options?: PromptOptions
): string => {
  // Debug logging to help identify the issue
  console.log('[generateImagePrompt] Starting with:', { subject, rarity, options });
  console.log('[generateImagePrompt] Arrays check:', {
    coreStyles: !!coreStyles,
    atmospheres: !!atmospheres,
    backgrounds: !!backgrounds,
    lightings: !!lightings,
    effects: !!effects,
    environments: !!environments,
    actions: !!actions
  });
  
  const seedBase = `${options?.packSlug || ''}|${subject}|${rarity}`;
  const useSeeded = Boolean(options?.packSlug);

  const pick = <T>(arr: T[], key: string, fallback: T) => {
    if (!arr || !Array.isArray(arr) || arr.length === 0) {
      return fallback;
    }
    return useSeeded ? seededPick(arr, key, fallback) : chooseRandom(arr);
  };

  // Pick random elements for variety with defensive programming
  const coreStyle = pick(coreStyles || [], `style:${seedBase}`, coreStyles?.[0] || 'strong bold black outlines, thick clean linework, vibrant saturated colors, cel-shaded anime style, trading card game art, smooth digital illustration');
  const atmosphere = pick(atmospheres || [], `atm:${seedBase}`, atmospheres?.[0] || 'bright and energetic, playful charm with sparkle effects');
  const background = pick(backgrounds || [], `bg:${seedBase}`, backgrounds?.[0] || 'clean gradient background with trading card style elements');
  const lighting = pick(lightings || [], `lit:${seedBase}`, lightings?.[0] || 'bright even lighting, perfect for card illustration visibility');
  const effect = pick(effects || [], `fx:${seedBase}`, effects?.[0] || 'subtle energy sparkles, clean and not overwhelming');
  const env = pick(environments || [], `env:${seedBase}`, environments?.[0] || 'in a stylized forest clearing, simplified for card illustration');
  const act = pick(actions || [], `act:${seedBase}`, actions?.[0] || 'standing in a confident battle-ready pose, clear silhouette');

  // Build the prompt with specific creature focus
  const mainDescription = `${subject} ${act} ${env}, ${effect}`;
  const styleDescription = `${coreStyle}, ${atmosphere}, ${background}, ${lighting}`;
  const qualityBoost = 'official trading card game illustration, Ken Sugimori art style influence, professional card artwork quality, detailed creature design, unique character design, specific creature features, smooth vector art, clean digital illustration, high quality digital painting, original creature design';
  const negativePrompt = 'no text, no words, no watermarks, blurry, soft lines, weak outlines, washed out colors, no humans, no borders, ugly, deformed, disfigured, low quality, pixelated, sketchy, unfinished, photorealistic, 3D render, generic pokemon, pikachu, charizard, mewtwo, mew, jigglypuff, squirtle, bulbasaur, charmander, generic creature, generic monster, pixel art, 8-bit, 16-bit, retro pixel style, blocky pixels, pixelated art style, pokemon style, pokemon art, pokemon design, pokemon creature, pokemon monster, pokemon character, low resolution, jagged edges, digital noise, copycat design, derivative art';

  try {
    const result = [
      mainDescription,
      styleDescription,
      qualityBoost,
      `Negative prompt: ${negativePrompt}`
    ].join('. ');
    
    console.log('[generateImagePrompt] Successfully generated prompt');
    return result;
  } catch (error) {
    console.error('[generateImagePrompt] Error generating prompt:', error);
    // Return a fallback prompt if something goes wrong
    return `${subject} in trading card game style, official card artwork, clean illustration, detailed creature design, unique character, smooth vector art, no text, no watermarks, no generic pokemon, no generic creature, no pixel art, no pokemon style`;
  }
};