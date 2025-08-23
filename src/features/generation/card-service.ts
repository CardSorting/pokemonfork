import { GoogleGenAI } from '@google/genai';

export type GeneratedCardData = {
  name: string;
  subname: string | null;
  hitpoints: number;
  supertypeId: number;
  typeId: number;
  subtypeId: number;
  variationId: number | null;
  rarityId: number | null;
  weaknessTypeId: number | null;
  resistanceTypeId: number | null;
  retreatCost: number | null;
  illustrator: string | null;
  cardNumber: string | null;
  totalInSet: string | null;
  dexStats?: string | null;
  dexEntry?: string | null;
  description?: string | null;
  hasAbility?: boolean;
  ability?: { name: string; description: string } | null;
  move1?: {
    name: string;
    description: string;
    damageAmount: number | string;
    damageModifier: string | null;
    energyCost: Array<{ amount: number; typeId: number }>;
  } | null;
  hasMove2?: boolean;
  move2?: GeneratedCardData['move1'] | null;
};

function generateCompleteCardPrompt(pokemonName: string) {
  return `
Generate a complete Pokemon TCG card for "${pokemonName}". Use your knowledge of this Pokemon to create authentic data.

IMPORTANT RESTRICTIONS:
- NO ABILITIES: hasAbility must be false and ability must be null
- Generate ONLY basic Pokemon with moves, no special abilities

FORBIDDEN VALUES - DO NOT USE THESE:
- dexEntry: "When several of these Pokémon gather, their electricity can build and cause lightning storms."
- dexStats: "Height: 1'04\\" Weight: 13.2 lbs"  
- cardNumber: "001"
- totalInSet: "150"
- hitpoints: 120
- typeId: 4 (unless ${pokemonName} is actually Electric-type)
- hasAbility: true (NEVER set this to true)
- ability: any non-null value (MUST be null)

Return ONLY this JSON with values specific to ${pokemonName}:

{
  "name": "${pokemonName}",
  "subname": null,
  "hitpoints": 80,
  "supertypeId": 1,
  "typeId": 1,
  "subtypeId": 1,
  "variationId": null,
  "rarityId": null,
  "weaknessTypeId": 2,
  "resistanceTypeId": null,
  "retreatCost": 2,
  "illustrator": "PlayMore TCG",
  "cardNumber": "042",
  "totalInSet": "180",
  "dexStats": "Height: 3'07\\" Weight: 64.0 lbs",
  "dexEntry": "This Pokemon is known for its incredible strength and determination in battle.",
  "description": null,
  "hasAbility": false,
  "ability": null,
  "move1": {
    "name": "Vine Whip",
    "description": "A basic attack using strong vines.",
    "damageAmount": 40,
    "damageModifier": null,
    "energyCost": [{"amount": 2, "typeId": 1}]
  },
  "hasMove2": true,
  "move2": {
    "name": "Solar Beam",
    "description": "Charges energy from the sun to attack.",
    "damageAmount": 90,
    "damageModifier": null,
    "energyCost": [{"amount": 3, "typeId": 1}, {"amount": 1, "typeId": 11}]
  }
}

Replace ALL VALUES with data appropriate for ${pokemonName}:
- hitpoints: Based on ${pokemonName}'s size/strength
- typeId: ${pokemonName}'s primary type (1=Grass, 2=Fire, 3=Water, 4=Lightning, 5=Psychic, 6=Fighting, 7=Dark, 8=Metal, 9=Dragon, 10=Fairy, 11=Colorless)
- weaknessTypeId: Type strong against ${pokemonName}
- resistanceTypeId: Type weak against ${pokemonName} (or null)
- retreatCost: Based on ${pokemonName}'s mobility
- cardNumber: Random 3-digit number
- totalInSet: Random number 150-200
- dexStats: ${pokemonName}'s actual height/weight
- dexEntry: Unique description of ${pokemonName}
- move1/move2: Attacks ${pokemonName} would actually use

Generate unique, accurate data for ${pokemonName}!
`;
}

export async function generateSimpleCardData(
  pokemonName: string,
): Promise<GeneratedCardData> {
  if (!pokemonName?.trim()) {
    throw new Error('Pokemon name is required');
  }

  if (!process.env.GOOGLE_AI_API_KEY) {
    throw new Error('Google AI API key not configured');
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_AI_API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: generateCompleteCardPrompt(pokemonName.trim()),
  } as { model: string; contents: string });

  const responseText: string | undefined = (response as { text?: string }).text;
  if (!responseText) {
    throw new Error('No response from Gemini AI');
  }

  let cleanText = responseText.trim();
  const jsonStart = cleanText.indexOf('{');
  const jsonEnd = cleanText.lastIndexOf('}') + 1;
  if (jsonStart === -1 || jsonEnd === 0) {
    throw new Error('No JSON found in AI response');
  }
  cleanText = cleanText.substring(jsonStart, jsonEnd);

  const cardData = JSON.parse(cleanText) as GeneratedCardData;

  if (!cardData.name || !cardData.hitpoints || !cardData.supertypeId) {
    throw new Error('AI response missing required fields');
  }

  // Check if AI returned template/example data instead of generating new content
  const isTemplateResponse =
    cardData.dexEntry ===
      'When several of these gather, their electricity can build and cause lightning storms.' ||
    cardData.dexEntry ===
      'This creature n is known for its incredible strength and determination in battle.' ||
    cardData.dexStats === `Height: 1'04" Weight: 13.2 lbs` ||
    cardData.dexStats === `Height: 3'07" Weight: 64.0 lbs` ||
    cardData.cardNumber === '001' ||
    cardData.cardNumber === '042' ||
    cardData.totalInSet === '150' ||
    cardData.totalInSet === '180';

  if (isTemplateResponse) {
    throw new Error(
      `AI returned template data instead of generating unique content for ${pokemonName}`,
    );
  }

  // Check if AI tried to generate abilities despite restrictions
  if (cardData.hasAbility === true || cardData.ability !== null) {
    console.warn(
      `AI attempted to generate abilities for ${pokemonName}, removing them`,
    );
  }

  // Enforce booster requirements
  cardData.supertypeId = 1;
  cardData.rarityId = 8; // Character Rare

  // Enforce no abilities - always disable abilities
  cardData.hasAbility = false;
  cardData.ability = null;

  return cardData;
}
