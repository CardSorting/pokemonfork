import { GoogleGenAI } from '@google/genai';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';

/**
 * Service for generating unique Pokemon names inspired by existing ones using Gemini API
 */

export interface GeneratedNameCache {
  originalName: string;
  generatedName: string;
  createdAt: string;
}

export interface NameGenerationOptions {
  temperature?: number;
  maxRetries?: number;
  cacheDirectory?: string;
}

export class PokemonNameGeneratorService {
  private cache: Map<string, GeneratedNameCache> = new Map();
  private cacheDirectory: string;
  private defaultOptions: Required<NameGenerationOptions>;

  constructor(options: NameGenerationOptions = {}) {
    // Use /tmp for serverless environments, fallback to process.cwd()/.cache for local
    const defaultCacheDir = process.env.AWS_LAMBDA_FUNCTION_NAME
      ? '/tmp/.cache'
      : path.join(process.cwd(), '.cache');

    this.cacheDirectory = options.cacheDirectory || defaultCacheDir;
    this.defaultOptions = {
      temperature: 0.8, // Higher temperature for more creative names
      maxRetries: 3,
      cacheDirectory: this.cacheDirectory,
    };
  }

  /**
   * Initialize the service by loading existing cache
   */
  async initialize(): Promise<void> {
    await this.loadCacheFromDisk();
  }

  /**
   * Generate a unique Pokemon name inspired by an original name
   */
  async generateUniqueName(
    originalName: string,
    options?: Partial<NameGenerationOptions>,
  ): Promise<string> {
    const opts = { ...this.defaultOptions, ...options };

    // Check cache first
    const cached = this.cache.get(originalName);
    if (cached) {
      return cached.generatedName;
    }

    if (!process.env.GOOGLE_AI_API_KEY) {
      throw new Error('Google AI API key not configured');
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_AI_API_KEY });

    const prompt = this.buildNameGenerationPrompt(originalName);

    for (let attempt = 1; attempt <= opts.maxRetries; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt,
          generationConfig: {
            temperature: opts.temperature,
            maxOutputTokens: 50,
            topP: 0.9,
          },
        } as { model: string; contents: string; generationConfig: { temperature: number; maxOutputTokens: number; topP: number } });

        const responseText = (response as { text?: string }).text;
        if (!responseText) {
          throw new Error('No response from Gemini AI');
        }

        // Extract the generated name (should be just the name)
        const generatedName = responseText.trim().replace(/['"]/g, '');

        // Validate the generated name
        if (this.isValidPokemonName(generatedName)) {
          // Cache the result
          const cacheEntry: GeneratedNameCache = {
            originalName,
            generatedName,
            createdAt: new Date().toISOString(),
          };
          this.cache.set(originalName, cacheEntry);

          // Save to disk
          await this.saveCacheToDisk();

          return generatedName;
        } else {
          throw new Error(`Generated name "${generatedName}" is not valid`);
        }
      } catch (error) {
        console.warn(
          `Name generation attempt ${attempt} failed for "${originalName}":`,
          error,
        );

        if (attempt === opts.maxRetries) {
          // Fallback: create a simple variant of the original name
          const fallbackName = this.generateFallbackName(originalName);
          console.log(
            `Using fallback name "${fallbackName}" for "${originalName}"`,
          );

          const cacheEntry: GeneratedNameCache = {
            originalName,
            generatedName: fallbackName,
            createdAt: new Date().toISOString(),
          };
          this.cache.set(originalName, cacheEntry);
          await this.saveCacheToDisk();

          return fallbackName;
        }
      }
    }

    throw new Error(
      `Failed to generate name for "${originalName}" after ${opts.maxRetries} attempts`,
    );
  }

  /**
   * Generate multiple unique names from a list of original names
   */
  async generateUniqueNames(
    originalNames: string[],
    options?: Partial<NameGenerationOptions>,
  ): Promise<string[]> {
    const results: string[] = [];

    // Process in batches to avoid overwhelming the API
    const batchSize = 5;
    for (let i = 0; i < originalNames.length; i += batchSize) {
      const batch = originalNames.slice(i, i + batchSize);
      const batchPromises = batch.map(name =>
        this.generateUniqueName(name, options),
      );

      try {
        const batchResults = await Promise.all(batchPromises);
        results.push(...batchResults);
      } catch (error) {
        console.error(
          `Batch processing failed for names ${batch.join(', ')}:`,
          error,
        );
        // Add fallback names for failed batch
        const fallbacks = batch.map(name => this.generateFallbackName(name));
        results.push(...fallbacks);
      }
    }

    return results;
  }

  /**
   * Get a cached generated name if it exists
   */
  getCachedName(originalName: string): string | null {
    const cached = this.cache.get(originalName);
    return cached ? cached.generatedName : null;
  }

  /**
   * Clear the cache
   */
  async clearCache(): Promise<void> {
    this.cache.clear();
    await this.saveCacheToDisk();
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): {
    totalEntries: number;
    oldestEntry?: string;
    newestEntry?: string;
  } {
    const entries = Array.from(this.cache.values());

    if (entries.length === 0) {
      return { totalEntries: 0 };
    }

    const sorted = entries.sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );

    return {
      totalEntries: entries.length,
      oldestEntry: sorted[0]?.createdAt,
      newestEntry: sorted[sorted.length - 1]?.createdAt,
    };
  }

  private buildNameGenerationPrompt(originalName: string): string {
    return `Generate a single, unique Pokemon name that is inspired by "${originalName}" but completely original.

Requirements:
- The name should sound like a Pokemon name (creative, memorable, fantasy-like)
- It should be inspired by "${originalName}" but NOT be a copy or simple variation
- Keep it between 4-12 characters
- Make it pronounceable and memorable
- Don't use numbers or special characters
- Don't explain the name, just return the name itself

Examples of good Pokemon names: Blaziken, Garchomp, Rotom, Mimikyu, Corviknight

Generate one unique name inspired by "${originalName}":`;
  }

  private isValidPokemonName(name: string): boolean {
    // Basic validation for Pokemon names
    return (
      // Starts with capital
      // No spaces
      typeof name === 'string' &&
      name.length >= 3 &&
      name.length <= 15 &&
      /^[a-zA-Z]+$/.test(name) && // Only letters
      !name.includes(' ') &&
      name.charAt(0) === name.charAt(0).toUpperCase()
    );
  }

  private generateFallbackName(originalName: string): string {
    // Simple fallback: add a suffix or modify the original name slightly
    const suffixes = ['io', 'ara', 'on', 'eon', 'ite', 'us', 'ix', 'ox'];
    const randomSuffix = suffixes[Math.floor(Math.random() * suffixes.length)];

    // Take first part of original name and add suffix
    const baseName = originalName.slice(0, Math.min(6, originalName.length));
    return baseName + randomSuffix;
  }

  private async loadCacheFromDisk(): Promise<void> {
    try {
      const cachePath = path.join(
        this.cacheDirectory,
        'pokemon-names-cache.json',
      );
      const content = await fs.readFile(cachePath, 'utf8');
      const data = JSON.parse(content) as GeneratedNameCache[];

      // Load into Map
      this.cache.clear();
      data.forEach(entry => {
        this.cache.set(entry.originalName, entry);
      });

      console.log(`Loaded ${data.length} cached Pokemon names`);
    } catch (error) {
      // Cache file doesn't exist or is corrupted, start fresh
      console.log('No existing Pokemon name cache found, starting fresh');
    }
  }

  private async saveCacheToDisk(): Promise<void> {
    try {
      await fs.mkdir(this.cacheDirectory, { recursive: true });
      const cachePath = path.join(
        this.cacheDirectory,
        'pokemon-names-cache.json',
      );
      const data = Array.from(this.cache.values());
      await fs.writeFile(cachePath, JSON.stringify(data, null, 2), 'utf8');
    } catch (error) {
      console.error('Failed to save Pokemon name cache:', error);
    }
  }
}

// Singleton instance
let nameGeneratorInstance: PokemonNameGeneratorService | null = null;

/**
 * Get the singleton instance of the Pokemon name generator
 */
export async function getPokemonNameGenerator(): Promise<PokemonNameGeneratorService> {
  if (!nameGeneratorInstance) {
    nameGeneratorInstance = new PokemonNameGeneratorService();
    await nameGeneratorInstance.initialize();
  }
  return nameGeneratorInstance;
}

/**
 * Generate a unique Pokemon name inspired by the given original name
 */
export async function generateUniquePokemonName(
  originalName: string,
): Promise<string> {
  const generator = await getPokemonNameGenerator();
  return generator.generateUniqueName(originalName);
}

/**
 * Generate multiple unique Pokemon names
 */
export async function generateUniquePokemonNames(
  originalNames: string[],
): Promise<string[]> {
  const generator = await getPokemonNameGenerator();
  return generator.generateUniqueNames(originalNames);
}
