import { useCardOptions } from '@cardEditor/cardOptions/hooks';
import { AnalyticsEvent, useAnalytics } from '@features/analytics';
import {
  CheckCircle as CheckCircleIcon,
  Save as SaveIcon,
} from '@mui/icons-material';
import { FC, useCallback, useState } from 'react';
import { Alert, Snackbar } from '@mui/material';
import useIsMobile from '@hooks/useIsMobile';
import { useSession } from 'next-auth/react';
import { useType } from '@cardEditor/cardOptions/type/hooks';
import { supertypes } from '@cardEditor/cardOptions/supertype';
import { subtypes } from '@cardEditor/cardOptions/subtype';
import { rarities } from '@cardEditor/cardOptions/rarity';
import findById from '@utils/findById';
import LoadingButton from '../../atoms/LoadingButton';
import { SaveToGalleryButtonProps } from './types';

const SaveToGalleryButton: FC<SaveToGalleryButtonProps> = ({
  cardId: _cardId,
  ...buttonProps
}) => {
  const { isMobile } = useIsMobile();
  const { trackCardCreatorEvent } = useAnalytics();
  const { data: session } = useSession();
  const user = session?.user;
  const cardOptions = useCardOptions();
  const { getTypeById } = useType();
  const [isLoading, setLoading] = useState<boolean>(false);
  const [snackOpen, setSnackOpen] = useState(false);
  const [snackMessage, setSnackMessage] = useState('');
  const [snackSeverity, setSnackSeverity] = useState<'success' | 'error'>(
    'success',
  );

  const uploadImageToBackblaze = useCallback(
    async (
      imageData: string,
      imageType: 'background' | 'layer',
    ): Promise<string | null> => {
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
    [cardOptions.name],
  );

  const validateCardData = useCallback(() => {
    const errors: string[] = [];

    // Validate required fields
    if (!cardOptions.name?.trim()) {
      errors.push('Card name is required');
    }

    // Validate background image is present
    if (!cardOptions.backgroundImg?.src) {
      errors.push('Background image is required');
    }

    if (cardOptions.supertypeId === 1) {
      // Pokemon cards need HP
      if (
        !cardOptions.hitpoints ||
        String(cardOptions.hitpoints).trim() === '' ||
        Number(cardOptions.hitpoints) === 0
      ) {
        errors.push('Hit points are required for Pokemon cards');
      }
    }

    // Check if at least one move is properly filled
    const hasValidMove1 =
      cardOptions.move1?.name?.trim() && cardOptions.move1?.description?.trim();
    const hasValidMove2 =
      cardOptions.hasMove2 &&
      cardOptions.move2?.name?.trim() &&
      cardOptions.move2?.description?.trim();
    const hasValidAbility =
      cardOptions.hasAbility &&
      cardOptions.ability?.name?.trim() &&
      cardOptions.ability?.description?.trim();

    if (!hasValidMove1 && !hasValidMove2 && !hasValidAbility) {
      errors.push(
        'At least one move or ability must be completed (name and description required)',
      );
    }

    return errors;
  }, [cardOptions]);

  const saveToGallery = useCallback(async () => {
    if (!user) {
      throw new Error('You must be logged in to save cards to your gallery');
    }

    // Validate card data before saving
    const validationErrors = validateCardData();
    if (validationErrors.length > 0) {
      throw new Error(validationErrors.join('. '));
    }

    // Upload images to Backblaze if they exist
    let backgroundImageUrl: string | null = null;
    let layerImageUrl: string | null = null;

    try {
      // Upload background image if it exists
      if (cardOptions.backgroundImg?.src) {
        backgroundImageUrl = await uploadImageToBackblaze(
          cardOptions.backgroundImg.src,
          'background',
        );
      }

      // Upload layer image if it exists (imgLayer2 is the only layer now)
      if (cardOptions.imgLayer2?.src) {
        layerImageUrl = await uploadImageToBackblaze(
          cardOptions.imgLayer2.src,
          'layer',
        );
      }
    } catch (uploadError) {
      console.error('Image upload failed:', uploadError);
      throw new Error(
        'Failed to upload images to cloud storage. Please try again.',
      );
    }

    // Prepare card data for saving
    const type = getTypeById(cardOptions.typeId);
    const supertype = findById(supertypes, cardOptions.supertypeId);
    const subtype = cardOptions.subtypeId
      ? findById(subtypes, cardOptions.subtypeId)
      : null;
    const rarity = cardOptions.rarityId
      ? findById(rarities, cardOptions.rarityId)
      : null;

    // Build imageData structure that gallery expects
    const imageDataGenerated: string[] = [];
    if (backgroundImageUrl) imageDataGenerated.push(backgroundImageUrl);
    if (layerImageUrl) imageDataGenerated.push(layerImageUrl);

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
      weakness: cardOptions.weaknessTypeId
        ? {
            typeId: cardOptions.weaknessTypeId,
            amount: cardOptions.weaknessAmount,
          }
        : null,
      resistance: cardOptions.resistanceTypeId
        ? {
            typeId: cardOptions.resistanceTypeId,
            amount: cardOptions.resistanceAmount,
          }
        : null,
      retreatCost: cardOptions.retreatCost || null,
      // Store image data in format gallery expects for animation
      imageData:
        imageDataGenerated.length > 0
          ? {
              generated: imageDataGenerated,
            }
          : null,
      // Store the card editor state with Backblaze URLs instead of base64 data
      cardEditorState: {
        ...cardOptions,
        backgroundImg: backgroundImageUrl
          ? {
              ...cardOptions.backgroundImg,
              src: backgroundImageUrl,
            }
          : cardOptions.backgroundImg,
        imgLayer2: layerImageUrl
          ? {
              ...cardOptions.imgLayer2,
              src: layerImageUrl,
            }
          : cardOptions.imgLayer2,
      },
      // Store image URLs separately for easier access
      backgroundImageUrl,
      layerImageUrl,
      isPublic: true, // Default to public
      userId: user.id,
      source: 'custom', // Mark cards created from creator as custom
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
  }, [
    cardOptions,
    user,
    getTypeById,
    uploadImageToBackblaze,
    validateCardData,
  ]);

  const handleSaveToGallery = useCallback(async () => {
    if (!user) {
      setSnackMessage('Please log in to save cards to your gallery');
      setSnackSeverity('error');
      setSnackOpen(true);
      return;
    }

    setLoading(true);
    try {
      await saveToGallery();
      trackCardCreatorEvent(AnalyticsEvent.CardSaveToGallery);

      setSnackMessage(`${cardOptions.name || 'Card'} saved to your gallery!`);
      setSnackSeverity('success');
      setSnackOpen(true);
    } catch (error) {
      console.error('Save to gallery error:', error);
      setSnackMessage(
        error instanceof Error
          ? error.message
          : 'Failed to save card to gallery',
      );
      setSnackSeverity('error');
      setSnackOpen(true);
    } finally {
      setLoading(false);
    }
  }, [saveToGallery, trackCardCreatorEvent, user, cardOptions.name]);

  const handleSnackClose = useCallback(
    (event?: React.SyntheticEvent | Event, reason?: string) => {
      if (reason === 'clickaway') {
        return;
      }
      setSnackOpen(false);
    },
    [],
  );

  // Check if card has validation errors
  const validationErrors = validateCardData();
  const hasValidationErrors = validationErrors.length > 0;

  return (
    <>
      <LoadingButton
        {...buttonProps}
        sx={
          isMobile
            ? {
                paddingLeft: [null, 15],
                paddingRight: [null, 8],
                minWidth: 150,
              }
            : null
        }
        variant={isMobile ? 'outlined' : 'contained'}
        color={isMobile ? 'primary' : 'secondary'}
        fullWidth={!isMobile}
        onClick={handleSaveToGallery}
        isLoading={isLoading}
        startIcon={<SaveIcon />}
        disabled={!user || hasValidationErrors}
        title={hasValidationErrors ? validationErrors.join('; ') : ''}
      >
        {!user
          ? 'Login to Save'
          : hasValidationErrors
          ? 'Complete Required Fields'
          : 'Save to Gallery'}
      </LoadingButton>

      <Snackbar
        open={snackOpen}
        autoHideDuration={4000}
        onClose={handleSnackClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={handleSnackClose}
          severity={snackSeverity}
          sx={{ width: '100%' }}
          iconMapping={{
            success: <CheckCircleIcon fontSize="inherit" />,
          }}
        >
          {snackMessage}
        </Alert>
      </Snackbar>
    </>
  );
};

export default SaveToGalleryButton;
