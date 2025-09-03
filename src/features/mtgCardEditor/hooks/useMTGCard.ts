'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { MTGCard, MTGFrame, MTGCanvasSettings } from '../types';

const defaultCard: MTGCard = {
  width: 2010,
  height: 2814,
  marginX: 0,
  marginY: 0,
  frames: [],
  artSource: '/assets/mtg/blank.png',
  artX: 0,
  artY: 0,
  artZoom: 1,
  artRotate: 0,
  setSymbolSource: '/assets/mtg/blank.png',
  setSymbolX: 0,
  setSymbolY: 0,
  setSymbolZoom: 1,
  watermarkSource: '/assets/mtg/blank.png',
  watermarkX: 0,
  watermarkY: 0,
  watermarkZoom: 1,
  watermarkOpacity: 0.4,
  version: '',
  cardName: '',
  manaCost: '',
  typeLine: '',
  rulesText: '',
  flavorText: '',
  power: '',
  toughness: '',
  collectorNumber: '',
  rarity: '',
  manaSymbols: []
};

const defaultSettings: MTGCanvasSettings = {
  showGuidelines: false,
  highlightTransparencies: false,
  roundedCorners: true,
  autoLoadFrameVersion: true
};

export const useMTGCard = () => {
  const [card, setCard] = useState<MTGCard>(defaultCard);
  const [settings, setSettings] = useState<MTGCanvasSettings>(defaultSettings);
  const [selectedFrameIndex, setSelectedFrameIndex] = useState(0);
  const [selectedMaskIndex, setSelectedMaskIndex] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const updateCard = useCallback((updates: Partial<MTGCard>) => {
    setCard(prev => ({ ...prev, ...updates }));
  }, []);

  const updateSettings = useCallback((updates: Partial<MTGCanvasSettings>) => {
    setSettings(prev => ({ ...prev, ...updates }));
  }, []);

  const addFrame = useCallback((frame: Omit<MTGFrame, 'id'>) => {
    const newFrame: MTGFrame = {
      ...frame,
      id: `frame_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };
    setCard(prev => ({
      ...prev,
      frames: [...prev.frames, newFrame]
    }));
  }, []);

  const updateFrame = useCallback((frameId: string, updates: Partial<MTGFrame>) => {
    setCard(prev => ({
      ...prev,
      frames: prev.frames.map(frame =>
        frame.id === frameId ? { ...frame, ...updates } : frame
      )
    }));
  }, []);

  const removeFrame = useCallback((frameId: string) => {
    setCard(prev => ({
      ...prev,
      frames: prev.frames.filter(frame => frame.id !== frameId)
    }));
  }, []);

  const reorderFrames = useCallback((fromIndex: number, toIndex: number) => {
    setCard(prev => {
      const newFrames = [...prev.frames];
      const [removed] = newFrames.splice(fromIndex, 1);
      newFrames.splice(toIndex, 0, removed);
      return { ...prev, frames: newFrames };
    });
  }, []);

  const addManaSymbol = useCallback((symbol: string) => {
    const currentCost = card.manaCost;
    const newCost = currentCost + `{${symbol}}`;
    updateCard({ manaCost: newCost });
  }, [card.manaCost, updateCard]);

  const resetCard = useCallback(() => {
    setCard(defaultCard);
  }, []);

  const exportCard = useCallback(() => {
    if (!canvasRef.current) return null;
    return canvasRef.current.toDataURL('image/png');
  }, []);

  return {
    card,
    settings,
    selectedFrameIndex,
    selectedMaskIndex,
    canvasRef,
    updateCard,
    updateSettings,
    setSelectedFrameIndex,
    setSelectedMaskIndex,
    addFrame,
    updateFrame,
    removeFrame,
    reorderFrames,
    addManaSymbol,
    resetCard,
    exportCard
  };
};