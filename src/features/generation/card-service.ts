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
    energyCost: Array<{ amount: number; typeId: number }>
  } | null;
  hasMove2?: boolean;
  move2?: GeneratedCardData['move1'] | null;
};

function generateCompleteCardPrompt(pokemonName: string) {
  return `
You are a Pokemon Trading Card Game expert. Create a COMPLETE Pokemon card for "${pokemonName}".

Use your knowledge of this specific Pokemon to generate authentic stats, attacks, and details that match ITS canonical abilities and characteristics.

CRITICAL: Do NOT copy the example values below. Generate NEW, UNIQUE data specifically for "${pokemonName}".

Return this exact JSON structure (IMPORTANT: Return ONLY the JSON, no other text):

{
  "name": "${pokemonName}",
  "subname": null,
  "hitpoints": [GENERATE APPROPRIATE HP FOR ${pokemonName}],
  "supertypeId": 1,
  "typeId": [GENERATE CORRECT TYPE ID FOR ${pokemonName}],
  "subtypeId": [GENERATE CORRECT SUBTYPE FOR ${pokemonName}],
  "variationId": null,
  "rarityId": null,
  "weaknessTypeId": [GENERATE LOGICAL WEAKNESS FOR ${pokemonName}],
  "resistanceTypeId": [GENERATE LOGICAL RESISTANCE FOR ${pokemonName} OR null],
  "retreatCost": [GENERATE APPROPRIATE RETREAT COST FOR ${pokemonName}],
  "illustrator": "PlayMore TCG",
  "cardNumber": "[GENERATE RANDOM 3-DIGIT NUMBER]",
  "totalInSet": "[GENERATE NUMBER BETWEEN 150-200]",
  "dexStats": "[GENERATE REALISTIC HEIGHT/WEIGHT FOR ${pokemonName}]",
  "dexEntry": "[GENERATE UNIQUE POKEDEX ENTRY FOR ${pokemonName}]",
  "description": null,
  "hasAbility": [true/false BASED ON ${pokemonName}],
  "ability": [GENERATE UNIQUE ABILITY FOR ${pokemonName} OR null],
  "move1": {
    "name": "[GENERATE THEMATIC MOVE NAME FOR ${pokemonName}]",
    "description": "[GENERATE MOVE DESCRIPTION FOR ${pokemonName}]",
    "damageAmount": [GENERATE APPROPRIATE DAMAGE],
    "damageModifier": null,
    "energyCost": [GENERATE APPROPRIATE ENERGY COST FOR ${pokemonName}]
  },
  "hasMove2": [true/false],
  "move2": [GENERATE SECOND MOVE FOR ${pokemonName} OR null]
}

REFERENCE IDs:
Types: 1=Grass, 2=Fire, 3=Water, 4=Lightning, 5=Psychic, 6=Fighting, 7=Dark, 8=Metal, 9=Dragon, 10=Fairy, 11=Colorless
Subtypes: 1=Basic, 2=Stage1, 3=Stage2, 4=V, 5=VMAX, 6=VSTAR

GENERATION RULES:
1. Use canonical Pokemon data specifically for "${pokemonName}" (type, evolution stage, size, abilities)
2. Create 1-2 thematic attacks based on "${pokemonName}"'s known moves
3. Set appropriate HP for "${pokemonName}" (Basic: 60-120, Stage1: 80-140, Stage2: 100-180)
4. Choose logical weakness/resistance based on "${pokemonName}"'s type matchups
5. Set retreat cost based on "${pokemonName}"'s size/weight (small=0-1, medium=1-2, large=2-4)
6. Generate authentic Pokedex entry and stats specifically for "${pokemonName}"
7. Make energy costs balanced (total 1-4 energy per attack)
8. Include interesting attack effects that match "${pokemonName}"'s personality
9. Use "damageModifier": "×" for multiplication, "+" for addition, null for none
10. Set hasMove2 to false if "${pokemonName}" should only have 1 attack
11. Set hasAbility to true and include ability if "${pokemonName}" has a signature ability
12. Make card number sequential and set size appropriate (usually 150-200 cards per set)

REMEMBER: Generate UNIQUE data specifically for "${pokemonName}" - do not copy example values!
`;
}

export async function generateSimpleCardData(pokemonName: string): Promise<GeneratedCardData> {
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
  } as any);

  const responseText: string | undefined = (response as any).text;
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

  // Enforce booster requirements
  cardData.supertypeId = 1;
  cardData.rarityId = 8; // Character Rare

  return cardData;
}


