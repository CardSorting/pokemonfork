export type BoosterPack = {
  slug: string;
  name: string;
  description?: string;
  gradient: string; // CSS gradient used for theming and thumbnails
  emoji?: string; // simple visual identifier when no image asset is available
};

export const PACKS: BoosterPack[] = [
  {
    slug: 'classic',
    name: 'Classic',
    description: 'Balanced, timeless look and feel',
    gradient: 'linear-gradient(135deg, #1976d2, #9c27b0)',
    emoji: '🎴',
  },
  {
    slug: 'fire',
    name: 'Inferno',
    description: 'Bold reds and ember accents',
    gradient: 'linear-gradient(135deg, #ff512f, #dd2476)',
    emoji: '🔥',
  },
  {
    slug: 'water',
    name: 'Aqua',
    description: 'Cool blues and flowing shapes',
    gradient: 'linear-gradient(135deg, #00c6ff, #0072ff)',
    emoji: '💧',
  },
  {
    slug: 'retro',
    name: 'Retro Wave',
    description: '80s synthwave neon vibes',
    gradient: 'linear-gradient(135deg, #fc466b, #3f5efb)',
    emoji: '🌅',
  },
  {
    slug: 'shadow',
    name: 'Shadow',
    description: 'Dark, moody and mysterious',
    gradient: 'linear-gradient(135deg, #434343, #000000)',
    emoji: '🌑',
  },
  {
    slug: 'forest',
    name: 'Forest',
    description: 'Greens and nature textures',
    gradient: 'linear-gradient(135deg, #00b09b, #96c93d)',
    emoji: '🌿',
  },
  {
    slug: 'electric',
    name: 'Electric',
    description: 'Vibrant bolts and neon arcs',
    gradient: 'linear-gradient(135deg, #f7971e, #ffd200)',
    emoji: '⚡',
  },
  {
    slug: 'cosmic',
    name: 'Cosmic',
    description: 'Galactic hues and starfields',
    gradient: 'linear-gradient(135deg, #1e3c72, #2a5298)',
    emoji: '🌌',
  },
];

export function getPackBySlug(slug?: string | null): BoosterPack {
  if (!slug) return PACKS[0];
  return PACKS.find((p) => p.slug === slug) || PACKS[0];
}


