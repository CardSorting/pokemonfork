import { useCardOptions } from '@cardEditor/cardOptions/hooks';
import { AnalyticsEvent, useAnalytics } from '@features/analytics';
import { Save as SaveIcon } from '@mui/icons-material';
import { FC, useCallback, useState } from 'react';
import useIsMobile from '@hooks/useIsMobile';
import { useUser } from '@stackframe/stack';
import { generateCardImage } from '../../utils';
import LoadingButton from '../../atoms/LoadingButton';
import { SaveToGalleryButtonProps } from './types';

const SaveToGalleryButton: FC<SaveToGalleryButtonProps> = ({ cardId, ...props }) => {
  const { isMobile } = useIsMobile();
  const { trackCardCreatorEvent } = useAnalytics();
  const cardOptions = useCardOptions();
  const user = useUser();
  const [isLoading, setLoading] = useState<boolean>(false);

  const saveToGallery = useCallback(
    async (canvas: HTMLCanvasElement) => {
      const imageDataUrl = canvas.toDataURL('image/png', 1);

      const cardData = {
        name: cardOptions.name || 'Untitled Card',
        description: cardOptions.description || null,
        type: cardOptions.typeId ? `Type ${cardOptions.typeId}` : 'Normal',
        subtype: cardOptions.subtypeId ? `Subtype ${cardOptions.subtypeId}` : null,
        supertype: cardOptions.supertypeId ? `Supertype ${cardOptions.supertypeId}` : 'Pokémon',
        rarity: cardOptions.rarityId ? `Rarity ${cardOptions.rarityId}` : null,
        hitpoints: cardOptions.hitpoints || null,
        cardNumber: cardOptions.cardNumber || null,
        totalInSet: parseInt(cardOptions.totalInSet || '0', 10) || null,
        illustrator: cardOptions.illustrator || null,
        dexEntry: cardOptions.dexEntry || null,
        dexStats: cardOptions.dexStats || null,
        moves: {
          move1: cardOptions.move1 || null,
          move2: cardOptions.hasMove2 ? cardOptions.move2 : null,
        },
        ability: cardOptions.hasAbility ? cardOptions.ability : null,
        weakness: cardOptions.weaknessTypeId ? {
          typeId: cardOptions.weaknessTypeId,
          amount: cardOptions.weaknessAmount
        } : null,
        resistance: cardOptions.resistanceTypeId ? {
          typeId: cardOptions.resistanceTypeId,
          amount: cardOptions.resistanceAmount
        } : null,
        retreatCost: cardOptions.retreatCost || null,
        imageData: {
          dataUrl: imageDataUrl,
          width: canvas.width,
          height: canvas.height,
        },
        isPublic: false, // Default to private
        userId: user.id,
      };

      const response = await fetch('/api/cards', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(cardData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to save card to gallery');
      }

      return await response.json();
    },
    [cardOptions, user]
  );

  const handleSaveToGallery = useCallback(async () => {
    if (!user) {
      alert('Please log in to save cards to your gallery');
      return;
    }

    setLoading(true);
    try {
      // Create card data object from the card options context
      const cardData = {
        name: cardOptions.name || 'Card Name',
        hitpoints: cardOptions.hitpoints || '100',
        type: cardOptions.typeId ? `Type ${cardOptions.typeId}` : 'Normal',
        description: cardOptions.description || '',
        backgroundImage: cardOptions.backgroundImg?.src || '',
        // Add more card properties as needed
        supertype: cardOptions.supertypeId,
        subtype: cardOptions.subtypeId,
        rarity: cardOptions.rarityId,
        illustrator: cardOptions.illustrator || '',
        cardNumber: cardOptions.cardNumber || '',
        totalInSet: cardOptions.totalInSet || '',
        dexStats: cardOptions.dexStats || '',
        dexEntry: cardOptions.dexEntry || '',
        ability: cardOptions.ability || null,
        move1: cardOptions.move1 || null,
        move2: cardOptions.move2 || null,
        weaknessTypeId: cardOptions.weaknessTypeId,
        weaknessAmount: cardOptions.weaknessAmount,
        resistanceTypeId: cardOptions.resistanceTypeId,
        resistanceAmount: cardOptions.resistanceAmount,
        retreatCost: cardOptions.retreatCost,
        prevolveName: cardOptions.prevolveName || '',
        prevolveImgSrc: cardOptions.prevolveImgSrc || '',
      };

      const canvas = await generateCardImage(cardData);
      
      if (!canvas) {
        throw new Error('Failed to generate card image');
      }
      
      await saveToGallery(canvas);
      trackCardCreatorEvent(AnalyticsEvent.CardSaveToGallery);
      
      alert('Card saved to your gallery!');
    } catch (error) {
      console.error('Save to gallery error:', error);
      alert(error instanceof Error ? error.message : 'Failed to save card to gallery');
    } finally {
      setLoading(false);
    }
  }, [cardOptions, saveToGallery, trackCardCreatorEvent, user]);

  return (
    <LoadingButton
      {...props}
      sx={
        isMobile
          ? { paddingLeft: [null, 15], paddingRight: [null, 8], minWidth: 150 }
          : null
      }
      variant={isMobile ? 'outlined' : 'contained'}
      color={isMobile ? 'primary' : 'secondary'}
      fullWidth={!isMobile}
      onClick={handleSaveToGallery}
      isLoading={isLoading}
      startIcon={<SaveIcon />}
      disabled={!user}
    >
      {!user ? 'Login to Save' : 'Save to Gallery'}
    </LoadingButton>
  );
};

export default SaveToGalleryButton;