'use client';

import { FC } from 'react';
import { Box, Typography, Fade, Stack, LinearProgress } from '@mui/material';
import BoosterCardBackSkeleton from '@components/BoosterCardBack/Skeleton';
import { UseBoosterOpeningResult } from '../hooks/useBoosterOpening';

type BoosterOpeningProps = {
  state: UseBoosterOpeningResult;
};

const BoosterOpening: FC<BoosterOpeningProps> = ({ state }) => {
  const { drawing, loadingPhase, dynamicMessage } = state;

  const getProgressValue = () => {
    switch (loadingPhase) {
      case 'queued':
        return 25;
      case 'generating':
        return 60;
      case 'ready':
        return 100;
      default:
        return 0;
    }
  };

  if (!drawing) return null;

  return (
    <Fade in={drawing}>
      <Box sx={{ mb: 4, textAlign: 'center' }}>
        <Stack spacing={2} alignItems="center">
          <LinearProgress variant="determinate" value={getProgressValue()} sx={{ width: '100%', height: '10px', borderRadius: '5px' }} />
          <Typography variant="body1" color="text.secondary" sx={{ fontWeight: 500 }}>
            {dynamicMessage}
          </Typography>
        </Stack>
        <Fade in={true}>
          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3, mt: 3 }}>
            <BoosterCardBackSkeleton />
          </Box>
        </Fade>
      </Box>
    </Fade>
  );
};

export default BoosterOpening;
