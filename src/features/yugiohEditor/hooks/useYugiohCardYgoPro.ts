'use client';

import { useCallback, useState } from 'react';

export const useYugiohCardYgoPro = () => {
  const [ygoproData, _setYgoproData] = useState(null);

  const loadYgoProData = useCallback((cardKey: string) => {
    // Stub implementation
    console.log('Loading YGOPro data for:', cardKey);
  }, []);

  return {
    ygoproData,
    loadYgoProData,
  };
};
