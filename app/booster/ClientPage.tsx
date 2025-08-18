'use client';

import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { Box, Button, Card as MuiCard, CardContent, Grid, Snackbar, Stack, Tooltip, Typography, Fade, Zoom, Chip, LinearProgress, Skeleton } from '@mui/material';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { SEO } from '@layout';
import Routes from '@routes';
import { CardDisplayWrapper } from '@components/CardDisplayWrapper/CardDisplayWrapper';
import { CardData } from '@components/CardDisplayWrapper/types';
import { cardImgWidth, cardImgHeight } from '@cardEditor/cardStyles';
import { useBoosterOpening } from './hooks/useBoosterOpening';
import BoosterOpening from './components/BoosterOpening';
import AdvancedBoosterPack from './components/AdvancedBoosterPack';
import CardPresentationStage from './components/CardPresentationStage';
import { getPackBySlug } from '../../src/features/booster/packs';

type BoosterSlot = 'common' | 'uncommon' | 'rare';

type GeneratedMove = {
  name: string;
  description: string;
  damageAmount?: number;
  damageModifier?: '×' | '+' | null;
  energyCost?: Array<{ amount: number; typeId: number }>;
};

type GeneratedCard = {
  name?: string;
  subname?: string | null;
  hitpoints?: number;
  supertypeId?: number;
  typeId?: number;
  subtypeId?: number | null;
  variationId?: number | null;
  rarityId?: number | null;
  weaknessTypeId?: number | null;
  resistanceTypeId?: number | null;
  retreatCost?: number | null;
  illustrator?: string | null;
  cardNumber?: string;
  totalInSet?: string;
  dexStats?: string;
  dexEntry?: string;
  description?: string | null;
  hasAbility?: boolean;
  ability?: GeneratedMove | null;
  move1?: GeneratedMove | null;
  hasMove2?: boolean;
  move2?: GeneratedMove | null;
};

const rarityLabelMap: Record<BoosterSlot, string> = {
  common: 'Common',
  uncommon: 'Uncommon',
  rare: 'Rare',
};

const BoosterClientPage: FC = () => {
  const params = useParams();
  const pack = useMemo(() => getPackBySlug((params as any)?.slug as string | undefined), [params]);
  const { data: session } = useSession();
  const user = session?.user;
  const boosterState = useBoosterOpening(pack.slug);
  const { error, lastCard, openSingle, isBusy, drop, drawing, loadingPhase } = boosterState;
  const [history, setHistory] = useState<Array<{ index: number; rarity: BoosterSlot; pokemonName: string; imageUrl?: string | null; card?: GeneratedCard; createdCardId?: number; ts: number }>>([]);
  const [snackOpen, setSnackOpen] = useState(false);
  const [snackText, setSnackText] = useState<string>('');
  const [releaseCountdown, setReleaseCountdown] = useState<string | null>(null);
  const [currentCardData, setCurrentCardData] = useState<CardData | null>(null);
  const appliedCountRef = useRef<number>(0);

  useEffect(() => {
    try {
      const cached = sessionStorage.getItem('booster.history');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) setHistory(parsed);
      }
    } catch {}
  }, []);

  // Scheduling removed; ensure countdown is cleared
  useEffect(() => {
    setReleaseCountdown(null);
  }, [drop?.status]);

  useEffect(() => {
    try {
      sessionStorage.setItem('booster.history', JSON.stringify(history.slice(0, 20)));
    } catch {}
  }, [history]);

  const createCardDataFromGenerated = useCallback((generated: GeneratedCard, imageUrl?: string | null, cardId?: number, cardEditorState?: any): CardData => {
    return {
      id: cardId || Date.now(),
      name: generated.name || '',
      type: getTypeNameFromId(generated.typeId),
      subtype: getSubtypeNameFromId(generated.subtypeId ?? undefined),
      supertype: getSupertypeNameFromId(generated.supertypeId),
      rarity: getRarityNameFromId(generated.rarityId ?? undefined),
      hitpoints: generated.hitpoints,
      illustrator: generated.illustrator || undefined,
      description: generated.description || undefined,
      dexStats: generated.dexStats,
      dexEntry: generated.dexEntry,
      ability: generated.ability,
      moves: generated.move1 || generated.move2 ? [generated.move1, generated.move2].filter(Boolean) : undefined,
      cardEditorState: cardEditorState || {
        name: generated.name || '',
        subname: generated.subname || '',
        backgroundImg: imageUrl ? { src: imageUrl } : undefined,
        cardNumber: generated.cardNumber || '',
        totalInSet: generated.totalInSet || '',
        hitpoints: generated.hitpoints || '',
        illustrator: generated.illustrator || '',
        retreatCost: generated.retreatCost || 1,
        dexStats: generated.dexStats || '',
        dexEntry: generated.dexEntry || '',
        description: generated.description || '',
        hasAbility: !!generated?.hasAbility && !!generated?.ability,
        ability: generated.ability ? { name: generated.ability.name, description: generated.ability.description } : { name: '', description: '' },
        move1: generated.move1 ? { 
          name: generated.move1.name, 
          description: generated.move1.description, 
          damageAmount: generated.move1.damageAmount ?? '', 
          damageModifier: generated.move1.damageModifier || undefined, 
          energyCost: generated.move1.energyCost || [] 
        } : { name: '', description: '', damageAmount: '', energyCost: [] },
        hasMove2: !!generated?.hasMove2 && !!generated?.move2,
        move2: (!!generated?.hasMove2 && generated.move2) ? { 
          name: generated.move2.name, 
          description: generated.move2.description, 
          damageAmount: generated.move2.damageAmount ?? '', 
          damageModifier: generated.move2.damageModifier || undefined, 
          energyCost: generated.move2.energyCost || [] 
        } : { name: '', description: '', damageAmount: '', energyCost: [] },
        baseSetId: 2,
        supertypeId: generated.supertypeId || 1,
        typeId: generated.typeId || 11,
        subtypeId: generated.subtypeId || 1,
        rarityId: generated.rarityId || 1,
        variationId: generated.variationId,
        weaknessTypeId: generated.weaknessTypeId,
        resistanceTypeId: generated.resistanceTypeId,
        setIconId: 1,
        typeImgId: generated.typeId || 11,
        rotationIconId: 1,
        rarityIconId: generated.rarityId || 1,
        weaknessAmount: 1,
        resistanceAmount: 1,
        prevolveName: '',
        prevolveImgSrc: '',
        customSetIconSrc: '',
        customTypeImgSrc: '',
        typeImgAmount: 1,
        imgLayer1: undefined,
        imgLayer2: undefined,
      }
    };
  }, []);

  useEffect(() => {
    if (lastCard) {
      console.log('lastCard received:', lastCard);
      appliedCountRef.current += 1;
      
      // Create card data from lastCard for CardDisplayWrapper
      if (lastCard.pokemonName && lastCard.card) {
        const cardData = createCardDataFromGenerated(lastCard.card, lastCard.imageUrl, lastCard.createdCardId, lastCard.cardEditorState);
        setCurrentCardData(cardData);
      } else if (lastCard.pokemonName) {
        // Fallback for when only pokemonName is available
        const fallbackCard: GeneratedCard = {
          name: lastCard.pokemonName,
          supertypeId: 1,
          typeId: 11,
          subtypeId: 1,
          rarityId: 1,
        };
        const cardData = createCardDataFromGenerated(fallbackCard, lastCard.imageUrl, lastCard.createdCardId, lastCard.cardEditorState);
        setCurrentCardData(cardData);
      }

      setHistory((prev) => [
        {
          index: appliedCountRef.current,
          rarity: lastCard.rarity,
          pokemonName: lastCard.pokemonName,
          imageUrl: lastCard.imageUrl,
          card: lastCard.card,
          createdCardId: lastCard.createdCardId,
          ts: Date.now(),
        },
        ...prev,
      ].slice(0, 20));
      setSnackText(`${lastCard.pokemonName} • ${rarityLabelMap[lastCard.rarity]}`);
      setSnackOpen(true);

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
  }, [lastCard, createCardDataFromGenerated]);

  const showCanvas = useMemo(() => history.length > 0, [history]);
  const lastRarity = useMemo(() => (history.length > 0 ? history[0].rarity : null), [history]);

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

  return (
    <>
      <SEO title={`Booster Pack — ${pack.name}`} description="Open a virtual booster pack and generate cards sequentially with AI" />
      {/* Top banner outside the main booster component to avoid layout shift */}
      <Box sx={{ mb: 3 }}>
        <Box
          sx={{
            p: 2,
            borderRadius: 2,
            background: pack.gradient,
            color: 'white',
            boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
            minHeight: 96,
          }}
        >
          {drop ? (
            <Stack spacing={1.25}>
              <Stack direction="row" spacing={1.25} alignItems="center" justifyContent="space-between">
                <Stack spacing={0.25}>
                  <Typography variant="overline" sx={{ opacity: 0.9, letterSpacing: 1.5 }}>
                    Limited Drop
                  </Typography>
                  <Typography variant="h6" sx={{ fontWeight: 800 }}>
                    {drop.name || 'Special Release'}
                  </Typography>
                </Stack>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Chip
                    size="small"
                    label={`Cost: ${drop.creditCost ?? 6} credits`}
                    sx={{
                      bgcolor: 'rgba(255,255,255,0.15)',
                      color: 'white',
                      border: '1px solid rgba(255,255,255,0.35)'
                    }}
                  />
                  {/* Scheduling removed */}
                  {drop.status === 'active' && (
                    <Chip
                      size="small"
                      label={`${drop.opensLastHour ?? 0} opened in last hour`}
                      sx={{
                        bgcolor: 'rgba(255,255,255,0.2)',
                        color: 'white',
                        border: '1px solid rgba(255,255,255,0.4)'
                      }}
                    />
                  )}
                  {/* user credits intentionally not shown in banner */}
                  {true && (
                    <Chip
                      size="small"
                      label={drop.status === 'active' ? 'Active' : 'Inactive'}
                      color={drop.status === 'active' ? 'success' : 'warning'}
                    />
                  )}
                </Stack>
              </Stack>
              {drop.status === 'active' && (
                <Box>
                  <LinearProgress
                    variant="determinate"
                    value={Math.max(0, Math.min(100, Math.round(Math.min(100, (drop.opensLastHour ?? 0) * 3))))}
                    sx={{
                      height: 10,
                      borderRadius: 5,
                      bgcolor: 'rgba(255,255,255,0.25)',
                      '& .MuiLinearProgress-bar': {
                        background: 'linear-gradient(90deg, #42a5f5, #1e88e5)'
                      }
                    }}
                  />
                  <Stack direction="row" justifyContent="space-between" sx={{ mt: 0.75 }}>
                    <Typography variant="caption" sx={{ opacity: 0.9 }}>
                      {drop.opensLast24h ?? 0} opened in 24h
                    </Typography>
                    <Typography variant="caption" sx={{ opacity: 0.9 }}>
                      {drop.opensLastHour ?? 0} in last hour
                    </Typography>
                  </Stack>
                </Box>
              )}
            </Stack>
          ) : (
            <Skeleton variant="rounded" height={64} sx={{ bgcolor: 'rgba(255,255,255,0.2)' }} />
          )}
        </Box>
      </Box>
      <Grid container spacing={3} alignItems="stretch">
        <Grid item xs={12}>
          <MuiCard sx={{ height: '100%' }}>
            <CardContent>
                 <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
                <Typography variant="h5">Booster Pack</Typography>
                <Stack direction="row" spacing={1}>
                  <Tooltip title={!user?.id ? 'Sign in to open cards' : (drop?.status === 'inactive' ? 'No active drop' : (typeof drop?.credits === 'number' && drop?.credits <= 0 ? 'Not enough credits' : 'Open a single card (Space)'))}>
                    <span>
                      <Button 
                        variant="contained" 
                        onClick={() => openSingle(pack.slug)} 
                        disabled={isBusy || !user?.id || drop?.status === 'inactive' || (typeof drop?.credits === 'number' && drop?.credits <= 0)}
                        sx={{
                          minWidth: 120,
                          boxShadow: '0 4px 16px rgba(25, 118, 210, 0.3)',
                          '&:hover': {
                            boxShadow: '0 6px 20px rgba(25, 118, 210, 0.4)',
                            transform: 'translateY(-1px)',
                          },
                          '&:disabled': {
                            opacity: 0.7,
                          },
                        }}
                      >
                        {isBusy ? 'Generating...' : '🎴 Open Card'}
                      </Button>
                    </span>
                   </Tooltip>
                   {/* Cost moved to the banner above */}
                  <Button component={Link} href="/booster/packs" variant="text">All Packs</Button>
                  <Button component={Link} href={Routes.Gallery} variant="text">My Collection</Button>
                </Stack>
              </Stack>

              {error && (
                <Fade in={!!error}>
                  <Box sx={{ mb: 2, p: 2, borderRadius: 2, bgcolor: 'error.main', color: 'error.contrastText', boxShadow: 2 }}>
                    <Typography variant="body2">{error}</Typography>
                  </Box>
                </Fade>
              )}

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
                    <Box>
                      <CardPresentationStage
                        card={currentCardData}
                        pack={pack}
                        rarity={lastRarity || 'common'}
                        isNewCard={true}
                        width={400}
                        aspectRatio={`${cardImgWidth}/${cardImgHeight}`}
                        key={`${lastCard?.createdCardId || 'no-card'}-${lastCard?.pokemonName || 'no-name'}`}
                      />
                    </Box>
                  </Zoom>
                ) : drawing ? (
                  <Fade in={drawing}>
                    <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                      <AdvancedBoosterPack
                        pack={pack}
                        isShaking={loadingPhase === 'queued'}
                        isCharging={loadingPhase === 'generating'}
                        isOpening={loadingPhase === 'ready'}
                        disabled={true}
                      />
                    </Box>
                  </Fade>
                ) : null}
              </Box>
            </CardContent>
          </MuiCard>
        </Grid>
      </Grid>

      <Snackbar
        open={snackOpen}
        autoHideDuration={4000}
        onClose={() => setSnackOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        sx={{
          '& .MuiSnackbarContent-root': {
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            borderRadius: 2,
            boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
            fontSize: '1rem',
            fontWeight: 600,
            textAlign: 'center',
            minWidth: 300,
          },
        }}
        message={
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
            <Box sx={{ fontSize: '1.5rem' }}>🎴</Box>
            <Typography sx={{ fontWeight: 600 }}>
              {snackText}
            </Typography>
          </Box>
        }
      />
    </>
  );
};

// Helper functions to convert IDs to names for CardDisplayWrapper
const getTypeNameFromId = (typeId?: number): string => {
  const typeMap: Record<number, string> = {
    1: 'Grass', 2: 'Fire', 3: 'Water', 4: 'Lightning', 5: 'Psychic',
    6: 'Fighting', 7: 'Dark', 8: 'Metal', 9: 'Dragon', 10: 'Fairy', 11: 'Colorless'
  };
  return typeMap[typeId || 11] || 'Colorless';
};

const getSupertypeNameFromId = (supertypeId?: number): string => {
  return supertypeId === 2 ? 'Trainer' : supertypeId === 3 ? 'Energy' : 'Pokémon';
};

const getSubtypeNameFromId = (subtypeId?: number): string => {
  const subtypeMap: Record<number, string> = {
    1: 'Basic', 2: 'Stage 1', 3: 'Stage 2', 4: 'Baby', 5: 'Restored',
    6: 'Level-Up', 7: 'MEGA', 8: 'BREAK', 9: 'GX', 10: 'TAG TEAM',
    11: 'V', 12: 'VMAX', 13: 'VSTAR'
  };
  return subtypeMap[subtypeId || 1] || 'Basic';
};

const getRarityNameFromId = (rarityId?: number): string => {
  const rarityMap: Record<number, string> = {
    1: 'Common', 2: 'Rare Holo', 3: 'Rare Secret', 4: 'Rainbow',
    5: 'Supporter Full Art', 6: 'Gold Star', 7: 'Gilded', 8: 'Character Rare'
  };
  return rarityMap[rarityId || 1] || 'Common';
};

export default BoosterClientPage;
