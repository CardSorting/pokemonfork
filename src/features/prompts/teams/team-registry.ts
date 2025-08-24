// MLB Team Registry and Factory System
import { BaseTeamPromptService, TeamIdentity } from './base-team';
import { YankeesPromptService } from './yankees-prompts';
import { CardinalsPromptService } from './cardinals-prompts';

// Team registry type
export type TeamSlug =
  | 'yankees'
  | 'cardinals'
  | 'dodgers'
  | 'giants'
  | 'redsox'
  | 'cubs'
  | 'astros'
  | 'braves'
  | 'phillies'
  | 'mets';

// Team service factory
class TeamServiceFactory {
  private static services: Map<TeamSlug, BaseTeamPromptService> = new Map();

  static getTeamService(teamSlug: TeamSlug): BaseTeamPromptService {
    if (!this.services.has(teamSlug)) {
      this.services.set(teamSlug, this.createTeamService(teamSlug));
    }
    return this.services.get(teamSlug)!;
  }

  private static createTeamService(teamSlug: TeamSlug): BaseTeamPromptService {
    switch (teamSlug) {
      case 'yankees':
        return new YankeesPromptService();
      case 'cardinals':
        return new CardinalsPromptService();
      case 'dodgers':
        return new DodgersPromptService();
      case 'giants':
        return new GiantsPromptService();
      case 'redsox':
        return new RedSoxPromptService();
      case 'cubs':
        return new CubsPromptService();
      case 'astros':
        return new AstrosPromptService();
      case 'braves':
        return new BravesPromptService();
      case 'phillies':
        return new PhilliesPromptService();
      case 'mets':
        return new MetsPromptService();
      default:
        // Fallback to Yankees for any undefined team
        return new YankeesPromptService();
    }
  }

  // Get all available teams
  static getAllTeams(): TeamIdentity[] {
    const teams: TeamSlug[] = [
      'yankees',
      'cardinals',
      'dodgers',
      'giants',
      'redsox',
      'cubs',
      'astros',
      'braves',
      'phillies',
      'mets',
    ];

    return teams.map(slug => this.getTeamService(slug).getTeamIdentity());
  }

  // Get random team
  static getRandomTeam(): BaseTeamPromptService {
    const teams: TeamSlug[] = [
      'yankees',
      'cardinals',
      'dodgers',
      'giants',
      'redsox',
      'cubs',
      'astros',
      'braves',
      'phillies',
      'mets',
    ];

    const randomSlug = teams[Math.floor(Math.random() * teams.length)];
    return this.getTeamService(randomSlug);
  }

  // Get seeded team (consistent for same seed)
  static getSeededTeam(seed: string): BaseTeamPromptService {
    const teams: TeamSlug[] = [
      'yankees',
      'cardinals',
      'dodgers',
      'giants',
      'redsox',
      'cubs',
      'astros',
      'braves',
      'phillies',
      'mets',
    ];

    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      const char = seed.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }

    const index = Math.abs(hash) % teams.length;
    return this.getTeamService(teams[index]);
  }
}

// Placeholder services for other teams (simplified versions)
class DodgersPromptService extends BaseTeamPromptService {
  protected identity: TeamIdentity = {
    name: 'Los Angeles Dodgers',
    slug: 'dodgers',
    location: 'Los Angeles, California',
    primaryColor: '#005A9C',
    secondaryColor: '#FFFFFF',
    established: 1883,
    stadium: 'Dodger Stadium',
    nickname: 'The Boys in Blue',
    legacy: 'Brooklyn to LA legacy with 7 World Series championships',
  };

  protected visualStyle = {
    uniformStyle: 'classic blue and white, Dodger blue tradition',
    logoElements: ['script Dodgers logo', 'interlocking LA', 'Dodger blue cap'],
    typography: 'script lettering, California style',
    cardBorder: 'Dodger blue with white accents',
    specialEffects: ['Dodger Stadium elements', 'California sunset'],
    brandPersonality: 'Hollywood glamour, West Coast excellence',
  };

  protected promptElements = {
    uniformDescriptions: {
      common: 'classic Dodger blue and white uniform',
      uncommon: 'premium Dodgers jersey with authentic blue details',
      rare: 'legendary Dodgers uniform with championship Dodger blue',
    },
    stadiumDescriptions: {
      pitcher: 'Dodger Stadium mound with LA skyline',
      batter: 'home plate with Dodger Stadium views',
      catcher: 'behind plate with Dodger blue backdrop',
      infielder: 'Dodger Stadium infield with blue seats',
      outfielder: 'Dodgers outfield with stadium charm',
      player: 'classic Dodger Stadium atmosphere',
    },
    teamSpirit: [
      'Dodger blue pride',
      'West Coast excellence',
      'Hollywood tradition',
    ],
    historicalContext: ['Brooklyn to LA legacy', '7 World Series titles'],
    fanCulture: ['Dodger blue faithful', 'LA stadium experience'],
    specialMoments: ['World Series glory', 'Dodger Stadium magic'],
  };

  generatePlayerPrompt() {
    return { prompt: 'Basic Dodgers prompt', negativePrompt: 'basic negative' };
  }
  generateCardEditPrompt() {
    return 'Basic Dodgers card prompt';
  }
  generateTeamSpecificElements() {
    return {
      uniformDetails: 'Dodger blue uniform',
      stadiumContext: 'Dodger Stadium',
      teamSpirit: 'Dodger pride',
      brandElements: 'LA logo',
    };
  }
}

// Similar placeholder services for other teams
class GiantsPromptService extends BaseTeamPromptService {
  protected identity: TeamIdentity = {
    name: 'San Francisco Giants',
    slug: 'giants',
    location: 'San Francisco, California',
    primaryColor: '#FD5A1E',
    secondaryColor: '#27251F',
    established: 1883,
    stadium: 'Oracle Park',
    nickname: 'The G-Men',
    legacy: 'Bay Area tradition',
  };
  protected visualStyle = {
    uniformStyle: '',
    logoElements: [],
    typography: '',
    cardBorder: '',
    specialEffects: [],
    brandPersonality: '',
  };
  protected promptElements = {
    uniformDescriptions: { common: '', uncommon: '', rare: '' },
    stadiumDescriptions: {
      pitcher: '',
      batter: '',
      catcher: '',
      infielder: '',
      outfielder: '',
      player: '',
    },
    teamSpirit: [],
    historicalContext: [],
    fanCulture: [],
    specialMoments: [],
  };
  generatePlayerPrompt() {
    return { prompt: 'Basic Giants prompt', negativePrompt: 'basic negative' };
  }
  generateCardEditPrompt() {
    return 'Basic Giants card prompt';
  }
  generateTeamSpecificElements() {
    return {
      uniformDetails: '',
      stadiumContext: '',
      teamSpirit: '',
      brandElements: '',
    };
  }
}

class RedSoxPromptService extends BaseTeamPromptService {
  protected identity: TeamIdentity = {
    name: 'Boston Red Sox',
    slug: 'redsox',
    location: 'Boston, Massachusetts',
    primaryColor: '#BD3039',
    secondaryColor: '#0C2340',
    established: 1901,
    stadium: 'Fenway Park',
    nickname: 'The Sox',
    legacy: 'Curse breaking champions',
  };
  protected visualStyle = {
    uniformStyle: '',
    logoElements: [],
    typography: '',
    cardBorder: '',
    specialEffects: [],
    brandPersonality: '',
  };
  protected promptElements = {
    uniformDescriptions: { common: '', uncommon: '', rare: '' },
    stadiumDescriptions: {
      pitcher: '',
      batter: '',
      catcher: '',
      infielder: '',
      outfielder: '',
      player: '',
    },
    teamSpirit: [],
    historicalContext: [],
    fanCulture: [],
    specialMoments: [],
  };
  generatePlayerPrompt() {
    return { prompt: 'Basic Red Sox prompt', negativePrompt: 'basic negative' };
  }
  generateCardEditPrompt() {
    return 'Basic Red Sox card prompt';
  }
  generateTeamSpecificElements() {
    return {
      uniformDetails: '',
      stadiumContext: '',
      teamSpirit: '',
      brandElements: '',
    };
  }
}

class CubsPromptService extends BaseTeamPromptService {
  protected identity: TeamIdentity = {
    name: 'Chicago Cubs',
    slug: 'cubs',
    location: 'Chicago, Illinois',
    primaryColor: '#0E3386',
    secondaryColor: '#CC3433',
    established: 1876,
    stadium: 'Wrigley Field',
    nickname: 'The Cubbies',
    legacy: '2016 World Series drought breakers',
  };
  protected visualStyle = {
    uniformStyle: '',
    logoElements: [],
    typography: '',
    cardBorder: '',
    specialEffects: [],
    brandPersonality: '',
  };
  protected promptElements = {
    uniformDescriptions: { common: '', uncommon: '', rare: '' },
    stadiumDescriptions: {
      pitcher: '',
      batter: '',
      catcher: '',
      infielder: '',
      outfielder: '',
      player: '',
    },
    teamSpirit: [],
    historicalContext: [],
    fanCulture: [],
    specialMoments: [],
  };
  generatePlayerPrompt() {
    return { prompt: 'Basic Cubs prompt', negativePrompt: 'basic negative' };
  }
  generateCardEditPrompt() {
    return 'Basic Cubs card prompt';
  }
  generateTeamSpecificElements() {
    return {
      uniformDetails: '',
      stadiumContext: '',
      teamSpirit: '',
      brandElements: '',
    };
  }
}

class AstrosPromptService extends BaseTeamPromptService {
  protected identity: TeamIdentity = {
    name: 'Houston Astros',
    slug: 'astros',
    location: 'Houston, Texas',
    primaryColor: '#002D62',
    secondaryColor: '#EB6E1F',
    established: 1962,
    stadium: 'Minute Maid Park',
    nickname: 'The Stros',
    legacy: 'Space City champions',
  };
  protected visualStyle = {
    uniformStyle: '',
    logoElements: [],
    typography: '',
    cardBorder: '',
    specialEffects: [],
    brandPersonality: '',
  };
  protected promptElements = {
    uniformDescriptions: { common: '', uncommon: '', rare: '' },
    stadiumDescriptions: {
      pitcher: '',
      batter: '',
      catcher: '',
      infielder: '',
      outfielder: '',
      player: '',
    },
    teamSpirit: [],
    historicalContext: [],
    fanCulture: [],
    specialMoments: [],
  };
  generatePlayerPrompt() {
    return { prompt: 'Basic Astros prompt', negativePrompt: 'basic negative' };
  }
  generateCardEditPrompt() {
    return 'Basic Astros card prompt';
  }
  generateTeamSpecificElements() {
    return {
      uniformDetails: '',
      stadiumContext: '',
      teamSpirit: '',
      brandElements: '',
    };
  }
}

class BravesPromptService extends BaseTeamPromptService {
  protected identity: TeamIdentity = {
    name: 'Atlanta Braves',
    slug: 'braves',
    location: 'Atlanta, Georgia',
    primaryColor: '#CE1141',
    secondaryColor: '#13274F',
    established: 1871,
    stadium: 'Truist Park',
    nickname: 'The Bravos',
    legacy: 'Tomahawk Chop tradition',
  };
  protected visualStyle = {
    uniformStyle: '',
    logoElements: [],
    typography: '',
    cardBorder: '',
    specialEffects: [],
    brandPersonality: '',
  };
  protected promptElements = {
    uniformDescriptions: { common: '', uncommon: '', rare: '' },
    stadiumDescriptions: {
      pitcher: '',
      batter: '',
      catcher: '',
      infielder: '',
      outfielder: '',
      player: '',
    },
    teamSpirit: [],
    historicalContext: [],
    fanCulture: [],
    specialMoments: [],
  };
  generatePlayerPrompt() {
    return { prompt: 'Basic Braves prompt', negativePrompt: 'basic negative' };
  }
  generateCardEditPrompt() {
    return 'Basic Braves card prompt';
  }
  generateTeamSpecificElements() {
    return {
      uniformDetails: '',
      stadiumContext: '',
      teamSpirit: '',
      brandElements: '',
    };
  }
}

class PhilliesPromptService extends BaseTeamPromptService {
  protected identity: TeamIdentity = {
    name: 'Philadelphia Phillies',
    slug: 'phillies',
    location: 'Philadelphia, Pennsylvania',
    primaryColor: '#E81828',
    secondaryColor: '#002D72',
    established: 1883,
    stadium: 'Citizens Bank Park',
    nickname: 'The Phils',
    legacy: 'City of Brotherly Love baseball',
  };
  protected visualStyle = {
    uniformStyle: '',
    logoElements: [],
    typography: '',
    cardBorder: '',
    specialEffects: [],
    brandPersonality: '',
  };
  protected promptElements = {
    uniformDescriptions: { common: '', uncommon: '', rare: '' },
    stadiumDescriptions: {
      pitcher: '',
      batter: '',
      catcher: '',
      infielder: '',
      outfielder: '',
      player: '',
    },
    teamSpirit: [],
    historicalContext: [],
    fanCulture: [],
    specialMoments: [],
  };
  generatePlayerPrompt() {
    return {
      prompt: 'Basic Phillies prompt',
      negativePrompt: 'basic negative',
    };
  }
  generateCardEditPrompt() {
    return 'Basic Phillies card prompt';
  }
  generateTeamSpecificElements() {
    return {
      uniformDetails: '',
      stadiumContext: '',
      teamSpirit: '',
      brandElements: '',
    };
  }
}

class MetsPromptService extends BaseTeamPromptService {
  protected identity: TeamIdentity = {
    name: 'New York Mets',
    slug: 'mets',
    location: 'Queens, New York',
    primaryColor: '#002D72',
    secondaryColor: '#FF5910',
    established: 1962,
    stadium: 'Citi Field',
    nickname: 'The Amazins',
    legacy: 'Queens baseball tradition',
  };
  protected visualStyle = {
    uniformStyle: '',
    logoElements: [],
    typography: '',
    cardBorder: '',
    specialEffects: [],
    brandPersonality: '',
  };
  protected promptElements = {
    uniformDescriptions: { common: '', uncommon: '', rare: '' },
    stadiumDescriptions: {
      pitcher: '',
      batter: '',
      catcher: '',
      infielder: '',
      outfielder: '',
      player: '',
    },
    teamSpirit: [],
    historicalContext: [],
    fanCulture: [],
    specialMoments: [],
  };
  generatePlayerPrompt() {
    return { prompt: 'Basic Mets prompt', negativePrompt: 'basic negative' };
  }
  generateCardEditPrompt() {
    return 'Basic Mets card prompt';
  }
  generateTeamSpecificElements() {
    return {
      uniformDetails: '',
      stadiumContext: '',
      teamSpirit: '',
      brandElements: '',
    };
  }
}

export { TeamServiceFactory };
export default TeamServiceFactory;
