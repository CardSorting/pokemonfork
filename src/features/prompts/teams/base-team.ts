// Base team interface and types for MLB team-specific prompts
export type Position =
  | 'pitcher'
  | 'batter'
  | 'catcher'
  | 'infielder'
  | 'outfielder'
  | 'player';
export type Rarity = 'common' | 'uncommon' | 'rare';
export type CardEra = '1950s' | '1980s' | '2000s' | 'modern';
export type CardStyle = 'vintage' | 'modern' | 'premium';

export interface TeamIdentity {
  name: string;
  slug: string;
  location: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor?: string;
  established: number;
  stadium: string;
  nickname: string;
  legacy: string; // Brief team history/identity
}

export interface TeamVisualStyle {
  uniformStyle: string;
  logoElements: string[];
  typography: string;
  cardBorder: string;
  specialEffects: string[];
  brandPersonality: string;
}

export interface TeamPromptElements {
  uniformDescriptions: Record<Rarity, string>;
  stadiumDescriptions: Record<Position, string>;
  teamSpirit: string[];
  historicalContext: string[];
  fanCulture: string[];
  specialMoments: string[];
}

export interface TeamPromptResult {
  playerPrompt: {
    prompt: string;
    negativePrompt: string;
  };
  cardPrompt: string;
  teamContext: {
    identity: TeamIdentity;
    visualStyle: TeamVisualStyle;
  };
}

export abstract class BaseTeamPromptService {
  protected abstract identity: TeamIdentity;
  protected abstract visualStyle: TeamVisualStyle;
  protected abstract promptElements: TeamPromptElements;

  // Abstract methods each team must implement
  abstract generatePlayerPrompt(
    playerName: string,
    position: Position,
    rarity: Rarity,
    options?: { useSeeded?: boolean; era?: CardEra },
  ): { prompt: string; negativePrompt: string };

  abstract generateCardEditPrompt(
    playerName: string,
    position: Position,
    rarity: Rarity,
    options?: { useSeeded?: boolean; cardStyle?: CardStyle },
  ): string;

  abstract generateTeamSpecificElements(
    position: Position,
    rarity: Rarity,
    playerName: string,
  ): {
    uniformDetails: string;
    stadiumContext: string;
    teamSpirit: string;
    brandElements: string;
  };

  // Common utility methods
  protected seededRandom(seed: string, max: number): number {
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      const char = seed.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }
    return Math.abs(hash) % max;
  }

  protected getSeededItem<T>(array: T[], seed: string): T {
    const index = this.seededRandom(seed, array.length);
    return array[index];
  }

  protected getRandomItem<T>(array: T[]): T {
    return array[Math.floor(Math.random() * array.length)];
  }

  // Common prompt building blocks
  protected buildBaseNegativePrompt(): string {
    return [
      'blurry, low quality, cartoon, anime',
      'text, watermarks, logos, jersey numbers visible',
      'multiple people, crowd, busy background',
      'distorted proportions, deformed limbs, extra limbs, bad anatomy',
      'oversaturated colors, dark shadows, poor lighting',
      'amateur photography, cell phone quality',
      'out of focus, motion blur, grainy, pixelated',
    ].join(', ');
  }

  protected buildRarityQualityModifiers(rarity: Rarity): {
    quality: string;
    lighting: string;
    composition: string;
    atmosphere: string;
  } {
    const rarityModifiers = {
      common: {
        quality: 'professional baseball player portrait',
        lighting: 'natural stadium lighting',
        composition: 'clean uniform, traditional pose',
        atmosphere: 'authentic game atmosphere',
      },
      uncommon: {
        quality: 'dynamic action shot of baseball player',
        lighting: 'dramatic sports lighting with depth',
        composition: 'athletic pose, enhanced uniform details',
        atmosphere: 'intense competitive atmosphere',
      },
      rare: {
        quality: 'legendary baseball player in iconic pose',
        lighting: 'cinematic stadium lighting, heroic illumination',
        composition: 'masterful athletic form, premium uniform details',
        atmosphere: 'epic championship moment atmosphere',
      },
    };

    return rarityModifiers[rarity];
  }

  // Public interface methods
  public getTeamIdentity(): TeamIdentity {
    return this.identity;
  }

  public getVisualStyle(): TeamVisualStyle {
    return this.visualStyle;
  }

  public generateCompletePrompt(
    playerName: string,
    position: Position,
    rarity: Rarity,
    options?: {
      useSeeded?: boolean;
      era?: CardEra;
      cardStyle?: CardStyle;
    },
  ): TeamPromptResult {
    const playerPrompt = this.generatePlayerPrompt(
      playerName,
      position,
      rarity,
      options,
    );
    const cardPrompt = this.generateCardEditPrompt(
      playerName,
      position,
      rarity,
      options,
    );

    return {
      playerPrompt,
      cardPrompt,
      teamContext: {
        identity: this.identity,
        visualStyle: this.visualStyle,
      },
    };
  }
}
