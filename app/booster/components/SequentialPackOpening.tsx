'use client';

import React from 'react';
import { Box, Button, Typography, Card, CardContent, Stack, LinearProgress, Fade, Chip } from '@mui/material';
import { CardDisplayWrapper } from '@components/CardDisplayWrapper/CardDisplayWrapper';
import { CardData } from '@components/CardDisplayWrapper/types';
import { usePackOpening } from '../hooks/usePackOpening';
import { getPackBySlug } from '../../../src/features/booster/packs';
import { cardImgWidth, cardImgHeight } from '@cardEditor/cardStyles';

interface SequentialPackOpeningProps {
  packSlug: string;
  onComplete?: () => void;
}

export default function SequentialPackOpening({ packSlug, onComplete }: SequentialPackOpeningProps) {
  const pack = getPackBySlug(packSlug);
  const {
    isOpening,
    isRevealing,
    error,
    openPack,
    revealNextCard,
    resetPack,
    getCurrentCard,
    hasMoreCards,
    isPackComplete,
    progress,
    currentCardIndex,
    totalCards,
    revealedCards,
  } = usePackOpening();

  const currentCard = getCurrentCard();

  const handleOpenPack = () => {
    openPack(packSlug);
  };

  const handleRevealNext = () => {
    revealNextCard();
  };

  const handleReset = () => {
    resetPack();
    onComplete?.();
  };

  // Convert internal card data to CardDisplayWrapper format
  const getCardDisplayData = (card: any): CardData => {
    return {
      id: card.id,
      name: card.name || '',
      type: card.type || 'Colorless',
      subtype: card.subtype || undefined,
      supertype: card.supertype || 'Pokémon',
      rarity: card.rarity || 'Common',
      hitpoints: card.hitpoints,
      illustrator: card.illustrator || undefined,
      description: card.description || undefined,
      dexStats: card.dexStats,
      dexEntry: card.dexEntry,
      ability: card.ability || undefined,
      // Handle moves properly - they might already be in the correct format
      moves: card.moves || undefined,
      cardEditorState: card.cardEditorState,
      // Include additional fields that might be needed
      imageData: card.imageData,
      weakness: card.weakness,
      resistance: card.resistance,
      retreatCost: card.retreatCost,
      cardNumber: card.cardNumber,
      totalInSet: card.totalInSet,
      isPublic: card.isPublic,
      createdAt: card.createdAt,
      // Animation fields
      animationUrl: card.animationUrl,
      animationKey: card.animationKey,
      animationPrompt: card.animationPrompt,
      animatedAt: card.animatedAt,
    };
  };

  if (error) {
    return (
      <Box sx={{ textAlign: 'center', py: 4 }}>
        <Typography color="error" variant="h6" sx={{ mb: 2 }}>
          {error}
        </Typography>
        <Button onClick={resetPack} variant="outlined">
          Try Again
        </Button>
      </Box>
    );
  }

  if (isOpening) {
    return (
      <Box sx={{ textAlign: 'center', py: 4 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>
          Opening {pack.name} Pack...
        </Typography>
        <LinearProgress sx={{ mb: 2 }} />
        <Typography variant="body2" color="text.secondary">
          Drawing 1 card from the pool
        </Typography>
      </Box>
    );
  }

  if (!isRevealing && !isPackComplete) {
    return (
      <Box sx={{ textAlign: 'center', py: 4 }}>
        <Typography variant="h6" sx={{ mb: 2, color: 'primary.main' }}>
          Ready to Open a {pack.name} Pack?
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
          This pack contains 1 card. Click to open and reveal it!
        </Typography>
        
        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3 }}>
          <Box
            sx={{
              width: 200,
              height: 280,
              borderRadius: 3,
              background: pack.gradient,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'transform 0.2s',
              '&:hover': {
                transform: 'scale(1.05)',
              },
              boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
            }}
            onClick={handleOpenPack}
          >
            <Typography variant="h2" sx={{ fontSize: 60 }}>
              {pack.emoji || '🎴'}
            </Typography>
          </Box>
        </Box>

        <Button
          variant="contained"
          size="large"
          onClick={handleOpenPack}
          sx={{
            minWidth: 200,
            py: 1.5,
            fontSize: '1.1rem',
            fontWeight: 700,
          }}
        >
          Open Pack
        </Button>
      </Box>
    );
  }

  if (isRevealing || isPackComplete) {
    return (
      <Box>
        {/* Progress indicator */}
        <Box sx={{ mb: 3 }}>
          <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 1 }}>
            <Typography variant="h6">
              {pack.name} Pack Opening
            </Typography>
            <Chip 
              label={`${currentCardIndex} / ${totalCards}`}
              color="primary"
              size="small"
            />
          </Stack>
          <LinearProgress 
            variant="determinate" 
            value={progress * 100} 
            sx={{ height: 8, borderRadius: 1 }}
          />
        </Box>

        {/* Current card display */}
        {currentCard && (
          <Fade in={!!currentCard} timeout={500}>
            <Box sx={{ display: 'flex', justifyContent: 'center', mb: 4 }}>
              <Box sx={{ position: 'relative' }}>
                <CardDisplayWrapper
                  key={`pack-card-${currentCard.id}-${currentCardIndex}`}
                  card={getCardDisplayData(currentCard)}
                  aspectRatio={`${cardImgWidth}/${cardImgHeight}`}
                  width={{ xs: 280, sm: 350, md: 450, lg: 500 }}
                />
                
                {/* Rarity indicator */}
                <Box sx={{ position: 'absolute', top: -12, right: -12 }}>
                  <Chip
                    label={currentCard.raritySlot || currentCard.rarity}
                    size="small"
                    color={
                      currentCard.raritySlot === 'rare' ? 'warning' :
                      currentCard.raritySlot === 'uncommon' ? 'info' : 'default'
                    }
                    sx={{ fontWeight: 600 }}
                  />
                </Box>
              </Box>
            </Box>
          </Fade>
        )}

        {/* Action buttons */}
        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2 }}>
          {hasMoreCards && totalCards > 1 ? (
            <Button
              variant="contained"
              size="large"
              onClick={handleRevealNext}
              sx={{
                minWidth: 160,
                py: 1.5,
                fontSize: '1.1rem',
                fontWeight: 700,
              }}
            >
              Next Card →
            </Button>
          ) : (
            <Stack direction="row" spacing={2}>
              <Button
                variant="outlined"
                size="large"
                onClick={handleReset}
                sx={{ minWidth: 120 }}
              >
                Open Another
              </Button>
              <Button
                variant="contained"
                size="large"
                onClick={onComplete}
                sx={{ minWidth: 120 }}
              >
                Done
              </Button>
            </Stack>
          )}
        </Box>

        {/* Pack summary at completion */}
        {isPackComplete && (
          <Fade in={isPackComplete} timeout={500}>
            <Box sx={{ mt: 4, p: 3, bgcolor: 'background.paper', borderRadius: 2, border: 1, borderColor: 'divider' }}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Pack Summary
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {revealedCards.map((card, index) => (
                  <Chip
                    key={card.id}
                    label={card.name}
                    size="small"
                    variant="outlined"
                    color={
                      card.raritySlot === 'rare' ? 'warning' :
                      card.raritySlot === 'uncommon' ? 'info' : 'default'
                    }
                  />
                ))}
              </Stack>
            </Box>
          </Fade>
        )}
      </Box>
    );
  }

  return null;
}