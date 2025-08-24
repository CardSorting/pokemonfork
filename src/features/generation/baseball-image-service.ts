import { generateAndStoreImages } from './image-service';
import { generateAndEditImage } from './image-edit-service';
import { 
  generateBaseballPlayerPrompt, 
  generateBaseballCardEditPrompt 
} from '../prompts/baseball-prompts';
import { assignBaseballPosition } from './baseball-position-service';

export async function generateBaseballCard(
  playerName: string,
  _position: string, // Ignore input position, we'll assign intelligently
  rarity: 'common' | 'uncommon' | 'rare',
): Promise<{ images: string[]; thumbs: string[]; stored: boolean }> {
  
  // Intelligently assign position based on player name and rarity
  const assignedPosition = assignBaseballPosition(playerName, rarity, {
    useSeeded: true, // Consistent position assignment
    rarityInfluence: true // Rare players more likely to get star positions
  });
  
  console.log(
    `[generateBaseballCard] Starting generation for ${playerName}, ${assignedPosition}, ${rarity}`,
  );

  // Step 1: Generate baseball player image using dedicated prompt service
  const playerPrompt = generateBaseballPlayerPrompt(
    playerName,
    assignedPosition,
    rarity,
    { useSeeded: true } // Use seeded generation for consistency
  );

  console.log(
    `[generateBaseballCard] Generating player image with prompt: ${playerPrompt.prompt.substring(
      0,
      100,
    )}...`,
  );

  const playerImageResult = await generateAndStoreImages(
    playerPrompt.prompt,
    playerPrompt.negativePrompt,
    1,
    'qwen/qwen-image',
    true,
  );

  if (!playerImageResult.images || playerImageResult.images.length === 0) {
    throw new Error('Failed to generate player image');
  }

  const playerImageUrl = playerImageResult.images[0];
  console.log(`[generateBaseballCard] Player image generated successfully`);

  // Step 2: Edit the player image onto a card template using dedicated prompt service
  const cardEditPrompt = generateBaseballCardEditPrompt(
    playerName,
    assignedPosition,
    rarity,
    { 
      useSeeded: true, // Use seeded generation for consistency
      cardStyle: 'modern' // Default to modern card style
    }
  );

  console.log(
    `[generateBaseballCard] Editing into card format with prompt: ${cardEditPrompt.substring(
      0,
      100,
    )}...`,
  );

  const cardResult = await generateAndEditImage(
    playerImageUrl,
    cardEditPrompt,
    90, // Higher quality for final card
  );

  console.log(
    `[generateBaseballCard] Baseball card completed for ${playerName}`,
  );

  return cardResult;
}
