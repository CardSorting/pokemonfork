'use client';

import React from 'react';
import { Box } from '@mui/material';
import { CardDisplayWrapperProps } from './types';
import CardDisplay from '@cardEditor/cardStyles/components/CardDisplay';
import { CardOptionsProvider } from '@cardEditor/cardOptions';
import { CardStylesProvider } from '@cardEditor/cardStyles/Context';
import { generateCardState, getResponsiveCardWidths, createResponsiveWidth } from './utils';

/**
 * Reusable card display wrapper that handles card state generation and providers for regular Pokemon cards
 */
export const CardDisplayWrapper = ({
  card,
  showFrame = true,
  disableParallax = false,
  width = 'responsive',
  height,
  aspectRatio = '4/3',
  className,
  children,
  fallbackContent,
}: CardDisplayWrapperProps) => {
  // Generate card state from the card data
  const cardState = React.useMemo(() => generateCardState(card), [card]);

  // Calculate responsive width
  const responsiveWidth = React.useMemo(() => {
    if (typeof width === 'number') return width;
    if (typeof width === 'object') return createResponsiveWidth(width);
    // Handle string width options
    if (typeof width === 'string') {
      const predefinedWidths = getResponsiveCardWidths as any;
      return predefinedWidths[width] || width;
    }
    return width;
  }, [width]);

  const getSxStyles = () => {
    const baseStyles = {
      aspectRatio: height ? 'auto' : aspectRatio,
      width: responsiveWidth,
      height: height || 'auto',
      position: 'relative',
      minWidth: 0,
      flexShrink: 1,
      overflow: 'hidden',
    } as const;

    if (typeof responsiveWidth === 'string' && responsiveWidth.includes('%')) {
      return {
        ...baseStyles,
        maxWidth: '100%',
      };
    }

    return baseStyles;
  };

  const cardBox = (
    <Box className={className} sx={getSxStyles()}>
      <CardOptionsProvider initialState={cardState}>
        <CardStylesProvider>
          <CardDisplay
            showFrame={showFrame}
            disableParallax={disableParallax}
            style={{
              width: '100%',
              height: '100%',
            }}
          />
        </CardStylesProvider>
      </CardOptionsProvider>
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

export default CardDisplayWrapper;