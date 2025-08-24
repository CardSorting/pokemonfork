'use client';

import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { Box, Button, Card as MuiCard, CardContent, Stack, Tooltip, Typography, Fade, Zoom } from '@mui/material';
import Link from 'next/link';
import Routes from '@routes';
import { CardDisplayWrapper } from '@components/CardDisplayWrapper/CardDisplayWrapper';
import { CardData } from '@components/CardDisplayWrapper/types';
import { cardImgWidth, cardImgHeight } from '@cardEditor/cardStyles';
import { BoosterPack } from '../../../src/features/booster/packs';
import { UseBoosterOpeningResult } from '../hooks/useBoosterOpening';
import BoosterOpening from './BoosterOpening';
import AdvancedBoosterPack from './AdvancedBoosterPack';
import CardPresentationStage from './CardPresentationStage';
import { BoosterPackError } from './BoosterPackError';
import { BoosterPackControls } from './BoosterPackControls';
import { useBoosterHistory } from '../hooks/useBoosterHistory';
import { useCardDataTransformer } from '../hooks/useCardDataTransformer';

type BoosterSlot = 'common' | 'uncommon' | 'rare';

interface BoosterPackContentProps {
  pack: BoosterPack;
  boosterState: UseBoosterOpeningResult;
}

const BoosterPackContent: FC<BoosterPackContentProps> = ({ pack, boosterState }) => {
  const { data: session } = useSession();
  const user = session?.user;
  const { error, lastCard, openSingle, isBusy, drop, drawing, loadingPhase } = boosterState;
  
  const { history, addToHistory } = useBoosterHistory();
  const { createCardDataFromGenerated } = useCardDataTransformer();
  const [currentCardData, setCurrentCardData] = useState<CardData | null>(null);
  const appliedCountRef = useRef<number>(0);

  // Handle new card generation
  useEffect(() => {
    if (lastCard && appliedCountRef.current === 0) {
      appliedCountRef.current = 1;
      
      addToHistory({
        index: history.length,
        rarity: lastCard.rarity,
        pokemonName: lastCard.pokemonName,
        imageUrl: lastCard.imageUrl,
        card: lastCard.card,
        createdCardId: lastCard.createdCardId,
        ts: Date.now(),
      });

      // Update card in database if it was created
      if (lastCard.createdCardId && lastCard.card) {
        setTimeout(async () => {
          try {
            const cardData = createCardDataFromGenerated(lastCard.card, lastCard.imageUrl, lastCard.createdCardId, lastCard.cardEditorState);
            await fetch(`/api/cards/${lastCard.createdCardId}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                cardEditorState: cardData.cardEditorState,
              }),
            });
          } catch (e) {
            console.error('Failed to update card state:', e);
          }
        }, 1500);
      }
    }
  }, [lastCard, history.length, addToHistory, createCardDataFromGenerated]);

  // Reset applied count when drawing starts
  useEffect(() => {
    if (drawing) {
      appliedCountRef.current = 0;
    }
  }, [drawing]);

  // Update current card data
  useEffect(() => {
    if (lastCard && lastCard.card) {
      const cardData = createCardDataFromGenerated(lastCard.card, lastCard.imageUrl, lastCard.createdCardId);
      setCurrentCardData(cardData);
    }
  }, [lastCard, createCardDataFromGenerated]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isBusy) {
        e.preventDefault();
        openSingle();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openSingle, isBusy]);

  const showCanvas = useMemo(() => history.length > 0, [history]);
  const lastRarity = useMemo(() => (history.length > 0 ? history[0].rarity : null), [history]);

  return (
    <MuiCard sx={{ height: '100%' }}>
      <CardContent>
        <BoosterPackControls
          pack={pack}
          user={user}
          drop={drop}
          isBusy={isBusy}
          openSingle={openSingle}
        />

        <BoosterPackError error={error} />

        {/* Enhanced Loading State */}
        {drawing && <BoosterOpening state={boosterState} />}

        <Box sx={{ position: 'relative', px: { xs: 2, md: 6 } }}>
          <Box id="temp" sx={{ overflow: 'hidden', height: 0 }} />
          
          {/* Welcome State with Advanced Pack */}
          {!drawing && history.length === 0 && (
            <Fade in={true}>
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Typography variant="h6" sx={{ mb: 2, color: 'primary.main', fontWeight: 600 }}>
                  Ready to Open Your First Pack? 🎴
                </Typography>
                <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
                  Click the pack or "Open Card" to draw a single card with pack-like rarity distribution over time.
                </Typography>
                
                {/* Advanced Interactive Pack */}
                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
                  <AdvancedBoosterPack
                    pack={pack}
                    isShaking={false}
                    isCharging={loadingPhase === 'queued'}
                    isOpening={false}
                    onClick={() => openSingle(pack.slug)}
                    disabled={!user?.id || drop?.status === 'inactive' || (typeof drop?.credits === 'number' && drop?.credits <= 0)}
                  />
                </Box>
              </Box>
            </Fade>
          )}

          {/* Enhanced Card Display with Presentation Stage */}
          {showCanvas && !drawing && currentCardData ? (
            <Zoom in={showCanvas && !drawing} timeout={600}>
              <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                <CardPresentationStage
                  card={currentCardData}
                  pack={pack}
                  rarity={lastRarity || 'common'}
                  isNewCard={true}
                  aspectRatio={`${cardImgWidth}/${cardImgHeight}`}
                  key={`${lastCard?.createdCardId || 'no-card'}-${lastCard?.pokemonName || 'no-name'}`}
                />
              </Box>
            </Zoom>
          ) : null}
        </Box>
      </CardContent>
    </MuiCard>
  );
};

export default BoosterPackContent;
