import { useCardOptions } from '@cardEditor/cardOptions/hooks';
import { AnalyticsEvent, useAnalytics } from '@features/analytics';
import { Save as SaveIcon } from '@mui/icons-material';
import { FC, useCallback, useState } from 'react';
import useIsMobile from '@hooks/useIsMobile';
import { useSession } from 'next-auth/react';
import { useType } from '@cardEditor/cardOptions/type/hooks';
import { types } from '@cardEditor/cardOptions/type';
import { supertypes } from '@cardEditor/cardOptions/supertype';
import { subtypes } from '@cardEditor/cardOptions/subtype';
import { rarities } from '@cardEditor/cardOptions/rarity';
import findById from '@utils/findById';
import LoadingButton from '../../atoms/LoadingButton';
import { SaveToGalleryButtonProps } from './types';

const SaveToGalleryButton: FC<SaveToGalleryButtonProps> = ({ cardId, ...props }) => {
  const { isMobile } = useIsMobile();
  const { trackCardCreatorEvent } = useAnalytics();
  const { data: session } = useSession();
  const user = session?.user;
  const cardOptions = useCardOptions();
  const { getTypeById } = useType();
  const [isLoading, setLoading] = useState<boolean>(false);

  const uploadImageToBackblaze = useCallback(
    async (imageData: string, imageType: 'background' | 'layer'): Promise<string | null> => {
      if (!imageData) return null;

      const formData = new FormData();
      formData.append('imageData', imageData);
      formData.append('cardName', cardOptions.name || 'untitled');
      formData.append('imageType', imageType);

      const response = await fetch('/api/upload/image', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Failed to upload ${imageType} image`);
      }

      const result = await response.json();
      return result.imageUrl;
    },
    [cardOptions.name]
  );

  const saveToGallery = useCallback(
    async () => {
      if (!user) {
        throw new Error('You must be logged in to save cards to your gallery');
      }

      // Upload images to Backblaze if they exist
      let backgroundImageUrl: string | null = null;
      let layerImageUrl: string | null = null;

      try {
        // Upload background image if it exists
        if (cardOptions.backgroundImg?.src) {
          backgroundImageUrl = await uploadImageToBackblaze(cardOptions.backgroundImg.src, 'background');
        }

        // Upload layer image if it exists (imgLayer2 is the only layer now)
        if (cardOptions.imgLayer2?.src) {
          layerImageUrl = await uploadImageToBackblaze(cardOptions.imgLayer2.src, 'layer');
        }
      } catch (uploadError) {
        console.error('Image upload failed:', uploadError);
        throw new Error('Failed to upload images to cloud storage. Please try again.');
      }

      // Prepare card data for saving
      const type = getTypeById(cardOptions.typeId);
      const supertype = findById(supertypes, cardOptions.supertypeId);
      const subtype = cardOptions.subtypeId ? findById(subtypes, cardOptions.subtypeId) : null;
      const rarity = cardOptions.rarityId ? findById(rarities, cardOptions.rarityId) : null;

      const cardData = {
        name: cardOptions.name || 'Untitled Card',
        description: cardOptions.description || null,
        type: type?.displayName || 'Normal',
        subtype: subtype?.displayName || null,
        supertype: supertype?.displayName || 'Pokémon',
        rarity: rarity?.displayName || null,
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
        // Store the card editor state with Backblaze URLs instead of base64 data
        cardEditorState: {
          ...cardOptions,
          backgroundImg: backgroundImageUrl ? {
            ...cardOptions.backgroundImg,
            src: backgroundImageUrl
          } : cardOptions.backgroundImg,
          imgLayer2: layerImageUrl ? {
            ...cardOptions.imgLayer2,
            src: layerImageUrl
          } : cardOptions.imgLayer2,
        },
        // Store image URLs separately for easier access
        backgroundImageUrl,
        layerImageUrl,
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
    [cardOptions, user, getTypeById, uploadImageToBackblaze]
  );

  const handleSaveToGallery = useCallback(async () => {
    if (!user) {
      alert('Please log in to save cards to your gallery');
      return;
    }

    setLoading(true);
    try {
      await saveToGallery();
      trackCardCreatorEvent(AnalyticsEvent.CardSaveToGallery);
      
      alert('Card saved to your gallery!');
    } catch (error) {
      console.error('Save to gallery error:', error);
      alert(error instanceof Error ? error.message : 'Failed to save card to gallery');
    } finally {
      setLoading(false);
    }
  }, [saveToGallery, trackCardCreatorEvent, user]);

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