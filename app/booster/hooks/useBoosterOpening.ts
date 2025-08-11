'use client';

import { useCallback, useState, useRef, useEffect } from 'react';
import { useUser } from '@stackframe/stack';

// Types from page.tsx - can be moved to a shared types file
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

type BoosterJobResponse = {
  jobId: string;
};

type JobStatusResponse = {
  status: 'pending' | 'processing' | 'complete' | 'failed';
  card?: {
    rarity: BoosterSlot;
    pokemonName: string;
    card: GeneratedCard;
    image: string | null;
    images?: string[];
    createdCardId: number;
  };
  error?: string;
};

export type UseBoosterOpeningResult = {
  drawing: boolean;
  error: string | null;
  loadingPhase: 'idle' | 'queued' | 'generating' | 'ready';
  dynamicMessage: string;
  lastCard: JobStatusResponse['card'] | null;
  openSingle: (packSlug?: string) => void;
  isBusy: boolean;
  drop: {
    status: 'inactive' | 'scheduled' | 'active' | 'sold_out';
    name?: string;
    remaining?: number;
    total?: number;
    percentSold?: number;
    credits?: number;
    creditCost?: number;
    startsAt?: string | null;
  } | null;
  refreshDrop: () => Promise<void>;
};

const POLLING_INTERVAL = 2500; // 2.5 seconds

export function useBoosterOpening(packSlug?: string): UseBoosterOpeningResult {
  const user = useUser();
  const [jobId, setJobId] = useState<string | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingPhase, setLoadingPhase] = useState<'idle' | 'queued' | 'generating' | 'ready'>('idle');
  const [dynamicMessage, setDynamicMessage] = useState('');
  const [lastCard, setLastCard] = useState<JobStatusResponse['card'] | null>(null);
  const [drop, setDrop] = useState<UseBoosterOpeningResult['drop']>(null);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);

  const clearIntervals = useCallback(() => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  }, []);

  const pollJobStatus = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/booster-jobs/${id}`, { cache: 'no-store' });
      if (!res.ok) {
        throw new Error(`Failed to get job status: ${res.status}`);
      }
      const json = (await res.json()) as JobStatusResponse;

      switch (json.status) {
        case 'complete':
          setLoadingPhase('ready');
          setDynamicMessage('Your card is ready!');
          setLastCard(json.card || null);
          setDrawing(false);
          clearIntervals();
          break;
        case 'failed':
          setError(json.error || 'Card generation failed.');
          setDrawing(false);
          clearIntervals();
          break;
        case 'processing':
          setLoadingPhase('generating');
          setDynamicMessage('AI is creating your card...');
          break;
        case 'pending':
        default:
          setLoadingPhase('queued');
          setDynamicMessage('In queue for generation...');
          break;
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Polling error');
      setDrawing(false);
      clearIntervals();
    }
  }, [clearIntervals]);

  const refreshDrop = useCallback(async () => {
    try {
      const qs = packSlug ? `?pack=${encodeURIComponent(packSlug)}` : '';
      const res = await fetch(`/api/booster-pack${qs}`, { cache: 'no-store' });
      if (!res.ok) throw new Error('Failed to load drop');
      const data = await res.json();
      setDrop({
        status: data.status,
        name: data.name,
        remaining: data.remaining,
        total: data.total,
        percentSold: data.percentSold,
        credits: data.credits,
        creditCost: data.creditCost,
        startsAt: data.startsAt ?? null,
      });
    } catch {
      setDrop({ status: 'inactive' });
    }
  }, [packSlug]);

  const openSingle = useCallback(async (packSlug?: string) => {
    if (drop?.status === 'sold_out' || drop?.status === 'inactive' || drop?.status === 'scheduled') {
      setError(drop?.status === 'sold_out' ? 'This drop is sold out.' : drop?.status === 'scheduled' ? 'Drop not yet active.' : 'No active drop.');
      return;
    }
    if (!user?.id) {
      setError('Please sign in to open a pack.');
      return;
    }
    setDrawing(true);
    setError(null);
    setLastCard(null);
    setLoadingPhase('queued');
    setDynamicMessage('Submitting request to the queue...');

    try {
      const res = await fetch('/api/booster-open', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ packSlug }) });
      if (!res.ok) {
        const data = await res.json().catch(() => ({} as any));
        throw new Error((data as any)?.error || `Failed to open card: ${res.status}`);
      }
      const { jobId } = (await res.json()) as BoosterJobResponse;
      setJobId(jobId);
      
      // Start polling
      pollingRef.current = setInterval(() => {
        pollJobStatus(jobId);
      }, POLLING_INTERVAL);

    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
      setDrawing(false);
      try { await refreshDrop(); } catch {}
    }
  }, [user?.id, pollJobStatus, drop?.status, refreshDrop]);

  useEffect(() => {
    return () => {
      clearIntervals();
    };
  }, [clearIntervals]);

  useEffect(() => {
    refreshDrop();
    const t = setInterval(refreshDrop, 15000);
    return () => clearInterval(t);
  }, [refreshDrop]);

  return {
    drawing,
    error,
    loadingPhase,
    dynamicMessage,
    lastCard,
    openSingle,
    isBusy: drawing,
    drop,
    refreshDrop,
  };
}
