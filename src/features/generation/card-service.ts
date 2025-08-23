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

function generateCompleteCardPrompt(pokemonName: string): string {
  // Input validation
  if (!pokemonName || typeof pokemonName !== 'string') {
    throw new Error('Pokemon name must be a non-empty string');
  }
  
  const safePokemonName = pokemonName.trim();
  if (safePokemonName.length === 0) {
    throw new Error('Pokemon name cannot be empty');
  }
  
  if (safePokemonName.length > 50) {
    throw new Error('Pokemon name is too long (max 50 characters)');
  }
  
  // Sanitize the name to prevent injection
  const sanitizedName = safePokemonName.replace(/["'`\\]/g, '');
  
  return `
Generate a complete Pokemon TCG card for "${sanitizedName}". Use your knowledge of this Pokemon to create authentic data.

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

Replace ALL VALUES with data appropriate for ${sanitizedName}:
- hitpoints: Based on ${pokemonName}'s size/strength
- typeId: ${pokemonName}'s primary type (1=Grass, 2=Fire, 3=Water, 4=Lightning, 5=Psychic, 6=Fighting, 7=Dark, 8=Metal, 9=Dragon, 10=Fairy, 11=Colorless)
- weaknessTypeId: Type strong against ${pokemonName}
- resistanceTypeId: Type weak against ${pokemonName} (or null)
- retreatCost: Based on ${pokemonName}'s mobility
- cardNumber: Random 3-digit number
- totalInSet: Random number 150-200
- dexStats: ${sanitizedName}'s actual height/weight
- dexEntry: Unique description of ${sanitizedName}
- move1/move2: Attacks ${sanitizedName} would actually use

Generate unique, accurate data for ${sanitizedName}!
`;
}

export async function generateSimpleCardData(
  pokemonName: string,
): Promise<GeneratedCardData> {
  try {
    console.log(`[generateSimpleCardData] Starting generation for: ${pokemonName}`);
    
    // Comprehensive input validation
    if (!pokemonName || typeof pokemonName !== 'string') {
      throw new Error('Pokemon name must be a non-empty string');
    }
    
    const safePokemonName = pokemonName.trim();
    if (!safePokemonName) {
      throw new Error('Pokemon name cannot be empty after trimming');
    }
    
    if (safePokemonName.length > 50) {
      throw new Error(`Pokemon name is too long: ${safePokemonName.length} characters (max 50)`);
    }
    
    // Validate characters (allow letters, spaces, hyphens, apostrophes)
    if (!/^[a-zA-Z0-9\s\-']+$/.test(safePokemonName)) {
      throw new Error('Pokemon name contains invalid characters');
    }

    if (!process.env.GOOGLE_AI_API_KEY || !process.env.GOOGLE_AI_API_KEY.trim()) {
      throw new Error('Google AI API key not configured or empty');
    }

    let ai: GoogleGenAI;
    try {
      ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_AI_API_KEY });
    } catch (error) {
      throw new Error(`Failed to initialize Google AI client: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
    
    let prompt: string;
    try {
      prompt = generateCompleteCardPrompt(safePokemonName);
    } catch (error) {
      throw new Error(`Failed to generate prompt: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
    
    let response: any;
    try {
      console.log(`[generateSimpleCardData] Calling Google AI for: ${safePokemonName}`);
      response = await Promise.race([
        ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt,
        } as { model: string; contents: string }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Google AI API timeout')), 60000))
      ]);
    } catch (error) {
      throw new Error(`Google AI API call failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    let responseText: string;
    try {
      const textResponse = (response as { text?: string }).text;
      if (!textResponse || typeof textResponse !== 'string') {
        throw new Error('Invalid or empty response from Gemini AI');
      }
      responseText = textResponse.trim();
      if (!responseText) {
        throw new Error('Empty response text from Gemini AI');
      }
    } catch (error) {
      throw new Error(`Failed to extract response text: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    let cleanText: string;
    try {
      const jsonStart = responseText.indexOf('{');
      const jsonEnd = responseText.lastIndexOf('}') + 1;
      
      if (jsonStart === -1 || jsonEnd === 0 || jsonStart >= jsonEnd) {
        throw new Error(`No valid JSON structure found in AI response. Response: ${responseText.substring(0, 200)}...`);
      }
      
      cleanText = responseText.substring(jsonStart, jsonEnd);
      
      if (!cleanText || cleanText.length < 10) {
        throw new Error('Extracted JSON is too short or empty');
      }
    } catch (error) {
      throw new Error(`Failed to extract JSON from response: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    let cardData: GeneratedCardData;
    try {
      cardData = JSON.parse(cleanText) as GeneratedCardData;
    } catch (error) {
      throw new Error(`Failed to parse JSON response: ${error instanceof Error ? error.message : 'Unknown error'}. JSON: ${cleanText.substring(0, 200)}...`);
    }

    // Comprehensive data validation
    try {
      if (!cardData || typeof cardData !== 'object') {
        throw new Error('Parsed data is not a valid object');
      }
      
      // Validate required string fields
      if (!cardData.name || typeof cardData.name !== 'string' || !cardData.name.trim()) {
        throw new Error('Missing or invalid name field');
      }
      
      // Validate required numeric fields
      if (typeof cardData.hitpoints !== 'number' || cardData.hitpoints <= 0 || cardData.hitpoints > 1000) {
        throw new Error(`Invalid hitpoints: ${cardData.hitpoints} (must be 1-1000)`);
      }
      
      if (typeof cardData.supertypeId !== 'number' || cardData.supertypeId < 1 || cardData.supertypeId > 10) {
        throw new Error(`Invalid supertypeId: ${cardData.supertypeId}`);
      }
      
      if (typeof cardData.typeId !== 'number' || cardData.typeId < 1 || cardData.typeId > 11) {
        throw new Error(`Invalid typeId: ${cardData.typeId} (must be 1-11)`);
      }
      
      // Validate moves structure
      if (cardData.move1) {
        if (!cardData.move1.name || typeof cardData.move1.name !== 'string') {
          throw new Error('Invalid move1 name');
        }
        if (!cardData.move1.description || typeof cardData.move1.description !== 'string') {
          throw new Error('Invalid move1 description');
        }
        if (!Array.isArray(cardData.move1.energyCost) || cardData.move1.energyCost.length === 0) {
          throw new Error('Invalid move1 energyCost');
        }
      }
      
      console.log(`[generateSimpleCardData] Data validation passed for: ${safePokemonName}`);
    } catch (error) {
      throw new Error(`Data validation failed: ${error instanceof Error ? error.message : 'Unknown validation error'}`);
    }

    // Check if AI returned template/example data instead of generating new content
    const templateChecks = [
      cardData.dexEntry === 'When several of these gather, their electricity can build and cause lightning storms.',
      cardData.dexEntry === 'This creature n is known for its incredible strength and determination in battle.',
      cardData.dexEntry === 'This Pokemon is known for its incredible strength and determination in battle.',
      cardData.dexStats === `Height: 1'04" Weight: 13.2 lbs`,
      cardData.dexStats === `Height: 3'07" Weight: 64.0 lbs`,
      cardData.cardNumber === '001',
      cardData.cardNumber === '042',
      cardData.totalInSet === '150',
      cardData.totalInSet === '180',
      // Check for generic move names
      cardData.move1?.name === 'Vine Whip',
      cardData.move2?.name === 'Solar Beam',
    ];

    if (templateChecks.some(Boolean)) {
      console.warn(`[generateSimpleCardData] AI returned template data for ${safePokemonName}, this indicates the AI didn't generate unique content`);
      // Don't throw an error, but log it for monitoring
      // throw new Error(`AI returned template data instead of generating unique content for ${safePokemonName}`);
    }

    // Check if AI tried to generate abilities despite restrictions
    if (cardData.hasAbility === true || cardData.ability !== null) {
      console.warn(
        `[generateSimpleCardData] AI attempted to generate abilities for ${safePokemonName}, removing them`,
      );
    }

    // Enforce booster requirements and sanitize data
    try {
      cardData.supertypeId = 1;
      cardData.rarityId = 8; // Character Rare
      
      // Enforce no abilities - always disable abilities
      cardData.hasAbility = false;
      cardData.ability = null;
      
      // Sanitize string fields
      cardData.name = cardData.name.trim();
      if (cardData.dexEntry) {
        cardData.dexEntry = cardData.dexEntry.trim();
      }
      if (cardData.dexStats) {
        cardData.dexStats = cardData.dexStats.trim();
      }
      
      // Ensure numeric fields are within reasonable bounds
      cardData.hitpoints = Math.max(30, Math.min(1000, Math.floor(cardData.hitpoints)));
      
      if (cardData.retreatCost !== null && typeof cardData.retreatCost === 'number') {
        cardData.retreatCost = Math.max(0, Math.min(5, Math.floor(cardData.retreatCost)));
      }
      
      console.log(`[generateSimpleCardData] Successfully generated card data for: ${safePokemonName}`);
      return cardData;
      
    } catch (error) {
      throw new Error(`Failed to sanitize card data: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
    
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    console.error(`[generateSimpleCardData] Critical error for ${pokemonName}:`, errorMessage);
    
    // Don't retry automatically, but provide a more specific error
    throw new Error(`Card generation failed for ${pokemonName}: ${errorMessage}`);
  }
}
