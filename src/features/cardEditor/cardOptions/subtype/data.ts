import { Subtype } from '@cardEditor/cardOptions/subtype';
import { CardStyles } from '@cardEditor/cardStyles';
import {
  characterRare,
} from '../rarity';

const defaultPokemonTypes: number[] = [1, 2, 3, 4, 5, 6, 7, 8, 11];

const allPokemonTypes: number[] = [...defaultPokemonTypes, 9, 10];

export const basic: Subtype = {
  id: 1,
  slug: 'basic',
  displayName: 'Basic',
  logic: {
    hasDexStats: true,
    hasDexEntry: true,
    hasVariations: true,
    isVariationRequired: false,
  },
  relations: [
    ...defaultPokemonTypes.map(t => ({
      type: t,
      rarities: [characterRare.id],
    })),
    {
      type: 9,
      rarities: [characterRare.id],
    },
    {
      type: 10,
      rarities: [characterRare.id],
    },
  ],
};

export const stage1: Subtype = {
  id: 2,
  slug: 'stage1',
  displayName: 'Stage 1',
  logic: {
    hasPrevolve: true,
    hasDexStats: true,
    hasDexEntry: true,
    hasVariations: true,
    isVariationRequired: false,
  },
  relations: [
    ...defaultPokemonTypes.map(t => ({
      type: t,
      rarities: [characterRare.id],
    })),
    {
      type: 9,
      rarities: [characterRare.id],
    },
    {
      type: 10,
      rarities: [characterRare.id],
    },
  ],
};

export const stage2: Subtype = {
  id: 3,
  slug: 'stage2',
  displayName: 'Stage 2',
  logic: {
    hasPrevolve: true,
    hasDexStats: true,
    hasDexEntry: true,
    hasVariations: true,
    isVariationRequired: false,
  },
  relations: [
    ...defaultPokemonTypes.map(t => ({
      type: t,
      rarities: [characterRare.id],
    })),
    {
      type: 9,
      rarities: [characterRare.id],
    },
    {
      type: 10,
      rarities: [characterRare.id],
    },
  ],
};


export const tool: Subtype = {
  id: 7,
  slug: 'tool',
  displayName: 'Tool',
  styles: {
    positions: {
      description: {
        top: '61%',
        height: '20%',
      },
    },
  },
  relations: [
    {
      type: 12,
      rarities: [],
    },
  ],
};

export const subtypes: Subtype[] = [
  basic,
  stage1,
  stage2,
  tool,
];
