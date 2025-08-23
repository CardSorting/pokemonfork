import { generateUniquePokemonName } from '../features/generation/name-service';
import { DEFAULT_SPECIES_CACHE_TTL_MS, getInProcessSpecies } from './pokedex';

/**
 * Enhanced Pokemon pool utilities that generate unique names inspired by real Pokemon
 */

export interface UniquePokemonResult {
  uniqueName: string;
  originalName: string;
}

/**
 * Get a pool of unique Pokemon names generated from real Pokemon names as inspiration
 */
export async function getUniquePokemonPool(baseUrl: string): Promise<string[]> {
  // First get the original Pokemon names
  const originalNames = await getOriginalPokemonPool(baseUrl);

  // Generate unique names inspired by the originals
  const uniqueNames: string[] = [];

  // Process in batches to avoid overwhelming the API
  const batchSize = 10;
  for (let i = 0; i < originalNames.length; i += batchSize) {
    const batch = originalNames.slice(i, i + batchSize);

    try {
      const batchPromises = batch.map(async originalName => {
        try {
          return await generateUniquePokemonName(originalName);
        } catch (error) {
          console.warn(
            `Failed to generate unique name for ${originalName}:`,
            error,
          );
          // Return a simple fallback
          return `${originalName}prime`;
        }
      });

      const batchResults = await Promise.all(batchPromises);
      uniqueNames.push(...batchResults);
    } catch (error) {
      console.error(
        `Batch processing failed for batch starting at index ${i}:`,
        error,
      );
      // Add fallback names for failed batch
      const fallbacks = batch.map(name => `${name}prime`);
      uniqueNames.push(...fallbacks);
    }
  }

  // Ensure we have at least some names
  if (uniqueNames.length === 0) {
    return [
      'Volteon',
      'Flamara',
      'Aquaris',
      'Terradon',
      'Psycheon',
      'Shadowmere',
      'Steelclaw',
    ];
  }

  return uniqueNames;
}

/**
 * Get a single random unique Pokemon name with original reference
 */
export async function getRandomUniquePokemonWithOriginal(
  baseUrl: string,
): Promise<UniquePokemonResult> {
  // Get a few original names and pick one to inspire from
  const originalNames = await getOriginalPokemonPool(baseUrl);

  if (originalNames.length === 0) {
    return { uniqueName: 'Uniquemon', originalName: 'Pikachu' };
  }

  const randomOriginal =
    originalNames[Math.floor(Math.random() * originalNames.length)];

  try {
    const uniqueName = await generateUniquePokemonName(randomOriginal);
    return { uniqueName, originalName: randomOriginal };
  } catch (error) {
    console.error(
      `Failed to generate unique name inspired by ${randomOriginal}:`,
      error,
    );
    // Return fallback name but keep original Pokemon reference for data generation
    return {
      uniqueName: `${randomOriginal}prime`,
      originalName: randomOriginal,
    };
  }
}

/**
 * Get a single random unique Pokemon name
 */
export async function getRandomUniquePokemonName(
  baseUrl: string,
): Promise<string> {
  const result = await getRandomUniquePokemonWithOriginal(baseUrl);
  return result.uniqueName;
}

/**
 * Get the original Pokemon names (existing functionality)
 */
export async function getOriginalPokemonPool(
  _baseUrl: string,
): Promise<string[]> {
  const sourceUrl =
    process.env.POKEDEX_UPSTREAM_URL ||
    'https://pokeapi.co/api/v2/pokemon-species?limit=2000';
  const cachePath =
    process.env.POKEDEX_CACHE_PATH ||
    `${process.cwd()}/.cache/pokedex-species.json`;

  try {
    const { names } = await getInProcessSpecies({
      cachePath,
      ttlMs: DEFAULT_SPECIES_CACHE_TTL_MS,
      sourceUrl,
      inProcessTtlMs: 2 * 60 * 1000,
    });

    if (Array.isArray(names) && names.length > 0) {
      return names;
    }
  } catch (error) {
    console.error('Failed to fetch original Pokemon names:', error);
  }

  // Fallback names if everything fails
  return [
    'Pikachu',
    'Charmander',
    'Bulbasaur',
    'Squirtle',
    'Eevee',
    'Gengar',
    'Mewtwo',
  ];
}

/**
 * Choose a random item from an array
 */
export function chooseRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
