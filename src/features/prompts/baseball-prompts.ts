// Baseball-specific prompt generation service
type Rarity = 'common' | 'uncommon' | 'rare';
type Position = 'pitcher' | 'batter' | 'catcher' | 'infielder' | 'outfielder' | 'player';

// Baseball teams and colors for variety
const MLB_TEAMS = [
  { name: 'Cardinals', colors: 'red and white', style: 'classic' },
  { name: 'Yankees', colors: 'navy blue and white', style: 'iconic' },
  { name: 'Dodgers', colors: 'blue and white', style: 'modern' },
  { name: 'Giants', colors: 'orange and black', style: 'vintage' },
  { name: 'Red Sox', colors: 'red and navy', style: 'traditional' },
  { name: 'Cubs', colors: 'blue and red', style: 'retro' },
  { name: 'Astros', colors: 'orange and navy', style: 'dynamic' },
  { name: 'Braves', colors: 'red and navy', style: 'heritage' },
  { name: 'Phillies', colors: 'red and white', style: 'classic' },
  { name: 'Mets', colors: 'blue and orange', style: 'bold' },
];

// Position-specific actions and equipment
const POSITION_DETAILS = {
  pitcher: {
    actions: [
      'in mid-pitch windup, leg raised high, intense focus',
      'delivering a fastball, full extension, power stance',
      'in stretch position, checking runner, ready to pitch',
      'follow-through motion, balanced finish, competitive spirit'
    ],
    equipment: 'pitching glove, cleats',
    stance: 'athletic pitching stance',
    background: 'pitcher\'s mound, stadium backdrop'
  },
  batter: {
    actions: [
      'in perfect batting stance, bat ready, eyes on pitcher',
      'mid-swing follow-through, power and precision',
      'stepping into the box, confident pose, game ready',
      'practice swing motion, focused concentration'
    ],
    equipment: 'batting helmet, batting gloves, wooden bat',
    stance: 'balanced batting stance',
    background: 'batter\'s box, home plate visible'
  },
  catcher: {
    actions: [
      'in catching crouch, signal ready, protective stance',
      'throwing to second base, quick release, athletic form',
      'blocking a pitch in the dirt, protective gear visible',
      'calling plays, leadership pose, game management'
    ],
    equipment: 'catcher\'s mask, chest protector, shin guards, catcher\'s mitt',
    stance: 'catching position',
    background: 'behind home plate, umpire position'
  },
  infielder: {
    actions: [
      'fielding a ground ball, glove down, athletic readiness',
      'turning a double play, pivot and throw motion',
      'diving catch attempt, full extension, defensive excellence',
      'ready position, anticipating the play, focused stance'
    ],
    equipment: 'infield glove, cleats',
    stance: 'defensive ready position',
    background: 'infield grass, base paths visible'
  },
  outfielder: {
    actions: [
      'tracking a fly ball, glove up, running stride',
      'making a diving catch, full extension, athletic grace',
      'throwing from the outfield, strong arm, power stance',
      'backing up a play, hustle and determination'
    ],
    equipment: 'outfield glove, cleats',
    stance: 'outfield ready position',
    background: 'outfield grass, warning track, stadium walls'
  },
  player: {
    actions: [
      'in classic baseball pose, professional stance',
      'holding bat and glove, versatile player stance',
      'team photo pose, confident and ready',
      'practice stance, fundamentals focused'
    ],
    equipment: 'baseball glove, cleats',
    stance: 'classic baseball stance',
    background: 'baseball field, dugout area'
  }
};

// Rarity-specific styling
const RARITY_STYLES = {
  common: {
    quality: 'professional baseball player portrait',
    lighting: 'natural stadium lighting',
    composition: 'clean uniform, traditional pose',
    atmosphere: 'authentic game atmosphere'
  },
  uncommon: {
    quality: 'dynamic action shot of baseball player',
    lighting: 'dramatic sports lighting with shadows',
    composition: 'athletic pose, enhanced uniform details',
    atmosphere: 'intense competitive atmosphere'
  },
  rare: {
    quality: 'legendary baseball player in iconic pose',
    lighting: 'cinematic stadium lighting, heroic illumination',
    composition: 'masterful athletic form, premium uniform details',
    atmosphere: 'epic sports moment, championship atmosphere'
  }
};

// Utility functions
function getRandomItem<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)];
}

function seededRandom(seed: string, max: number): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    const char = seed.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash) % max;
}

function getSeededItem<T>(array: T[], seed: string): T {
  const index = seededRandom(seed, array.length);
  return array[index];
}

// Main prompt generation functions
export function generateBaseballPlayerPrompt(
  playerName: string,
  position: Position,
  rarity: Rarity,
  options?: { useSeeded?: boolean }
): { prompt: string; negativePrompt: string } {
  
  const useSeeded = options?.useSeeded ?? false;
  const seed = `${playerName}-${position}-${rarity}`;
  
  // Get position details
  const positionInfo = POSITION_DETAILS[position] || POSITION_DETAILS.player;
  const action = useSeeded 
    ? getSeededItem(positionInfo.actions, `${seed}-action`)
    : getRandomItem(positionInfo.actions);
  
  // Get team info for uniform colors
  const team = useSeeded
    ? getSeededItem(MLB_TEAMS, `${seed}-team`)
    : getRandomItem(MLB_TEAMS);
  
  // Get rarity styling
  const style = RARITY_STYLES[rarity];
  
  // Build comprehensive prompt
  const prompt = [
    style.quality,
    action,
    `wearing clean professional baseball uniform in ${team.colors} with ${team.style} design`,
    `${positionInfo.equipment} clearly visible`,
    `${positionInfo.background} with soft focus`,
    'photorealistic, high quality sports photography',
    style.lighting,
    style.atmosphere,
    'isolated subject perfect for card design',
    'professional sports portrait quality'
  ].join(', ');
  
  const negativePrompt = [
    'blurry, low quality, cartoon, anime',
    'text, watermarks, logos, jersey numbers',
    'multiple people, crowd, busy background',
    'distorted proportions, deformed limbs, extra limbs, bad anatomy',
    'oversaturated colors, dark shadows, poor lighting',
    'amateur photography, cell phone quality',
    'out of focus, motion blur, grainy'
  ].join(', ');
  
  return { prompt, negativePrompt };
}

export function generateBaseballCardEditPrompt(
  playerName: string,
  position: Position,
  rarity: Rarity,
  options?: { 
    useSeeded?: boolean;
    includeStats?: boolean;
    cardStyle?: 'vintage' | 'modern' | 'premium';
  }
): string {
  
  const useSeeded = options?.useSeeded ?? false;
  const cardStyle = options?.cardStyle || 'modern';
  const seed = `${playerName}-${position}-${rarity}-card`;
  
  // Get team for consistency
  const team = useSeeded
    ? getSeededItem(MLB_TEAMS, `${seed}-team`)
    : getRandomItem(MLB_TEAMS);
  
  // Card style definitions
  const cardStyles = {
    vintage: {
      common: 'Transform into a classic vintage baseball trading card with aged white border, retro typography, muted team colors background',
      uncommon: 'Transform into a premium vintage baseball card with subtle wear effects, classic design elements, enhanced retro styling',
      rare: 'Transform into a legendary vintage baseball card with authentic aged look, premium paper texture, collector vintage finish'
    },
    modern: {
      common: 'Transform into a clean modern baseball trading card with sharp white border, contemporary design, team colors background',
      uncommon: 'Transform into a premium modern baseball card with subtle holographic border effects, bold typography, enhanced design elements',
      rare: 'Transform into a legendary modern baseball card with metallic accents, premium finish, dynamic card frame, collector quality design'
    },
    premium: {
      common: 'Transform into a professional baseball trading card with premium border, sophisticated design, refined team colors',
      uncommon: 'Transform into an elite baseball card with special effects border, premium typography, enhanced visual elements',
      rare: 'Transform into a legendary premium baseball card with gold foil accents, ultra-premium finish, masterpiece card frame, ultimate collector design'
    }
  };
  
  const baseStyle = cardStyles[cardStyle][rarity];
  
  // Position-specific card elements
  const positionLabels = {
    pitcher: 'P',
    batter: 'OF/IF', 
    catcher: 'C',
    infielder: 'IF',
    outfielder: 'OF',
    player: 'UTIL'
  };
  
  const positionLabel = positionLabels[position] || 'PLAYER';
  
  // Build card edit prompt
  const cardEditPrompt = [
    baseStyle,
    `add player name "${playerName}" in bold professional typography at bottom`,
    `add position "${positionLabel}" label in corner`,
    `incorporate ${team.colors} team color scheme`,
    'professional trading card layout with proper proportions',
    'card corners and edges clearly defined',
    'high quality card design with clean typography',
    'trading card aesthetic, collectible card game style',
    'authentic baseball card appearance'
  ].join(', ');
  
  return cardEditPrompt;
}

// Advanced prompt generation with more context
export function generateAdvancedBaseballPrompt(
  playerName: string,
  position: Position,
  rarity: Rarity,
  context?: {
    era?: '1950s' | '1980s' | '2000s' | 'modern';
    situation?: 'batting' | 'fielding' | 'pitching' | 'portrait';
    mood?: 'intense' | 'confident' | 'focused' | 'triumphant';
  }
): { playerPrompt: { prompt: string; negativePrompt: string }, cardPrompt: string } {
  
  const era = context?.era || 'modern';
  const situation = context?.situation || 'portrait';
  const mood = context?.mood || 'focused';
  
  // Era-specific styling
  const eraStyles = {
    '1950s': 'vintage 1950s baseball photography style, classic uniform design, authentic period details',
    '1980s': '1980s sports photography style, bold uniform colors, retro athletic aesthetic', 
    '2000s': 'early 2000s sports photography, clean uniform design, professional sports portrait',
    'modern': 'contemporary sports photography, high-tech uniform materials, modern athletic styling'
  };
  
  // Situation-specific actions
  const situationActions = {
    batting: 'in powerful batting stance, perfect form, ready to swing',
    fielding: 'making an athletic defensive play, glove positioned perfectly', 
    pitching: 'in dominant pitching motion, perfect mechanics, competitive intensity',
    portrait: 'in confident professional pose, game-ready stance'
  };
  
  // Mood modifiers
  const moodModifiers = {
    intense: 'fierce determination, competitive fire, peak athletic intensity',
    confident: 'supreme confidence, masterful presence, championship mindset',
    focused: 'laser focus, mental toughness, professional concentration', 
    triumphant: 'victorious energy, championship celebration, peak performance moment'
  };
  
  const playerPrompt = generateBaseballPlayerPrompt(playerName, position, rarity, { useSeeded: true });
  const cardPrompt = generateBaseballCardEditPrompt(playerName, position, rarity, { 
    useSeeded: true,
    cardStyle: era === '1950s' ? 'vintage' : era === 'modern' ? 'premium' : 'modern'
  });
  
  // Enhance prompts with context
  const enhancedPlayerPrompt = [
    playerPrompt.prompt,
    eraStyles[era],
    situationActions[situation],
    moodModifiers[mood]
  ].join(', ');
  
  return {
    playerPrompt: {
      prompt: enhancedPlayerPrompt,
      negativePrompt: playerPrompt.negativePrompt
    },
    cardPrompt
  };
}

// Export utility functions for external use
export { getRandomItem as getRandomBaseballItem, POSITION_DETAILS, MLB_TEAMS, RARITY_STYLES };