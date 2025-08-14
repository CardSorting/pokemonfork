import { GoogleGenAI } from '@google/genai';
import { backblazeStorage } from '../../utils/storage/backblaze';

export async function generateImagePrompt(pokemonName: string, typeId: number, rarity: 'common' | 'uncommon' | 'rare'): Promise<string> {
  // Reuse existing prompt generator in src/features/prompts if desired by importing, but keep here to avoid HTTP.
  const typeNames: Record<number, string> = {
    1: 'Grass', 2: 'Fire', 3: 'Water', 4: 'Lightning', 5: 'Psychic', 6: 'Fighting', 7: 'Dark', 8: 'Metal', 9: 'Dragon', 10: 'Fairy', 11: 'Colorless',
  };
  const typeName = typeNames[typeId] || 'Colorless';
  return `High-quality illustration of ${pokemonName}, ${rarity} rarity styling, ${typeName}-type theme, trading card art, centered composition, soft background, detailed lighting, no text, no borders.`;
}

export async function generateAndStoreImages(prompt: string, numberOfImages = 1, model?: string, enforceStorage = true): Promise<{ images: string[]; thumbs: string[]; stored: boolean; model: string; }> {
  if (!prompt?.trim()) {
    throw new Error('Prompt is required');
  }

  if (!process.env.GOOGLE_AI_API_KEY) {
    throw new Error('Google AI API key not configured');
  }

  const imageCountRaw = typeof numberOfImages === 'number' ? numberOfImages : 1;
  const imageCount = Math.max(1, Math.min(4, Math.floor(imageCountRaw)));

  const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_AI_API_KEY });
  const modelName = model || 'imagen-4.0-generate-preview-06-06';
  const response = await (ai.models as any).generateImages({
    model: modelName,
    prompt: prompt.trim(),
    config: { numberOfImages: imageCount },
  });

  const imagesDataUrl: string[] = [];
  for (const generated of (response as any).generatedImages ?? []) {
    const imageBytes: string | undefined = generated?.image?.imageBytes;
    if (typeof imageBytes === 'string' && imageBytes.length > 0) {
      imagesDataUrl.push(`data:image/png;base64,${imageBytes}`);
    }
  }

  if (imagesDataUrl.length === 0) {
    throw new Error('No images were generated');
  }

  if (backblazeStorage.isConfigured()) {
    const uploadedUrls: string[] = [];
    const uploadedThumbUrls: string[] = [];
    for (let index = 0; index < imagesDataUrl.length; index += 1) {
      const dataUrl = imagesDataUrl[index];
      try {
        const result = await (backblazeStorage as any).uploadImageVariantsFromDataUrl(dataUrl, {
          keyPrefix: 'generated',
          webpQuality: 82,
          thumbWidth: 480,
        });
        uploadedUrls.push(result.url || '');
        uploadedThumbUrls.push(result.thumbUrl || '');
      } catch (e) {
        // continue best-effort
      }
    }
    return { images: uploadedUrls.filter(Boolean), thumbs: uploadedThumbUrls.filter(Boolean), stored: true, model: modelName };
  }

  if (enforceStorage) {
    throw new Error('Object storage is not configured');
  }

  return { images: imagesDataUrl, thumbs: [], stored: false, model: modelName };
}

// New function to generate card image from card data
export async function generateCardImageFromData(cardData: any): Promise<{ dataUrl: string; width: number; height: number }> {
  // This function will be implemented to render the card using the card data
  // For now, we'll create a placeholder implementation
  // The actual implementation will need to be done on the server side using a canvas library
  
  // Create a canvas element
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  
  if (!ctx) {
    throw new Error('Failed to get canvas context');
  }
  
  // Set canvas dimensions (standard card dimensions)
  const width = 421; // cardImgWidth
  const height = 614; // cardImgHeight
  canvas.width = width;
  canvas.height = height;
  
  // Fill with white background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  
  // Add card border with rounded corners effect
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, width - 4, height - 4);
  
  // Add inner border
  ctx.strokeStyle = '#333333';
  ctx.lineWidth = 1;
  ctx.strokeRect(8, 8, width - 16, height - 16);
  
  // Add card name with better styling
  ctx.fillStyle = '#000000';
  ctx.font = 'bold 28px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(cardData.name || 'Card Name', width / 2, 50);
  
  // Add HP if available
  if (cardData.hitpoints) {
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'right';
    ctx.fillText(`HP: ${cardData.hitpoints}`, width - 25, 35);
  }
  
  // Add type if available
  if (cardData.type) {
    ctx.font = '16px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`Type: ${cardData.type}`, 25, 80);
  }
  
  // Add illustrator if available
  if (cardData.illustrator) {
    ctx.font = '12px Arial';
    ctx.textAlign = 'right';
    ctx.fillText(`Illus. ${cardData.illustrator}`, width - 25, height - 20);
  }
  
  // Add card number if available
  if (cardData.cardNumber && cardData.totalInSet) {
    ctx.font = '12px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`${cardData.cardNumber}/${cardData.totalInSet}`, 25, height - 20);
  }
  
  // Define max width for text wrapping
  const maxWidth = width - 50;
  
  // Add description if available
  if (cardData.description) {
    ctx.font = '14px Arial';
    ctx.textAlign = 'left';
    const words = cardData.description.split(' ');
    let line = '';
    let y = 120;
    for (let i = 0; i < words.length; i++) {
      const testLine = line + words[i] + ' ';
      const metrics = ctx.measureText(testLine);
      if (metrics.width > maxWidth && i > 0) {
        ctx.fillText(line, 25, y);
        line = words[i] + ' ';
        y += 25;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, 25, y);
  }
  
  // Add moves if available
  if (cardData.move1) {
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(cardData.move1.name || 'Move 1', 25, 200);
    
    ctx.font = '12px Arial';
    if (cardData.move1.description) {
      const words = cardData.move1.description.split(' ');
      let line = '';
      let y = 225;
      for (let i = 0; i < words.length; i++) {
        const testLine = line + words[i] + ' ';
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && i > 0) {
          ctx.fillText(line, 25, y);
          line = words[i] + ' ';
          y += 20;
        } else {
          line = testLine;
        }
      }
      ctx.fillText(line, 25, y);
    }
  }
  
  if (cardData.move2) {
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(cardData.move2.name || 'Move 2', 25, 300);
    
    ctx.font = '12px Arial';
    if (cardData.move2.description) {
      const words = cardData.move2.description.split(' ');
      let line = '';
      let y = 325;
      for (let i = 0; i < words.length; i++) {
        const testLine = line + words[i] + ' ';
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && i > 0) {
          ctx.fillText(line, 25, y);
          line = words[i] + ' ';
          y += 20;
        } else {
          line = testLine;
        }
      }
      ctx.fillText(line, 25, y);
    }
  }
  
  // Add ability if available
  if (cardData.ability && cardData.ability.name) {
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`Ability: ${cardData.ability.name}`, 25, 400);
    
    ctx.font = '12px Arial';
    if (cardData.ability.description) {
      const words = cardData.ability.description.split(' ');
      let line = '';
      let y = 425;
      for (let i = 0; i < words.length; i++) {
        const testLine = line + words[i] + ' ';
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && i > 0) {
          ctx.fillText(line, 25, y);
          line = words[i] + ' ';
          y += 20;
        } else {
          line = testLine;
        }
      }
      ctx.fillText(line, 25, y);
    }
  }
  
  // Add weakness/resistance/retreat if available
  let y = height - 80;
  if (cardData.weaknessTypeId && cardData.weaknessAmount) {
    ctx.font = '12px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`Weakness: ${cardData.weaknessTypeId} ${cardData.weaknessAmount}`, 25, y);
    y += 20;
  }
  
  if (cardData.resistanceTypeId && cardData.resistanceAmount) {
    ctx.font = '12px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`Resistance: ${cardData.resistanceTypeId} ${cardData.resistanceAmount}`, 25, y);
    y += 20;
  }
  
  if (cardData.retreatCost) {
    ctx.font = '12px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`Retreat Cost: ${cardData.retreatCost}`, 25, y);
  }
  
  // Convert canvas to data URL
  const dataUrl = canvas.toDataURL('image/png', 1);
  
  return {
    dataUrl,
    width,
    height
  };
}


