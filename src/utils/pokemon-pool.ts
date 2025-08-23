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
  try {
    console.log('[getOriginalPokemonPool] Fetching original Pokemon names');

    const sourceUrl =
      process.env.POKEDEX_UPSTREAM_URL ||
      'https://pokeapi.co/api/v2/pokemon-species?limit=2000';
    const cachePath =
      process.env.POKEDEX_CACHE_PATH ||
      `${process.cwd()}/.cache/pokedex-species.json`;

    // Validate environment variables
    if (!sourceUrl || typeof sourceUrl !== 'string') {
      throw new Error('Invalid or missing POKEDEX_UPSTREAM_URL');
    }

    if (!cachePath || typeof cachePath !== 'string') {
      throw new Error('Invalid cache path');
    }

    let speciesResult;
    try {
      speciesResult = await Promise.race([
        getInProcessSpecies({
          cachePath,
          ttlMs: DEFAULT_SPECIES_CACHE_TTL_MS,
          sourceUrl,
          inProcessTtlMs: 2 * 60 * 1000,
        }),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Species fetch timeout')), 20000),
        ),
      ]);
    } catch (error) {
      throw new Error(
        `Failed to fetch species data: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
      );
    }

    if (!speciesResult || typeof speciesResult !== 'object') {
      throw new Error('Invalid species result structure');
    }

    const { names } = speciesResult as { names: unknown };

    if (!Array.isArray(names)) {
      throw new Error('Species names is not an array');
    }

    if (names.length === 0) {
      throw new Error('Species names array is empty');
    }

    // Validate and filter names
    const validNames = names
      .filter(
        name => name && typeof name === 'string' && name.trim().length > 0,
      )
      .map(name => (name as string).trim())
      .slice(0, 500); // Limit to reasonable number

    if (validNames.length === 0) {
      throw new Error('No valid names found in species data');
    }

    console.log(
      `[getOriginalPokemonPool] Successfully fetched ${validNames.length} Pokemon names`,
    );
    return validNames;
  } catch (error) {
    console.error(
      '[getOriginalPokemonPool] Failed to fetch original Pokemon names:',
      error instanceof Error ? error.message : 'Unknown error',
    );

    // Fallback names if everything fails
    console.log('[getOriginalPokemonPool] Using fallback Pokemon names');
    return [
      'Pikachu',
      'Charmander',
      'Bulbasaur',
      'Squirtle',
      'Eevee',
      'Gengar',
      'Mewtwo',
      'Lucario',
      'Garchomp',
      'Dragonite',
      'Charizard',
      'Blastoise',
      'Venusaur',
      'Alakazam',
      'Machamp',
    ];
  }
}

/**
 * Choose a random item from an array
 */
export function chooseRandom<T>(arr: T[]): T {
  if (!Array.isArray(arr)) {
    throw new Error('Input must be an array');
  }

  if (arr.length === 0) {
    throw new Error('Array cannot be empty');
  }

  const index = Math.floor(Math.random() * arr.length);
  const result = arr[index];

  if (result === undefined) {
    throw new Error('Selected item is undefined');
  }

  return result;
}
