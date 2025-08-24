'use client';

import { FC } from 'react';
import { Box, Typography, Fade } from '@mui/material';

interface BoosterPackErrorProps {
  error: string | null;
}

export const BoosterPackError: FC<BoosterPackErrorProps> = ({ error }) => {
  if (!error) return null;

  return (
    <Fade in={!!error}>
      <Box sx={{ 
        mb: 2, 
        p: 2, 
        borderRadius: 2, 
        bgcolor: 'error.main', 
        color: 'error.contrastText', 
        boxShadow: 2 
      }}>
        <Typography variant="body2">{error}</Typography>
      </Box>
    </Fade>
  );
};
