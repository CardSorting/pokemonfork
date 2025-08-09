'use client';

import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Avatar, Box, Button, Card as MuiCard, CardContent, CircularProgress, Grid, LinearProgress, Snackbar, Stack, Tooltip, Typography, Fade, Zoom, keyframes } from '@mui/material';
import Link from 'next/link';
import { useUser } from '@stackframe/stack';
import CardDisplay from '@cardEditor/cardStyles/components/CardDisplay';
import { makeCanvas } from '@cardEditor/cardOptions/components/atoms/CardDownloader/utils';
import { cardId, cardImgWidth, cardImgHeight } from '@cardEditor/cardStyles';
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
      console.log('=== APPLYING CARD TO EDITOR ===');
      console.log('Generated card data:', generated);
      console.log('Image data URL length:', imageDataUrl ? imageDataUrl.length : 0);
      
      if (!generated) return;

      // Relations - IDs
      if (generated.supertypeId) {
        console.log('Setting supertypeId:', generated.supertypeId);
        stateSetter('supertypeId')(generated.supertypeId);
      }
      if (generated.typeId) {
        console.log('Setting typeId:', generated.typeId);
        stateSetter('typeId')(generated.typeId);
      }
      if (generated.subtypeId != null) stateSetter('subtypeId')(generated.subtypeId || undefined);
      if (generated.variationId != null) stateSetter('variationId')(generated.variationId || undefined);
      if (generated.rarityId != null) stateSetter('rarityId')(generated.rarityId || undefined);
      if (generated.weaknessTypeId != null)
        stateSetter('weaknessTypeId')(generated.weaknessTypeId || undefined);
      if (generated.resistanceTypeId != null)
        stateSetter('resistanceTypeId')(generated.resistanceTypeId || undefined);

      // Primary fields
      if (generated.name) {
        console.log('Setting name:', generated.name);
        setName(generated.name);
      }
      setSubname(generated.subname || undefined);
      if (typeof generated.hitpoints === 'number') {
        console.log('Setting hitpoints:', generated.hitpoints);
        setHitpoints(generated.hitpoints);
      }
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
      if (imageDataUrl) {
        console.log('Setting background image with length:', imageDataUrl.length);
        setBackgroundImg({ src: imageDataUrl });
      }
      
      console.log('=== FINISHED APPLYING CARD TO EDITOR ===');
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
  const [isRevealing, setIsRevealing] = useState(false);
  const [snackOpen, setSnackOpen] = useState(false);
  const [snackText, setSnackText] = useState<string>('');
  const [loadingPhase, setLoadingPhase] = useState<'idle' | 'opening' | 'generating' | 'ready'>('idle');
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [loadingStep, setLoadingStep] = useState(0);
  const [dynamicMessage, setDynamicMessage] = useState('');
  const applyCardToEditor = useApplyCardToEditor();
  const cardOptions = useCardOptions();
  const appliedCountRef = useRef<number>(0);
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const messageIntervalRef = useRef<NodeJS.Timeout | null>(null);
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

  // Dynamic loading messages for each phase
  const loadingMessages = {
    opening: [
      'Unsealing the foil wrapper...',
      'Revealing the card pack...',
      'Opening with care...',
      'Almost ready to peek inside...'
    ],
    generating: [
      'AI analyzing card parameters...',
      'Generating unique Pokémon...',
      'Creating artwork and stats...',
      'Adding special abilities...',
      'Finalizing card design...',
      'Applying finishing touches...',
      'Card generation complete!'
    ]
  };

  // Clean up intervals
  const clearIntervals = useCallback(() => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
    if (messageIntervalRef.current) {
      clearInterval(messageIntervalRef.current);
      messageIntervalRef.current = null;
    }
  }, []);

  // Start progressive loading animation
  const startProgressiveLoading = useCallback((phase: 'opening' | 'generating') => {
    const messages = loadingMessages[phase];
    const totalDuration = phase === 'opening' ? 800 : 8000; // Extended generating time to prevent premature completion
    const maxProgress = phase === 'generating' ? 90 : 100; // Stop at 90% for generating to wait for API
    const progressSteps = maxProgress;
    const progressInterval = totalDuration / progressSteps;
    const messageInterval = totalDuration / messages.length;
    
    let currentProgress = 0;
    let currentMessageIndex = 0;
    
    setLoadingProgress(0);
    setLoadingStep(0);
    setDynamicMessage(messages[0]);
    
    // Progress animation
    progressIntervalRef.current = setInterval(() => {
      currentProgress += 1;
      setLoadingProgress(currentProgress);
      
      if (currentProgress >= maxProgress) {
        clearInterval(progressIntervalRef.current!);
        progressIntervalRef.current = null;
      }
    }, progressInterval);
    
    // Message rotation
    messageIntervalRef.current = setInterval(() => {
      currentMessageIndex = (currentMessageIndex + 1) % messages.length;
      setDynamicMessage(messages[currentMessageIndex]);
      setLoadingStep(currentMessageIndex);
    }, messageInterval);
    
  }, [loadingMessages]);

  const openSingle = useCallback(async () => {
    setDrawing(true);
    setLoadingPhase('opening');
    setError(null);
    
    // Start opening phase animation
    startProgressiveLoading('opening');
    
    // Opening pack animation phase
    const openingTimeout = setTimeout(() => {
      clearIntervals();
      setLoadingPhase('generating');
      startProgressiveLoading('generating');
    }, 800);
    
    try {
      const json = await drawOnce();
      
      // Clear the opening timeout if API completes quickly
      clearTimeout(openingTimeout);
      clearIntervals();
      
      if (json) {
        setLoadingPhase('ready');
        setLoadingProgress(100);
        setDynamicMessage('Your card is ready to reveal!');
        setPendingReveal(json);
      } else {
        setLoadingPhase('idle');
        setLoadingProgress(0);
      }
    } catch (error) {
      clearTimeout(openingTimeout);
      clearIntervals();
      setLoadingPhase('idle');
      setLoadingProgress(0);
    }
    
    setDrawing(false);
  }, [drawOnce, startProgressiveLoading, clearIntervals]);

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
    if (!pendingReveal || isRevealing) return;
    
    setIsRevealing(true);
    
    // Add a delay to show the flip animation
    setTimeout(() => {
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
      setIsRevealing(false);
      setLoadingPhase('idle');
      setLoadingProgress(0);
      setDynamicMessage('');
      clearIntervals();
    }, 800); // Delay for flip animation

    // After applying to editor, render full card canvas and persist complete card state to gallery
    if (pendingReveal.createdCardId) {
      // Allow DOM to update before snapshotting - increased delay to ensure editor state is fully applied
      setTimeout(async () => {
        try {
          console.log('Attempting to create canvas for cardId:', cardId);
          console.log('Looking for elements:', {
            tempElement: !!document.querySelector('#temp'),
            cardElement: !!document.querySelector(`#${cardId}`),
            cardElementContent: document.querySelector(`#${cardId}`) ? 'Found' : 'Not found'
          });
          
          const canvas = await makeCanvas(cardId);
          if (!canvas) {
            console.error('makeCanvas returned null/undefined');
            return;
          }
          console.log('Canvas created successfully:', { width: canvas.width, height: canvas.height });
          
          const dataUrl = canvas.toDataURL('image/png', 1);
          console.log('DataURL generated, length:', dataUrl.length);
          
          // Build the card editor state directly from the generated card data
          // This ensures we capture the actual applied data instead of waiting for React state updates
          const generated = pendingReveal.card;
          const cardEditorState = {
            name: generated.name || '',
            subname: generated.subname || '',
            backgroundImg: pendingReveal.image ? { src: pendingReveal.image } : cardOptions.backgroundImg,
            imgLayer1: cardOptions.imgLayer1,
            imgLayer2: cardOptions.imgLayer2,
            customSetIconSrc: cardOptions.customSetIconSrc,
            customTypeImgSrc: cardOptions.customTypeImgSrc,
            typeImgAmount: cardOptions.typeImgAmount,
            cardNumber: generated.cardNumber || '',
            totalInSet: generated.totalInSet || '',
            hitpoints: generated.hitpoints || '',
            illustrator: generated.illustrator || '',
            weaknessAmount: cardOptions.weaknessAmount,
            resistanceAmount: cardOptions.resistanceAmount,
            retreatCost: generated.retreatCost || cardOptions.retreatCost,
            prevolveName: cardOptions.prevolveName,
            prevolveImgSrc: cardOptions.prevolveImgSrc,
            dexStats: generated.dexStats || '',
            dexEntry: generated.dexEntry || '',
            description: generated.description || '',
            hasAbility: !!generated?.hasAbility && !!generated?.ability,
            ability: generated.ability ? {
              name: generated.ability.name,
              description: generated.ability.description,
            } : { name: '', description: '' },
            move1: generated.move1 ? {
              name: generated.move1.name,
              description: generated.move1.description,
              damageAmount: generated.move1.damageAmount ?? '',
              damageModifier: generated.move1.damageModifier || undefined,
              energyCost: generated.move1.energyCost || [],
            } : { name: '', description: '', damageAmount: '', energyCost: [] },
            hasMove2: !!generated?.hasMove2 && !!generated?.move2,
            move2: (!!generated?.hasMove2 && generated.move2) ? {
              name: generated.move2.name,
              description: generated.move2.description,
              damageAmount: generated.move2.damageAmount ?? '',
              damageModifier: generated.move2.damageModifier || undefined,
              energyCost: generated.move2.energyCost || [],
            } : { name: '', description: '', damageAmount: '', energyCost: [] },
            // Relations - use generated data if available, fallback to current context
            baseSetId: cardOptions.baseSetId,
            supertypeId: generated.supertypeId || cardOptions.supertypeId,
            typeId: generated.typeId || cardOptions.typeId,
            subtypeId: generated.subtypeId || cardOptions.subtypeId,
            rarityId: generated.rarityId || cardOptions.rarityId,
            variationId: generated.variationId || cardOptions.variationId,
            weaknessTypeId: generated.weaknessTypeId || cardOptions.weaknessTypeId,
            resistanceTypeId: generated.resistanceTypeId || cardOptions.resistanceTypeId,
            setIconId: cardOptions.setIconId,
            typeImgId: cardOptions.typeImgId,
            rotationIconId: cardOptions.rotationIconId,
            rarityIconId: cardOptions.rarityIconId,
          };
          
          // Update card with complete rendered card image, preserve generated images, and save card editor state
          const existingImageData = pendingReveal.image ? {
            generated: pendingReveal.images || [pendingReveal.image]
          } : {};
          
          console.log('=== BOOSTER CARD UPDATE DEBUG ===');
          console.log('cardOptions object keys:', Object.keys(cardOptions));
          console.log('cardOptions.name:', cardOptions.name);
          console.log('cardOptions.backgroundImg:', cardOptions.backgroundImg);
          console.log('cardEditorState being prepared:', cardEditorState);
          console.log('cardEditorState keys:', Object.keys(cardEditorState));
          console.log('About to save card update:', {
            cardId: pendingReveal.createdCardId,
            imageDataSize: dataUrl ? dataUrl.length : 0,
            cardEditorStateSize: JSON.stringify(cardEditorState).length
          });

          const updateResponse = await fetch(`/api/cards/${pendingReveal.createdCardId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              // Save the complete final rendered card image
              imageData: { 
                ...existingImageData,
                dataUrl, 
                width: canvas.width, 
                height: canvas.height 
              },
              // Save complete card editor state for reconstruction
              cardEditorState: cardEditorState
            }),
          });

          if (!updateResponse.ok) {
            console.error('Card update failed:', updateResponse.status, updateResponse.statusText);
            const errorText = await updateResponse.text();
            console.error('Error response:', errorText);
          } else {
            const updateResult = await updateResponse.json();
            console.log('Card update result:', updateResult);
            console.log('Update successful - cardEditorState should now be saved');
          }
        } catch (e) {
          console.error('Failed to update card image:', e);
          // Silent fail; leave original image
        }
      }, 1500); // Further increased delay to ensure card editor state is fully rendered
    }
  }, [pendingReveal, applyCardToEditor, isRevealing, cardOptions]);

  // Cleanup intervals on unmount
  useEffect(() => {
    return () => {
      clearIntervals();
    };
  }, [clearIntervals]);

  // Keyboard shortcuts: Space to open, Enter to reveal
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isBusy && !pendingReveal) {
        e.preventDefault();
        openSingle();
      } else if ((e.code === 'Enter' || e.code === 'NumpadEnter') && pendingReveal && !isRevealing) {
        e.preventDefault();
        revealPending();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openSingle, isBusy, pendingReveal, revealPending, isRevealing]);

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
                  <Tooltip title={!user?.id ? 'Sign in to open cards' : (pendingReveal ? (isRevealing ? 'Revealing...' : 'Reveal the card (Enter)') : 'Open a single card (Space)')}>
                    <span>
                      {pendingReveal ? (
                        <Button 
                          color="secondary" 
                          variant="contained" 
                          onClick={revealPending} 
                          disabled={!user?.id || isRevealing}
                          startIcon={isRevealing ? <CircularProgress size={16} color="inherit" /> : null}
                          sx={{
                            minWidth: 120,
                            boxShadow: '0 4px 16px rgba(156, 39, 176, 0.3)',
                            '&:hover': {
                              boxShadow: '0 6px 20px rgba(156, 39, 176, 0.4)',
                              transform: 'translateY(-1px)',
                            },
                            '&:disabled': {
                              opacity: 0.7,
                            },
                          }}
                        >
                          {isRevealing ? 'Revealing...' : '🎴 Reveal'}
                        </Button>
                      ) : (
                        <Button 
                          variant="contained" 
                          onClick={openSingle} 
                          disabled={isBusy || !user?.id}
                          startIcon={drawing ? <CircularProgress size={16} color="inherit" /> : null}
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
                          {drawing ? (
                            loadingPhase === 'opening' ? 'Opening…' :
                            loadingPhase === 'generating' ? 'Generating…' :
                            'Processing…'
                          ) : '🎴 Open Card'}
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

              {/* Enhanced Loading Phase Indicator */}
              {drawing && (
                <Fade in={drawing}>
                  <Box sx={{ mb: 4, textAlign: 'center' }}>
                    <Stack spacing={3} alignItems="center">
                      {/* Progress Circle with Percentage */}
                      <Box sx={{ position: 'relative' }}>
                        <CircularProgress 
                          variant="determinate"
                          value={loadingProgress}
                          size={100} 
                          thickness={3}
                          sx={{ 
                            color: loadingPhase === 'opening' ? 'primary.main' : 
                                   loadingPhase === 'generating' ? 'secondary.main' : 'success.main',
                            '& .MuiCircularProgress-circle': {
                              transition: 'stroke-dashoffset 0.3s ease-in-out',
                            },
                          }}
                        />
                        <CircularProgress 
                          size={100} 
                          thickness={3}
                          sx={{ 
                            color: 'rgba(255,255,255,0.1)',
                            position: 'absolute',
                            top: 0,
                            left: 0,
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
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Typography 
                            variant="h4" 
                            sx={{ 
                              fontWeight: 'bold',
                              fontSize: '1.8rem',
                              animation: loadingPhase === 'generating' ? 'bounce 1s infinite' : 'none',
                              '@keyframes bounce': {
                                '0%, 100%': { transform: 'scale(1)' },
                                '50%': { transform: 'scale(1.1)' },
                              },
                            }}
                          >
                            {loadingPhase === 'opening' ? '📦' : 
                             loadingPhase === 'generating' ? '✨' : '🎴'}
                          </Typography>
                          <Typography variant="caption" sx={{ fontWeight: 600, mt: 0.5 }}>
                            {Math.round(loadingProgress)}%
                          </Typography>
                        </Box>
                      </Box>

                      {/* Dynamic Status Information */}
                      <Stack spacing={1.5} alignItems="center" sx={{ minHeight: 80 }}>
                        <Typography variant="h5" sx={{ 
                          fontWeight: 700,
                          background: loadingPhase === 'opening' ? 'linear-gradient(45deg, #1976d2, #42a5f5)' : 
                                     loadingPhase === 'generating' ? 'linear-gradient(45deg, #9c27b0, #e1bee7)' : 
                                     'linear-gradient(45deg, #2e7d32, #66bb6a)',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                        }}>
                          {loadingPhase === 'opening' ? 'Opening Pack...' : 
                           loadingPhase === 'generating' ? 'Generating Card...' : 
                           'Ready to Reveal!'}
                        </Typography>
                        
                        <Fade in={!!dynamicMessage} key={dynamicMessage}>
                          <Typography variant="body1" color="text.secondary" sx={{ 
                            fontWeight: 500,
                            textAlign: 'center',
                            minHeight: 24,
                            display: 'flex',
                            alignItems: 'center',
                            animation: 'fadeInUp 0.5s ease-out',
                            '@keyframes fadeInUp': {
                              '0%': { opacity: 0, transform: 'translateY(10px)' },
                              '100%': { opacity: 1, transform: 'translateY(0)' },
                            },
                          }}>
                            {dynamicMessage}
                          </Typography>
                        </Fade>

                        {/* Step Indicators */}
                        {loadingPhase === 'generating' && (
                          <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                            {loadingMessages.generating.map((_, index) => (
                              <Box
                                key={index}
                                sx={{
                                  width: 8,
                                  height: 8,
                                  borderRadius: '50%',
                                  backgroundColor: index <= loadingStep ? 'secondary.main' : 'rgba(255,255,255,0.2)',
                                  transition: 'all 0.3s ease',
                                  transform: index === loadingStep ? 'scale(1.3)' : 'scale(1)',
                                }}
                              />
                            ))}
                          </Box>
                        )}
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
                {/* Skeleton Card Loading State */}
                {drawing && loadingPhase === 'generating' && (
                  <Fade in={true}>
                    <Box sx={{ 
                      display: 'flex', 
                      justifyContent: 'center', 
                      mb: 3,
                      position: 'relative',
                    }}>
                      <Box sx={{
                        width: { xs: 280, md: 350 },
                        height: { xs: 390, md: 490 },
                        borderRadius: 3,
                        background: 'linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.05) 100%)',
                        backdropFilter: 'blur(10px)',
                        border: '1px solid rgba(255,255,255,0.2)',
                        display: 'flex',
                        flexDirection: 'column',
                        p: 2,
                        position: 'relative',
                        overflow: 'hidden',
                        '&::before': {
                          content: '""',
                          position: 'absolute',
                          top: 0,
                          left: '-100%',
                          width: '100%',
                          height: '100%',
                          background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent)',
                          animation: 'shimmer 2s infinite linear',
                        },
                        '@keyframes shimmer': {
                          '0%': { left: '-100%' },
                          '100%': { left: '100%' },
                        },
                      }}>
                        {/* Card Header Skeleton */}
                        <Stack spacing={1.5}>
                          <Box sx={{ 
                            height: 24, 
                            background: 'linear-gradient(90deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0.1) 100%)',
                            borderRadius: 1,
                            width: '70%',
                          }} />
                          
                          {/* Card Image Area Skeleton */}
                          <Box sx={{
                            height: { xs: 200, md: 250 },
                            background: 'linear-gradient(135deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.05) 100%)',
                            borderRadius: 2,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            position: 'relative',
                          }}>
                            <Typography sx={{ 
                              fontSize: { xs: '3rem', md: '4rem' },
                              opacity: 0.3,
                              animation: 'pulse 2s infinite',
                              '@keyframes pulse': {
                                '0%, 100%': { opacity: 0.3 },
                                '50%': { opacity: 0.1 },
                              },
                            }}>
                              🎴
                            </Typography>
                          </Box>
                          
                          {/* Card Stats Skeleton */}
                          <Stack spacing={1}>
                            <Box sx={{ 
                              height: 16, 
                              background: 'linear-gradient(90deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.1) 100%)',
                              borderRadius: 1,
                              width: '50%',
                            }} />
                            <Box sx={{ 
                              height: 12, 
                              background: 'linear-gradient(90deg, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0.05) 100%)',
                              borderRadius: 1,
                              width: '80%',
                            }} />
                            <Box sx={{ 
                              height: 12, 
                              background: 'linear-gradient(90deg, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0.05) 100%)',
                              borderRadius: 1,
                              width: '60%',
                            }} />
                          </Stack>
                        </Stack>
                        
                        {/* Floating generation particles */}
                        {[...Array(8)].map((_, i) => (
                          <Box
                            key={i}
                            sx={{
                              position: 'absolute',
                              width: 4,
                              height: 4,
                              borderRadius: '50%',
                              background: 'rgba(255,255,255,0.6)',
                              top: `${10 + Math.random() * 80}%`,
                              left: `${10 + Math.random() * 80}%`,
                              animation: `float ${1 + Math.random() * 2}s ease-in-out infinite`,
                              animationDelay: `${Math.random() * 2}s`,
                              '@keyframes float': {
                                '0%, 100%': { transform: 'translateY(0px) scale(1)', opacity: 0.6 },
                                '50%': { transform: 'translateY(-20px) scale(1.5)', opacity: 0.2 },
                              },
                            }}
                          />
                        ))}
                      </Box>
                    </Box>
                  </Fade>
                )}

                {/* Live card canvas or placeholder */}
                {showCanvas ? (
                  <Zoom in={showCanvas} timeout={600}>
                    <Box sx={{ 
                      position: 'relative',
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}>
                      <Box sx={{
                        width: { xs: 280, sm: 350, md: 400 },
                        maxWidth: 400,
                        aspectRatio: `${cardImgWidth}/${cardImgHeight}`, // Card aspect ratio from constants
                      }}>
                        <CardDisplay showFrame={true} />
                      </Box>
                      {pendingReveal && (
                        <Box
                          onClick={revealPending}
                          sx={{
                            position: 'absolute',
                            inset: 0,
                            cursor: isRevealing ? 'default' : 'pointer',
                            borderRadius: 2,
                            transformStyle: 'preserve-3d',
                            transition: 'transform 0.8s ease-in-out',
                            transform: isRevealing ? 'rotateY(180deg)' : 'rotateY(0deg)',
                          }}
                        >
                          {/* Card Back */}
                          <Fade in={!isRevealing}>
                            <Box
                              sx={{
                                position: 'absolute',
                                inset: 0,
                                backfaceVisibility: 'hidden',
                                borderRadius: 2,
                                overflow: 'hidden',
                                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 25%, #f093fb 50%, #f5576c 75%, #4facfe 100%)',
                                boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
                                transition: 'all 0.3s ease',
                                '&:hover': {
                                  transform: 'scale(1.02) translateZ(10px)',
                                  boxShadow: '0 12px 40px rgba(0,0,0,0.4)',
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
                                  animation: isRevealing ? 'none' : 'sheen 3s ease-in-out infinite',
                                  '@keyframes sheen': {
                                    '0%': { left: '-80%' },
                                    '50%': { left: '120%' },
                                    '100%': { left: '120%' },
                                  },
                                },
                              }}
                            >
                              <Box
                                sx={{
                                  position: 'absolute',
                                  top: '50%',
                                  left: '50%',
                                  transform: 'translate(-50%, -50%)',
                                  textAlign: 'center',
                                  color: '#fff',
                                  zIndex: 1,
                                }}
                              >
                                <Stack spacing={2} alignItems="center">
                                  <Box
                                    sx={{
                                      width: 100,
                                      height: 100,
                                      borderRadius: '50%',
                                      background: 'rgba(255,255,255,0.15)',
                                      backdropFilter: 'blur(10px)',
                                      border: '3px solid rgba(255,255,255,0.3)',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      fontSize: '3rem',
                                      animation: isRevealing ? 'none' : 'cardPulse 2s ease-in-out infinite',
                                      '@keyframes cardPulse': {
                                        '0%': { transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(255,255,255,0.4)' },
                                        '50%': { transform: 'scale(1.05)', boxShadow: '0 0 0 10px rgba(255,255,255,0)' },
                                        '100%': { transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(255,255,255,0)' },
                                      },
                                    }}
                                  >
                                    🎴
                                  </Box>
                                  <Stack spacing={1} alignItems="center">
                                    <Typography variant="h4" sx={{ 
                                      fontWeight: 800, 
                                      textShadow: '2px 2px 8px rgba(0,0,0,0.6)',
                                      background: 'linear-gradient(45deg, #ffffff, #f0f0f0)',
                                      WebkitBackgroundClip: 'text',
                                      WebkitTextFillColor: 'transparent',
                                    }}>
                                      {isRevealing ? 'Revealing...' : 'Ready to Reveal!'}
                                    </Typography>
                                    {!isRevealing && (
                                      <>
                                        <Typography variant="body1" sx={{ opacity: 0.9, textShadow: '1px 1px 3px rgba(0,0,0,0.6)' }}>
                                          Press Enter or click to reveal
                                        </Typography>
                                        <Typography variant="caption" sx={{ 
                                          opacity: 0.8, 
                                          animation: 'blink 1.5s infinite',
                                          '@keyframes blink': {
                                            '0%, 50%': { opacity: 0.8 },
                                            '75%': { opacity: 0.4 },
                                          },
                                        }}>
                                          ✨ Your card awaits ✨
                                        </Typography>
                                      </>
                                    )}
                                  </Stack>
                                </Stack>
                                
                                {/* Floating sparkles */}
                                {!isRevealing && [...Array(8)].map((_, i) => (
                                  <Box
                                    key={i}
                                    sx={{
                                      position: 'absolute',
                                      width: 4,
                                      height: 4,
                                      borderRadius: '50%',
                                      background: 'rgba(255,255,255,0.8)',
                                      top: `${10 + Math.random() * 80}%`,
                                      left: `${10 + Math.random() * 80}%`,
                                      animation: `sparkle${i} ${2 + Math.random() * 3}s ease-in-out infinite`,
                                      animationDelay: `${Math.random() * 2}s`,
                                      [`@keyframes sparkle${i}`]: {
                                        '0%, 100%': { transform: 'translateY(0px) scale(0)', opacity: 0 },
                                        '25%': { transform: 'translateY(-20px) scale(1)', opacity: 1 },
                                        '75%': { transform: 'translateY(-10px) scale(0.8)', opacity: 0.8 },
                                      },
                                    }}
                                  />
                                ))}
                              </Box>
                            </Box>
                          </Fade>
                        </Box>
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


