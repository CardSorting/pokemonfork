'use client';

import { FC, useState, useEffect } from 'react';
import { Box, Typography, Fade, Stack, LinearProgress, Chip } from '@mui/material';
import BoosterCardBackSkeleton from '@components/BoosterCardBack/Skeleton';
import { UseBoosterOpeningResult } from '../hooks/useBoosterOpening';

type BoosterOpeningProps = {
  state: UseBoosterOpeningResult;
};

const BoosterOpening: FC<BoosterOpeningProps> = ({ state }) => {
  const { drawing, loadingPhase, dynamicMessage, drop, queuePosition, estimatedWaitTime } = state;
  const [elapsedTime, setElapsedTime] = useState(0);

  // Track elapsed time
  useEffect(() => {
    if (!drawing) {
      setElapsedTime(0);
      return;
    }

    const interval = setInterval(() => {
      setElapsedTime(prev => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [drawing]);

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

  const getPhaseTitle = () => {
    switch (loadingPhase) {
      case 'queued':
        return 'In Queue';
      case 'generating':
        return 'Generating Card';
      case 'ready':
        return 'Card Ready';
      default:
        return 'Starting';
    }
  };

  if (!drawing) return null;

  return (
    <Fade in={drawing}>
      <Box sx={{ mb: 4, textAlign: 'center' }}>
        {/* Simple Progress Bar */}
        <Box sx={{ mb: 3 }}>
          <Stack spacing={2} alignItems="center">
            <Box sx={{ width: '100%', maxWidth: 400 }}>
              <LinearProgress 
                variant="determinate" 
                value={getProgressValue()} 
                sx={{ 
                  width: '100%', 
                  height: '8px', 
                  borderRadius: '4px',
                  backgroundColor: 'rgba(255,255,255,0.1)',
                  '& .MuiLinearProgress-bar': {
                    background: 'linear-gradient(90deg, #42a5f5, #1e88e5)',
                    borderRadius: '4px',
                  }
                }} 
              />
            </Box>
            
            {/* Simple Status Info */}
            <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap" justifyContent="center">
              <Chip
                label={`${Math.floor(elapsedTime / 60)}:${(elapsedTime % 60).toString().padStart(2, '0')}`}
                size="small"
                sx={{
                  bgcolor: 'rgba(255,255,255,0.1)',
                  color: 'white',
                  fontWeight: 500
                }}
              />
              {queuePosition && loadingPhase === 'queued' && (
                <Chip
                  label={`Position: ${queuePosition}`}
                  size="small"
                  sx={{
                    bgcolor: 'rgba(255, 193, 7, 0.2)',
                    color: 'white',
                    fontWeight: 500
                  }}
                />
              )}
            </Stack>
          </Stack>
        </Box>

        {/* Simple Phase Information */}
        <Box sx={{ mb: 4 }}>
          <Stack spacing={2} alignItems="center">
            <Typography 
              variant="h5" 
              sx={{ 
                fontWeight: 600,
                color: 'white',
                textShadow: '0 1px 2px rgba(0,0,0,0.3)'
              }}
            >
              {getPhaseTitle()}
            </Typography>

            <Typography 
              variant="body1" 
              sx={{ 
                color: 'rgba(255,255,255,0.8)',
                maxWidth: 500
              }}
            >
              {dynamicMessage}
            </Typography>
          </Stack>
        </Box>

        {/* Simple Card Skeleton */}
        <Fade in={true}>
          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3 }}>
            <BoosterCardBackSkeleton />
          </Box>
        </Fade>

        {/* Simple Queue Info */}
        {drop && (
          <Box sx={{ 
            mt: 3, 
            p: 2, 
            bgcolor: 'rgba(255,255,255,0.05)', 
            borderRadius: 1,
            maxWidth: 400,
            mx: 'auto'
          }}>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.6)' }}>
              {drop.opensLastHour ?? 0} opened in last hour • {drop.opensLast24h ?? 0} in 24h
            </Typography>
          </Box>
        )}
      </Box>
    </Fade>
  );
};

export default BoosterOpening;
