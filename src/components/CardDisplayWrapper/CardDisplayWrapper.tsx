'use client';

import { Box } from '@mui/material';
import { CardOptionsProvider } from '@cardEditor/cardOptions';
import { CardStylesProvider } from '@cardEditor/cardStyles/Context';
import { AnimationProvider } from '@cardEditor/cardStyles/contexts/AnimationContext';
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
  width = 'responsive',
  height,
  aspectRatio = '747/1038',
  fallbackContent,
  className,
  onLoad,
  children
}: CardDisplayWrapperProps) => {
  const cardState = generateCardState(card);
  
  const animationData = {
    animationUrl: card.animationUrl,
    animationKey: card.animationKey,
    animationPrompt: card.animationPrompt,
    animatedAt: card.animatedAt,
  };

  const getSxStyles = () => {
    const baseStyles = {
      aspectRatio: height ? 'auto' : aspectRatio,
      height,
      position: 'relative',
      // Ensure card doesn't overflow container on any screen size
      minWidth: 0,
      flexShrink: 1,
      // Prevent horizontal overflow
      overflow: 'hidden',
    } as const;

    // Handle different width configurations
    if (width === 'responsive' || width === 'fluid') {
      // Fully responsive - takes up available container space
      return {
        ...baseStyles,
        width: '100%',
        maxWidth: '100%',
      };
    }
    
    if (width === 'constrained') {
      // Responsive but with max widths to maintain readability
      return {
        ...baseStyles,
        width: '100%',
        maxWidth: {
          xs: 180,
          sm: 220,
          md: 260,
          lg: 300,
        },
      };
    }

    if (typeof width === 'object') {
      // Custom responsive object
      return {
        ...baseStyles,
        width: {
          xs: width.xs || 150,
          sm: width.sm || 180,
          md: width.md || 200,
          lg: width.lg || 220,
          xl: width.xl || 240,
        },
        maxWidth: '100%',
      };
    }
    
    // Fixed width (legacy support)
    return {
      ...baseStyles,
      width: width,
      maxWidth: '100%',
    };
  };

  const cardBox = (
    <Box
      className={className}
      sx={getSxStyles()}
    >
      {cardState ? (
        <CardOptionsProvider 
          key={`${card.id}-${cardState.rarityId}-${cardState.typeId}`} 
          initialState={cardState}
        >
          <CardStylesProvider>
            <AnimationProvider animationData={animationData}>
              <CardDisplay 
                showFrame={showFrame} 
                disableParallax={disableParallax} 
              />
            </AnimationProvider>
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
