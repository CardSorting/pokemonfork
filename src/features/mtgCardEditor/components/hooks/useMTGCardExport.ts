import { useCallback } from 'react';
import { MTGCard } from '../../types';

export function useMTGCardExport() {
  const exportAsJSON = useCallback((card: MTGCard) => {
    const dataStr = JSON.stringify(card, null, 2);
    const dataUri =
      'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);

    const exportFileDefaultName = `${card.name || 'mtg-card'}.json`;

    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  }, []);

  const exportAsText = useCallback((card: MTGCard) => {
    const lines: string[] = [];

    lines.push(`Name: ${card.name || 'Untitled Card'}`);
    if (card.manaCost) lines.push(`Mana Cost: ${card.manaCost}`);
    if (card.convertedManaCost !== undefined)
      lines.push(`CMC: ${card.convertedManaCost}`);
    lines.push(`Type: ${card.type || 'No type'}`);

    if (card.power && card.toughness) {
      lines.push(`Power/Toughness: ${card.power}/${card.toughness}`);
    }
    if (card.loyalty) {
      lines.push(`Starting Loyalty: ${card.loyalty}`);
    }

    if (card.text) {
      lines.push('');
      lines.push('Rules Text:');
      lines.push(card.text);
    }

    if (card.flavorText) {
      lines.push('');
      lines.push('Flavor Text:');
      lines.push(`"${card.flavorText}"`);
    }

    lines.push('');
    lines.push(`Rarity: ${card.rarity}`);
    if (card.set) lines.push(`Set: ${card.set}`);
    if (card.artist) lines.push(`Artist: ${card.artist}`);

    const textContent = lines.join('\n');
    const dataUri =
      'data:text/plain;charset=utf-8,' + encodeURIComponent(textContent);

    const exportFileDefaultName = `${card.name || 'mtg-card'}.txt`;

    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  }, []);

  const copyToClipboard = useCallback(
    async (card: MTGCard, format: 'json' | 'text' = 'text') => {
      try {
        let content: string;

        if (format === 'json') {
          content = JSON.stringify(card, null, 2);
        } else {
          const lines: string[] = [];
          lines.push(card.name || 'Untitled Card');
          if (card.manaCost) lines.push(card.manaCost);
          lines.push(card.type || 'No type');
          if (card.text) lines.push(card.text);
          if (card.power && card.toughness)
            lines.push(`${card.power}/${card.toughness}`);
          if (card.loyalty) lines.push(card.loyalty);
          content = lines.join('\n');
        }

        await navigator.clipboard.writeText(content);
        return true;
      } catch (error) {
        console.error('Failed to copy to clipboard:', error);
        return false;
      }
    },
    [],
  );

  const exportAsImage = useCallback(
    async (card: MTGCard, elementId: string) => {
      try {
        // This would require html2canvas or similar library
        // For now, we'll just show a placeholder implementation
        console.log('Image export would be implemented here', {
          card,
          elementId,
        });

        // In a real implementation:
        // const element = document.getElementById(elementId);
        // if (!element) throw new Error('Element not found');
        // const canvas = await html2canvas(element);
        // const dataURL = canvas.toDataURL('image/png');
        // const link = document.createElement('a');
        // link.download = `${card.name || 'mtg-card'}.png`;
        // link.href = dataURL;
        // link.click();

        return true;
      } catch (error) {
        console.error('Failed to export as image:', error);
        return false;
      }
    },
    [],
  );

  const saveToDatabase = useCallback(
    async (card: MTGCard, renderedImageUrl?: string) => {
      try {
        // Frontend validation before submission
        if (!card.name || card.name.trim().length < 2) {
          throw new Error('Card name must be at least 2 characters long');
        }

        if (!card.type || card.type.trim().length < 3) {
          throw new Error(
            'Card type is required and must be at least 3 characters',
          );
        }

        // Validate creature-specific fields
        if (card.type.toLowerCase().includes('creature')) {
          if (!card.power && card.power !== '0') {
            throw new Error('Creatures must have power');
          }
          if (!card.toughness && card.toughness !== '0') {
            throw new Error('Creatures must have toughness');
          }
        }

        // Validate planeswalker-specific fields
        if (card.type.toLowerCase().includes('planeswalker')) {
          if (!card.loyalty) {
            throw new Error('Planeswalkers must have starting loyalty');
          }
        }

        const response = await fetch('/api/mtg-cards', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            cardData: card,
            renderedImageUrl: renderedImageUrl || card.imageUrl,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to save card');
        }

        const result = await response.json();
        return { success: true, data: result };
      } catch (error) {
        console.error('Failed to save card:', error);
        return {
          success: false,
          error:
            error instanceof Error ? error.message : 'Unknown error occurred',
        };
      }
    },
    [],
  );

  return {
    exportAsJSON,
    exportAsText,
    copyToClipboard,
    exportAsImage,
    saveToDatabase,
  };
}
