'use client';

import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { Box, Button, Card as MuiCard, CardContent, Grid, Snackbar, Stack, Tooltip, Typography, Fade, Zoom, Chip, LinearProgress, Skeleton } from '@mui/material';
import Link from 'next/link';
import { useUser } from '@stackframe/stack';
import { SEO } from '@layout';
import Routes from '@routes';
import useCardOptions from '@cardEditor/cardOptions/hooks/useCardOptions';
import { CardDisplayWrapper } from '@components/CardDisplayWrapper';
import { cardImgWidth, cardImgHeight } from '@cardEditor/cardStyles';
import { useBoosterOpening } from './hooks/useBoosterOpening';
import BoosterOpening from './components/BoosterOpening';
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

// Add type for complete card data
type CompleteCardData = {
  id: number;
  name: string;
  type: string;
  subtype?: string;
  supertype: string;
  rarity?: string;
  hitpoints?: number;
  isPublic?: boolean;
  cardEditorState?: any;
  imageData?: {
    dataUrl?: string;
    width?: number;
    height?: number;
    generated?: string[];
    thumbs?: string[];
  };
  illustrator?: string;
  description?: string;
  dexStats?: string;
  dexEntry?: string;
  ability?: any;
  moves?: any;
  createdAt?: string;
};

const rarityLabelMap: Record<BoosterSlot, string> = {
  common: 'Common',
  uncommon: 'Uncommon',
  rare: 'Rare',
};

function useApplyCardToEditor() {
  const options = useCardOptions();
  const settersRef = useRef(options);

  useEffect(() => {
    settersRef.current = options;
  }, [options]);

  return useCallback((generated: GeneratedCard | undefined, imageDataUrl?: string | null) => {
    console.log('applyCardToEditor called with:', { generated, imageDataUrl });
    if (!generated) return;

    const {
      stateSetter,
      setName,
      setSubname,
      setHitpoints,
      setIllustrator,
      setCardNumber,
      setTotalInSet,
      setDexStats,
      setDexEntry,
      setDescription,
      setHasAbility,
      setAbility,
      setMove1,
      setHasMove2,
      setMove2,
      setBackgroundImg,
    } = settersRef.current;

    if (generated.supertypeId) stateSetter('supertypeId')(generated.supertypeId);
    if (generated.typeId) stateSetter('typeId')(generated.typeId);
    if (generated.subtypeId != null) stateSetter('subtypeId')(generated.subtypeId || undefined);
    if (generated.variationId != null) stateSetter('variationId')(generated.variationId || undefined);
    if (generated.rarityId != null) stateSetter('rarityId')(generated.rarityId || undefined);
    if (generated.weaknessTypeId != null) stateSetter('weaknessTypeId')(generated.weaknessTypeId || undefined);
    if (generated.resistanceTypeId != null) stateSetter('resistanceTypeId')(generated.resistanceTypeId || undefined);

    if (generated.name) setName(generated.name);
    setSubname(generated.subname || undefined);
    if (typeof generated.hitpoints === 'number') setHitpoints(generated.hitpoints);
    if (typeof generated.retreatCost === 'number') stateSetter('retreatCost')(generated.retreatCost);
    if (generated.illustrator) setIllustrator(generated.illustrator);
    if (generated.cardNumber) setCardNumber(generated.cardNumber);
    if (generated.totalInSet) setTotalInSet(generated.totalInSet);
    if (generated.dexStats) setDexStats(generated.dexStats);
    if (generated.dexEntry) setDexEntry(generated.dexEntry);
    if (generated.description) setDescription(generated.description);

    setHasAbility(!!generated?.hasAbility && !!generated?.ability);
    if (generated.ability)
      setAbility({ name: generated.ability.name, description: generated.ability.description } as any);
    if (generated.move1)
      setMove1({
        name: generated.move1.name,
        description: generated.move1.description,
        damageAmount: generated.move1.damageAmount ?? '',
        damageModifier: (generated.move1.damageModifier || undefined) as any,
        energyCost: (generated.move1.energyCost || []) as any,
      } as any);
    const hasMove2 = !!generated?.hasMove2 && !!generated?.move2;
    setHasMove2(hasMove2);
    if (hasMove2 && generated.move2)
      setMove2({
        name: generated.move2.name,
        description: generated.move2.description,
        damageAmount: generated.move2.damageAmount ?? '',
        damageModifier: (generated.move2.damageModifier || undefined) as any,
        energyCost: (generated.move2.energyCost || []) as any,
      } as any);

    if (imageDataUrl) setBackgroundImg({ src: imageDataUrl });
  }, []);
}

const BoosterClientPage: FC = () => {
  const params = useParams();
  const pack = useMemo(() => getPackBySlug((params as any)?.slug as string | undefined), [params]);
  const user = useUser();
  const boosterState = useBoosterOpening(pack.slug);
  const { error, lastCard, openSingle, isBusy, drop } = boosterState;
  const [history, setHistory] = useState<Array<{ index: number; rarity: BoosterSlot; pokemonName: string; image?: string | null; card?: GeneratedCard; createdCardId?: number; ts: number }>>([]);
  const [snackOpen, setSnackOpen] = useState(false);
  const [snackText, setSnackText] = useState<string>('');
  const [releaseCountdown, setReleaseCountdown] = useState<string | null>(null);
  const [completeCardData, setCompleteCardData] = useState<CompleteCardData | null>(null);
  const applyCardToEditor = useApplyCardToEditor();
  const cardOptions = useCardOptions();
  const cardOptionsRef = useRef(cardOptions);
  const appliedCountRef = useRef<number>(0);

  useEffect(() => {
    cardOptionsRef.current = cardOptions;
  }, [cardOptions]);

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

  useEffect(() => {
    if (lastCard) {
      console.log('lastCard received:', lastCard);
      appliedCountRef.current += 1;
      applyCardToEditor(lastCard.card, lastCard.image);
      setHistory((prev) => [
        {
          index: appliedCountRef.current,
          rarity: lastCard.rarity,
          pokemonName: lastCard.pokemonName,
          image: lastCard.image,
          card: lastCard.card,
          createdCardId: lastCard.createdCardId,
          ts: Date.now(),
        },
        ...prev,
      ].slice(0, 20));
      setSnackText(`${lastCard.pokemonName} • ${rarityLabelMap[lastCard.rarity]}`);
      setSnackOpen(true);

      if (lastCard.createdCardId) {
        setTimeout(async () => {
          try {
            const generated = lastCard.card;
            // Ensure we use the correct typeId and rarityId from the generated card
            const finalTypeId = generated.typeId || cardOptionsRef.current.typeId;
            const finalRarityId = generated.rarityId || cardOptionsRef.current.rarityId;
            
            const cardEditorState = {
              name: generated.name || '',
              subname: generated.subname || '',
              backgroundImg: lastCard.image ? { src: lastCard.image } : cardOptionsRef.current.backgroundImg,
              imgLayer1: cardOptionsRef.current.imgLayer1,
              imgLayer2: cardOptionsRef.current.imgLayer2,
              customSetIconSrc: cardOptionsRef.current.customSetIconSrc,
              customTypeImgSrc: cardOptionsRef.current.customTypeImgSrc,
              typeImgAmount: cardOptionsRef.current.typeImgAmount,
              cardNumber: generated.cardNumber || '',
              totalInSet: generated.totalInSet || '',
              hitpoints: generated.hitpoints || '',
              illustrator: generated.illustrator || '',
              weaknessAmount: cardOptionsRef.current.weaknessAmount,
              resistanceAmount: cardOptionsRef.current.resistanceAmount,
              retreatCost: generated.retreatCost || cardOptionsRef.current.retreatCost,
              prevolveName: cardOptionsRef.current.prevolveName,
              prevolveImgSrc: cardOptionsRef.current.prevolveImgSrc,
              dexStats: generated.dexStats || '',
              dexEntry: generated.dexEntry || '',
              description: generated.description || '',
              hasAbility: !!generated?.hasAbility && !!generated?.ability,
              ability: generated.ability ? { name: generated.ability.name, description: generated.ability.description } : { name: '', description: '' },
              move1: generated.move1 ? { name: generated.move1.name, description: generated.move1.description, damageAmount: generated.move1.damageAmount ?? '', damageModifier: generated.move1.damageModifier || undefined, energyCost: generated.move1.energyCost || [] } : { name: '', description: '', damageAmount: '', energyCost: [] },
              hasMove2: !!generated?.hasMove2 && !!generated?.move2,
              move2: (!!generated?.hasMove2 && generated.move2) ? { name: generated.move2.name, description: generated.move2.description, damageAmount: generated.move2.damageAmount ?? '', damageModifier: generated.move2.damageModifier || undefined, energyCost: generated.move2.energyCost || [] } : { name: '', description: '', damageAmount: '', energyCost: [] },
              baseSetId: cardOptionsRef.current.baseSetId,
              supertypeId: generated.supertypeId || cardOptionsRef.current.supertypeId,
              typeId: finalTypeId,
              subtypeId: generated.subtypeId || cardOptionsRef.current.subtypeId,
              rarityId: finalRarityId,
              variationId: generated.variationId || cardOptionsRef.current.variationId,
              weaknessTypeId: generated.weaknessTypeId || cardOptionsRef.current.weaknessTypeId,
              resistanceTypeId: generated.resistanceTypeId || cardOptionsRef.current.resistanceTypeId,
              setIconId: cardOptionsRef.current.setIconId,
              typeImgId: finalTypeId, // Use the same type ID for the type image
              rotationIconId: cardOptionsRef.current.rotationIconId,
              rarityIconId: finalRarityId, // Use the rarity ID for the rarity icon
            };

            await fetch(`/api/cards/${lastCard.createdCardId}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                cardEditorState: cardEditorState,
              }),
            });
          } catch (e) {
            console.error('Failed to update card state:', e);
          }
        }, 1500);
      }
    }
  }, [lastCard, applyCardToEditor]);

  // Debug card options state
  useEffect(() => {
    console.log('Card options state changed:', {
      name: cardOptions.name,
      typeId: cardOptions.typeId,
      rarityId: cardOptions.rarityId,
      backgroundImg: cardOptions.backgroundImg
    });
  }, [cardOptions.name, cardOptions.typeId, cardOptions.rarityId, cardOptions.backgroundImg]);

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

               <BoosterOpening state={boosterState} />

              <Box sx={{ position: 'relative', px: { xs: 2, md: 6 } }}>
                <Box id="temp" sx={{ overflow: 'hidden', height: 0 }} />
                {!isBusy && history.length === 0 && (
                  <Fade in={true}>
                    <Box sx={{ textAlign: 'center', py: 4 }}>
                      <Typography variant="h6" sx={{ mb: 2, color: 'primary.main', fontWeight: 600 }}>
                        Ready to Open Your First Pack? 🎴
                      </Typography>
                      <Typography variant="body1" color="text.secondary">
                        Click "Open Card" to draw a single card with pack-like rarity distribution over time.
                      </Typography>
                    </Box>
                  </Fade>
                )}

                {showCanvas && !isBusy ? (
                  <Zoom in={showCanvas && !isBusy} timeout={600}>
                    <Box sx={{ 
                      position: 'relative',
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}>
                      <Box sx={{
                        width: { xs: 280, sm: 350, md: 400 },
                        maxWidth: 400,
                        aspectRatio: `${cardImgWidth}/${cardImgHeight}`,
                      }}>
                        {lastCard ? (
                          <CardDisplayWrapper 
                            card={{
                              id: lastCard.createdCardId,
                              name: lastCard.card.name || lastCard.pokemonName,
                              type: 'Pokémon',
                              supertype: 'Pokémon',
                              rarity: lastCard.rarity === 'rare' ? 'Character Rare' : lastCard.rarity === 'uncommon' ? 'Uncommon' : 'Common',
                              hitpoints: lastCard.card.hitpoints,
                              isPublic: true,
                              cardEditorState: {
                                name: lastCard.card.name || lastCard.pokemonName,
                                typeId: lastCard.card.typeId || 1,
                                rarityId: lastCard.card.rarityId || (lastCard.rarity === 'rare' ? 8 : 1),
                                backgroundImg: lastCard.image ? { src: lastCard.image } : null,
                              },
                              imageData: lastCard.image ? {
                                generated: [lastCard.image],
                                thumbs: [lastCard.image],
                              } : undefined,
                            }}
                            showFrame={true}
                            disableParallax={true}
                          />
                        ) : (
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
                            No card data
                          </Box>
                        )}
                      </Box>
                      {lastRarity === 'rare' && (
                        <Zoom in={lastRarity === 'rare'} timeout={800}>
                          <Box sx={{ 
                            position: 'absolute', 
                            top: 12, 
                            left: 12, 
                            background: 'linear-gradient(135deg, rgba(255,215,0,0.95), rgba(255,193,7,0.95))', 
                            border: '2px solid #ffd700',
                            px: 2, 
                            py: 1, 
                            borderRadius: 2,
                            boxShadow: '0 4px 16px rgba(255,215,0,0.4)',
                            animation: 'glow 2s infinite',
                            '@keyframes glow': {
                              '0%, 100%': { boxShadow: '0 4px 16px rgba(255,215,0,0.4)' },
                              '50%': { boxShadow: '0 4px 24px rgba(255,215,0,0.8)' },
                            },
                          }}>
                            <Typography variant="body2" sx={{ fontWeight: 800, color: '#1a1a1a', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                              ⭐ Rare Hit!
                            </Typography>
                          </Box>
                        </Zoom>
                      )}
                    </Box>
                  </Zoom>
                ) : !isBusy && (
                  <Fade in={!showCanvas && !isBusy}>
                    <Box
                      sx={{
                        userSelect: 'none',
                        cursor: 'default',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minHeight: { xs: 420, md: 540 },
                        mt: 1,
                        position: 'relative',
                      }}
                    >
                      <Box
                        sx={{
                          position: 'relative',
                          width: { xs: 260, md: 340 },
                          height: { xs: 400, md: 520 },
                          borderRadius: 2,
                          overflow: 'hidden',
                          boxShadow: '0 20px 50px rgba(0,0,0,0.3), 0 8px 20px rgba(0,0,0,0.2)',
                          background: pack.gradient,
                          transition: 'all 0.3s ease',
                          '&:hover': {
                            transform: 'translateY(-8px) scale(1.02)',
                            boxShadow: '0 28px 60px rgba(0,0,0,0.35), 0 12px 24px rgba(0,0,0,0.25)',
                          },
                          '&::before': {
                            content: '""',
                            position: 'absolute',
                            inset: 0,
                            background:
                              'radial-gradient(circle at 25% 25%, rgba(255,255,255,0.4), transparent 50%), radial-gradient(circle at 75% 75%, rgba(255,255,255,0.3), transparent 60%)',
                          },
                          '&::after': {
                            content: '""',
                            position: 'absolute',
                            top: 0,
                            left: '-80%',
                            width: '60%',
                            height: '100%',
                            transform: 'skewX(-15deg)',
                            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent)',
                            animation: 'sheen 4s ease-in-out infinite',
                          },
                          '@keyframes sheen': {
                            '0%': { left: '-80%' },
                            '50%': { left: '120%' },
                            '100%': { left: '120%' },
                          },
                        }}
                      >
                        <Box
                          sx={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            height: 22,
                            background:
                              'repeating-linear-gradient(90deg, rgba(0,0,0,0.18) 0px, rgba(0,0,0,0.18) 6px, rgba(255,255,255,0.32) 6px, rgba(255,255,255,0.32) 12px)',
                            boxShadow: 'inset 0 -6px 10px rgba(0,0,0,0.2)',
                          }}
                        />
                        <Box
                          sx={{
                            position: 'absolute',
                            bottom: 0,
                            left: 0,
                            right: 0,
                            height: 26,
                            background:
                              'repeating-linear-gradient(90deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 6px, rgba(255,255,255,0.28) 6px, rgba(255,255,255,0.28) 12px)',
                            boxShadow: 'inset 0 6px 12px rgba(0,0,0,0.28)',
                          }}
                        />
                        <Box
                          sx={{
                            position: 'absolute',
                            top: '50%',
                            left: '50%',
                            transform: 'translate(-50%, -50%)',
                            width: { xs: 160, md: 200 },
                            height: { xs: 160, md: 200 },
                            borderRadius: '50%',
                            background:
                              'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.95), rgba(255,255,255,0.4) 45%, rgba(255,255,255,0.1) 60%, rgba(0,0,0,0.3) 100%)',
                            boxShadow: '0 12px 32px rgba(0,0,0,0.3), inset 0 4px 12px rgba(255,255,255,0.5)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            textAlign: 'center',
                            p: 2,
                            border: '3px solid rgba(255,255,255,0.6)',
                          }}
                        >
                          <Stack spacing={1} alignItems="center">
                            <Box sx={{ fontSize: '2rem', animation: 'float 3s ease-in-out infinite' }}>
                              {pack.emoji || '🎴'}
                            </Box>
                            <Typography variant="overline" sx={{ 
                              letterSpacing: 2, 
                              opacity: 0.9, 
                              fontWeight: 600,
                              fontSize: { xs: '0.65rem', md: '0.75rem' }
                            }}>
                              POKÉMON Art Card
                            </Typography>
                             <Typography variant="h5" sx={{ 
                              fontWeight: 900, 
                              textShadow: '0 3px 8px rgba(0,0,0,0.3)',
                               background: pack.gradient,
                              WebkitBackgroundClip: 'text',
                              WebkitTextFillColor: 'transparent',
                              fontSize: { xs: '1.25rem', md: '1.5rem' }
                            }}>
                               {pack.name}
                            </Typography>
                            <Typography variant="caption" sx={{ 
                              opacity: 0.8, 
                              fontWeight: 500,
                              fontSize: { xs: '0.65rem', md: '0.75rem' }
                            }}>
                              Unique 1 of 1 Cards
                            </Typography>
                          </Stack>
                        </Box>
                        {[...Array(6)].map((_, i) => (
                          <Box
                            key={i}
                            sx={{
                              position: 'absolute',
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              background: 'rgba(255,255,255,0.7)',
                              top: `${20 + i * 12}%`,
                              left: `${15 + i * 15}%`,
                              animation: `float ${2 + i * 0.5}s ease-in-out infinite`,
                              animationDelay: `${i * 0.3}s`,
                              '@keyframes float': {
                                '0%, 100%': { transform: 'translateY(0px) scale(1)' },
                                '50%': { transform: 'translateY(-10px) scale(1.2)' },
                              },
                            }}
                          />
                        ))}
                      </Box>
                    </Box>
                  </Fade>
                )}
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

export default BoosterClientPage;


