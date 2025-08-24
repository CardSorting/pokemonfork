// New York Yankees team-specific prompts
import {
  BaseTeamPromptService,
  CardEra,
  CardStyle,
  Position,
  Rarity,
  TeamIdentity,
  TeamPromptElements,
  TeamVisualStyle,
} from './base-team';

export class YankeesPromptService extends BaseTeamPromptService {
  protected identity: TeamIdentity = {
    name: 'New York Yankees',
    slug: 'yankees',
    location: 'Bronx, New York',
    primaryColor: '#132448', // Navy blue
    secondaryColor: '#FFFFFF', // White
    accentColor: '#C4CED4', // Silver
    established: 1901,
    stadium: 'Yankee Stadium',
    nickname: 'The Bronx Bombers',
    legacy:
      'The most successful franchise in MLB history with 27 World Series championships',
  };

  protected visualStyle: TeamVisualStyle = {
    uniformStyle: 'classic pinstripe home, iconic road gray',
    logoElements: [
      'interlocking NY',
      'top hat logo',
      'pinstripes',
      'navy blue cap',
    ],
    typography: 'bold serif, classic sports lettering',
    cardBorder: 'navy blue with silver accents, championship gold trim',
    specialEffects: [
      'pinstripe pattern overlay',
      'championship rings hologram',
      'Monument Park texture',
    ],
    brandPersonality:
      'legendary, prestigious, championship tradition, New York excellence',
  };

  protected promptElements: TeamPromptElements = {
    uniformDescriptions: {
      common:
        'classic white pinstripe home uniform with navy blue cap and NY logo',
      uncommon:
        'pristine Yankees pinstripe jersey with authentic details, navy cap with metallic NY',
      rare: 'legendary championship Yankees pinstripe uniform with premium fabric, iconic navy cap with gold NY logo',
    },
    stadiumDescriptions: {
      pitcher:
        "Yankee Stadium pitcher's mound with Monument Park in background",
      batter:
        'home plate at Yankee Stadium with famous short right field porch',
      catcher: 'behind home plate at the House that Ruth Built',
      infielder:
        'Yankee Stadium infield dirt with championship banners visible',
      outfielder:
        'Yankee Stadium outfield with Monument Park and retired numbers',
      player:
        'iconic Yankee Stadium with Monument Park and championship atmosphere',
    },
    teamSpirit: [
      'championship tradition and excellence',
      'Bronx Bombers power and prestige',
      'pinstripe pride and Yankee mystique',
      'Monument Park legends and legacy',
      'New York toughness and determination',
    ],
    historicalContext: [
      'walking in the footsteps of Ruth, Gehrig, and DiMaggio',
      'carrying on the tradition of 27 World Series championships',
      'representing the most successful franchise in baseball history',
      'embodying the Yankee way of excellence and professionalism',
    ],
    fanCulture: [
      'Roll Call in the bleachers',
      'pinstripe faithful in the Bronx',
      'Yankee Stadium atmosphere and tradition',
      'championship expectations and pride',
    ],
    specialMoments: [
      'World Series glory moments',
      'Monument Park ceremonies',
      'championship parades in Manhattan',
      'October baseball magic at Yankee Stadium',
    ],
  };

  generatePlayerPrompt(
    playerName: string,
    position: Position,
    rarity: Rarity,
    options?: { useSeeded?: boolean; era?: CardEra },
  ): { prompt: string; negativePrompt: string } {
    const useSeeded = options?.useSeeded ?? true;
    const era = options?.era || 'modern';
    const seed = `yankees-${playerName}-${position}-${rarity}`;

    const rarityMods = this.buildRarityQualityModifiers(rarity);
    const teamElements = this.generateTeamSpecificElements(
      position,
      rarity,
      playerName,
    );

    // Era-specific styling
    const eraElements = {
      '1950s':
        'classic 1950s Yankees golden era photography, vintage pinstripe aesthetic',
      '1980s':
        '1980s Yankees championship era styling, bold athletic photography',
      '2000s': 'early 2000s Yankees dynasty period, premium sports portrait',
      modern:
        'contemporary Yankees excellence, cutting-edge sports photography',
    };

    // Position-specific actions with Yankees flavor
    const positionActions = {
      pitcher: useSeeded
        ? this.getSeededItem(
            [
              'delivering a championship-caliber fastball from the Yankee Stadium mound',
              'in dominant pitching windup with Monument Park behind',
              'showing ace-level intensity and Yankee excellence on the mound',
            ],
            `${seed}-action`,
          )
        : this.getRandomItem([
            'delivering a championship-caliber fastball from the Yankee Stadium mound',
            'in dominant pitching windup with Monument Park behind',
            'showing ace-level intensity and Yankee excellence on the mound',
          ]),
      batter: useSeeded
        ? this.getSeededItem(
            [
              'in powerful Bronx Bomber batting stance, ready to launch into Monument Park',
              'showing championship-level hitting form at Yankee Stadium home plate',
              'displaying legendary Yankees power stance with short porch in background',
            ],
            `${seed}-action`,
          )
        : this.getRandomItem([
            'in powerful Bronx Bomber batting stance, ready to launch into Monument Park',
            'showing championship-level hitting form at Yankee Stadium home plate',
            'displaying legendary Yankees power stance with short porch in background',
          ]),
      catcher: useSeeded
        ? this.getSeededItem(
            [
              'in championship-level catching stance behind Yankee Stadium home plate',
              'calling plays with Yankees leadership and World Series experience',
              'in protective crouch with pinstripe catching gear and championship rings',
            ],
            `${seed}-action`,
          )
        : this.getRandomItem([
            'in championship-level catching stance behind Yankee Stadium home plate',
            'calling plays with Yankees leadership and World Series experience',
            'in protective crouch with pinstripe catching gear and championship rings',
          ]),
      infielder: useSeeded
        ? this.getSeededItem(
            [
              'making a championship-level defensive play on the Yankee Stadium infield',
              'showing Gold Glove form with Monument Park championship banners visible',
              'in perfect fielding position with pinstripe uniform and Yankees excellence',
            ],
            `${seed}-action`,
          )
        : this.getRandomItem([
            'making a championship-level defensive play on the Yankee Stadium infield',
            'showing Gold Glove form with Monument Park championship banners visible',
            'in perfect fielding position with pinstripe uniform and Yankees excellence',
          ]),
      outfielder: useSeeded
        ? this.getSeededItem(
            [
              'tracking a fly ball in legendary Yankee Stadium outfield',
              'making a spectacular catch with Monument Park in background',
              'showing championship-level athleticism in the Bronx Bombers outfield',
            ],
            `${seed}-action`,
          )
        : this.getRandomItem([
            'tracking a fly ball in legendary Yankee Stadium outfield',
            'making a spectacular catch with Monument Park in background',
            'showing championship-level athleticism in the Bronx Bombers outfield',
          ]),
      player: useSeeded
        ? this.getSeededItem(
            [
              'embodying Yankees championship tradition in classic pose',
              'showing pinstripe pride and Bronx Bombers excellence',
              'in legendary Yankees stance with Monument Park mystique',
            ],
            `${seed}-action`,
          )
        : this.getRandomItem([
            'embodying Yankees championship tradition in classic pose',
            'showing pinstripe pride and Bronx Bombers excellence',
            'in legendary Yankees stance with Monument Park mystique',
          ]),
    };

    const prompt = [
      rarityMods.quality,
      positionActions[position],
      teamElements.uniformDetails,
      teamElements.stadiumContext,
      teamElements.teamSpirit,
      eraElements[era],
      rarityMods.lighting,
      rarityMods.atmosphere,
      'photorealistic, high quality sports photography',
      'isolated subject perfect for trading card design',
    ].join(', ');

    return {
      prompt,
      negativePrompt: this.buildBaseNegativePrompt(),
    };
  }

  generateCardEditPrompt(
    playerName: string,
    position: Position,
    rarity: Rarity,
    options?: { useSeeded?: boolean; cardStyle?: CardStyle },
  ): string {
    const cardStyle = options?.cardStyle || 'modern';

    // Yankees-specific card styling by rarity
    const yankeesCardStyles = {
      vintage: {
        common:
          'Transform into classic Yankees vintage trading card with aged pinstripe border, retro navy blue frame, authentic 1950s design',
        uncommon:
          'Transform into premium Yankees vintage card with pinstripe texture, Monument Park elements, classic championship styling',
        rare: 'Transform into legendary Yankees vintage card with gold championship accents, premium aged finish, Monument Park background texture',
      },
      modern: {
        common:
          'Transform into sleek Yankees modern trading card with pinstripe pattern border, navy blue and silver design, championship banner elements',
        uncommon:
          'Transform into premium Yankees card with holographic pinstripe effects, Monument Park hologram, enhanced navy blue styling',
        rare: 'Transform into legendary Yankees card with 27 championships gold foil, premium pinstripe pattern, Monument Park premium background',
      },
      premium: {
        common:
          'Transform into professional Yankees premium card with sophisticated pinstripe design, championship silver accents, elegant navy styling',
        uncommon:
          'Transform into elite Yankees card with championship ring hologram, premium pinstripe texture, Monument Park premium elements',
        rare: 'Transform into ultimate Yankees legend card with 27 championships platinum foil, ultra-premium pinstripe finish, Monument Park masterpiece frame',
      },
    };

    const baseStyle = yankeesCardStyles[cardStyle][rarity];

    // Position abbreviation
    const positionAbbrev = {
      pitcher: 'P',
      batter: 'DH',
      catcher: 'C',
      infielder: 'IF',
      outfielder: 'OF',
      player: 'UTIL',
    }[position];

    return [
      baseStyle,
      `add player name "${playerName}" in classic Yankees typography at bottom`,
      `add position "${positionAbbrev}" with interlocking NY logo`,
      'incorporate navy blue and silver Yankees color scheme',
      'professional MLB trading card layout with championship elements',
      'authentic Yankees branding and pinstripe aesthetic',
      'high quality card design with Monument Park mystique',
      'premium Yankees collectible card appearance',
    ].join(', ');
  }

  generateTeamSpecificElements(
    position: Position,
    rarity: Rarity,
    playerName: string,
  ): {
    uniformDetails: string;
    stadiumContext: string;
    teamSpirit: string;
    brandElements: string;
  } {
    const seed = `yankees-elements-${playerName}-${position}`;

    return {
      uniformDetails: this.promptElements.uniformDescriptions[rarity],
      stadiumContext: this.promptElements.stadiumDescriptions[position],
      teamSpirit: this.getSeededItem(
        this.promptElements.teamSpirit,
        `${seed}-spirit`,
      ),
      brandElements: this.getSeededItem(
        [
          'interlocking NY logo prominently displayed',
          'pinstripe pattern details and navy blue accents',
          'championship tradition and Monument Park legacy',
          'Bronx Bombers excellence and World Series heritage',
        ],
        `${seed}-brand`,
      ),
    };
  }
}
