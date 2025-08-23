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

// --- Core Style (always injected) ---
const coreStyle = `clean sharp linework, bold saturated colors, expressive personality, dynamic posing, polished painterly digital rendering`;

// --- Style Flavors by Rarity ---
const rarityFlavors = {
  common: {
    atmospheres: [
      'bright and energetic, playful charm with sparkle accents',
      'simple and lively, warm and inviting'
    ],
    backgrounds: [
      'subtle gradients with natural elements',
      'painterly landscapes with flowing brushstrokes'
    ],
    lightings: [
      'soft natural light',
      'gentle ambient glow'
    ],
    effects: [
      'subtle glimmer in the eyes',
      'soft shimmering outline around the creature'
    ]
  },
  uncommon: {
    atmospheres: [
      'mystical and dreamlike, glowing effects, magical aura',
      'enigmatic and surreal, otherworldly presence'
    ],
    backgrounds: [
      'cosmic skies with auroras and starlight',
      'swirling elemental vortex'
    ],
    lightings: [
      'ethereal shimmer lighting',
      'radiant glow illuminating the subject'
    ],
    effects: [
      'mystical aura surrounding the body',
      'glowing elemental energy radiating from markings'
    ]
  },
  rare: {
    atmospheres: [
      'tense and dramatic, cinematic shadows and highlights',
      'legendary and majestic, grand sweeping scale'
    ],
    backgrounds: [
      'shattered cosmic horizon',
      'epic landscapes painted with grandeur'
    ],
    lightings: [
      'dramatic high-contrast shadows',
      'prismatic refracted highlights'
    ],
    effects: [
      'divine radiant aura bursting outward',
      'legendary energy storm swirling around the creature'
    ]
  }
};

// --- Scene Elements (neutral pools) ---
const environments = [
  'in a tranquil forest clearing',
  'at the edge of a roaring waterfall',
  'on jagged volcanic cliffs',
  'soaring above desert ruins',
  'beneath glowing auroras in the night sky',
  'inside a crystalline cavern',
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

  // Scene picks
  const env = pick(environments, `env:${seedBase}`, environments[0]);
  const act = pick(actions, `act:${seedBase}`, actions[0]);

  // Style picks influenced by rarity
  const rareSet = rarityFlavors[rarity] || rarityFlavors.common; // Fallback to common if invalid rarity
  const atmosphere = pick(rareSet.atmospheres, `atm:${seedBase}`, rareSet.atmospheres[0]);
  const background = pick(rareSet.backgrounds, `bg:${seedBase}`, rareSet.backgrounds[0]);
  const lighting = pick(rareSet.lightings, `lit:${seedBase}`, rareSet.lightings[0]);
  const effect = pick(rareSet.effects, `fx:${seedBase}`, rareSet.effects[0]);

  return [
    `${subject} ${act} ${env}, ${effect}.`,
    `${coreStyle}.`,
    `${atmosphere}, ${background}, ${lighting}.`,
    `Negative prompt: no text, no words, no watermarks, not blurry, no humans, no borders, ugly, deformed, disfigured.`
  ].join(' ');
};