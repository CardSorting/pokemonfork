'use client';

import { useCallback, useRef, useState } from 'react';
import { LanguageConfig, UILanguage, YugiohCardData } from '../types';
import { YugiohCardCanvasRef } from '../components/YugiohCardCanvas';

export const useYugiohCardEditor = () => {
  const canvasRef = useRef<YugiohCardCanvasRef>(null);

  const [cardData, setCardData] = useState<YugiohCardData>({
    uiLang: 'en',
    cardLang: 'en',
    holo: true,
    cardRare: '0',
    titleColor: '#000000',
    cardLoadYgoProEnabled: true,
    cardKey: '',
    cardTitle: '',
    cardImg: null,
    cardType: 'Monster',
    cardSubtype: 'Normal',
    cardEff1: 'normal',
    cardEff2: 'none',
    cardAttr: 'LIGHT',
    cardCustomRaceEnabled: false,
    cardCustomRace: '',
    cardRace: 'dragon',
    Pendulum: true,
    Special: true,
    cardLevel: '12',
    cardBLUE: 12,
    cardRED: 12,
    pendulumSize: 23,
    cardPendulumInfo: '',
    cardATK: '',
    cardDEF: '',
    links: {
      1: { val: false, symbol: '◤' },
      2: { val: false, symbol: '▲' },
      3: { val: false, symbol: '◥' },
      4: { val: false, symbol: '◀' },
      6: { val: false, symbol: '▶' },
      7: { val: false, symbol: '◣' },
      8: { val: false, symbol: '▼' },
      9: { val: false, symbol: '◢' },
    },
    infoSize: '22',
    cardInfo: '',
  });

  const [ui, setUi] = useState<Record<string, UILanguage>>({});
  const [cardMeta, setCardMeta] = useState<Record<string, LanguageConfig>>({});
  const [ygoproData, setYgoproData] = useState<Record<string, any>>({});
  const [isLoading, setIsLoading] = useState(false);

  const updateCardData = useCallback((updates: Partial<YugiohCardData>) => {
    setCardData(prev => ({ ...prev, ...updates }));
  }, []);

  const loadLanguageData = useCallback(async () => {
    try {
      const [uiResponse, metaResponse, dataResponse] = await Promise.all([
        fetch('/assets/yugioh/lang/lang.ui.json'),
        fetch('/assets/yugioh/lang/lang.card_meta.json'),
        fetch('/assets/yugioh/lang/card_data.json'),
      ]);

      const uiData = await uiResponse.json();
      const metaData = await metaResponse.json();
      const cardDataJson = await dataResponse.json();

      setUi(uiData);
      setCardMeta(metaData);
      setYgoproData(cardDataJson);
    } catch (error) {
      console.error('Failed to load language data:', error);
    }
  }, []);

  const loadDefaultData = useCallback(() => {
    if (!cardMeta[cardData.cardLang]) return;

    const data = cardMeta[cardData.cardLang].Default;

    updateCardData({
      holo: true,
      cardRare: '0',
      titleColor: '#000000',
      cardLoadYgoProEnabled: true,
      cardKey: '',
      cardTitle: data.title,
      cardImg: null,
      cardType: 'Monster',
      cardSubtype: 'Normal',
      cardAttr: 'LIGHT',
      cardEff1: 'normal',
      cardEff2: 'none',
      cardCustomRaceEnabled: false,
      cardCustomRace: '',
      cardRace: 'dragon',
      Pendulum: true,
      Special: true,
      cardLevel: '12',
      cardBLUE: 12,
      cardRED: 12,
      cardATK: '?',
      cardDEF: '?',
      cardInfo: data.info,
      infoSize: data.size,
      cardPendulumInfo: data.pInfo,
      pendulumSize: parseInt(data.pSize),
      links: {
        1: { val: false, symbol: '◤' },
        2: { val: false, symbol: '▲' },
        3: { val: false, symbol: '◥' },
        4: { val: false, symbol: '◀' },
        6: { val: false, symbol: '▶' },
        7: { val: false, symbol: '◣' },
        8: { val: false, symbol: '▼' },
        9: { val: false, symbol: '◢' },
      },
    });
  }, [cardMeta, cardData.cardLang, updateCardData]);

  const loadYgoProData = useCallback(
    (key: string): boolean => {
      const data = ygoproData[key];
      if (!data) return false;

      updateCardData({
        cardLang: 'zh',
        cardRare: data.rare,
        titleColor: data.color,
        cardTitle: data.title,
        cardImg: null,
        cardType: data.type[0],
        cardSubtype: data.type[1],
        cardAttr:
          data.attribute !== 'Trap' && data.attribute !== 'Spell'
            ? data.attribute
            : cardData.cardAttr,
        cardEff1: data.type[2],
        cardEff2: data.type[3],
        cardCustomRaceEnabled: false,
        cardCustomRace: '',
        cardRace: data.race,
        Pendulum: data.type[4],
        Special: data.type[5],
        cardLevel: data.level,
        cardBLUE: data.blue,
        cardRED: data.red,
        cardATK: data.atk,
        cardDEF: data.def,
        cardInfo: data.infoText,
        infoSize: data.size,
        cardPendulumInfo: data.pendulumText,
        pendulumSize: data.pSize,
        links: {
          1: { val: data.link1 || false, symbol: '◤' },
          2: { val: data.link2 || false, symbol: '▲' },
          3: { val: data.link3 || false, symbol: '◥' },
          4: { val: data.link4 || false, symbol: '◀' },
          6: { val: data.link6 || false, symbol: '▶' },
          7: { val: data.link7 || false, symbol: '◣' },
          8: { val: data.link8 || false, symbol: '▼' },
          9: { val: data.link9 || false, symbol: '◢' },
        },
      });

      return true;
    },
    [ygoproData, updateCardData, cardData.cardAttr],
  );

  const downloadCard = useCallback(() => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/jpeg');
    link.download = 'YuGiOh.jpg';
    link.click();
  }, []);

  const saveCard = useCallback(async () => {
    if (!canvasRef.current) {
      throw new Error('Card canvas not ready');
    }

    try {
      setIsLoading(true);

      // Get the canvas image data
      const canvas = canvasRef.current;
      const imageDataUrl = canvas.toDataURL('image/png');

      // Save to database
      const response = await fetch('/api/yugioh-cards', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          cardData,
          imageDataUrl,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to save card');
      }

      const result = await response.json();

      return {
        success: true,
        card: result.card,
      };
    } catch (error) {
      console.error('Error saving card:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [cardData]);

  return {
    cardData,
    updateCardData,
    ui,
    cardMeta,
    ygoproData,
    isLoading,
    setIsLoading,
    canvasRef,
    loadLanguageData,
    loadDefaultData,
    loadYgoProData,
    downloadCard,
    saveCard,
  };
};
