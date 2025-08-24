// Baseball player name generation service
import { Position } from '../prompts/teams/base-team';

// Authentic baseball first names with appropriate frequency weights
const FIRST_NAMES = [
  // Classic baseball names (higher weight)
  'Mike', 'John', 'Dave', 'Steve', 'Jim', 'Bob', 'Bill', 'Tom', 'Joe', 'Dan',
  'Mark', 'Paul', 'Chris', 'Matt', 'Scott', 'Jeff', 'Tim', 'Tony', 'Rick', 'Gary',
  
  // Modern names
  'Ryan', 'Tyler', 'Kyle', 'Derek', 'Brad', 'Chad', 'Shane', 'Brett', 'Aaron', 'Jason',
  'Kevin', 'Brian', 'Sean', 'Troy', 'Nick', 'Jake', 'Luke', 'Cole', 'Max', 'Alex',
  
  // Traditional strong names
  'Frank', 'Hank', 'Babe', 'Lou', 'Ted', 'Stan', 'Cal', 'Wade', 'Duke', 'Rex',
  'Jack', 'Ace', 'Buck', 'Ty', 'Bo', 'Clay', 'Cash', 'Chase', 'Cruz', 'Dash',
  
  // International flavor
  'Carlos', 'Jose', 'Miguel', 'Pedro', 'Juan', 'Diego', 'Marco', 'Rico', 'Luis', 'Mario',
  'Andre', 'Pierre', 'Sergio', 'Pablo', 'Rafael', 'Eduardo', 'Fernando', 'Antonio', 'Roberto',
];

// Authentic baseball surnames with regional variety
const LAST_NAMES = [
  // Classic baseball surnames
  'Johnson', 'Williams', 'Brown', 'Jones', 'Miller', 'Davis', 'Garcia', 'Rodriguez', 'Wilson',
  'Martinez', 'Anderson', 'Taylor', 'Thomas', 'Hernandez', 'Moore', 'Martin', 'Jackson', 'Thompson',
  
  // Strong consonant endings (common in baseball)
  'Walsh', 'Burke', 'Clark', 'Young', 'Allen', 'King', 'Wright', 'Lopez', 'Hill', 'Green',
  'Adams', 'Baker', 'Gonzalez', 'Nelson', 'Carter', 'Mitchell', 'Perez', 'Roberts', 'Turner',
  
  // Baseball-sounding surnames
  'Sterling', 'Diamond', 'Fields', 'Stone', 'Steel', 'Strong', 'Power', 'Swift', 'Sharp', 'Cruz',
  'Rivera', 'Morales', 'Vargas', 'Castillo', 'Flores', 'Ramirez', 'Torres', 'Jimenez', 'Ruiz',
  
  // Regional American surnames
  'O\'Brien', 'Murphy', 'Kelly', 'Sullivan', 'Walsh', 'Ryan', 'O\'Connor', 'McCarthy', 'Flynn',
  'Kowalski', 'Novak', 'Schmidt', 'Mueller', 'Weber', 'Fischer', 'Wagner', 'Bauer', 'Hoffman',
  
  // Southern/Western surnames
  'Crawford', 'Harrison', 'Mason', 'Cooper', 'Reed', 'Bailey', 'Bell', 'Murphy', 'Cook', 'Rogers',
];

// Position-influenced name hints for more authentic feel
const POSITION_NAME_HINTS: Partial<Record<Position, { firstNames?: string[]; lastNames?: string[] }>> = {
  pitcher: {
    firstNames: ['Ace', 'Cy', 'Nolan', 'Pedro', 'Randy', 'Greg', 'Roger', 'Tom', 'Sandy', 'Walter'],
    lastNames: ['Young', 'Clemens', 'Johnson', 'Ryan', 'Martinez', 'Maddux', 'Koufax', 'Seaver'],
  },
  catcher: {
    firstNames: ['Yogi', 'Johnny', 'Gary', 'Mike', 'Ivan', 'Jason', 'Salvador', 'Yadier', 'Buster'],
    lastNames: ['Berra', 'Bench', 'Carter', 'Piazza', 'Rodriguez', 'Varitek', 'Perez', 'Molina', 'Posey'],
  },
  batter: {
    firstNames: ['Babe', 'Hank', 'Willie', 'Ted', 'Mickey', 'Lou', 'Frank', 'Harmon', 'Reggie'],
    lastNames: ['Ruth', 'Aaron', 'Mays', 'Williams', 'Mantle', 'Gehrig', 'Robinson', 'Killebrew', 'Jackson'],
  },
};

// Seeded random function for consistent name generation
function seededRandom(seed: string, max: number): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    const char = seed.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash) % max;
}

function seededChoice<T>(array: T[], seed: string): T {
  const index = seededRandom(seed, array.length);
  return array[index];
}

/**
 * Generate a realistic baseball player name
 */
export function generateBaseballPlayerName(options?: {
  position?: Position;
  rarity?: 'common' | 'uncommon' | 'rare';
  useSeeded?: boolean;
  seed?: string;
}): {
  fullName: string;
  firstName: string;
  lastName: string;
} {
  const { position, rarity, useSeeded = true, seed } = options || {};
  const nameSeed = seed || `baseball-${position || 'player'}-${rarity || 'common'}-${Date.now()}`;

  // Choose name pools - use position hints for rare players or specific positions
  let firstNamePool = FIRST_NAMES;
  let lastNamePool = LAST_NAMES;

  if (position && POSITION_NAME_HINTS[position]) {
    const hints = POSITION_NAME_HINTS[position]!;
    
    // For rare players, heavily favor legendary names
    if (rarity === 'rare') {
      if (hints.firstNames) {
        firstNamePool = [...hints.firstNames, ...FIRST_NAMES.slice(0, 20)];
      }
      if (hints.lastNames) {
        lastNamePool = [...hints.lastNames, ...LAST_NAMES.slice(0, 30)];
      }
    }
    // For uncommon players, lightly favor position names
    else if (rarity === 'uncommon') {
      if (hints.firstNames) {
        firstNamePool = [...FIRST_NAMES, ...hints.firstNames];
      }
      if (hints.lastNames) {
        lastNamePool = [...LAST_NAMES, ...hints.lastNames];
      }
    }
  }

  // Generate names
  const firstName = useSeeded
    ? seededChoice(firstNamePool, `${nameSeed}-first`)
    : firstNamePool[Math.floor(Math.random() * firstNamePool.length)];

  const lastName = useSeeded
    ? seededChoice(lastNamePool, `${nameSeed}-last`)
    : lastNamePool[Math.floor(Math.random() * lastNamePool.length)];

  const fullName = `${firstName} ${lastName}`;

  return {
    fullName,
    firstName,
    lastName,
  };
}

/**
 * Generate a seeded baseball player name (consistent output for same inputs)
 */
export function generateSeededBaseballPlayerName(
  position: Position,
  rarity: 'common' | 'uncommon' | 'rare',
  additionalSeed?: string,
): {
  fullName: string;
  firstName: string;
  lastName: string;
} {
  const seed = `${position}-${rarity}${additionalSeed ? `-${additionalSeed}` : ''}`;
  return generateBaseballPlayerName({
    position,
    rarity,
    useSeeded: true,
    seed,
  });
}

/**
 * Get a random baseball player name (non-seeded)
 */
export function getRandomBaseballPlayerName(): {
  fullName: string;
  firstName: string;
  lastName: string;
} {
  return generateBaseballPlayerName({ useSeeded: false });
}

/**
 * Generate multiple unique baseball player names
 */
export function generateBaseballPlayerNames(
  count: number,
  options?: {
    position?: Position;
    rarity?: 'common' | 'uncommon' | 'rare';
    avoidDuplicates?: boolean;
  },
): Array<{
  fullName: string;
  firstName: string;
  lastName: string;
}> {
  const names: Array<{ fullName: string; firstName: string; lastName: string }> = [];
  const seen = new Set<string>();
  const { avoidDuplicates = true } = options || {};

  let attempts = 0;
  const maxAttempts = count * 5; // Prevent infinite loops

  while (names.length < count && attempts < maxAttempts) {
    const name = generateBaseballPlayerName({
      ...options,
      useSeeded: false,
      seed: `batch-${attempts}`,
    });

    if (!avoidDuplicates || !seen.has(name.fullName)) {
      names.push(name);
      seen.add(name.fullName);
    }

    attempts++;
  }

  return names;
}

/**
 * Validate if a name sounds like a baseball player name
 */
export function isValidBaseballPlayerName(name: string): boolean {
  const parts = name.trim().split(/\s+/);
  if (parts.length !== 2) return false;

  const [firstName, lastName] = parts;
  
  // Basic validation - reasonable length and character set
  if (firstName.length < 2 || firstName.length > 20) return false;
  if (lastName.length < 2 || lastName.length > 30) return false;
  
  const namePattern = /^[a-zA-ZÀ-ÿ'.-]+$/; // Allow accented characters
  return namePattern.test(firstName) && namePattern.test(lastName);
}

/**
 * Get name statistics for debugging
 */
export function getNamePoolStats() {
  return {
    firstNamesCount: FIRST_NAMES.length,
    lastNamesCount: LAST_NAMES.length,
    totalCombinations: FIRST_NAMES.length * LAST_NAMES.length,
    positionHints: Object.keys(POSITION_NAME_HINTS).length,
  };
}