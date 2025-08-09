'use client';

import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Avatar, Box, Button, Card as MuiCard, CardContent, CircularProgress, Grid, LinearProgress, Snackbar, Stack, Tooltip, Typography, Fade, Zoom, keyframes } from '@mui/material';
import Link from 'next/link';
import { useUser } from '@stackframe/stack';
import CardDisplay from '@cardEditor/cardStyles/components/CardDisplay';
import { makeCanvas } from '@cardEditor/cardOptions/components/atoms/CardDownloader/utils';
import { cardId } from '@cardEditor/cardStyles';
import { SEO } from '@layout';
import Routes from '@routes';
import useCardOptions from '@cardEditor/cardOptions/hooks/useCardOptions';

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

type SingleDrawResponse = {
  success: boolean;
  rarity: BoosterSlot;
  pokemonName: string;
  card: GeneratedCard;
  image: string | null;
  images?: string[];
  createdCardId: number;
  nextIndex: number;
  totalInQueue: number;
};

const rarityLabelMap: Record<BoosterSlot, string> = {
  common: 'Common',
  uncommon: 'Uncommon',
  rare: 'Rare',
};

// Reserved for future: map of type/subtype IDs if needed by the editor

function useApplyCardToEditor() {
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
  } = useCardOptions();

  return useCallback(
    (generated: GeneratedCard | undefined, imageDataUrl?: string | null) => {
      if (!generated) return;

      // Relations - IDs
      if (generated.supertypeId) stateSetter('supertypeId')(generated.supertypeId);
      if (generated.typeId) stateSetter('typeId')(generated.typeId);
      if (generated.subtypeId != null) stateSetter('subtypeId')(generated.subtypeId || undefined);
      if (generated.variationId != null) stateSetter('variationId')(generated.variationId || undefined);
      if (generated.rarityId != null) stateSetter('rarityId')(generated.rarityId || undefined);
      if (generated.weaknessTypeId != null)
        stateSetter('weaknessTypeId')(generated.weaknessTypeId || undefined);
      if (generated.resistanceTypeId != null)
        stateSetter('resistanceTypeId')(generated.resistanceTypeId || undefined);

      // Primary fields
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

      // Moves/ability
      setHasAbility(!!generated?.hasAbility && !!generated?.ability);
      if (generated.ability) setAbility({
        name: generated.ability.name,
        description: generated.ability.description,
      } as any);
      if (generated.move1) setMove1({
        name: generated.move1.name,
        description: generated.move1.description,
        damageAmount: generated.move1.damageAmount ?? '',
        damageModifier: (generated.move1.damageModifier || undefined) as any,
        energyCost: (generated.move1.energyCost || []) as any,
      } as any);
      const hasMove2 = !!generated?.hasMove2 && !!generated?.move2;
      setHasMove2(hasMove2);
      if (hasMove2 && generated.move2) setMove2({
        name: generated.move2.name,
        description: generated.move2.description,
        damageAmount: generated.move2.damageAmount ?? '',
        damageModifier: (generated.move2.damageModifier || undefined) as any,
        energyCost: (generated.move2.energyCost || []) as any,
      } as any);

      // Image background
      if (imageDataUrl) setBackgroundImg({ src: imageDataUrl });
    },
    [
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
      stateSetter,
    ],
  );
}

const BoosterPage: FC = () => {
  const user = useUser();
  const [drawing, setDrawing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<Array<{ index: number; rarity: BoosterSlot; pokemonName: string; image?: string | null; card?: GeneratedCard; createdCardId?: number; ts: number }>>([]);
  const [queueProgress, setQueueProgress] = useState<{ nextIndex: number; totalInQueue: number } | null>(null);
  const [lastRarity, setLastRarity] = useState<BoosterSlot | null>(null);
  const [pendingReveal, setPendingReveal] = useState<SingleDrawResponse | null>(null);
  const [snackOpen, setSnackOpen] = useState(false);
  const [snackText, setSnackText] = useState<string>('');
  const [loadingPhase, setLoadingPhase] = useState<'idle' | 'opening' | 'generating' | 'ready'>('idle');
  const applyCardToEditor = useApplyCardToEditor();
  const appliedCountRef = useRef<number>(0);
  const isBusy = drawing;

  // Persist recent history locally for UX continuity
  useEffect(() => {
    try {
      const cached = sessionStorage.getItem('booster.history');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) setHistory(parsed);
      }
    } catch {}
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem('booster.history', JSON.stringify(history.slice(0, 20)));
    } catch {}
  }, [history]);

  const drawOnce = useCallback(async (): Promise<SingleDrawResponse | null> => {
    if (!user?.id) {
      setError('Please sign in to open a pack.');
      return null;
    }
    try {
      setError(null);
      const res = await fetch('/api/booster-open', { method: 'POST', cache: 'no-store' });
      if (!res.ok) throw new Error(`Failed to open card: ${res.status}`);
      const json = (await res.json()) as SingleDrawResponse;
      return json;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
      return null;
    }
  }, [user?.id]);

  const openSingle = useCallback(async () => {
    setDrawing(true);
    setLoadingPhase('opening');
    setError(null);
    
    // Opening pack animation phase
    setTimeout(() => setLoadingPhase('generating'), 800);
    
    const json = await drawOnce();
    if (json) {
      setLoadingPhase('ready');
      setPendingReveal(json);
    } else {
      setLoadingPhase('idle');
    }
    setDrawing(false);
  }, [drawOnce]);

  // multi-open intentionally omitted to preserve 1-at-a-time flow

  const currentIndex = useMemo(() => (history.length ? history[0].index : -1), [history]);
  const progressPercent = useMemo(() => {
    if (!queueProgress) return 0;
    if (!queueProgress.totalInQueue) return 0;
    return (queueProgress.nextIndex / queueProgress.totalInQueue) * 100;
  }, [queueProgress]);

  const showCanvas = useMemo(() => history.length > 0, [history]);

  const sessionStats = useMemo(() => {
    const totals = history.reduce(
      (acc, h) => {
        acc.total += 1;
        acc[h.rarity] += 1;
        return acc;
      },
      { total: 0, common: 0, uncommon: 0, rare: 0 } as { total: number; common: number; uncommon: number; rare: number },
    );
    let sinceRare = 0;
    for (const h of history) {
      if (h.rarity === 'rare') break;
      sinceRare += 1;
    }
    return { ...totals, sinceRare };
  }, [history]);

  const revealPending = useCallback(() => {
    if (!pendingReveal) return;
    const json = pendingReveal;
    applyCardToEditor(json.card, json.image);
    appliedCountRef.current += 1;
    setLastRarity(json.rarity);
    setHistory((prev) => [
      { index: appliedCountRef.current, rarity: json.rarity, pokemonName: json.pokemonName, image: json.image, card: json.card, createdCardId: json.createdCardId, ts: Date.now() },
      ...prev,
    ].slice(0, 20));
    setQueueProgress({ nextIndex: json.nextIndex, totalInQueue: json.totalInQueue });
    setSnackText(`${json.pokemonName} • ${rarityLabelMap[json.rarity]}`);
    setSnackOpen(true);
    setPendingReveal(null);
    setLoadingPhase('idle');

    // After applying to editor, render full card canvas and persist to gallery entry
    if (json.createdCardId) {
      // Allow DOM to update before snapshotting
      setTimeout(async () => {
        try {
          const canvas = await makeCanvas(cardId);
          if (!canvas) return;
          const dataUrl = canvas.toDataURL('image/png', 1);
          await fetch(`/api/cards/${json.createdCardId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              imageData: { dataUrl, width: canvas.width, height: canvas.height },
            }),
          });
        } catch (e) {
          // Silent fail; leave original image
        }
      }, 50);
    }
  }, [pendingReveal, applyCardToEditor]);

  // Keyboard shortcuts: Space to open, Enter to reveal
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isBusy && !pendingReveal) {
        e.preventDefault();
        openSingle();
      } else if ((e.code === 'Enter' || e.code === 'NumpadEnter') && pendingReveal) {
        e.preventDefault();
        revealPending();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openSingle, isBusy, pendingReveal, revealPending]);

  return (
    <>
      <SEO title="Booster Pack" description="Open a virtual booster pack and generate cards sequentially with AI" />
      <Grid container spacing={3} alignItems="stretch">
        <Grid item xs={12}>
          <MuiCard sx={{ height: '100%' }}>
            <CardContent>
              <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
                <Typography variant="h5">Booster Pack</Typography>
                <Stack direction="row" spacing={1}>
                  <Tooltip title={!user?.id ? 'Sign in to open cards' : (pendingReveal ? 'Reveal the card (Enter)' : 'Open a single card (Space)')}>
                    <span>
                      {pendingReveal ? (
                        <Button color="secondary" variant="contained" onClick={revealPending} disabled={!user?.id}>
                          Reveal
                        </Button>
                      ) : (
                        <Button variant="contained" onClick={openSingle} disabled={isBusy || !user?.id}>
                          {drawing ? 'Opening…' : 'Open Card'}
                        </Button>
                      )}
                    </span>
                  </Tooltip>
                  <Button component={Link} href={Routes.Gallery} variant="text">My Gallery</Button>
                </Stack>
              </Stack>

              {error && (
                <Fade in={!!error}>
                  <Box sx={{ mb: 2, p: 2, borderRadius: 2, bgcolor: 'error.main', color: 'error.contrastText', boxShadow: 2 }}>
                    <Typography variant="body2">{error}</Typography>
                  </Box>
                </Fade>
              )}

              {/* Loading Phase Indicator */}
              {drawing && (
                <Fade in={drawing}>
                  <Box sx={{ mb: 3, textAlign: 'center' }}>
                    <Stack spacing={2} alignItems="center">
                      <Box sx={{ position: 'relative' }}>
                        <CircularProgress 
                          size={60} 
                          thickness={4}
                          sx={{ 
                            color: loadingPhase === 'opening' ? 'primary.main' : 
                                   loadingPhase === 'generating' ? 'secondary.main' : 'success.main'
                          }}
                        />
                        <Box
                          sx={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            bottom: 0,
                            right: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Typography variant="caption" sx={{ fontWeight: 'bold' }}>
                            {loadingPhase === 'opening' ? '📦' : 
                             loadingPhase === 'generating' ? '✨' : '🎴'}
                          </Typography>
                        </Box>
                      </Box>
                      <Stack spacing={0.5} alignItems="center">
                        <Typography variant="h6" sx={{ fontWeight: 600 }}>
                          {loadingPhase === 'opening' ? 'Opening Pack...' : 
                           loadingPhase === 'generating' ? 'Generating Card...' : 
                           'Ready to Reveal!'}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {loadingPhase === 'opening' ? 'Unsealing the foil wrapper' : 
                           loadingPhase === 'generating' ? 'AI is creating your unique card' : 
                           'Your card is ready'}
                        </Typography>
                      </Stack>
                    </Stack>
                  </Box>
                </Fade>
              )}

              <Box sx={{ position: 'relative', px: { xs: 2, md: 6 } }}>
                {/* Hidden container used by makeCanvas to snapshot the card */}
                <Box id="temp" sx={{ overflow: 'hidden', height: 0 }} />
                {!queueProgress && !drawing && loadingPhase === 'idle' && (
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
                {/* Live card canvas or placeholder */}
                {showCanvas ? (
                  <Zoom in={showCanvas} timeout={600}>
                    <Box sx={{ position: 'relative' }}>
                      <CardDisplay showFrame={false} />
                      {pendingReveal && (
                        <Fade in={!!pendingReveal}>
                          <Box
                            onClick={revealPending}
                            sx={{
                              position: 'absolute', 
                              inset: 0, 
                              display: 'flex', 
                              alignItems: 'center', 
                              justifyContent: 'center',
                              background: 'linear-gradient(45deg, rgba(25, 118, 210, 0.9), rgba(156, 39, 176, 0.9))',
                              backdropFilter: 'blur(8px)',
                              color: '#fff',
                              cursor: 'pointer',
                              textAlign: 'center',
                              borderRadius: 2,
                              transition: 'all 0.3s ease',
                              '&:hover': {
                                background: 'linear-gradient(45deg, rgba(25, 118, 210, 0.95), rgba(156, 39, 176, 0.95))',
                                transform: 'scale(1.02)',
                                boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
                              },
                            }}
                          >
                            <Stack spacing={2} alignItems="center">
                              <Box
                                sx={{
                                  width: 80,
                                  height: 80,
                                  borderRadius: '50%',
                                  background: 'rgba(255,255,255,0.2)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '2rem',
                                  animation: 'pulse 2s infinite',
                                  '@keyframes pulse': {
                                    '0%': { transform: 'scale(1)', opacity: 1 },
                                    '50%': { transform: 'scale(1.1)', opacity: 0.8 },
                                    '100%': { transform: 'scale(1)', opacity: 1 },
                                  },
                                }}
                              >
                                🎴
                              </Box>
                              <Stack spacing={1} alignItems="center">
                                <Typography variant="h5" sx={{ fontWeight: 700, textShadow: '2px 2px 4px rgba(0,0,0,0.5)' }}>
                                  Ready to Reveal!
                                </Typography>
                                <Typography variant="body2" sx={{ opacity: 0.9, textShadow: '1px 1px 2px rgba(0,0,0,0.5)' }}>
                                  Press Enter or click to reveal your card
                                </Typography>
                                <Typography variant="caption" sx={{ 
                                  opacity: 0.7, 
                                  animation: 'blink 1.5s infinite',
                                  '@keyframes blink': {
                                    '0%, 50%': { opacity: 0.7 },
                                    '75%': { opacity: 0.3 },
                                  },
                                }}>
                                  ✨ Tap to discover ✨
                                </Typography>
                              </Stack>
                            </Stack>
                          </Box>
                        </Fade>
                      )}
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
                ) : (
                  <Fade in={!showCanvas && loadingPhase === 'idle'}>
                    <Box
                      onClick={pendingReveal ? revealPending : undefined}
                      sx={{
                        userSelect: 'none',
                        cursor: pendingReveal ? 'pointer' : 'default',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minHeight: { xs: 420, md: 540 },
                        mt: 1,
                        position: 'relative',
                      }}
                    >
                      {/* Decorative booster pack placeholder */}
                      <Box
                        sx={{
                          position: 'relative',
                          width: { xs: 260, md: 340 },
                          height: { xs: 400, md: 520 },
                          borderRadius: 2,
                          overflow: 'hidden',
                          boxShadow: '0 20px 50px rgba(0,0,0,0.3), 0 8px 20px rgba(0,0,0,0.2)',
                          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 25%, #f093fb 50%, #f5576c 75%, #4facfe 100%)',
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
                      {/* Top crimp */}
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
                      {/* Bottom crimp */}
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
                        {/* Center emblem */}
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
                              🎴
                            </Box>
                            <Typography variant="overline" sx={{ 
                              letterSpacing: 2, 
                              opacity: 0.9, 
                              fontWeight: 600,
                              fontSize: { xs: '0.65rem', md: '0.75rem' }
                            }}>
                              POKÉMON AI
                            </Typography>
                            <Typography variant="h5" sx={{ 
                              fontWeight: 900, 
                              textShadow: '0 3px 8px rgba(0,0,0,0.3)',
                              background: 'linear-gradient(45deg, #1976d2, #9c27b0)',
                              WebkitBackgroundClip: 'text',
                              WebkitTextFillColor: 'transparent',
                              fontSize: { xs: '1.25rem', md: '1.5rem' }
                            }}>
                              Booster
                            </Typography>
                            <Typography variant="caption" sx={{ 
                              opacity: 0.8, 
                              fontWeight: 500,
                              fontSize: { xs: '0.65rem', md: '0.75rem' }
                            }}>
                              AI Generated Cards
                            </Typography>
                          </Stack>
                        </Box>
                        {/* Corner ribbon */}
                        <Box
                          sx={{
                            position: 'absolute',
                            top: 35,
                            right: -55,
                            width: 200,
                            transform: 'rotate(38deg)',
                            background: 'linear-gradient(90deg, #ff6b6b, #feca57, #48dbfb)',
                            color: '#fff',
                            boxShadow: '0 6px 15px rgba(0,0,0,0.3)',
                            textAlign: 'center',
                            py: 0.75,
                            textShadow: '0 2px 4px rgba(0,0,0,0.5)',
                          }}
                        >
                          <Typography variant="caption" sx={{ fontWeight: 900, letterSpacing: 1.5, fontSize: '0.7rem' }}>
                            ✨ AI POWERED ✨
                          </Typography>
                        </Box>
                        {/* Floating particles effect */}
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

export default BoosterPage;


