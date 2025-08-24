'use client';

import { FC, useState, useEffect } from 'react';
import { Box, Snackbar, Typography } from '@mui/material';
import { UseBoosterOpeningResult } from '../hooks/useBoosterOpening';

interface BoosterPackNotificationsProps {
  boosterState: UseBoosterOpeningResult;
}

const BoosterPackNotifications: FC<BoosterPackNotificationsProps> = ({ boosterState }) => {
  const { lastCard } = boosterState;
  const [snackOpen, setSnackOpen] = useState(false);
  const [snackText, setSnackText] = useState<string>('');

  const rarityLabelMap: Record<string, string> = {
    common: 'Common',
    uncommon: 'Uncommon',
    rare: 'Rare',
  };

  useEffect(() => {
    if (lastCard) {
      setSnackText(`${lastCard.pokemonName} • ${rarityLabelMap[lastCard.rarity]}`);
      setSnackOpen(true);
    }
  }, [lastCard]);

  return (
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
  );
};

export default BoosterPackNotifications;
