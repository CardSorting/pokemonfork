'use client';

import { Box } from '@mui/material';
import { CardOptionsProvider } from '@cardEditor/cardOptions';
import { CardStylesProvider } from '@cardEditor/cardStyles/Context';
import CardDisplay from '@cardEditor/cardStyles/components/CardDisplay';
import { CardDisplayWrapperProps } from './types';
import { generateCardState } from './utils';

/**
 * Reusable card display wrapper that handles card state generation and providers
 * Can be used across multiple pages for consistent card rendering
 */
export const CardDisplayWrapper = ({
  card,
  showFrame = true,
  disableParallax = true,
  width = 200,
  height,
  aspectRatio = '747/1038',
  fallbackContent,
  className,
  onLoad,
  children
}: CardDisplayWrapperProps) => {
  const cardState = generateCardState(card);

  const cardBox = (
    <Box
      className={className}
      sx={{
        width: typeof width === 'object' ? width : width,
        maxWidth: typeof width === 'object' ? '100%' : width,
        aspectRatio: height ? 'auto' : aspectRatio,
        height,
        position: 'relative',
      }}
    >
      {cardState ? (
        <CardOptionsProvider 
          key={`${card.id}-${cardState.rarityId}-${cardState.typeId}`} 
          initialState={cardState}
        >
          <CardStylesProvider>
            <CardDisplay 
              showFrame={showFrame} 
              disableParallax={disableParallax} 
            />
          </CardStylesProvider>
        </CardOptionsProvider>
      ) : (
        fallbackContent || (
          <Box
            sx={{
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#f0f0f0',
              borderRadius: 2,
              color: '#666',
              fontSize: '0.875rem'
            }}
          >
            Card Preview Unavailable
          </Box>
        )
      )}
    </Box>
  );

  // If children provided, render them alongside the card
  if (children) {
    return (
      <>
        {cardBox}
        {children}
      </>
    );
  }

  return cardBox;
};
