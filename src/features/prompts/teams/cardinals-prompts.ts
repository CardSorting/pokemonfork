// St. Louis Cardinals team-specific prompts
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

export class CardinalsPromptService extends BaseTeamPromptService {
  protected identity: TeamIdentity = {
    name: 'St. Louis Cardinals',
    slug: 'cardinals',
    location: 'St. Louis, Missouri',
    primaryColor: '#C41E3A', // Cardinal red
    secondaryColor: '#FFFFFF', // White
    accentColor: '#FEDB00', // Gold/yellow
    established: 1882,
    stadium: 'Busch Stadium',
    nickname: 'The Redbirds',
    legacy:
      'Cardinal Way tradition, 11 World Series championships, baseball heartland excellence',
  };

  protected visualStyle: TeamVisualStyle = {
    uniformStyle: 'classic red and white, traditional baseball aesthetic',
    logoElements: [
      'cardinal bird logo',
      'STL lettering',
      'red cap',
      'cardinal red accents',
    ],
    typography: 'traditional serif, classic baseball lettering',
    cardBorder: 'cardinal red with gold trim, gateway arch elements',
    specialEffects: [
      'cardinal bird flight pattern',
      'Gateway Arch silhouette',
      'Cardinal Way texture',
    ],
    brandPersonality:
      'traditional, classy, baseball fundamentals, Midwest values, Cardinal Way',
  };

  protected promptElements: TeamPromptElements = {
    uniformDescriptions: {
      common:
        'classic white home uniform with cardinal red accents and STL cap',
      uncommon:
        'traditional Cardinals jersey with authentic red bird logo and classic styling',
      rare: 'legendary Cardinals uniform with premium cardinal red details and championship gold accents',
    },
    stadiumDescriptions: {
      pitcher:
        "Busch Stadium pitcher's mound with Gateway Arch visible in background",
      batter:
        'home plate at Busch Stadium with red seats and St. Louis skyline',
      catcher:
        'behind home plate with cardinal red backstop and traditional atmosphere',
      infielder:
        'Busch Stadium infield with cardinal red dirt and championship banners',
      outfielder:
        'Cardinals outfield with Gateway Arch and traditional ballpark charm',
      player:
        'classic Busch Stadium with Gateway Arch and Cardinal tradition atmosphere',
    },
    teamSpirit: [
      'Cardinal Way fundamentals and excellence',
      'St. Louis baseball tradition and pride',
      'Redbirds passion and community spirit',
      'Gateway to the West baseball heritage',
      'Cardinal red dedication and teamwork',
    ],
    historicalContext: [
      'carrying on the Cardinal Way tradition of excellence',
      'representing St. Louis baseball heritage and 11 World Series titles',
      'embodying Midwest baseball values and community spirit',
      'continuing the legacy of Stan Musial and Cardinals legends',
    ],
    fanCulture: [
      'best fans in baseball loyalty',
      'cardinal red throughout Busch Stadium',
      'St. Louis community baseball spirit',
      'Gateway Arch city pride and tradition',
    ],
    specialMoments: [
      'World Series championship celebrations',
      'Gateway Arch victory parades',
      'Cardinal Way memorable moments',
      'Busch Stadium playoff magic',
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
    const seed = `cardinals-${playerName}-${position}-${rarity}`;

    const rarityMods = this.buildRarityQualityModifiers(rarity);
    const teamElements = this.generateTeamSpecificElements(
      position,
      rarity,
      playerName,
    );

    // Era-specific styling
    const eraElements = {
      '1950s':
        'classic 1950s Cardinals golden era photography, vintage red and white aesthetic',
      '1980s':
        '1980s Cardinals Whitey Ball era styling, dynamic baseball photography',
      '2000s':
        'early 2000s Cardinals championship period, traditional sports portrait',
      modern: 'contemporary Cardinals excellence, classic baseball photography',
    };

    // Position-specific actions with Cardinals flavor
    const positionActions = {
      pitcher: useSeeded
        ? this.getSeededItem(
            [
              'delivering a Cardinal Way perfect pitch from Busch Stadium mound',
              'in fundamental pitching form with Gateway Arch in background',
              'showing traditional Cardinals excellence and St. Louis pride on the mound',
            ],
            `${seed}-action`,
          )
        : this.getRandomItem([
            'delivering a Cardinal Way perfect pitch from Busch Stadium mound',
            'in fundamental pitching form with Gateway Arch in background',
            'showing traditional Cardinals excellence and St. Louis pride on the mound',
          ]),
      batter: useSeeded
        ? this.getSeededItem(
            [
              'in classic Cardinals batting stance with Redbirds power and precision',
              'showing Cardinal Way hitting fundamentals at Busch Stadium home plate',
              'displaying traditional St. Louis baseball form with Gateway Arch skyline',
            ],
            `${seed}-action`,
          )
        : this.getRandomItem([
            'in classic Cardinals batting stance with Redbirds power and precision',
            'showing Cardinal Way hitting fundamentals at Busch Stadium home plate',
            'displaying traditional St. Louis baseball form with Gateway Arch skyline',
          ]),
      catcher: useSeeded
        ? this.getSeededItem(
            [
              'in fundamental catching position with Cardinals leadership and tradition',
              'calling plays with Cardinal Way wisdom and championship experience',
              'in protective stance with cardinal red gear and St. Louis determination',
            ],
            `${seed}-action`,
          )
        : this.getRandomItem([
            'in fundamental catching position with Cardinals leadership and tradition',
            'calling plays with Cardinal Way wisdom and championship experience',
            'in protective stance with cardinal red gear and St. Louis determination',
          ]),
      infielder: useSeeded
        ? this.getSeededItem(
            [
              'making a textbook defensive play with Cardinal Way fundamentals',
              'showing Gold Glove form with Busch Stadium and Gateway Arch visible',
              'in perfect fielding position with cardinal red uniform and traditional excellence',
            ],
            `${seed}-action`,
          )
        : this.getRandomItem([
            'making a textbook defensive play with Cardinal Way fundamentals',
            'showing Gold Glove form with Busch Stadium and Gateway Arch visible',
            'in perfect fielding position with cardinal red uniform and traditional excellence',
          ]),
      outfielder: useSeeded
        ? this.getSeededItem(
            [
              'tracking a fly ball in classic Busch Stadium outfield',
              'making a spectacular catch with Gateway Arch and St. Louis skyline',
              'showing Cardinal Way athleticism in the traditional Redbirds outfield',
            ],
            `${seed}-action`,
          )
        : this.getRandomItem([
            'tracking a fly ball in classic Busch Stadium outfield',
            'making a spectacular catch with Gateway Arch and St. Louis skyline',
            'showing Cardinal Way athleticism in the traditional Redbirds outfield',
          ]),
      player: useSeeded
        ? this.getSeededItem(
            [
              'embodying Cardinal Way tradition in classic baseball pose',
              'showing Redbirds pride and St. Louis baseball heritage',
              'in traditional Cardinals stance with Busch Stadium excellence',
            ],
            `${seed}-action`,
          )
        : this.getRandomItem([
            'embodying Cardinal Way tradition in classic baseball pose',
            'showing Redbirds pride and St. Louis baseball heritage',
            'in traditional Cardinals stance with Busch Stadium excellence',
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

    // Cardinals-specific card styling by rarity
    const cardinalsCardStyles = {
      vintage: {
        common:
          'Transform into classic Cardinals vintage trading card with aged cardinal red border, traditional white frame, authentic 1950s design',
        uncommon:
          'Transform into premium Cardinals vintage card with cardinal bird logo, Gateway Arch elements, classic championship styling',
        rare: 'Transform into legendary Cardinals vintage card with gold championship accents, premium aged finish, Busch Stadium background texture',
      },
      modern: {
        common:
          'Transform into traditional Cardinals modern trading card with cardinal red and white design, Gateway Arch silhouette, championship elements',
        uncommon:
          'Transform into premium Cardinals card with holographic cardinal bird effects, Busch Stadium hologram, enhanced red and gold styling',
        rare: 'Transform into legendary Cardinals card with 11 championships gold foil, premium cardinal red pattern, Gateway Arch premium background',
      },
      premium: {
        common:
          'Transform into classic Cardinals premium card with sophisticated red and white design, championship gold accents, elegant traditional styling',
        uncommon:
          'Transform into elite Cardinals card with championship ring hologram, premium cardinal texture, Gateway Arch premium elements',
        rare: 'Transform into ultimate Cardinals legend card with 11 championships platinum foil, ultra-premium cardinal finish, Busch Stadium masterpiece frame',
      },
    };

    const baseStyle = cardinalsCardStyles[cardStyle][rarity];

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
      `add player name "${playerName}" in classic Cardinals typography at bottom`,
      `add position "${positionAbbrev}" with cardinal bird logo`,
      'incorporate cardinal red and gold Cardinals color scheme',
      'professional MLB trading card layout with championship elements',
      'authentic Cardinals branding and traditional aesthetic',
      'high quality card design with Gateway Arch mystique',
      'premium Cardinals collectible card appearance',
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
    const seed = `cardinals-elements-${playerName}-${position}`;

    return {
      uniformDetails: this.promptElements.uniformDescriptions[rarity],
      stadiumContext: this.promptElements.stadiumDescriptions[position],
      teamSpirit: this.getSeededItem(
        this.promptElements.teamSpirit,
        `${seed}-spirit`,
      ),
      brandElements: this.getSeededItem(
        [
          'cardinal bird logo prominently displayed',
          'cardinal red and white color details',
          'Gateway Arch silhouette and St. Louis heritage',
          'Cardinal Way tradition and championship legacy',
        ],
        `${seed}-brand`,
      ),
    };
  }
}
