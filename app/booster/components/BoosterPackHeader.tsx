'use client';

import { FC } from 'react';
import { Box, Stack, Typography, Chip, LinearProgress, Skeleton } from '@mui/material';
import { BoosterPack } from '../../../src/features/booster/packs';
import { UseBoosterOpeningResult } from '../hooks/useBoosterOpening';

interface BoosterPackHeaderProps {
  pack: BoosterPack;
  boosterState: UseBoosterOpeningResult;
}

const BoosterPackHeader: FC<BoosterPackHeaderProps> = ({ pack, boosterState }) => {
  const { drop } = boosterState;

  return (
    <Box
      sx={{
        p: 2,
        borderRadius: 2,
        background: pack.gradient,
        color: 'white',
        boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
        minHeight: 96,
      }}
    >
      {drop ? (
        <Stack spacing={1.25}>
          <Stack direction="row" spacing={1.25} alignItems="center" justifyContent="space-between">
            <Stack spacing={0.25}>
              <Typography variant="overline" sx={{ opacity: 0.9, letterSpacing: 1.5 }}>
                Limited Drop
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                {drop.name || 'Special Release'}
              </Typography>
            </Stack>
            <Stack direction="row" spacing={1} alignItems="center">
              <Chip
                size="small"
                label={`Cost: ${drop.creditCost ?? 38} credits`}
                sx={{
                  bgcolor: 'rgba(255,255,255,0.15)',
                  color: 'white',
                  border: '1px solid rgba(255,255,255,0.35)'
                }}
              />
              {drop.status === 'active' && (
                <Chip
                  size="small"
                  label={`${drop.opensLastHour ?? 0} opened in last hour`}
                  sx={{
                    bgcolor: 'rgba(255,255,255,0.2)',
                    color: 'white',
                    border: '1px solid rgba(255,255,255,0.4)'
                  }}
                />
              )}
              <Chip
                size="small"
                label={drop.status === 'active' ? 'Active' : 'Inactive'}
                color={drop.status === 'active' ? 'success' : 'warning'}
              />
            </Stack>
          </Stack>
          {drop.status === 'active' && (
            <Box>
              <LinearProgress
                variant="determinate"
                value={Math.max(0, Math.min(100, Math.round(Math.min(100, (drop.opensLastHour ?? 0) * 3))))}
                sx={{
                  height: 10,
                  borderRadius: 5,
                  bgcolor: 'rgba(255,255,255,0.25)',
                  '& .MuiLinearProgress-bar': {
                    background: 'linear-gradient(90deg, #42a5f5, #1e88e5)'
                  }
                }}
              />
              <Stack direction="row" justifyContent="space-between" sx={{ mt: 0.75 }}>
                <Typography variant="caption" sx={{ opacity: 0.9 }}>
                  {drop.opensLast24h ?? 0} opened in 24h
                </Typography>
                <Typography variant="caption" sx={{ opacity: 0.9 }}>
                  {drop.opensLastHour ?? 0} in last hour
                </Typography>
              </Stack>
            </Box>
          )}
        </Stack>
      ) : (
        <Skeleton variant="rounded" height={64} sx={{ bgcolor: 'rgba(255,255,255,0.2)' }} />
      )}
    </Box>
  );
};

export default BoosterPackHeader;
