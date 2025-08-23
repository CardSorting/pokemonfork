// --- Types ---
type Rarity = 'common' | 'uncommon' | 'rare';
type PromptOptions = { packSlug?: string; typeId?: number };

// --- Enhanced Creature Analysis System ---
interface CreatureAnalysis {
  size: string;
  creatureType: string;
  color: string;
  features: string;
  personality: string;
  pose: string;
  environment: string;
  specialTraits: string[];
}

function analyzeCreatureName(creatureName: string, typeId?: number): CreatureAnalysis {
  const name = creatureName.toLowerCase();
  const words = name.split(/[\s\-_]+/);
  
  // Enhanced size analysis with more sophisticated patterns
  let size = 'medium';
  const sizeIndicators = {
    tiny: ['mini', 'tiny', 'baby', 'small', 'little', 'petite', 'wee'],
    small: ['pixie', 'fairy', 'sprite', 'imp', 'gnome', 'dwarf', 'mouse', 'rat', 'bird'],
    large: ['mega', 'giant', 'king', 'queen', 'emperor', 'empress', 'titan', 'colossal', 'massive'],
    huge: ['gargantuan', 'behemoth', 'leviathan', 'kaiju', 'titanic', 'monstrous']
  };
  
  for (const [sizeCategory, indicators] of Object.entries(sizeIndicators)) {
    if (indicators.some(indicator => name.includes(indicator))) {
      size = sizeCategory;
      break;
    }
  }
  
  // Enhanced creature type analysis with more sophisticated categorization
  const typePatterns = {
    'dragon': {
      keywords: ['dragon', 'draco', 'saur', 'wyrm', 'wyvern', 'serpent', 'leviathan'],
      features: 'scaly armored body, sharp claws, powerful wings, dragon-like head with horns',
      personality: 'majestic and powerful',
      pose: 'imposing stance with wings spread',
      environment: 'mountain peaks or ancient ruins'
    },
    'feline': {
      keywords: ['cat', 'feline', 'lion', 'tiger', 'panther', 'leopard', 'lynx', 'cheetah', 'jaguar'],
      features: 'pointed ears, whiskers, sleek muscular body, retractable claws, cat-like eyes',
      personality: 'graceful and predatory',
      pose: 'elegant crouch or regal stance',
      environment: 'forest clearings or rocky outcrops'
    },
    'canine': {
      keywords: ['dog', 'canine', 'wolf', 'fox', 'coyote', 'jackal', 'hyena'],
      features: 'pointed ears, long snout, bushy tail, sharp teeth, alert expression',
      personality: 'loyal and intelligent',
      pose: 'alert stance with ears perked',
      environment: 'forest edges or open plains'
    },
    'avian': {
      keywords: ['bird', 'wing', 'hawk', 'eagle', 'falcon', 'owl', 'raven', 'phoenix', 'griffin'],
      features: 'feathered wings, sharp beak, talons, streamlined body, keen eyes',
      personality: 'noble and free-spirited',
      pose: 'soaring pose or perched stance',
      environment: 'mountain cliffs or treetops'
    },
    'aquatic': {
      keywords: ['fish', 'shark', 'whale', 'dolphin', 'octopus', 'squid', 'mermaid', 'sea', 'ocean'],
      features: 'fins, streamlined body, gills, webbed appendages, aquatic adaptations',
      personality: 'mysterious and fluid',
      pose: 'swimming pose or emerging from water',
      environment: 'coral reefs or deep ocean'
    },
    'serpentine': {
      keywords: ['snake', 'serpent', 'viper', 'cobra', 'python', 'anaconda', 'naga'],
      features: 'long sinuous body, scales, forked tongue, fangs, hood or crest',
      personality: 'mysterious and cunning',
      pose: 'coiled stance or striking pose',
      environment: 'jungle undergrowth or desert sands'
    },
    'ursine': {
      keywords: ['bear', 'ursa', 'grizzly', 'polar', 'panda'],
      features: 'large powerful body, thick fur, strong claws, broad head, muscular build',
      personality: 'strong and protective',
      pose: 'powerful stance with raised paws',
      environment: 'forest dens or mountain caves'
    },
    'lagomorph': {
      keywords: ['rabbit', 'hare', 'bunny', 'jackrabbit'],
      features: 'long ears, small body, powerful hind legs, soft fur, twitching nose',
      personality: 'quick and alert',
      pose: 'crouched ready to leap',
      environment: 'meadows or burrow entrances'
    },
    'rodent': {
      keywords: ['mouse', 'rat', 'hamster', 'gerbil', 'squirrel', 'beaver'],
      features: 'small body, whiskers, sharp teeth, bushy tail, quick movements',
      personality: 'curious and resourceful',
      pose: 'alert stance with whiskers twitching',
      environment: 'forest floor or burrow systems'
    },
    'insectoid': {
      keywords: ['bug', 'insect', 'beetle', 'butterfly', 'moth', 'dragonfly', 'mantis'],
      features: 'exoskeleton, antennae, compound eyes, wings, segmented body',
      personality: 'industrious and focused',
      pose: 'perched on surface or in flight',
      environment: 'flower gardens or forest undergrowth'
    },
    'reptilian': {
      keywords: ['lizard', 'gecko', 'chameleon', 'iguana', 'komodo', 'crocodile'],
      features: 'scaly skin, long tail, sharp claws, forked tongue, alert eyes',
      personality: 'patient and calculating',
      pose: 'crouched stance or basking pose',
      environment: 'rocky outcrops or desert sands'
    },
    'equine': {
      keywords: ['horse', 'pony', 'unicorn', 'pegasus', 'centaur'],
      features: 'long mane, flowing tail, muscular body, hooves, noble head',
      personality: 'noble and spirited',
      pose: 'galloping pose or proud stance',
      environment: 'open plains or enchanted meadows'
    },
    'bovine': {
      keywords: ['bull', 'cow', 'ox', 'buffalo', 'bison', 'minotaur'],
      features: 'large horns, muscular body, thick hide, powerful build, determined expression',
      personality: 'strong and determined',
      pose: 'charging stance or grazing pose',
      environment: 'open grasslands or mountain pastures'
    },
    'primate': {
      keywords: ['monkey', 'ape', 'gorilla', 'chimpanzee', 'orangutan'],
      features: 'dexterous hands, expressive face, flexible body, opposable thumbs',
      personality: 'intelligent and social',
      pose: 'climbing pose or sitting stance',
      environment: 'jungle canopy or forest floor'
    },
    'amphibian': {
      keywords: ['frog', 'toad', 'salamander', 'newt', 'axolotl'],
      features: 'moist skin, webbed feet, bulging eyes, long tongue, smooth body',
      personality: 'patient and adaptable',
      pose: 'crouched stance or leaping pose',
      environment: 'pond edges or forest floor'
    },
    'mystical': {
      keywords: ['spirit', 'phantom', 'ghost', 'specter', 'wraith', 'ethereal', 'celestial'],
      features: 'ethereal glow, translucent body, mystical aura, otherworldly appearance',
      personality: 'mysterious and otherworldly',
      pose: 'floating pose or ethereal stance',
      environment: 'misty realms or celestial planes'
    },
    'elemental': {
      keywords: ['fire', 'flame', 'blaze', 'water', 'aqua', 'earth', 'stone', 'wind', 'air', 'storm'],
      features: 'elemental energy manifestation, glowing core, energy patterns, elemental form',
      personality: 'powerful and primal',
      pose: 'energy channeling pose or elemental stance',
      environment: 'elemental planes or natural phenomena'
    },
    'construct': {
      keywords: ['golem', 'construct', 'automaton', 'robot', 'mechanical', 'clockwork', 'android'],
      features: 'mechanical body, metallic components, artificial construction, technological design',
      personality: 'logical and precise',
      pose: 'rigid mechanical stance or calculated pose',
      environment: 'ancient ruins or technological facilities'
    },
    'undead': {
      keywords: ['zombie', 'skeleton', 'ghoul', 'wraith', 'lich', 'necromancer', 'undead'],
      features: 'decaying flesh or skeletal structure, dark energy, deathly appearance',
      personality: 'malevolent and relentless',
      pose: 'shambling gait or menacing stance',
      environment: 'graveyards or dark crypts'
    },
    'celestial': {
      keywords: ['angel', 'seraph', 'cherub', 'divine', 'holy', 'sacred', 'celestial'],
      features: 'radiant wings, divine aura, holy light, ethereal beauty',
      personality: 'benevolent and pure',
      pose: 'graceful floating pose or divine stance',
      environment: 'heavenly realms or sacred temples'
    },
    'demonic': {
      keywords: ['demon', 'devil', 'fiend', 'infernal', 'hellish', 'diabolic'],
      features: 'horns, dark wings, demonic features, infernal energy',
      personality: 'malevolent and cunning',
      pose: 'threatening stance or demonic pose',
      environment: 'hellish planes or corrupted lands'
    },
    'fey': {
      keywords: ['fairy', 'pixie', 'sprite', 'nymph', 'dryad', 'satyr', 'fey'],
      features: 'delicate wings, ethereal beauty, magical aura, nature connection',
      personality: 'mischievous and enchanting',
      pose: 'playful pose or magical stance',
      environment: 'enchanted forests or fairy realms'
    },
    'aberrant': {
      keywords: ['aberration', 'eldritch', 'cosmic', 'alien', 'otherworldly', 'bizarre'],
      features: 'alien anatomy, otherworldly appearance, cosmic energy, bizarre form',
      personality: 'alien and incomprehensible',
      pose: 'otherworldly stance or alien pose',
      environment: 'cosmic voids or alien dimensions'
    },
    'beast': {
      keywords: ['beast', 'wild', 'feral', 'savage', 'primal', 'untamed'],
      features: 'wild appearance, primal instincts, natural strength, untamed nature',
      personality: 'wild and untamed',
      pose: 'feral stance or wild pose',
      environment: 'untamed wilderness or primal lands'
    },
    'humanoid': {
      keywords: ['human', 'elf', 'dwarf', 'orc', 'goblin', 'halfling', 'humanoid'],
      features: 'humanoid form, intelligent expression, cultural elements, social nature',
      personality: 'intelligent and social',
      pose: 'confident stance or social pose',
      environment: 'civilized areas or cultural centers'
    },
    'plant': {
      keywords: ['plant', 'flora', 'vine', 'tree', 'flower', 'mushroom', 'fungus'],
      features: 'plant-like structure, natural growth, organic form, botanical elements',
      personality: 'patient and growing',
      pose: 'rooted stance or growing pose',
      environment: 'dense forests or botanical gardens'
    }
  };

  // Find the best matching creature type
  let bestMatch = {
    type: 'creature',
    features: 'distinctive features',
    personality: 'unique personality',
    pose: 'confident stance',
    environment: 'natural habitat'
  };

  for (const [type, pattern] of Object.entries(typePatterns)) {
    if (pattern.keywords.some(keyword => name.includes(keyword))) {
      bestMatch = {
        type,
        features: pattern.features,
        personality: pattern.personality,
        pose: pattern.pose,
        environment: pattern.environment
      };
      break;
    }
  }

  // Enhanced color analysis with type-based and name-based detection
  let color = 'unique';
  if (typeId) {
    const typeColors: Record<number, string> = {
      1: 'emerald green', // Grass
      2: 'fiery red-orange', // Fire
      3: 'deep azure blue', // Water
      4: 'electric yellow', // Lightning
      5: 'mystic purple', // Psychic
      6: 'earthy brown', // Fighting
      7: 'shadowy black', // Dark
      8: 'metallic silver-gray', // Metal
      9: 'dragon gold', // Dragon
      10: 'fairy pink', // Fairy
      11: 'pure white' // Colorless
    };
    color = typeColors[typeId] || 'unique';
  } else {
    // Enhanced color detection from name patterns
    const colorPatterns = {
      'fiery red-orange': ['fire', 'flame', 'blaze', 'ember', 'inferno', 'phoenix'],
      'deep azure blue': ['water', 'aqua', 'ocean', 'sea', 'marine', 'coral'],
      'emerald green': ['grass', 'leaf', 'forest', 'nature', 'vine', 'moss'],
      'electric yellow': ['electric', 'thunder', 'volt', 'lightning', 'storm'],
      'mystic purple': ['psychic', 'mind', 'spirit', 'magic', 'mystic', 'ethereal'],
      'shadowy black': ['dark', 'shadow', 'night', 'void', 'abyss', 'phantom'],
      'metallic silver-gray': ['steel', 'metal', 'iron', 'chrome', 'silver'],
      'fairy pink': ['fairy', 'magic', 'mystic', 'enchant', 'sparkle'],
      'golden amber': ['gold', 'amber', 'honey', 'sun', 'bright'],
      'crystal clear': ['crystal', 'ice', 'frost', 'snow', 'diamond'],
      'earthy brown': ['earth', 'stone', 'rock', 'mountain', 'clay'],
      'vibrant rainbow': ['rainbow', 'prism', 'spectrum', 'colorful', 'vivid']
    };

    for (const [colorName, patterns] of Object.entries(colorPatterns)) {
      if (patterns.some(pattern => name.includes(pattern))) {
        color = colorName;
        break;
      }
    }
  }

  // Enhanced special traits analysis with more sophisticated pattern matching
  const specialTraits: string[] = [];
  
  // Analyze for special abilities or characteristics with enhanced patterns
  const abilityPatterns = {
    'flying ability': ['wing', 'fly', 'soar', 'glide', 'hover', 'air', 'sky', 'avian', 'bird'],
    'fire manipulation': ['fire', 'flame', 'blaze', 'ember', 'inferno', 'phoenix', 'burn', 'heat'],
    'ice powers': ['ice', 'frost', 'frozen', 'snow', 'blizzard', 'chill', 'cold', 'winter'],
    'lightning control': ['thunder', 'lightning', 'volt', 'electric', 'storm', 'bolt', 'spark', 'energy'],
    'shadow magic': ['shadow', 'dark', 'night', 'void', 'abyss', 'phantom', 'shade', 'obscure'],
    'healing powers': ['heal', 'life', 'cure', 'restore', 'renew', 'vital', 'health', 'regenerate'],
    'protective abilities': ['guard', 'shield', 'protect', 'defend', 'ward', 'barrier', 'armor'],
    'enhanced speed': ['speed', 'swift', 'fast', 'quick', 'rapid', 'velocity', 'dash', 'sprint'],
    'superior strength': ['strength', 'power', 'might', 'force', 'strong', 'mighty', 'powerful'],
    'psychic abilities': ['mind', 'psychic', 'mental', 'telepathy', 'psychic', 'brain', 'thought'],
    'nature magic': ['nature', 'plant', 'grow', 'forest', 'vine', 'leaf', 'tree', 'natural'],
    'water control': ['water', 'aqua', 'ocean', 'sea', 'marine', 'flow', 'liquid', 'wave'],
    'earth manipulation': ['earth', 'stone', 'rock', 'mountain', 'ground', 'terra', 'land'],
    'wind powers': ['wind', 'air', 'breeze', 'gust', 'storm', 'cyclone', 'tornado', 'zephyr'],
    'time manipulation': ['time', 'clock', 'hour', 'moment', 'temporal', 'chrono', 'tick'],
    'spatial abilities': ['space', 'void', 'dimension', 'portal', 'teleport', 'warp', 'rift'],
    'light magic': ['light', 'bright', 'shine', 'radiant', 'luminous', 'glow', 'illuminate'],
    'crystal powers': ['crystal', 'gem', 'diamond', 'jewel', 'prism', 'facet', 'crystalline'],
    'metal manipulation': ['metal', 'steel', 'iron', 'chrome', 'metallic', 'alloy', 'forge'],
    'poison abilities': ['poison', 'venom', 'toxic', 'acid', 'corrupt', 'taint', 'plague'],
    'illusion powers': ['illusion', 'mirage', 'phantom', 'deceive', 'trick', 'mystify'],
    'sound manipulation': ['sound', 'echo', 'sonic', 'noise', 'vibrate', 'resonate', 'acoustic'],
    'gravity control': ['gravity', 'weight', 'mass', 'pull', 'attract', 'repel', 'force'],
    'weather control': ['weather', 'storm', 'rain', 'cloud', 'atmosphere', 'climate'],
    'plant growth': ['grow', 'bloom', 'flower', 'seed', 'sprout', 'flourish', 'thrive'],
    'animal communication': ['speak', 'talk', 'communicate', 'understand', 'bond', 'empathy'],
    'technological': ['tech', 'robot', 'cyber', 'digital', 'electronic', 'mechanical', 'automated'],
    'cosmic powers': ['cosmic', 'star', 'galaxy', 'nebula', 'universe', 'astral', 'celestial']
  };

  // Check each ability pattern against the creature name
  for (const [ability, patterns] of Object.entries(abilityPatterns)) {
    if (patterns.some(pattern => name.includes(pattern))) {
      specialTraits.push(ability);
    }
  }

  // Additional analysis for compound abilities
  if (name.includes('dragon') && (name.includes('fire') || name.includes('flame'))) {
    specialTraits.push('dragon fire breath');
  }
  if (name.includes('phoenix') || name.includes('rebirth')) {
    specialTraits.push('rebirth ability');
  }
  if (name.includes('guardian') || name.includes('protector')) {
    specialTraits.push('guardian powers');
  }
  if (name.includes('ancient') || name.includes('elder')) {
    specialTraits.push('ancient wisdom');
  }
  if (name.includes('legendary') || name.includes('mythic')) {
    specialTraits.push('legendary status');
  }

  return {
    size,
    creatureType: bestMatch.type,
    color,
    features: bestMatch.features,
    personality: bestMatch.personality,
    pose: bestMatch.pose,
    environment: bestMatch.environment,
    specialTraits
  };
}

function getCreatureDescription(creatureName: string, typeId?: number): string {
  const analysis = analyzeCreatureName(creatureName, typeId);
  
  // Build enhanced description with personality and special traits
  let description = `${analysis.size} ${analysis.color} ${analysis.creatureType} with ${analysis.features}`;
  
  if (analysis.specialTraits.length > 0) {
    description += `, possessing ${analysis.specialTraits.join(' and ')}`;
  }
  
  description += `, ${analysis.personality}`;
  
  return description;
}

// --- Utilities ---
const chooseRandom = <T>(arr: T[]): T => {
  if (!arr || !Array.isArray(arr) || arr.length === 0) {
    throw new Error('chooseRandom: Invalid array provided');
  }
  return arr[Math.floor(Math.random() * arr.length)];
};

function hashStringToInt(input: string): number {
  if (!input || typeof input !== 'string') {
    return 0;
  }
  let hash = 5381;
  for (let i = 0; i < input.length; i++) {
    hash = ((hash << 5) + hash) + input.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function seededPick<T>(items: T[], seedKey: string, fallback?: T): T {
  if (!items || !Array.isArray(items) || items.length === 0) {
    return fallback as T;
  }
  const idx = hashStringToInt(seedKey) % items.length;
  return items[idx];
}

// --- Core Style Elements ---
const coreStyles = [
  'strong bold black outlines, thick clean linework, vibrant saturated colors, cel-shaded anime style, trading card game art, smooth digital illustration',
  'heavy black ink lines, solid color fills, dynamic manga-style illustration, professional card artwork, clean vector art',
  'crisp vector-style lines, bold defined edges, bright flat colors, official card illustration aesthetic, smooth digital painting',
  'thick confident strokes, clean sharp borders, vivid color palette, polished digital anime art style, professional digital art'
];

const atmospheres = [
  'bright and energetic, playful charm with sparkle effects',
  'mystical and magical, glowing aura, otherworldly presence',
  'dynamic and action-packed, battle-ready intensity, powerful energy',
  'cheerful and friendly, approachable personality, warm vibes',
  'epic and legendary, majestic creature presence, grand scale',
  'focused and determined, competitive spirit, ready for adventure'
];

const backgrounds = [
  'clean gradient background with trading card style elements',
  'dynamic energy swirls and elemental effects, card-appropriate design',
  'stylized natural landscape, simplified for card illustration',
  'abstract geometric patterns with bold colors, trading card aesthetic',
  'minimalist background with focus on character, official card style',
  'vibrant elemental environment, clean and uncluttered composition',
  'simple atmospheric effects, perfect for card layout',
  'bold color blocks and shapes, professional TCG background design'
];

const lightings = [
  'bright even lighting, perfect for card illustration visibility',
  'dramatic battle lighting with strong contrast',
  'soft ambient glow highlighting the creature features',
  'dynamic action lighting with bold shadows and highlights',
  'clean studio lighting, professional card artwork standard',
  'magical energy illumination, vibrant and eye-catching',
  'heroic character lighting, emphasizing personality',
  'balanced lighting for optimal card readability and impact'
];

const effects = [
  'subtle energy sparkles, clean and not overwhelming',
  'bold elemental power effects, clearly defined and vibrant',
  'dynamic action lines and speed effects, manga-style',
  'glowing type-energy aura, appropriate for abilities',
  'crisp magical particles, well-defined and colorful',
  'powerful battle effects, dramatic but card-appropriate',
  'clean energy emanations, professional card illustration style',
  'focused special attack effects, bold and impactful'
];

// --- Scene Elements ---
const environments = [
  'in a stylized forest clearing, simplified for card illustration',
  'near a dynamic waterfall with bold water effects',
  'on dramatic rocky cliffs, clean geometric shapes',
  'above ancient ruins with clear architectural lines',
  'under a starry sky with defined celestial elements',
  'within a crystal cavern, sharp faceted surfaces',
  'at mystical temple gates with bold structural design',
  'above churning seas with stylized wave patterns',
  'in a magical meadow with simplified floral elements',
  'atop a mountain peak with clean horizon lines',
  'within an enchanted grove, organized natural elements',
  'floating above a mirror lake with perfect reflections',
  'surrounded by glowing flowers, clear botanical shapes',
  'on a floating island with defined edge boundaries'
];

const actions = [
  'standing in a confident battle-ready pose, clear silhouette',
  'mid-action with dynamic movement lines, bold gesture',
  'unleashing a signature attack, dramatic but controlled',
  'displaying calm determination, heroic stance',
  'posed majestically with perfect creature proportions',
  'soaring with graceful form, streamlined composition',
  'emerging with powerful presence, strong focal point',
  'channeling elemental energy, clean effect visualization',
  'in a protective defensive stance, clear body language',
  'gathering power with visible energy concentration'
];

// Validate that all arrays are properly defined
if (!coreStyles || !Array.isArray(coreStyles) || coreStyles.length === 0) {
  console.error('[image-prompts] coreStyles is not properly defined');
}
if (!atmospheres || !Array.isArray(atmospheres) || atmospheres.length === 0) {
  console.error('[image-prompts] atmospheres is not properly defined');
}
if (!backgrounds || !Array.isArray(backgrounds) || backgrounds.length === 0) {
  console.error('[image-prompts] backgrounds is not properly defined');
}
if (!lightings || !Array.isArray(lightings) || lightings.length === 0) {
  console.error('[image-prompts] lightings is not properly defined');
}
if (!effects || !Array.isArray(effects) || effects.length === 0) {
  console.error('[image-prompts] effects is not properly defined');
}
if (!environments || !Array.isArray(environments) || environments.length === 0) {
  console.error('[image-prompts] environments is not properly defined');
}
if (!actions || !Array.isArray(actions) || actions.length === 0) {
  console.error('[image-prompts] actions is not properly defined');
}

// --- Enhanced Generator with Intelligent Analysis ---
export const generateImagePrompt = (
  subject: string,
  rarity: Rarity,
  options?: PromptOptions
): string => {
  // Debug logging to help identify the issue
  console.log('[generateImagePrompt] Starting with:', { subject, rarity, options });
  console.log('[generateImagePrompt] Arrays check:', {
    coreStyles: !!coreStyles,
    atmospheres: !!atmospheres,
    backgrounds: !!backgrounds,
    lightings: !!lightings,
    effects: !!effects,
    environments: !!environments,
    actions: !!actions
  });
  
  const seedBase = `${options?.packSlug || ''}|${subject}|${rarity}`;
  const useSeeded = Boolean(options?.packSlug);

  // Get enhanced creature analysis
  const creatureAnalysis = analyzeCreatureName(subject, options?.typeId);
  const creatureDescription = getCreatureDescription(subject, options?.typeId);

  const pick = <T>(arr: T[], key: string, fallback: T) => {
    if (!arr || !Array.isArray(arr) || arr.length === 0) {
      return fallback;
    }
    return useSeeded ? seededPick(arr, key, fallback) : chooseRandom(arr);
  };

  // Enhanced rarity-based adjustments
  const rarityModifiers = {
    common: {
      complexity: 'simple and clean',
      effects: 'minimal effects',
      background: 'basic background'
    },
    uncommon: {
      complexity: 'moderately detailed',
      effects: 'moderate effects',
      background: 'detailed background'
    },
    rare: {
      complexity: 'highly detailed',
      effects: 'dramatic effects',
      background: 'complex background'
    }
  };

  const rarityMod = rarityModifiers[rarity];

  // Pick random elements for variety with defensive programming
  const coreStyle = pick(coreStyles || [], `style:${seedBase}`, coreStyles?.[0] || 'strong bold black outlines, thick clean linework, vibrant saturated colors, cel-shaded anime style, trading card game art, smooth digital illustration');
  const atmosphere = pick(atmospheres || [], `atm:${seedBase}`, atmospheres?.[0] || 'bright and energetic, playful charm with sparkle effects');
  const background = pick(backgrounds || [], `bg:${seedBase}`, backgrounds?.[0] || 'clean gradient background with trading card style elements');
  const lighting = pick(lightings || [], `lit:${seedBase}`, lightings?.[0] || 'bright even lighting, perfect for card illustration visibility');
  const effect = pick(effects || [], `fx:${seedBase}`, effects?.[0] || 'subtle energy sparkles, clean and not overwhelming');
  
  // Use creature-specific environment and pose when available
  const env = creatureAnalysis.environment !== 'natural habitat' 
    ? `${creatureAnalysis.environment}, ${rarityMod.background}`
    : pick(environments || [], `env:${seedBase}`, environments?.[0] || 'in a stylized forest clearing, simplified for card illustration');
  
  const act = creatureAnalysis.pose !== 'confident stance'
    ? `${creatureAnalysis.pose}, ${rarityMod.complexity}`
    : pick(actions || [], `act:${seedBase}`, actions?.[0] || 'standing in a confident battle-ready pose, clear silhouette');

  // Enhanced effects based on special traits
  let enhancedEffect = effect;
  if (creatureAnalysis.specialTraits.length > 0) {
    const traitEffects = {
      'flying ability': 'dynamic wind effects and floating particles',
      'fire manipulation': 'dramatic flame effects and heat distortion',
      'ice powers': 'crystalline ice effects and frost particles',
      'lightning control': 'electric energy arcs and lightning bolts',
      'shadow magic': 'dark energy wisps and shadow tendrils',
      'healing powers': 'gentle light aura and healing sparkles',
      'protective abilities': 'shield energy and protective barriers',
      'enhanced speed': 'motion blur and speed lines',
      'superior strength': 'power aura and energy waves',
      'psychic abilities': 'psychic energy waves and mind effects',
      'nature magic': 'floating leaves and nature energy',
      'water control': 'flowing water effects and bubbles',
      'earth manipulation': 'floating rocks and earth energy',
      'wind powers': 'swirling wind effects and air currents',
      'time manipulation': 'clock symbols and time distortion',
      'spatial abilities': 'dimensional portals and space effects',
      'light magic': 'radiant light beams and holy energy',
      'crystal powers': 'crystalline formations and gem effects',
          'metal manipulation': 'metallic energy and steel effects',
    'poison abilities': 'toxic fumes and poison effects',
    'illusion powers': 'mirage effects and reality distortion',
    'sound manipulation': 'sonic waves and acoustic effects',
    'gravity control': 'gravitational distortion and weight effects',
    'weather control': 'atmospheric effects and weather phenomena',
    'plant growth': 'floating leaves and growth effects',
    'animal communication': 'empathic energy and bond effects',
    'technological': 'digital effects and technological energy',
    'cosmic powers': 'stellar energy and cosmic effects',
    'dragon fire breath': 'intense flame breath and heat waves',
    'rebirth ability': 'phoenix flames and rebirth energy',
    'guardian powers': 'protective barriers and guardian energy',
    'ancient wisdom': 'mystical knowledge and ancient power',
    'legendary status': 'legendary aura and mythical energy'
  };

    const matchingEffects = creatureAnalysis.specialTraits
      .map(trait => traitEffects[trait as keyof typeof traitEffects])
      .filter(Boolean);

    if (matchingEffects.length > 0) {
      enhancedEffect = `${effect}, ${matchingEffects.join(' and ')}`;
    }
  }

  // Enhanced atmosphere based on creature personality
  let enhancedAtmosphere = atmosphere;
  if (creatureAnalysis.personality !== 'unique personality') {
    const personalityAtmospheres = {
      'majestic and powerful': 'epic and legendary atmosphere with grand scale',
      'graceful and predatory': 'elegant and sophisticated atmosphere',
      'loyal and intelligent': 'trustworthy and focused atmosphere',
      'noble and free-spirited': 'inspiring and liberating atmosphere',
      'mysterious and fluid': 'enigmatic and flowing atmosphere',
      'mysterious and cunning': 'shadowy and calculating atmosphere',
      'strong and protective': 'powerful and defensive atmosphere',
      'quick and alert': 'energetic and vigilant atmosphere',
      'curious and resourceful': 'adventurous and clever atmosphere',
      'industrious and focused': 'determined and purposeful atmosphere',
      'patient and calculating': 'calm and strategic atmosphere',
      'noble and spirited': 'honorable and energetic atmosphere',
      'strong and determined': 'unyielding and resolute atmosphere',
      'intelligent and social': 'civilized and cultured atmosphere',
      'patient and adaptable': 'flexible and enduring atmosphere',
      'mysterious and otherworldly': 'ethereal and supernatural atmosphere',
      'powerful and primal': 'elemental and raw atmosphere',
      'logical and precise': 'calculated and methodical atmosphere',
      'malevolent and relentless': 'dark and threatening atmosphere',
      'benevolent and pure': 'divine and holy atmosphere',
      'mischievous and enchanting': 'magical and playful atmosphere',
      'alien and incomprehensible': 'cosmic and otherworldly atmosphere',
      'wild and untamed': 'primal and savage atmosphere',
      'patient and growing': 'natural and organic atmosphere'
    };

    const matchingAtmosphere = personalityAtmospheres[creatureAnalysis.personality as keyof typeof personalityAtmospheres];
    if (matchingAtmosphere) {
      enhancedAtmosphere = `${atmosphere}, ${matchingAtmosphere}`;
    }
  }

  // Build the enhanced prompt with creature-specific focus
  const mainDescription = `${creatureDescription} ${act} ${env}, ${enhancedEffect}`;
  const styleDescription = `${coreStyle}, ${enhancedAtmosphere}, ${background}, ${lighting}`;
  
  // Enhanced quality boost based on rarity and creature type
  const baseQualityBoost = 'official trading card game illustration, professional card artwork quality, detailed creature design, unique character design, specific creature features, smooth vector art, clean digital illustration, high quality digital painting, original creature design';
  
  const creatureSpecificQuality = `${creatureAnalysis.creatureType}-specific details, ${creatureAnalysis.color} color palette, ${creatureAnalysis.size} creature proportions, ${rarityMod.complexity} artwork`;
  
  const qualityBoost = `${baseQualityBoost}, ${creatureSpecificQuality}`;
  
  // Enhanced negative prompt with creature-specific exclusions
  const baseNegativePrompt = 'no text, no words, no watermarks, blurry, soft lines, weak outlines, washed out colors, no humans, no borders, ugly, deformed, disfigured, low quality, pixelated, sketchy, unfinished, photorealistic, 3D render, generic pokemon, pikachu, charizard, mewtwo, mew, jigglypuff, squirtle, bulbasaur, charmander, generic creature, generic monster, pixel art, 8-bit, 16-bit, retro pixel style, blocky pixels, pixelated art style, pokemon style, pokemon art, pokemon design, pokemon creature, pokemon monster, pokemon character, low resolution, jagged edges, digital noise, copycat design, derivative art';
  
  const creatureSpecificNegatives = {
    'dragon': 'no generic dragon, no western dragon, no chinese dragon',
    'feline': 'no generic cat, no domestic cat, no lion, no tiger',
    'canine': 'no generic dog, no wolf, no fox',
    'avian': 'no generic bird, no eagle, no hawk',
    'aquatic': 'no generic fish, no shark, no whale',
    'serpentine': 'no generic snake, no cobra',
    'ursine': 'no generic bear, no grizzly, no polar bear',
    'lagomorph': 'no generic rabbit, no bunny',
    'rodent': 'no generic mouse, no rat',
    'insectoid': 'no generic bug, no beetle',
    'reptilian': 'no generic lizard, no gecko',
    'equine': 'no generic horse, no pony',
    'bovine': 'no generic bull, no cow',
    'primate': 'no generic monkey, no ape',
    'amphibian': 'no generic frog, no toad',
    'mystical': 'no generic spirit, no ghost',
    'elemental': 'no generic elemental, no fire elemental',
    'construct': 'no generic robot, no android, no automaton',
    'undead': 'no generic zombie, no skeleton, no ghost',
    'celestial': 'no generic angel, no cherub, no seraph',
    'demonic': 'no generic demon, no devil, no fiend',
    'fey': 'no generic fairy, no pixie, no sprite',
    'aberrant': 'no generic alien, no cosmic horror, no eldritch being',
    'beast': 'no generic beast, no wild animal, no feral creature',
    'humanoid': 'no generic human, no elf, no dwarf',
    'plant': 'no generic plant, no tree, no flower'
  };

  const creatureNegative = creatureSpecificNegatives[creatureAnalysis.creatureType as keyof typeof creatureSpecificNegatives] || '';
  const negativePrompt = `${baseNegativePrompt}${creatureNegative ? `, ${creatureNegative}` : ''}`;

  try {
    const result = [
      mainDescription,
      styleDescription,
      qualityBoost,
      `Negative prompt: ${negativePrompt}`
    ].join('. ');
    
    console.log('[generateImagePrompt] Successfully generated enhanced prompt');
    return result;
  } catch (error) {
    console.error('[generateImagePrompt] Error generating prompt:', error);
    // Return a fallback prompt if something goes wrong
    return `${creatureDescription} in trading card game style, official card artwork, clean illustration, detailed creature design, unique character, smooth vector art, no text, no watermarks, no generic pokemon, no generic creature, no pixel art, no pokemon style`;
  }
};