// Baseball-specific prompt generation service - Clean interface using team-specific services
import TeamServiceFactory, { TeamSlug } from './teams/team-registry';
import {
  CardEra,
  CardStyle,
  Position,
  Rarity,
  TeamPromptResult,
} from './teams/base-team';

// Legacy type for backward compatibility
type LegacyPosition =
  | 'pitcher'
  | 'batter'
  | 'catcher'
  | 'infielder'
  | 'outfielder'
  | 'player';

/**
 * Main baseball player prompt generation function
 * Now routes to team-specific services for authentic brand identity
 */
export function generateBaseballPlayerPrompt(
  playerName: string,
  position: LegacyPosition,
  rarity: Rarity,
  options?: {
    useSeeded?: boolean;
    teamSlug?: TeamSlug;
    era?: CardEra;
  },
): { prompt: string; negativePrompt: string } {
  const useSeeded = options?.useSeeded ?? true;
  const era = options?.era || 'modern';

  // Get team service - either specified or seeded/random
  const teamService = options?.teamSlug
    ? TeamServiceFactory.getTeamService(options.teamSlug)
    : useSeeded
    ? TeamServiceFactory.getSeededTeam(`${playerName}-${position}-${rarity}`)
    : TeamServiceFactory.getRandomTeam();

  // Generate team-specific prompt
  const result = teamService.generatePlayerPrompt(
    playerName,
    position,
    rarity,
    { useSeeded, era },
  );

  console.log(
    `[generateBaseballPlayerPrompt] Using team: ${
      teamService.getTeamIdentity().name
    } for ${playerName}`,
  );

  return result;
}

/**
 * Main baseball card edit prompt generation function
 * Uses same team service as player prompt for consistency
 */
export function generateBaseballCardEditPrompt(
  playerName: string,
  position: LegacyPosition,
  rarity: Rarity,
  options?: {
    useSeeded?: boolean;
    teamSlug?: TeamSlug;
    cardStyle?: CardStyle;
  },
): string {
  const useSeeded = options?.useSeeded ?? true;
  const cardStyle = options?.cardStyle || 'modern';

  // Get same team service as used for player prompt
  const teamService = options?.teamSlug
    ? TeamServiceFactory.getTeamService(options.teamSlug)
    : useSeeded
    ? TeamServiceFactory.getSeededTeam(`${playerName}-${position}-${rarity}`)
    : TeamServiceFactory.getRandomTeam();

  // Generate team-specific card prompt
  const result = teamService.generateCardEditPrompt(
    playerName,
    position,
    rarity,
    { useSeeded, cardStyle },
  );

  return result;
}

/**
 * Complete team-specific prompt generation with full context
 * Returns both prompts plus team identity information
 */
export function generateTeamSpecificBaseballPrompts(
  playerName: string,
  position: LegacyPosition,
  rarity: Rarity,
  options?: {
    useSeeded?: boolean;
    teamSlug?: TeamSlug;
    era?: CardEra;
    cardStyle?: CardStyle;
  },
): TeamPromptResult {
  const useSeeded = options?.useSeeded ?? true;
  const teamSlug = options?.teamSlug;

  // Get team service
  const teamService = teamSlug
    ? TeamServiceFactory.getTeamService(teamSlug)
    : useSeeded
    ? TeamServiceFactory.getSeededTeam(`${playerName}-${position}-${rarity}`)
    : TeamServiceFactory.getRandomTeam();

  // Generate complete team-specific prompts
  const result = teamService.generateCompletePrompt(
    playerName,
    position,
    rarity,
    options,
  );

  console.log(
    `[generateTeamSpecificBaseballPrompts] Generated prompts for ${playerName} with ${result.teamContext.identity.name}`,
  );

  return result;
}

/**
 * Legacy advanced prompt generation - now uses team-specific services
 * Maintained for backward compatibility
 */
export function generateAdvancedBaseballPrompt(
  playerName: string,
  position: LegacyPosition,
  rarity: Rarity,
  context?: {
    era?: CardEra;
    situation?: 'batting' | 'fielding' | 'pitching' | 'portrait';
    mood?: 'intense' | 'confident' | 'focused' | 'triumphant';
    teamSlug?: TeamSlug;
  },
): {
  playerPrompt: { prompt: string; negativePrompt: string };
  cardPrompt: string;
} {
  // Use the new team-specific generation
  const result = generateTeamSpecificBaseballPrompts(
    playerName,
    position,
    rarity,
    {
      useSeeded: true,
      teamSlug: context?.teamSlug,
      era: context?.era,
      cardStyle: 'modern',
    },
  );

  return {
    playerPrompt: result.playerPrompt,
    cardPrompt: result.cardPrompt,
  };
}

/**
 * Utility function to get available teams
 */
export function getAvailableTeams() {
  return TeamServiceFactory.getAllTeams();
}

/**
 * Utility function to get a random team service
 */
export function getRandomTeam() {
  return TeamServiceFactory.getRandomTeam();
}

/**
 * Utility function to get a seeded team service
 */
export function getSeededTeam(seed: string) {
  return TeamServiceFactory.getSeededTeam(seed);
}

// Export team-specific utilities and types
export { TeamServiceFactory };
export type {
  TeamSlug,
  Position,
  Rarity,
  CardEra,
  CardStyle,
  TeamPromptResult,
};

// Legacy exports for backward compatibility (now just references to team services)
export const getRandomBaseballItem = <T>(arr: T[]): T => {
  return arr[Math.floor(Math.random() * arr.length)];
};
