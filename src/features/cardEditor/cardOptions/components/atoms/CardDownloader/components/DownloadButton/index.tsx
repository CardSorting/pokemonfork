import { useCardOptions } from '@cardEditor/cardOptions/hooks';
import { AnalyticsEvent, useAnalytics } from '@features/analytics';
import { Download as DownloadIcon } from '@mui/icons-material';
import { FC, useCallback, useState } from 'react';
import useIsMobile from '@hooks/useIsMobile';
import { generateCardImage } from '../../utils';
import LoadingButton from '../../atoms/LoadingButton';
import { DownloadButtonProps } from './types';

const DownloadButton: FC<DownloadButtonProps> = ({ cardId, ...props }) => {
  const { isMobile } = useIsMobile();
  const { trackCardCreatorEvent } = useAnalytics();
  const cardOptions = useCardOptions();

  const [isLoading, setLoading] = useState<boolean>(false);

  const downloadCanvas = useCallback(
    (canvas: HTMLCanvasElement) => {
      const pngUrl = canvas.toDataURL('image/png', 1);

      const link = document.createElement('a');
      link.href = pngUrl;
      link.download = `${cardOptions.name || 'PlayMoreTCG.com'}.png`;
      document.body.appendChild(link);
      link.dispatchEvent(
        new MouseEvent('click', {
          bubbles: true,
          cancelable: true,
          view: window,
        }),
      );

      document.body.removeChild(link);
    },
    [cardOptions.name],
  );

  const handleDownload = useCallback(async () => {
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
      
      downloadCanvas(canvas);
      trackCardCreatorEvent(AnalyticsEvent.CardDownload);
    } catch (error) {
      console.error('Download error:', error);
      setLoading(false);
      alert('Failed to generate card image for download');
    }
  }, [cardOptions, downloadCanvas, trackCardCreatorEvent]);

  return (
    <LoadingButton
      {...props}
      sx={
        isMobile
          ? { paddingLeft: [null, 15], paddingRight: [null, 8], minWidth: 150 }
          : null
      }
      variant={isMobile ? 'outlined' : 'contained'}
      color={isMobile ? 'secondary' : 'primary'}
      fullWidth={!isMobile}
      onClick={handleDownload}
      isLoading={isLoading}
      startIcon={<DownloadIcon />}
    >
      Download
    </LoadingButton>
  );
};

export default DownloadButton;
