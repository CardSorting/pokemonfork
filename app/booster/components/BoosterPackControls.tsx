'use client';

import { FC } from 'react';
import { Stack, Typography, Button, Tooltip } from '@mui/material';
import Link from 'next/link';
import Routes from '@routes';
import { BoosterPack } from '../../../src/features/booster/packs';
import { UseBoosterOpeningResult } from '../hooks/useBoosterOpening';

interface BoosterPackControlsProps {
  pack: BoosterPack;
  user: any;
  drop: UseBoosterOpeningResult['drop'];
  isBusy: boolean;
  openSingle: (packSlug?: string) => void;
}

export const BoosterPackControls: FC<BoosterPackControlsProps> = ({
  pack,
  user,
  drop,
  isBusy,
  openSingle,
}) => {
  return (
    <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
      <Typography variant="h5">Booster Pack</Typography>
      <Stack direction="row" spacing={1}>
        <Tooltip 
          title={
            !user?.id 
              ? 'Sign in to open cards' 
              : drop?.status === 'inactive' 
                ? 'No active drop' 
                : typeof drop?.credits === 'number' && drop?.credits <= 0 
                  ? 'Not enough credits' 
                  : 'Open a single card (Space)'
          }
        >
          <span>
            <Button 
              variant="contained" 
              onClick={() => openSingle(pack.slug)} 
              disabled={isBusy || !user?.id || drop?.status === 'inactive' || (typeof drop?.credits === 'number' && drop?.credits <= 0)}
              sx={{
                minWidth: 120,
                boxShadow: '0 4px 16px rgba(25, 118, 210, 0.3)',
                '&:hover': {
                  boxShadow: '0 6px 20px rgba(25, 118, 210, 0.4)',
                  transform: 'translateY(-1px)',
                },
                '&:disabled': {
                  opacity: 0.7,
                },
              }}
            >
              {isBusy ? 'Generating...' : '🎴 Open Card'}
            </Button>
          </span>
        </Tooltip>
        <Button component={Link} href="/booster/packs" variant="text">
          All Packs
        </Button>
        <Button component={Link} href={Routes.Gallery} variant="text">
          My Collection
        </Button>
      </Stack>
    </Stack>
  );
};
