// Baseball position assignment service
import { getRandomBaseballItem } from '../prompts/baseball-prompts';

type Position = 'pitcher' | 'batter' | 'catcher' | 'infielder' | 'outfielder' | 'player';

// Position distribution weights (more realistic distribution)
const POSITION_WEIGHTS = {
  pitcher: 25,    // Pitchers are common and important
  batter: 20,     // Batters (designated hitters, utility)
  outfielder: 20, // Outfielders (3 positions)
  infielder: 20,  // Infielders (4 positions)
  catcher: 10,    // Catchers (1 position, specialized)
  player: 5       // Generic utility players
};

// Name-based position hints (some names suggest certain positions)
const NAME_POSITION_HINTS: Record<string, Position[]> = {
  // Pitcher-like names
  'ace': ['pitcher'],
  'flame': ['pitcher'],
  'strike': ['pitcher'], 
  'curve': ['pitcher'],
  'fast': ['pitcher'],
  
  // Power hitter names
  'power': ['batter'],
  'bash': ['batter'],
  'slam': ['batter'],
  'crush': ['batter'],
  'homer': ['batter'],
  
  // Catcher-like names
  'steel': ['catcher'],
  'wall': ['catcher'],
  'guard': ['catcher'],
  'block': ['catcher'],
  
  // Speedy outfielder names
  'flash': ['outfielder'],
  'swift': ['outfielder'],
  'dash': ['outfielder'],
  'wind': ['outfielder'],
  
  // Infield names
  'rock': ['infielder'],
  'steady': ['infielder'],
  'sure': ['infielder'],
  'gold': ['infielder'] // Gold Glove reference
};

// Seeded position assignment based on player name
function getSeededPosition(playerName: string, rarity: string): Position {
  // Create a seed from player name and rarity
  let hash = 0;
  const seed = `${playerName}-${rarity}`.toLowerCase();
  
  for (let i = 0; i < seed.length; i++) {
    const char = seed.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  
  // Check for name hints first
  const lowerName = playerName.toLowerCase();
  for (const [hint, positions] of Object.entries(NAME_POSITION_HINTS)) {
    if (lowerName.includes(hint)) {
      const index = Math.abs(hash) % positions.length;
      return positions[index];
    }
  }
  
  // Use weighted random selection
  const positions = Object.keys(POSITION_WEIGHTS) as Position[];
  const weights = Object.values(POSITION_WEIGHTS);
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  
  const random = Math.abs(hash) % totalWeight;
  let currentWeight = 0;
  
  for (let i = 0; i < positions.length; i++) {
    currentWeight += weights[i];
    if (random < currentWeight) {
      return positions[i];
    }
  }
  
  return 'player'; // Fallback
}

// Random position assignment
function getRandomPosition(): Position {
  const positions = Object.keys(POSITION_WEIGHTS) as Position[];
  const weights = Object.values(POSITION_WEIGHTS);
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  
  const random = Math.random() * totalWeight;
  let currentWeight = 0;
  
  for (let i = 0; i < positions.length; i++) {
    currentWeight += weights[i];
    if (random < currentWeight) {
      return positions[i];
    }
  }
  
  return 'player'; // Fallback
}

// Main position assignment function
export function assignBaseballPosition(
  playerName: string,
  rarity: 'common' | 'uncommon' | 'rare',
  options?: { 
    useSeeded?: boolean;
    preferredPosition?: Position;
    rarityInfluence?: boolean;
  }
): Position {
  
  const useSeeded = options?.useSeeded ?? true;
  const preferredPosition = options?.preferredPosition;
  const rarityInfluence = options?.rarityInfluence ?? true;
  
  // If preferred position is specified, use it
  if (preferredPosition) {
    return preferredPosition;
  }
  
  // Apply rarity influence (rare players more likely to be star positions)
  let position: Position;
  
  if (useSeeded) {
    position = getSeededPosition(playerName, rarity);
  } else {
    position = getRandomPosition();
  }
  
  // Rarity influence: rare players more likely to be pitchers or power positions
  if (rarityInfluence && rarity === 'rare') {
    const starPositions: Position[] = ['pitcher', 'batter'];
    const isCurrentPositionStar = starPositions.includes(position);
    
    // 70% chance rare players get star positions
    const shouldBeStar = useSeeded 
      ? getSeededPosition(playerName + '-rare', rarity) !== 'catcher' // Simple seeded check
      : Math.random() < 0.7;
      
    if (!isCurrentPositionStar && shouldBeStar) {
      position = useSeeded 
        ? getSeededPosition(playerName + '-star', 'rare')
        : getRandomBaseballItem(starPositions);
        
      // Ensure it's actually a star position
      if (!starPositions.includes(position)) {
        position = starPositions[0]; // Default to pitcher
      }
    }
  }
  
  return position;
}

// Get position display name for UI
export function getPositionDisplayName(position: Position): string {
  const displayNames = {
    pitcher: 'Pitcher',
    batter: 'Designated Hitter',
    catcher: 'Catcher', 
    infielder: 'Infielder',
    outfielder: 'Outfielder',
    player: 'Utility Player'
  };
  
  return displayNames[position] || 'Player';
}

// Get position abbreviation for cards
export function getPositionAbbreviation(position: Position): string {
  const abbreviations = {
    pitcher: 'P',
    batter: 'DH',
    catcher: 'C',
    infielder: 'IF', 
    outfielder: 'OF',
    player: 'UTIL'
  };
  
  return abbreviations[position] || 'P';
}

// Validate position
export function isValidPosition(position: string): position is Position {
  const validPositions: Position[] = ['pitcher', 'batter', 'catcher', 'infielder', 'outfielder', 'player'];
  return validPositions.includes(position as Position);
}

export { POSITION_WEIGHTS, NAME_POSITION_HINTS };