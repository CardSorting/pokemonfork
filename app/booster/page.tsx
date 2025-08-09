'use client';

import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Avatar, Box, Button, Card as MuiCard, CardContent, CircularProgress, Grid, LinearProgress, Snackbar, Stack, Tooltip, Typography } from '@mui/material';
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
    const json = await drawOnce();
    if (json) setPendingReveal(json);
    setDrawing(false);
  }, [drawOnce, applyCardToEditor]);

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
        <Grid item xs={12} md={7} lg={8}>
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
                <Typography color="error" sx={{ mb: 2 }}>{error}</Typography>
              )}

              <Box sx={{ position: 'relative', px: { xs: 2, md: 6 } }}>
                {/* Hidden container used by makeCanvas to snapshot the card */}
                <Box id="temp" sx={{ overflow: 'hidden', height: 0 }} />
                {!queueProgress && !drawing && (
                  <Typography variant="body1" color="text.secondary">
                    Click "Open Booster Card" to draw a single card with pack-like rarity distribution over time.
                  </Typography>
                )}
                {drawing && (
                  <Box sx={{ position: 'absolute', top: 8, right: 8 }}>
                    <CircularProgress size={24} />
                  </Box>
                )}
                {/* Live card canvas or placeholder */}
                {showCanvas ? (
                  <Box sx={{ position: 'relative' }}>
                    <CardDisplay showFrame={false} />
                    {pendingReveal && (
                      <Box
                        onClick={revealPending}
                        sx={{
                          position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                          background:
                            'repeating-linear-gradient(45deg, rgba(0,0,0,0.6), rgba(0,0,0,0.6) 10px, rgba(255,255,255,0.06) 10px, rgba(255,255,255,0.06) 20px)',
                          color: '#fff',
                          cursor: 'pointer',
                          textAlign: 'center',
                        }}
                      >
                        <Stack spacing={1} alignItems="center">
                          <Typography variant="h6">Ready to Reveal</Typography>
                          <Typography variant="body2" sx={{ opacity: 0.9 }}>Press Enter or click to reveal</Typography>
                        </Stack>
                      </Box>
                    )}
                    {lastRarity === 'rare' && (
                      <Box sx={{ position: 'absolute', top: 8, left: 8, background: 'rgba(255,215,0,0.2)', border: '1px solid rgba(255,215,0,0.8)', px: 1, py: 0.5, borderRadius: 1 }}>
                        <Typography variant="caption" sx={{ fontWeight: 700 }}>Rare hit!</Typography>
                      </Box>
                    )}
                  </Box>
                ) : (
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
                        width: { xs: 240, md: 320 },
                        height: { xs: 380, md: 500 },
                        borderRadius: 1,
                        overflow: 'hidden',
                        boxShadow: '0 16px 40px rgba(0,0,0,0.25), 0 4px 12px rgba(0,0,0,0.15)',
                        background: 'linear-gradient(135deg, #4e54c8 0%, #8f94fb 35%, #ffb347 70%, #ffcc33 100%)',
                        '&::before': {
                          content: '""',
                          position: 'absolute',
                          inset: 0,
                          background:
                            'radial-gradient(circle at 30% 20%, rgba(255,255,255,0.25), transparent 45%), radial-gradient(circle at 70% 80%, rgba(255,255,255,0.2), transparent 55%)',
                        },
                        '&::after': {
                          // Shimmer pass
                          content: '""',
                          position: 'absolute',
                          top: 0,
                          left: '-60%',
                          width: '50%',
                          height: '100%',
                          transform: 'skewX(-20deg)',
                          background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.35), transparent)',
                          animation: 'sheen 3s linear infinite',
                        },
                        '@keyframes sheen': {
                          '0%': { left: '-60%' },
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
                          width: { xs: 140, md: 180 },
                          height: { xs: 140, md: 180 },
                          borderRadius: '50%',
                          background:
                            'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.85), rgba(255,255,255,0.3) 45%, rgba(255,255,255,0.08) 60%, rgba(0,0,0,0.2) 100%)',
                          boxShadow: '0 8px 24px rgba(0,0,0,0.25), inset 0 2px 8px rgba(255,255,255,0.4)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          textAlign: 'center',
                          p: 1.5,
                        }}
                      >
                        <Stack spacing={0.5} alignItems="center">
                          <Typography variant="overline" sx={{ letterSpacing: 2, opacity: 0.8 }}>
                            PLAYMORE
                          </Typography>
                          <Typography variant="h5" sx={{ fontWeight: 900, textShadow: '0 2px 6px rgba(0,0,0,0.25)' }}>
                            Booster
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Trading Cards
                          </Typography>
                        </Stack>
                      </Box>
                      {/* Corner ribbon */}
                      <Box
                        sx={{
                          position: 'absolute',
                          top: 30,
                          right: -50,
                          width: 180,
                          transform: 'rotate(35deg)',
                          background: 'linear-gradient(90deg, #ffd700, #ffb300)',
                          color: '#1a1a1a',
                          boxShadow: '0 4px 10px rgba(0,0,0,0.25)',
                          textAlign: 'center',
                          py: 0.5,
                        }}
                      >
                        <Typography variant="caption" sx={{ fontWeight: 800, letterSpacing: 1 }}>
                          Limited Edition
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                )}
              </Box>
            </CardContent>
          </MuiCard>
        </Grid>

        <Grid item xs={12} md={5} lg={4}>
          <MuiCard sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 1.5 }}>Recent Draws</Typography>
              {!history.length && <Typography variant="body2" color="text.secondary">No cards drawn yet.</Typography>}
              {queueProgress && (
                <Stack spacing={1.25}>
                  <Box>
                    <LinearProgress variant="determinate" value={progressPercent} sx={{ mb: 0.5 }} />
                    <Typography variant="caption" color="text.secondary">
                      {queueProgress.nextIndex}/{queueProgress.totalInQueue} in current sequence
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', mb: 1 }}>
                    <Typography variant="caption" color="text.secondary">
                      Opens: {sessionStats.total}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Rare: {sessionStats.rare}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Uncommon: {sessionStats.uncommon}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Common: {sessionStats.common}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Streak since rare: {sessionStats.sinceRare}
                    </Typography>
                  </Box>
                  {history.map((h) => (
                    <Box
                      key={`${h.index}-${h.ts}`}
                      sx={{ p: 1, borderRadius: 1, border: '1px solid', borderColor: 'divider', transition: 'all 200ms ease', cursor: 'pointer', '&:hover': { backgroundColor: 'action.hover' } }}
                      onClick={() => applyCardToEditor(h.card, h.image || undefined)}
                    >
                      <Stack direction="row" spacing={1.25} alignItems="center" justifyContent="space-between">
                        <Stack direction="row" spacing={1.25} alignItems="center">
                          {h.image ? (
                            <Avatar variant="rounded" src={h.image} alt={h.pokemonName} sx={{ width: 40, height: 56, bgcolor: 'transparent' }} />
                          ) : (
                            <Avatar variant="rounded" sx={{ width: 40, height: 56, fontSize: 10 }}>No Img</Avatar>
                          )}
                          <Stack>
                            <Typography variant="subtitle2" noWrap>{h.pokemonName}</Typography>
                            <Typography variant="caption" color="text.secondary">{rarityLabelMap[h.rarity]}</Typography>
                          </Stack>
                        </Stack>
                        <Typography variant="caption" color="text.secondary">#{h.index}</Typography>
                      </Stack>
                    </Box>
                  ))}
                </Stack>
              )}
            </CardContent>
          </MuiCard>
        </Grid>
      </Grid>

      <Snackbar
        open={snackOpen}
        autoHideDuration={3000}
        onClose={() => setSnackOpen(false)}
        message={snackText}
      />
    </>
  );
};

export default BoosterPage;


