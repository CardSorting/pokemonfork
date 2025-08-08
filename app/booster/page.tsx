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

type SingleDrawResponse = {
  success: boolean;
  rarity: BoosterSlot;
  pokemonName: string;
  card: GeneratedCard;
  image: string | null;
  createdCardId: number;
  nextIndex: number;
  totalInQueue: number;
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
  const [drawing, setDrawing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<Array<{ index: number; rarity: BoosterSlot; pokemonName: string; image?: string | null }>>([]);
  const [queueProgress, setQueueProgress] = useState<{ nextIndex: number; totalInQueue: number } | null>(null);
  const applyCardToEditor = useApplyCardToEditor();
  const appliedCountRef = useRef<number>(0);

  const openSingle = useCallback(async () => {
    if (!user?.id) {
      setError('Please sign in to open a pack.');
      return;
    }
    try {
      setError(null);
      setDrawing(true);
      const res = await fetch('/api/booster-open', { method: 'POST', cache: 'no-store' });
      if (!res.ok) throw new Error(`Failed to open card: ${res.status}`);
      const json = (await res.json()) as SingleDrawResponse;
      // Apply to editor
      applyCardToEditor(json.card, json.image);
      appliedCountRef.current += 1;
      setHistory((prev) => [{ index: appliedCountRef.current, rarity: json.rarity, pokemonName: json.pokemonName, image: json.image }, ...prev].slice(0, 20));
      setQueueProgress({ nextIndex: json.nextIndex, totalInQueue: json.totalInQueue });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setDrawing(false);
    }
  }, [user?.id, applyCardToEditor]);

  const currentIndex = useMemo(() => (history.length ? history[0].index : -1), [history]);
  const progressPercent = useMemo(() => {
    if (!queueProgress) return 0;
    if (!queueProgress.totalInQueue) return 0;
    return (queueProgress.nextIndex / queueProgress.totalInQueue) * 100;
  }, [queueProgress]);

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
                  <Button variant="contained" onClick={openSingle} disabled={drawing || !user?.id}>
                    {drawing ? 'Opening…' : 'Open Booster Card'}
                  </Button>
                  <Button component={Link} href="/booster/collection" variant="text">My Booster Collection</Button>
                </Stack>
              </Stack>

              {error && (
                <Typography color="error" sx={{ mb: 2 }}>{error}</Typography>
              )}

              <Box sx={{ position: 'relative', px: { xs: 2, md: 6 } }}>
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
                {/* Live card canvas */}
                <CardDisplay />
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
                  {history.map((h) => (
                    <Box key={h.index} sx={{ p: 1.5, borderRadius: 1, border: '1px solid', borderColor: 'divider', transition: 'all 200ms ease', cursor: 'pointer' }}
                      onClick={() => applyCardToEditor(undefined as any, h.image || undefined)}
                    >
                      <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
                        <Stack>
                          <Typography variant="subtitle2">{h.pokemonName}</Typography>
                          <Typography variant="caption" color="text.secondary">{rarityLabelMap[h.rarity]}</Typography>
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
    </>
  );
};

export default BoosterPage;


