import { AbilitySymbol, NameSymbol } from '@cardEditor/cardStyles';

const assets = '/assets';
const icons = `${assets}/icons`;
const symbols = `${assets}/symbols`;

const Routes = {
  Home: '/',
  Creator: '/creator',
  Booster: '/booster',
    BoosterPacks: '/booster/packs',
  Gallery: '/gallery',
  Profile: (username: string) => `/u/${encodeURIComponent(username)}`,
  Admin: '/admin',
  // Stack Auth handler routes
  Login: '/handler/sign-in',
  PrivacyPolicy: '/privacy-policy',
  CookiePolicy: '/cookie-policy',
  GitHub: {
    Home: 'https://github.com/lvandernoll/playmoretcg.com',
    Discussions: {
      Home: 'https://github.com/lvandernoll/playmoretcg.com/discussions',
      Ideas:
        'https://github.com/lvandernoll/playmoretcg.com/discussions/categories/ideas',
    },
  },
  Assets: {
    Cards: `${assets}/cards`,
    Icons: {
      Set: (slug: string) => `${icons}/sets/${slug}.png`,
      Rotation: (slug: string) => `${icons}/rotations/${slug}.png`,
      Rarity: (slug: string) => `${icons}/rarities/${slug}.png`,
      RarityWhite: (slug: string) => `${icons}/rarities/white/${slug}.png`,
      Type: (slug: string) => `${icons}/types/${slug}.png`,
      TypeBorder: (slug: string) => `${icons}/types/border/${slug}.png`,
    },
    Symbols: {
      Name: (slug: NameSymbol) => `${symbols}/name/${slug}.png`,
      Ability: (slug: AbilitySymbol) => `${symbols}/ability/${slug}.png`,
    },
  },
};

export default Routes;
