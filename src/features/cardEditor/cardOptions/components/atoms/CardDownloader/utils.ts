import { useCardOptions } from '@cardEditor/cardOptions/hooks';

// New function to generate card image from card data
export const generateCardImage = async (cardData: any): Promise<HTMLCanvasElement | undefined> => {
  try {
    const response = await fetch('/api/cards/generate-image', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(cardData),
    });

    if (!response.ok) {
      throw new Error('Failed to generate card image');
    }

    const result = await response.json();
    
    if (!result.success || !result.data) {
      throw new Error('Invalid response from image generation API');
    }

    // Create a canvas element and load the generated image
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    if (!ctx) {
      throw new Error('Failed to get canvas context');
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    
    return new Promise((resolve, reject) => {
      img.onload = () => {
        canvas.width = result.data.width;
        canvas.height = result.data.height;
        ctx.drawImage(img, 0, 0);
        resolve(canvas);
      };
      
      img.onerror = () => {
        reject(new Error('Failed to load generated image'));
      };
      
      img.src = result.data.dataUrl;
    });
  } catch (error) {
    console.error('Error generating card image:', error);
    return undefined;
  }
};

// Function to get card data from card options context
export const getCardDataFromContext = (): any => {
  // This function will be called from within a React component that has access to the card options context
  // For now, we'll return a placeholder - the actual implementation will need to be done
  // in the components that use this function
  return {
    name: 'Card Name',
    hitpoints: '100',
    type: 'Normal',
    description: '',
    backgroundImage: '',
  };
};

// Legacy function for backward compatibility - now uses the new approach
export const makeCanvas = async (
  cardId: string,
  options?: { overrideBackgroundSrc?: string },
): Promise<HTMLCanvasElement | undefined> => {
  console.log('makeCanvas called with cardId:', cardId);

  // For now, we'll use a simplified approach that creates a basic card image
  // In a real implementation, you would pass the card data from the React context
  const cardData = {
    name: 'Card Name',
    hitpoints: '100',
    type: 'Normal',
    description: 'Card description',
    backgroundImage: options?.overrideBackgroundSrc || '',
  };

  return generateCardImage(cardData);
};
