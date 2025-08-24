'use client';

import { FC, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { Box, Grid } from '@mui/material';
import { SEO } from '@layout';
import { getPackBySlug } from '../../../src/features/booster/packs';
import { useBoosterOpening } from '../hooks/useBoosterOpening';
import BoosterPackHeader from './BoosterPackHeader';
import BoosterPackContent from './BoosterPackContent';
import BoosterPackNotifications from './BoosterPackNotifications';

const BoosterPackPage: FC = () => {
  const params = useParams();
  const pack = useMemo(() => getPackBySlug((params as any)?.slug as string | undefined), [params]);
  const boosterState = useBoosterOpening(pack.slug);

  return (
    <>
      <SEO 
        title={`Booster Pack — ${pack.name}`} 
        description="Open a virtual booster pack and generate cards sequentially with AI" 
      />
      
      <Box sx={{ mb: 3 }}>
        <BoosterPackHeader pack={pack} boosterState={boosterState} />
      </Box>

      <Grid container spacing={3} alignItems="stretch">
        <Grid item xs={12}>
          <BoosterPackContent pack={pack} boosterState={boosterState} />
        </Grid>
      </Grid>

      <BoosterPackNotifications boosterState={boosterState} />
    </>
  );
};

export default BoosterPackPage;
