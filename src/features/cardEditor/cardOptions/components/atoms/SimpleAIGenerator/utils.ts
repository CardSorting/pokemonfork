import { useCardOptions } from '@cardEditor/cardOptions/hooks';
import { AICardData } from './types';

export const generateCompleteCardPrompt = (pokemonName: string) => `
You are a Pokemon Trading Card Game expert. Create a COMPLETE Pokemon card for "${pokemonName}".

Use your knowledge of this Pokemon to generate authentic stats, attacks, and details that match its canonical abilities and characteristics.

Return this exact JSON structure:

{
  "name": "${pokemonName}",
  "subname": null,
  "hitpoints": 120,
  "supertypeId": 1,
  "typeId": 2,
  "subtypeId": 1,
  "variationId": null,
  "rarityId": null,
  "weaknessTypeId": 3,
  "resistanceTypeId": null,
  "retreatCost": 2,
  "illustrator": "AI Generated",
  "cardNumber": "001",
  "totalInSet": "150",
  "dexStats": "Height: 1'04\\" Weight: 13.2 lbs",
  "dexEntry": "When several of these Pokémon gather, their electricity can build and cause lightning storms.",
  "description": null,
  "hasAbility": false,
  "ability": null,
  "move1": {
    "name": "Thunder Shock",
    "description": "Flip a coin. If tails, this attack does nothing.",
    "damageAmount": 30,
    "damageModifier": null,
    "energyCost": [
      {"amount": 1, "typeId": 4}
    ]
  },
  "hasMove2": true,
  "move2": {
    "name": "Thunderbolt",
    "description": "Discard an Energy card attached to this Pokémon.",
    "damageAmount": 90,
    "damageModifier": null,
    "energyCost": [
      {"amount": 2, "typeId": 4},
      {"amount": 1, "typeId": 11}
    ]
  }
}

REFERENCE IDs:
Types: 1=Grass, 2=Fire, 3=Water, 4=Lightning, 5=Psychic, 6=Fighting, 7=Dark, 8=Metal, 9=Dragon, 10=Fairy, 11=Colorless
Subtypes: 1=Basic, 2=Stage1, 3=Stage2, 4=V, 5=VMAX, 6=VSTAR

GENERATION RULES:
1. Use canonical Pokemon data (type, evolution stage, size, abilities)
2. Create 1-2 thematic attacks based on the Pokemon's known moves
3. Set appropriate HP (Basic: 60-120, Stage1: 80-140, Stage2: 100-180)
4. Choose logical weakness/resistance based on Pokemon type matchups
5. Set retreat cost based on Pokemon size/weight (small=0-1, medium=1-2, large=2-4)
6. Generate authentic Pokedex entry and stats
7. Make energy costs balanced (total 1-4 energy per attack)
8. Include interesting attack effects that match the Pokemon's personality
9. Use "damageModifier": "×" for multiplication, "+" for addition, null for none
10. Set hasMove2 to false if Pokemon should only have 1 attack
11. Set hasAbility to true and include ability if Pokemon has a signature ability
12. Make card number sequential and set size appropriate (usually 150-200 cards per set)

Create an authentic, balanced, and fun-to-play Pokemon card!
`;

export const populateCardFromAI = (
  aiData: AICardData,
  uploadedImage: string,
  cardOptions: ReturnType<typeof useCardOptions>,
) => {
  // Set uploaded image as background
  cardOptions.setBackgroundImg({
    src: uploadedImage,
    croppedArea: undefined,
  });

  // Basic info
  cardOptions.setName(aiData.name);
  cardOptions.setSubname(aiData.subname || '');
  cardOptions.setHitpoints(aiData.hitpoints);
  cardOptions.setIllustrator(aiData.illustrator);
  cardOptions.setCardNumber(aiData.cardNumber);
  cardOptions.setTotalInSet(aiData.totalInSet);
  cardOptions.setDexStats(aiData.dexStats);
  cardOptions.setDexEntry(aiData.dexEntry);
  cardOptions.setDescription(aiData.description || '');

  // Combat stats
  cardOptions.setWeaknessAmount(2);
  cardOptions.setResistanceAmount(30);
  cardOptions.setRetreatCost(aiData.retreatCost);

  // Moves and abilities
  cardOptions.setHasAbility(aiData.hasAbility);
  cardOptions.setAbility(aiData.ability || { name: '', description: '' });
  cardOptions.setMove1(aiData.move1);
  cardOptions.setHasMove2(aiData.hasMove2);
  cardOptions.setMove2(
    aiData.move2 || {
      name: '',
      description: '',
      damageAmount: '',
      damageModifier: undefined,
      energyCost: [],
    },
  );

  // Type system - these trigger context updates
  cardOptions.stateSetter('supertypeId')(aiData.supertypeId);
  cardOptions.stateSetter('typeId')(aiData.typeId);
  cardOptions.stateSetter('subtypeId')(aiData.subtypeId);
  cardOptions.stateSetter('variationId')(aiData.variationId);
  cardOptions.stateSetter('rarityId')(aiData.rarityId);
  cardOptions.stateSetter('weaknessTypeId')(aiData.weaknessTypeId);
  cardOptions.stateSetter('resistanceTypeId')(aiData.resistanceTypeId);

  // Set defaults for other required fields
  cardOptions.stateSetter('baseSetId')(1); // Sword & Shield
  cardOptions.stateSetter('setIconId')(1);
  cardOptions.stateSetter('rotationIconId')(1);
  cardOptions.stateSetter('rarityIconId')(1);
  cardOptions.stateSetter('typeImgId')(aiData.typeId);
};
