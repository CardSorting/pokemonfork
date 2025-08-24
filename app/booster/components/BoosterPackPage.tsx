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
  Divider,
  keyframes
} from '@mui/material';
import Link from 'next/link';
import Routes from '@routes';
import BoosterPackVisual from './BoosterPackVisual';
import BoosterPackHeader from './BoosterPackHeader';
import BoosterOpeningAnimation from './BoosterOpeningAnimation';

// Custom animations
const shimmerAnimation = keyframes`
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
`;

const glowPulse = keyframes`
  0%, 100% { 
    box-shadow: 0 0 20px rgba(25, 118, 210, 0.3);
    transform: scale(1);
  }
  50% { 
    box-shadow: 0 0 40px rgba(25, 118, 210, 0.6);
    transform: scale(1.02);
  }
`;

const floatUp = keyframes`
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-8px); }
`;

const sparkle = keyframes`
  0%, 100% { 
    opacity: 0;
    transform: scale(0.5) rotate(0deg);
  }
  50% { 
    opacity: 1;
    transform: scale(1.2) rotate(180deg);
  }
`;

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
            borderRadius: 4,
            background: 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)',
            minHeight: 600,
            position: 'relative',
            overflow: 'hidden',
            '&::before': {
              content: '""',
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '4px',
              background: `linear-gradient(90deg, ${pack.gradient})`,
              zIndex: 1,
            }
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
                    {/* Enhanced title with custom styling */}
                    <MuiBox sx={{ position: 'relative' }}>
                      <Typography 
                        variant="h3" 
                        sx={{ 
                          fontWeight: 800, 
                          background: `linear-gradient(135deg, ${pack.gradient})`,
                          backgroundClip: 'text',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                          mb: 1,
                          textShadow: '0 2px 4px rgba(0,0,0,0.1)',
                        }}
                      >
                        Ready to Open Your {pack.name} Pack?
                      </Typography>
                      
                      {/* Decorative sparkles */}
                      <MuiBox
                        sx={{
                          position: 'absolute',
                          top: -10,
                          right: -20,
                          fontSize: '2rem',
                          animation: `${sparkle} 3s ease-in-out infinite`,
                        }}
                      >
                        ✨
                      </MuiBox>
                      <MuiBox
                        sx={{
                          position: 'absolute',
                          bottom: -10,
                          left: -20,
                          fontSize: '1.5rem',
                          animation: `${sparkle} 3s ease-in-out infinite 1s`,
                        }}
                      >
                        ⭐
                      </MuiBox>
                    </MuiBox>
                    
                    <Typography 
                      variant="h6" 
                      color="text.secondary" 
                      sx={{ 
                        maxWidth: 600,
                        lineHeight: 1.6,
                        fontWeight: 400,
                      }}
                    >
                      Click the pack below to generate a unique Pokémon card with AI. 
                      Each card has pack-like rarity distribution and is completely unique!
                    </Typography>

                    {/* Enhanced cost indicator */}
                    {drop?.creditCost && (
                      <MuiBox
                        sx={{
                          background: 'linear-gradient(135deg, rgba(25, 118, 210, 0.1), rgba(25, 118, 210, 0.05))',
                          border: '2px solid rgba(25, 118, 210, 0.2)',
                          borderRadius: 3,
                          px: 3,
                          py: 1.5,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 1,
                          fontWeight: 600,
                          color: 'primary.main',
                          boxShadow: '0 4px 12px rgba(25, 118, 210, 0.15)',
                        }}
                      >
                        <MuiBox
                          sx={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            background: 'linear-gradient(135deg, #ffd700, #ffed4e)',
                            animation: `${glowPulse} 2s ease-in-out infinite`,
                          }}
                        />
                        Cost: {drop.creditCost} credits
                      </MuiBox>
                    )}

                    {/* Interactive pack with enhanced styling */}
                    <MuiBox sx={{ mt: 3, position: 'relative' }}>
                      {/* Background glow effect */}
                      <MuiBox
                        sx={{
                          position: 'absolute',
                          top: '50%',
                          left: '50%',
                          transform: 'translate(-50%, -50%)',
                          width: '120%',
                          height: '120%',
                          background: `radial-gradient(circle, ${pack.gradient.replace(')', ', 0.1)')}`,
                          filter: 'blur(40px)',
                          opacity: canOpenPack ? 0.6 : 0.3,
                          animation: canOpenPack ? `${glowPulse} 3s ease-in-out infinite` : 'none',
                          zIndex: 0,
                        }}
                      />
                      
                      <BoosterPackVisual
                        pack={pack}
                        isInteractive={true}
                        isDisabled={!canOpenPack}
                        onClick={handleOpenPack}
                        size="large"
                      />
                    </MuiBox>

                    {/* Enhanced action button */}
                    <MuiBox sx={{ position: 'relative' }}>
                      <Button
                        variant="contained"
                        size="large"
                        onClick={handleOpenPack}
                        disabled={!canOpenPack}
                        sx={{
                          px: 6,
                          py: 2,
                          fontSize: '1.2rem',
                          fontWeight: 700,
                          borderRadius: 4,
                          background: canOpenPack 
                            ? `linear-gradient(135deg, ${pack.gradient})`
                            : 'linear-gradient(135deg, #ccc, #999)',
                          boxShadow: canOpenPack 
                            ? '0 8px 25px rgba(25, 118, 210, 0.4), 0 4px 12px rgba(25, 118, 210, 0.2)'
                            : '0 4px 12px rgba(0,0,0,0.1)',
                          '&:hover': {
                            background: canOpenPack 
                              ? `linear-gradient(135deg, ${pack.gradient})`
                              : 'linear-gradient(135deg, #ccc, #999)',
                            boxShadow: canOpenPack 
                              ? '0 12px 35px rgba(25, 118, 210, 0.5), 0 6px 20px rgba(25, 118, 210, 0.3)'
                              : '0 4px 12px rgba(0,0,0,0.1)',
                            transform: canOpenPack ? 'translateY(-2px)' : 'none',
                          },
                          '&:disabled': {
                            opacity: 0.6,
                            transform: 'none',
                          },
                          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                          position: 'relative',
                          overflow: 'hidden',
                          '&::before': {
                            content: '""',
                            position: 'absolute',
                            top: 0,
                            left: '-100%',
                            width: '100%',
                            height: '100%',
                            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)',
                            transition: 'left 0.5s',
                          },
                          '&:hover::before': {
                            left: '100%',
                          },
                        }}
                      >
                        <MuiBox
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1,
                            position: 'relative',
                            zIndex: 1,
                          }}
                        >
                          <MuiBox
                            sx={{
                              width: 20,
                              height: 20,
                              borderRadius: '50%',
                              background: 'rgba(255,255,255,0.9)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.8rem',
                              animation: isBusy ? `${floatUp} 1s ease-in-out infinite` : 'none',
                            }}
                          >
                            {isBusy ? '⚡' : '🎴'}
                          </MuiBox>
                          {isBusy ? 'Generating...' : 'Open Pack'}
                        </MuiBox>
                      </Button>
                    </MuiBox>

                    {/* Enhanced keyboard hint */}
                    <MuiBox
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1,
                        color: 'text.secondary',
                        fontSize: '0.875rem',
                        opacity: 0.8,
                        animation: `${floatUp} 3s ease-in-out infinite`,
                      }}
                    >
                      <MuiBox
                        sx={{
                          background: 'rgba(0,0,0,0.1)',
                          borderRadius: 1,
                          px: 1,
                          py: 0.5,
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          border: '1px solid rgba(0,0,0,0.2)',
                        }}
                      >
                        SPACE
                      </MuiBox>
                      to open pack
                    </MuiBox>
                  </Stack>
                </Fade>
              )}

              {/* Enhanced card display state - after opening */}
              {showCard && currentCardData && (
                <Zoom in={showCard} timeout={800}>
                  <Stack spacing={4} alignItems="center">
                    <MuiBox sx={{ position: 'relative' }}>
                      <Typography 
                        variant="h4" 
                        sx={{ 
                          fontWeight: 700, 
                          background: `linear-gradient(135deg, ${pack.gradient})`,
                          backgroundClip: 'text',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                          mb: 1,
                        }}
                      >
                        Your New Card! ✨
                      </Typography>
                      
                      {/* Celebration sparkles */}
                      {[...Array(6)].map((_, i) => (
                        <MuiBox
                          key={i}
                          sx={{
                            position: 'absolute',
                            top: `${Math.random() * 100}%`,
                            left: `${Math.random() * 100}%`,
                            fontSize: '1.5rem',
                            animation: `${sparkle} ${2 + Math.random() * 2}s ease-in-out infinite`,
                            animationDelay: `${i * 0.3}s`,
                            zIndex: 1,
                          }}
                        >
                          {['✨', '⭐', '💫', '🌟', '💎', '👑'][i]}
                        </MuiBox>
                      ))}
                    </MuiBox>

                    {/* Enhanced card display */}
                    <MuiBox
                      sx={{
                        position: 'relative',
                        width: { xs: 280, sm: 350, md: 400 },
                        maxWidth: '100%',
                        aspectRatio: `${cardImgWidth}/${cardImgHeight}`,
                        borderRadius: 4,
                        overflow: 'hidden',
                        boxShadow: '0 20px 40px rgba(0,0,0,0.15), 0 8px 16px rgba(0,0,0,0.1)',
                        border: '4px solid white',
                        background: 'white',
                        '&::before': {
                          content: '""',
                          position: 'absolute',
                          inset: 0,
                          background: `linear-gradient(135deg, ${pack.gradient})`,
                          opacity: 0.1,
                          zIndex: -1,
                        }
                      }}
                    >
                      <CardDisplayWrapper
                        card={currentCardData}
                        showFrame={true}
                        width={{ xs: 280, sm: 350, md: 400 }}
                        aspectRatio={`${cardImgWidth}/${cardImgHeight}`}
                      />
                    </MuiBox>

                    {/* Enhanced card info */}
                    <Stack spacing={2} alignItems="center">
                      <MuiBox
                        sx={{
                          background: lastCard?.rarity === 'rare' 
                            ? 'linear-gradient(135deg, #ffd700, #ffed4e)'
                            : 'linear-gradient(135deg, #e0e0e0, #f5f5f5)',
                          border: lastCard?.rarity === 'rare' 
                            ? '2px solid #ffd700'
                            : '2px solid #ccc',
                          px: 3,
                          py: 1,
                          borderRadius: 3,
                          fontWeight: 700,
                          color: lastCard?.rarity === 'rare' ? '#1a1a1a' : '#666',
                          boxShadow: lastCard?.rarity === 'rare' 
                            ? '0 4px 16px rgba(255, 215, 0, 0.4)'
                            : '0 2px 8px rgba(0,0,0,0.1)',
                          animation: lastCard?.rarity === 'rare' ? `${glowPulse} 2s ease-in-out infinite` : 'none',
                        }}
                      >
                        {lastCard?.rarity?.toUpperCase() || 'COMMON'} CARD
                      </MuiBox>
                      
                      <Typography 
                        variant="h5" 
                        sx={{ 
                          fontWeight: 600,
                          color: 'text.primary',
                          textAlign: 'center',
                        }}
                      >
                        {lastCard?.pokemonName || 'Unknown Pokémon'}
                      </Typography>
                    </Stack>

                    {/* Enhanced action buttons */}
                    <Stack direction="row" spacing={3} sx={{ mt: 2 }}>
                      <Button
                        variant="contained"
                        onClick={handleOpenPack}
                        disabled={!canOpenPack}
                        sx={{
                          px: 4,
                          py: 1.5,
                          fontSize: '1rem',
                          fontWeight: 600,
                          borderRadius: 3,
                          background: `linear-gradient(135deg, ${pack.gradient})`,
                          boxShadow: '0 4px 16px rgba(25, 118, 210, 0.3)',
                          '&:hover': {
                            boxShadow: '0 6px 20px rgba(25, 118, 210, 0.4)',
                            transform: 'translateY(-1px)',
                          },
                          '&:disabled': {
                            opacity: 0.6,
                          },
                          transition: 'all 0.3s ease',
                        }}
                      >
                        <MuiBox sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <MuiBox
                            sx={{
                              width: 16,
                              height: 16,
                              borderRadius: '50%',
                              background: 'rgba(255,255,255,0.9)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.7rem',
                            }}
                          >
                            🎴
                          </MuiBox>
                          Open Another
                        </MuiBox>
                      </Button>
                      
                      <Button
                        variant="outlined"
                        component={Link}
                        href={Routes.Gallery}
                        sx={{
                          px: 4,
                          py: 1.5,
                          fontSize: '1rem',
                          fontWeight: 600,
                          borderRadius: 3,
                          border: '2px solid',
                          borderColor: 'primary.main',
                          color: 'primary.main',
                          '&:hover': {
                            background: 'rgba(25, 118, 210, 0.05)',
                            borderColor: 'primary.dark',
                            transform: 'translateY(-1px)',
                          },
                          transition: 'all 0.3s ease',
                        }}
                      >
                        <MuiBox sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <MuiBox
                            sx={{
                              width: 16,
                              height: 16,
                              borderRadius: '50%',
                              background: 'primary.main',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.7rem',
                              color: 'white',
                            }}
                          >
                            📚
                          </MuiBox>
                          View Collection
                        </MuiBox>
                      </Button>
                    </Stack>
                  </Stack>
                </Zoom>
              )}
            </MuiBox>
          )}
        </Paper>

        {/* Enhanced navigation footer */}
        <Stack 
          direction="row" 
          spacing={3} 
          justifyContent="center" 
          sx={{ mt: 4 }}
        >
          <Button
            component={Link}
            href="/booster/packs"
            variant="text"
            sx={{
              px: 3,
              py: 1.5,
              borderRadius: 3,
              fontWeight: 600,
              color: 'text.secondary',
              '&:hover': {
                background: 'rgba(0,0,0,0.05)',
                color: 'text.primary',
              },
              transition: 'all 0.3s ease',
            }}
          >
            <MuiBox sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <MuiBox
                sx={{
                  width: 16,
                  height: 16,
                  borderRadius: '50%',
                  background: 'rgba(0,0,0,0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.7rem',
                }}
              >
                🏠
              </MuiBox>
              All Packs
            </MuiBox>
          </Button>
          
          <Button
            component={Link}
            href={Routes.Gallery}
            variant="text"
            sx={{
              px: 3,
              py: 1.5,
              borderRadius: 3,
              fontWeight: 600,
              color: 'text.secondary',
              '&:hover': {
                background: 'rgba(0,0,0,0.05)',
                color: 'text.primary',
              },
              transition: 'all 0.3s ease',
            }}
          >
            <MuiBox sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <MuiBox
                sx={{
                  width: 16,
                  height: 16,
                  borderRadius: '50%',
                  background: 'rgba(0,0,0,0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.7rem',
                }}
              >
                📚
              </MuiBox>
              My Collection
            </MuiBox>
          </Button>
          
          <Tooltip title="Refresh pack status">
            <IconButton 
              onClick={() => boosterState.refreshDrop()}
              sx={{
                borderRadius: 3,
                background: 'rgba(0,0,0,0.05)',
                '&:hover': {
                  background: 'rgba(0,0,0,0.1)',
                  transform: 'rotate(180deg)',
                },
                transition: 'all 0.3s ease',
              }}
            >
              <MuiBox
                sx={{
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  background: 'rgba(0,0,0,0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.8rem',
                }}
              >
                🔄
              </MuiBox>
            </IconButton>
          </Tooltip>
        </Stack>
      </Container>
    </>
  );
};

export default BoosterPackPage;
