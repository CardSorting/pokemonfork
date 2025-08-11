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
  const modelName = model || 'imagen-4.0-ultra-generate-preview-06-06';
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


