import { useCardOptions } from '@cardEditor/cardOptions/hooks';
import { AnalyticsEvent, useAnalytics } from '@features/analytics';
import { Share as ShareIcon } from '@mui/icons-material';
import { FC, useCallback, useState } from 'react';
import useIsMobile from '@hooks/useIsMobile';
import { generateCardImage } from '../../utils';
import LoadingButton from '../../atoms/LoadingButton';
import { ShareButtonProps } from './types';

const ShareButton: FC<ShareButtonProps> = ({ cardId, ...props }) => {
  const { isMobile } = useIsMobile();
  const { trackCardCreatorEvent } = useAnalytics();
  const cardOptions = useCardOptions();
  const [isLoading, setLoading] = useState<boolean>(false);

  const handleShare = useCallback(async () => {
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
      setLoading(false);
      
      if (!canvas) {
        throw new Error('Failed to generate card image');
      }

      canvas.toBlob(blob => {
        if (!blob) return;
        const file = new File([blob], `${cardOptions.name || 'PlayMoreTCG.com'}.png`, {
          type: 'image/png',
        });

        const shareData: ShareData = {
          title: 'PlayMoreTCG.com',
          files: [file],
          text: `Check out this custom ${
            cardOptions.name ? `'${cardOptions.name}'` : 'Pokémon'
          } card that I made!`,
          url: 'https://playmoretcg.com',
        };
        if (!navigator.share) return;
        if (!!navigator.canShare && !navigator.canShare(shareData)) return;
        navigator.share(shareData).catch(e => {
          console.error(e, shareData);
        });
        trackCardCreatorEvent(AnalyticsEvent.CardShare, {
          sharePlatform: 'native',
        });
      });
    } catch (error) {
      console.error('Share error:', error);
      setLoading(false);
      alert('Failed to generate card image for sharing');
    }
  }, [cardOptions, trackCardCreatorEvent]);

  if (
    !isMobile ||
    typeof navigator === 'undefined' ||
    (typeof navigator !== 'undefined' && !navigator.share)
  )
    return null;

  return (
    <LoadingButton
      {...props}
      fullWidth
      variant="contained"
      onClick={handleShare}
      isLoading={isLoading}
      startIcon={<ShareIcon />}
    >
      Share
    </LoadingButton>
  );
};

export default ShareButton;
