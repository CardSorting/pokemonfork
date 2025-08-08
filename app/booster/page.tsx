'use client';

import { FC, useCallback, useMemo, useRef, useState } from 'react';
import { Box, Button, Card as MuiCard, CardContent, CircularProgress, Grid, Stack, Typography } from '@mui/material';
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

type BoosterCard = {
  index: number;
  slot: BoosterSlot;
  pokemonName: string;
  card?: GeneratedCard;
  image?: string | null; // data URL
  error?: string;
};

type BoosterResponse = {
  success: boolean;
  openedAt: string;
  packSize: number;
  cards: BoosterCard[];
};

const rarityLabelMap: Record<BoosterSlot, string> = {
  common: 'Common',
  uncommon: 'Uncommon',
  rare: 'Rare',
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
  const [loading, setLoading] = useState(false);
  const [revealing, setRevealing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pack, setPack] = useState<BoosterResponse | null>(null);
  const [revealedIndexes, setRevealedIndexes] = useState<number[]>([]);
  const applyCardToEditor = useApplyCardToEditor();
  const abortRef = useRef<{ aborted: boolean }>({ aborted: false });

  const sortedCards = useMemo(() => pack?.cards ?? [], [pack?.cards]);

  const openPack = useCallback(async () => {
    try {
      setError(null);
      setLoading(true);
      setRevealedIndexes([]);
      abortRef.current.aborted = false;
      const res = await fetch('/api/booster-pack', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ packSize: 10, includeImages: true }),
        cache: 'no-store',
      });
      if (!res.ok) throw new Error(`Failed to open pack: ${res.status}`);
      const json = (await res.json()) as BoosterResponse;
      setPack(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, []);

  const revealSequentially = useCallback(async () => {
    if (!pack?.cards?.length) return;
    setRevealing(true);
    setRevealedIndexes([]);
    abortRef.current.aborted = false;

    for (let i = 0; i < pack.cards.length; i += 1) {
      if (abortRef.current.aborted) break;
      const c = pack.cards[i];
      applyCardToEditor(c.card, c.image);
      setRevealedIndexes((prev) => (prev.includes(i) ? prev : [...prev, i]));
      // Small delay for reveal effect
      // eslint-disable-next-line no-await-in-loop
      await new Promise((r) => setTimeout(r, 700));
    }

    setRevealing(false);
  }, [pack?.cards, applyCardToEditor]);

  const stopReveal = useCallback(() => {
    abortRef.current.aborted = true;
    setRevealing(false);
  }, []);

  const currentIndex = useMemo(() => (revealedIndexes.length ? revealedIndexes[revealedIndexes.length - 1] : -1), [revealedIndexes]);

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
                  <Button variant="contained" onClick={openPack} disabled={loading || revealing}>
                    {loading ? 'Opening…' : 'Open Pack'}
                  </Button>
                  <Button
                    variant="outlined"
                    onClick={revealSequentially}
                    disabled={revealing || !pack || loading}
                  >
                    Reveal Sequentially
                  </Button>
                  {revealing && (
                    <Button color="error" variant="text" onClick={stopReveal}>Stop</Button>
                  )}
                </Stack>
              </Stack>

              {error && (
                <Typography color="error" sx={{ mb: 2 }}>{error}</Typography>
              )}

              <Box sx={{ position: 'relative', px: { xs: 2, md: 6 } }}>
                {!pack && !loading && (
                  <Typography variant="body1" color="text.secondary">
                    Click "Open Pack" to generate a new booster. Then "Reveal Sequentially" to render each card
                    on the live canvas.
                  </Typography>
                )}
                {(loading || revealing) && (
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
              <Typography variant="h6" sx={{ mb: 2 }}>Pack Contents</Typography>
              {!pack && <Typography variant="body2" color="text.secondary">No pack opened yet.</Typography>}
              {pack && (
                <Stack spacing={1}>
                  {sortedCards.map((c) => {
                    const isRevealed = revealedIndexes.includes(c.index);
                    return (
                      <Box
                        key={c.index}
                        sx={{
                          p: 1.5,
                          borderRadius: 1,
                          border: '1px solid',
                          borderColor: isRevealed ? 'primary.main' : 'divider',
                          backgroundColor: isRevealed ? 'action.hover' : 'transparent',
                          transition: 'all 200ms ease',
                          cursor: 'pointer',
                        }}
                        onClick={() => {
                          applyCardToEditor(c.card, c.image);
                          if (!isRevealed) setRevealedIndexes((prev) => [...prev, c.index]);
                        }}
                      >
                        <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
                          <Stack>
                            <Typography variant="subtitle2">{c.pokemonName}</Typography>
                            <Typography variant="caption" color="text.secondary">
                              {rarityLabelMap[c.slot]}
                            </Typography>
                          </Stack>
                          <Stack direction="row" spacing={1} alignItems="center">
                            {!isRevealed && <Typography variant="caption">Hidden</Typography>}
                            {isRevealed && <Typography variant="caption" color="primary">Revealed</Typography>}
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


