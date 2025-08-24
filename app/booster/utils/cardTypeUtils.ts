export const getCardTypeLabel = (cardType?: string): string => {
  switch (cardType) {
    case 'baseball':
      return 'Baseball Cards';
    case 'pokemon':
    default:
      return 'Pokémon Cards';
  }
};

export const getCardTypeColor = (cardType?: string): string => {
  switch (cardType) {
    case 'baseball':
      return '#2E7D32';
    case 'pokemon':
    default:
      return '#1976d2';
  }
};
