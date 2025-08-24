'use client';

import { useCallback } from 'react';
import { CardData } from '@components/CardDisplayWrapper/types';

type GeneratedMove = {
  name: string;
  description: string;
  damageAmount?: number;
  damageModifier?: '×' | '+' | null;
  energyCost?: Array<{ amount: number; typeId: number }>;
};

type GeneratedCard = {
  name?: string;
  subname?: string | null;
  hitpoints?: number;
  supertypeId?: number;
  typeId?: number;
  subtypeId?: number | null;
  variationId?: number | null;
  rarityId?: number | null;
  weaknessTypeId?: number | null;
  resistanceTypeId?: number | null;
  retreatCost?: number | null;
  illustrator?: string | null;
  cardNumber?: string;
  totalInSet?: string;
  dexStats?: string;
  dexEntry?: string;
  description?: string | null;
  hasAbility?: boolean;
  ability?: GeneratedMove | null;
  move1?: GeneratedMove | null;
  hasMove2?: boolean;
  move2?: GeneratedMove | null;
};

export const useCardDataTransformer = () => {
  const getTypeNameFromId = useCallback((typeId?: number): string => {
    const typeMap: Record<number, string> = {
      1: 'Grass', 2: 'Fire', 3: 'Water', 4: 'Lightning', 5: 'Psychic',
      6: 'Fighting', 7: 'Dark', 8: 'Metal', 9: 'Dragon', 10: 'Fairy', 11: 'Colorless'
    };
    return typeMap[typeId || 11] || 'Colorless';
  }, []);

  const getSupertypeNameFromId = useCallback((supertypeId?: number): string => {
    return supertypeId === 2 ? 'Trainer' : supertypeId === 3 ? 'Energy' : 'Pokémon';
  }, []);

  const getSubtypeNameFromId = useCallback((subtypeId?: number): string => {
    const subtypeMap: Record<number, string> = {
      1: 'Basic', 2: 'Stage 1', 3: 'Stage 2', 4: 'Baby', 5: 'Restored',
      6: 'Level-Up', 7: 'MEGA', 8: 'BREAK', 9: 'GX', 10: 'TAG TEAM',
      11: 'V', 12: 'VMAX', 13: 'VSTAR'
    };
    return subtypeMap[subtypeId || 1] || 'Basic';
  }, []);

  const getRarityNameFromId = useCallback((rarityId?: number): string => {
    const rarityMap: Record<number, string> = {
      1: 'Common', 2: 'Rare Holo', 3: 'Rare Secret', 4: 'Rainbow',
      5: 'Supporter Full Art', 6: 'Gold Star', 7: 'Gilded', 8: 'Character Rare'
    };
    return rarityMap[rarityId || 1] || 'Common';
  }, []);

  const createCardDataFromGenerated = useCallback((
    generated: GeneratedCard, 
    imageUrl?: string | null, 
    cardId?: number, 
    cardEditorState?: any
  ): CardData => {
    return {
      id: cardId || Date.now(),
      name: generated.name || '',
      type: getTypeNameFromId(generated.typeId),
      subtype: getSubtypeNameFromId(generated.subtypeId ?? undefined),
      supertype: getSupertypeNameFromId(generated.supertypeId),
      rarity: getRarityNameFromId(generated.rarityId ?? undefined),
      hitpoints: generated.hitpoints,
      illustrator: generated.illustrator || undefined,
      description: generated.description || undefined,
      dexStats: generated.dexStats,
      dexEntry: generated.dexEntry,
      ability: generated.ability || undefined,
      moves: generated.move1 || generated.move2 ? [generated.move1, generated.move2].filter(Boolean).map(move => ({
        name: move!.name,
        description: move!.description,
        damageAmount: move!.damageAmount,
        damageModifier: move!.damageModifier || undefined,
        energyCost: move!.energyCost,
      })) : undefined,
      cardEditorState: cardEditorState || {
        name: generated.name || '',
        subname: generated.subname || '',
        backgroundImg: imageUrl ? { src: imageUrl } : undefined,
        cardNumber: generated.cardNumber || '',
        totalInSet: generated.totalInSet || '',
        hitpoints: generated.hitpoints || '',
        illustrator: generated.illustrator || '',
        retreatCost: generated.retreatCost || 1,
        dexStats: generated.dexStats || '',
        dexEntry: generated.dexEntry || '',
        description: generated.description || '',
        hasAbility: !!generated?.hasAbility && !!generated?.ability,
        ability: generated.ability ? { name: generated.ability.name, description: generated.ability.description } : { name: '', description: '' },
        move1: generated.move1 ? { 
          name: generated.move1.name, 
          description: generated.move1.description, 
          damageAmount: generated.move1.damageAmount ?? '', 
          damageModifier: generated.move1.damageModifier || undefined, 
          energyCost: generated.move1.energyCost || [] 
        } : { name: '', description: '', damageAmount: '', energyCost: [] },
        hasMove2: !!generated?.hasMove2 && !!generated?.move2,
        move2: (!!generated?.hasMove2 && generated.move2) ? { 
          name: generated.move2.name, 
          description: generated.move2.description, 
          damageAmount: generated.move2.damageAmount ?? '', 
          damageModifier: generated.move2.damageModifier || undefined, 
          energyCost: generated.move2.energyCost || [] 
        } : { name: '', description: '', damageAmount: '', energyCost: [] },
        baseSetId: 1, // Sword & Shield
        supertypeId: generated.supertypeId || 1,
        typeId: generated.typeId || 11,
        subtypeId: generated.subtypeId || 1,
        rarityId: generated.rarityId || 1,
        weaknessTypeId: generated.weaknessTypeId || 1,
        resistanceTypeId: generated.resistanceTypeId || 1,
      },
    };
  }, [getTypeNameFromId, getSubtypeNameFromId, getSupertypeNameFromId, getRarityNameFromId]);

  return {
    createCardDataFromGenerated,
    getTypeNameFromId,
    getSupertypeNameFromId,
    getSubtypeNameFromId,
    getRarityNameFromId,
  };
};
