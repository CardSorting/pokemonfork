'use client';

import { useState, useEffect, useCallback } from 'react';

export const useYugiohCardMeta = () => {
  const [ui, setUi] = useState({});
  const [cardMeta, setCardMeta] = useState({});

  useEffect(() => {
    // Stub implementation - load basic metadata
    setUi({ en: {} });
    setCardMeta({});
  }, []);

  const loadLanguageData = useCallback(() => {
    // Stub implementation
  }, []);

  const loadDefaultData = useCallback(() => {
    // Stub implementation
  }, []);

  return {
    ui,
    cardMeta,
    loadLanguageData,
    loadDefaultData
  };
};
