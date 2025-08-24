export type BoosterPack = {
  slug: string;
  name: string;
  description?: string;
  gradient: string; // CSS gradient used for theming and thumbnails
  emoji?: string; // simple visual identifier when no image asset is available
  cardType?: 'pokemon' | 'baseball' | 'fantasy' | 'sci-fi'; // determines generation method
};

export const PACKS: BoosterPack[] = [
  {
    slug: 'eldersigil',
    name: 'Eldersigil',
    description: 'Timeworn seals and arcane filigree',
    gradient: 'linear-gradient(135deg, #1976d2, #9c27b0)',
    emoji: '🎴',
  },
  {
    slug: 'mlb-legends',
    name: 'MLB Legends',
    description: 'Classic baseball cards featuring legendary players',
    gradient: 'linear-gradient(135deg, #2E7D32, #4CAF50)',
    emoji: '⚾',
    cardType: 'baseball',
  },
];

export function getPackBySlug(slug?: string | null): BoosterPack {
  if (!slug) return PACKS[0];
  return PACKS.find(p => p.slug === slug) || PACKS[0];
}
