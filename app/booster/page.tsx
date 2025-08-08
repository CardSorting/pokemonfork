'use client';

import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Box, Button, Card as MuiCard, CardContent, CircularProgress, Grid, LinearProgress, Stack, Typography } from '@mui/material';
import Link from 'next/link';
import Routes from '@routes';
import { useUser } from '@stackframe/stack';
import CardDisplay from '@cardEditor/cardStyles/components/CardDisplay';
import { SEO } from '@layout';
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

type BoosterJobStatus = 'queued' | 'processing' | 'completed' | 'failed' | 'canceled';
type BoosterItemStatus = 'queued' | 'generating_card' | 'generating_image' | 'saving' | 'completed' | 'failed';

type BoosterJob = {
  id: number;
  userId: string;
  status: BoosterJobStatus;
  totalItems: number;
  completedItems: number;
  error?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

type BoosterJobItem = {
  id: number;
  jobId: number;
  index: number;
  slot: BoosterSlot | string;
  pokemonName: string;
  status: BoosterItemStatus;
  cardJson?: GeneratedCard | null;
  imageDataUrl?: string | null;
  createdCardId?: number | null;
  error?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

const rarityLabelMap: Record<BoosterSlot, string> = {
  common: 'Common',
  uncommon: 'Uncommon',
  rare: 'Rare',
};

const TYPE_ID_TO_NAME: Record<number, string> = {
  1: 'Grass',
  2: 'Fire',
  3: 'Water',
  4: 'Lightning',
  5: 'Psychic',
  6: 'Fighting',
  7: 'Dark',
  8: 'Metal',
  9: 'Dragon',
  10: 'Fairy',
  11: 'Colorless',
};

const SUBTYPE_ID_TO_NAME: Record<number, string> = {
  1: 'Basic',
  2: 'Stage1',
  3: 'Stage2',
  4: 'V',
  5: 'VMAX',
  6: 'VSTAR',
};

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
  const [creating, setCreating] = useState(false);
  const [polling, setPolling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [job, setJob] = useState<BoosterJob | null>(null);
  const [items, setItems] = useState<BoosterJobItem[]>([]);
  const [revealedIndexes, setRevealedIndexes] = useState<number[]>([]);
  const applyCardToEditor = useApplyCardToEditor();
  const intervalRef = useRef<number | null>(null);
  const appliedItemIdsRef = useRef<Set<number>>(new Set());

  const sortedItems = useMemo(() => {
    return [...items].sort((a, b) => a.index - b.index);
  }, [items]);

  const clearPolling = useCallback(() => {
    if (intervalRef.current) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setPolling(false);
  }, []);

  const createJob = useCallback(async () => {
    if (!user?.id) {
      setError('Please sign in to open a pack.');
      return;
    }
    try {
      setError(null);
      setCreating(true);
      setRevealedIndexes([]);
      appliedItemIdsRef.current.clear();
      setJob(null);
      setItems([]);

      const res = await fetch('/api/booster-jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ packSize: 10 }),
        cache: 'no-store',
      });
      if (!res.ok) throw new Error(`Failed to create job: ${res.status}`);
      const json = (await res.json()) as { success: boolean; jobId: number };
      if (!json?.jobId) throw new Error('Invalid job response');

      // Immediately load first status and start polling
      const loadStatus = async () => {
        const s = await fetch(`/api/booster-jobs?jobId=${json.jobId}`, { cache: 'no-store' });
        if (s.ok) {
          const sj = (await s.json()) as { job: BoosterJob; items: BoosterJobItem[] };
          setJob(sj.job);
          setItems(sj.items);
        }
      };
      await loadStatus();

      setPolling(true);
      intervalRef.current = window.setInterval(async () => {
        try {
          // advance one item
          await fetch(`/api/booster-jobs/${json.jobId}/tick`, { method: 'POST', cache: 'no-store' });
          // then fetch latest status
          const statusRes = await fetch(`/api/booster-jobs?jobId=${json.jobId}`, { cache: 'no-store' });
          if (!statusRes.ok) return;
          const statusJson = (await statusRes.json()) as { job: BoosterJob; items: BoosterJobItem[] };
          setJob(statusJson.job);
          setItems(statusJson.items);

          // Auto-apply any newly completed items to the editor, in index order
          const newlyCompleted = statusJson.items
            .filter((i) => i.status === 'completed' && !appliedItemIdsRef.current.has(i.id))
            .sort((a, b) => a.index - b.index);

          for (const it of newlyCompleted) {
            appliedItemIdsRef.current.add(it.id);
            if (typeof it.index === 'number') {
              setRevealedIndexes((prev) => (prev.includes(it.index) ? prev : [...prev, it.index]));
            }
            // apply to editor
            applyCardToEditor(it.cardJson as any, it.imageDataUrl || undefined);
          }

          if (statusJson.job.status === 'completed' || statusJson.job.status === 'failed') {
            clearPolling();
          }
        } catch (e) {
          // swallow transient errors; show only once
        }
      }, 1000);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setCreating(false);
    }
  }, [user?.id, applyCardToEditor, clearPolling]);

  // Cleanup on unmount
  useEffect(() => {
    return () => clearPolling();
  }, [clearPolling]);

  const stopPolling = useCallback(() => {
    clearPolling();
  }, [clearPolling]);

  const currentIndex = useMemo(() => (revealedIndexes.length ? revealedIndexes[revealedIndexes.length - 1] : -1), [revealedIndexes]);
  const progressPercent = useMemo(() => {
    if (!job) return 0;
    if (!job.totalItems) return 0;
    const clamped = Math.max(0, Math.min(job.totalItems, job.completedItems));
    return (clamped / job.totalItems) * 100;
  }, [job]);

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
                  <Button variant="contained" onClick={createJob} disabled={creating || polling || !user?.id}>
                    {creating ? 'Starting…' : 'Open Pack'}
                  </Button>
                  {polling && (
                    <Button color="error" variant="outlined" onClick={stopPolling}>Stop</Button>
                  )}
                  <Button component={Link} href="/booster/collection" variant="text">My Booster Collection</Button>
                </Stack>
              </Stack>

              {error && (
                <Typography color="error" sx={{ mb: 2 }}>{error}</Typography>
              )}

              <Box sx={{ position: 'relative', px: { xs: 2, md: 6 } }}>
                {!job && !creating && (
                  <Typography variant="body1" color="text.secondary">
                    Click "Open Pack" to begin a queued booster generation job. Cards will complete one-by-one and be applied to the live canvas.
                  </Typography>
                )}
                {(creating || polling) && (
                  <Box sx={{ position: 'absolute', top: 8, right: 8 }}>
                    <CircularProgress size={24} />
                  </Box>
                )}
                {/* Live card canvas */}
                <CardDisplay />
              </Box>
            </CardContent>
          </MuiCard>
        </Grid>

        <Grid item xs={12} md={5} lg={4}>
          <MuiCard sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 1.5 }}>Pack Contents</Typography>
              {!job && <Typography variant="body2" color="text.secondary">No pack opened yet.</Typography>}
              {job && (
                <Stack spacing={1.25}>
                  <Box>
                    <LinearProgress variant="determinate" value={progressPercent} sx={{ mb: 0.5 }} />
                    <Typography variant="caption" color="text.secondary">
                      {job.completedItems}/{job.totalItems} completed — Status: {job.status}
                    </Typography>
                  </Box>
                  {sortedItems.map((it) => {
                    const isRevealed = revealedIndexes.includes(it.index);
                    const statusLabel = it.status.replace(/_/g, ' ');
                    return (
                      <Box
                        key={it.id}
                        sx={{
                          p: 1.5,
                          borderRadius: 1,
                          border: '1px solid',
                          borderColor: isRevealed ? 'primary.main' : 'divider',
                          backgroundColor: isRevealed ? 'action.hover' : 'transparent',
                          transition: 'all 200ms ease',
                          cursor: it.status === 'completed' ? 'pointer' : 'default',
                          opacity: it.status === 'failed' ? 0.6 : 1,
                        }}
                        onClick={() => {
                          if (it.status === 'completed') {
                            applyCardToEditor(it.cardJson as any, it.imageDataUrl || undefined);
                            if (!isRevealed) setRevealedIndexes((prev) => [...prev, it.index]);
                          }
                        }}
                      >
                        <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
                          <Stack>
                            <Typography variant="subtitle2">{it.pokemonName}</Typography>
                            <Typography variant="caption" color="text.secondary">
                              {rarityLabelMap[(it.slot as BoosterSlot) || 'common']}
                            </Typography>
                          </Stack>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Typography variant="caption" color={it.status === 'completed' ? 'primary' : 'text.secondary'}>{statusLabel}</Typography>
                            {isRevealed && it.status === 'completed' && (
                              <Typography variant="caption" color="primary">Revealed</Typography>
                            )}
                          </Stack>
                        </Stack>
                      </Box>
                    );
                  })}
                </Stack>
              )}
            </CardContent>
          </MuiCard>
        </Grid>
      </Grid>
    </>
  );
};

export default BoosterPage;


