'use client';

import { FC, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { Box, Container, Paper } from '@mui/material';
import { SEO } from '@layout';
import { getPackBySlug } from '../../../src/features/booster/packs';
import { useBoosterOpening } from '../hooks/useBoosterOpening';
import { useBoosterHistory } from '../hooks/useBoosterHistory';
import { useCardDataTransformer } from '../hooks/useCardDataTransformer';
import { CardData } from '@components/CardDisplayWrapper/types';
import { useState, useEffect, useRef } from 'react';
import { CardDisplayWrapper } from '@components/CardDisplayWrapper/CardDisplayWrapper';
import { cardImgWidth, cardImgHeight } from '@cardEditor/cardStyles';
import { 
  Box as MuiBox, 
  Typography, 
  Button, 
  Stack, 
  Chip, 
  LinearProgress, 
  Fade, 
  Zoom,
  Alert,
  IconButton,
  Tooltip,
  Divider
} from '@mui/material';
import { 
  PlayArrow as PlayIcon,
  Refresh as RefreshIcon,
  Collections as CollectionIcon,
  Home as HomeIcon,
  Keyboard as KeyboardIcon
} from '@mui/icons-material';
import Link from 'next/link';
import Routes from '@routes';
import BoosterPackVisual from './BoosterPackVisual';
import BoosterPackHeader from './BoosterPackHeader';
import BoosterOpeningAnimation from './BoosterOpeningAnimation';

const BoosterPackPage: FC = () => {
  const params = useParams();
  const pack = useMemo(() => getPackBySlug((params as any)?.slug as string | undefined), [params]);
  const boosterState = useBoosterOpening(pack.slug);
  const { history, addToHistory } = useBoosterHistory();
  const { createCardDataFromGenerated } = useCardDataTransformer();
  
  const [currentCardData, setCurrentCardData] = useState<CardData | null>(null);
  const [showCard, setShowCard] = useState(false);
  const appliedCountRef = useRef<number>(0);

  const { 
    error, 
    lastCard, 
    openSingle, 
    isBusy, 
    drop, 
    drawing, 
    loadingPhase,
    dynamicMessage,
    queuePosition,
    estimatedWaitTime
  } = boosterState;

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
      setShowCard(false);
    }
  }, [drawing]);

  // Update current card data and show card
  useEffect(() => {
    if (lastCard && lastCard.card && !drawing) {
      const cardData = createCardDataFromGenerated(lastCard.card, lastCard.imageUrl, lastCard.createdCardId);
      setCurrentCardData(cardData);
      setShowCard(true);
    }
  }, [lastCard, createCardDataFromGenerated, drawing]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isBusy && !drawing) {
        e.preventDefault();
        handleOpenPack();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isBusy, drawing]);

  const handleOpenPack = () => {
    openSingle(pack.slug);
  };

  const canOpenPack = !isBusy && !drawing && drop?.status === 'active';

  return (
    <>
      <SEO 
        title={`${pack.name} — Booster Pack`} 
        description={`Open a ${pack.name} booster pack and generate unique Pokémon cards with AI`} 
      />
      
      <Container maxWidth="lg" sx={{ py: 4 }}>
        {/* Header with pack info and status */}
        <BoosterPackHeader pack={pack} boosterState={boosterState} />
        
        {/* Main content area */}
        <Paper 
          elevation={3} 
          sx={{ 
            mt: 3, 
            p: 4, 
            borderRadius: 3,
            background: 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)',
            minHeight: 600
          }}
        >
          {/* Error display */}
          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          {/* Loading/Generating state */}
          {drawing && (
            <BoosterOpeningAnimation 
              loadingPhase={loadingPhase}
              message={dynamicMessage}
              queuePosition={queuePosition}
              estimatedWaitTime={estimatedWaitTime}
            />
          )}

          {/* Main pack opening interface */}
          {!drawing && (
            <MuiBox sx={{ textAlign: 'center' }}>
              {/* Welcome state - no cards opened yet */}
              {history.length === 0 && (
                <Fade in={true}>
                  <Stack spacing={4} alignItems="center">
                    <Typography variant="h4" sx={{ fontWeight: 700, color: 'primary.main' }}>
                      Ready to Open Your {pack.name} Pack? 🎴
                    </Typography>
                    
                    <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 600 }}>
                      Click the pack below to generate a unique Pokémon card with AI. 
                      Each card has pack-like rarity distribution and is completely unique!
                    </Typography>

                    {/* Cost indicator */}
                    {drop?.creditCost && (
                      <Chip
                        label={`Cost: ${drop.creditCost} credits`}
                        color="primary"
                        variant="outlined"
                        sx={{ fontWeight: 600 }}
                      />
                    )}

                    {/* Interactive pack */}
                    <MuiBox sx={{ mt: 2 }}>
                      <BoosterPackVisual
                        pack={pack}
                        isInteractive={true}
                        isDisabled={!canOpenPack}
                        onClick={handleOpenPack}
                        size="large"
                      />
                    </MuiBox>

                    {/* Action button */}
                    <Button
                      variant="contained"
                      size="large"
                      onClick={handleOpenPack}
                      disabled={!canOpenPack}
                      startIcon={<PlayIcon />}
                      sx={{
                        px: 4,
                        py: 1.5,
                        fontSize: '1.1rem',
                        fontWeight: 600,
                        borderRadius: 3,
                        boxShadow: '0 8px 25px rgba(25, 118, 210, 0.3)',
                        '&:hover': {
                          boxShadow: '0 12px 35px rgba(25, 118, 210, 0.4)',
                          transform: 'translateY(-2px)',
                        },
                        '&:disabled': {
                          opacity: 0.6,
                        },
                      }}
                    >
                      {isBusy ? 'Generating...' : 'Open Pack'}
                    </Button>

                    {/* Keyboard hint */}
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <KeyboardIcon sx={{ fontSize: 16 }} />
                      Press Space to open pack
                    </Typography>
                  </Stack>
                </Fade>
              )}

              {/* Card display state - after opening */}
              {showCard && currentCardData && (
                <Zoom in={showCard} timeout={800}>
                  <Stack spacing={4} alignItems="center">
                    <Typography variant="h5" sx={{ fontWeight: 600, color: 'primary.main' }}>
                      Your New Card! ✨
                    </Typography>

                    {/* Card display */}
                    <MuiBox
                      sx={{
                        width: { xs: 280, sm: 350, md: 400 },
                        maxWidth: '100%',
                        aspectRatio: `${cardImgWidth}/${cardImgHeight}`,
                        borderRadius: 3,
                        overflow: 'hidden',
                        boxShadow: '0 20px 40px rgba(0,0,0,0.15)',
                        border: '4px solid white',
                      }}
                    >
                      <CardDisplayWrapper
                        card={currentCardData}
                        showFrame={true}
                        width={{ xs: 280, sm: 350, md: 400 }}
                        aspectRatio={`${cardImgWidth}/${cardImgHeight}`}
                      />
                    </MuiBox>

                    {/* Card info */}
                    <Stack spacing={2} alignItems="center">
                      <Chip
                        label={`${lastCard?.rarity?.toUpperCase() || 'COMMON'} CARD`}
                        color={lastCard?.rarity === 'rare' ? 'warning' : 'default'}
                        variant="filled"
                        sx={{ fontWeight: 600 }}
                      />
                      
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {lastCard?.pokemonName || 'Unknown Pokémon'}
                      </Typography>
                    </Stack>

                    {/* Action buttons */}
                    <Stack direction="row" spacing={2} sx={{ mt: 2 }}>
                      <Button
                        variant="contained"
                        onClick={handleOpenPack}
                        disabled={!canOpenPack}
                        startIcon={<PlayIcon />}
                        sx={{ px: 3, py: 1.5, fontWeight: 600 }}
                      >
                        Open Another
                      </Button>
                      
                      <Button
                        variant="outlined"
                        component={Link}
                        href={Routes.Gallery}
                        startIcon={<CollectionIcon />}
                        sx={{ px: 3, py: 1.5, fontWeight: 600 }}
                      >
                        View Collection
                      </Button>
                    </Stack>
                  </Stack>
                </Zoom>
              )}
            </MuiBox>
          )}
        </Paper>

        {/* Navigation footer */}
        <Stack 
          direction="row" 
          spacing={2} 
          justifyContent="center" 
          sx={{ mt: 4 }}
        >
          <Button
            component={Link}
            href="/booster/packs"
            variant="text"
            startIcon={<HomeIcon />}
          >
            All Packs
          </Button>
          
          <Button
            component={Link}
            href={Routes.Gallery}
            variant="text"
            startIcon={<CollectionIcon />}
          >
            My Collection
          </Button>
          
          <Tooltip title="Refresh pack status">
            <IconButton onClick={() => boosterState.refreshDrop()}>
              <RefreshIcon />
            </IconButton>
          </Tooltip>
        </Stack>
      </Container>
    </>
  );
};

export default BoosterPackPage;
