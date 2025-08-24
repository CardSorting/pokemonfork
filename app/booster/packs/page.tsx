'use client';

import { useRouter } from 'next/navigation';
import { Box, Grid, Stack, Typography } from '@mui/material';
import { PACKS } from '../../../src/features/booster/packs';
import BoosterPackCard from '../components/BoosterPackCard';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

export default function BoosterPacksPage() {
  const router = useRouter();

  const handlePackClick = (packSlug: string) => {
    router.push(`/booster/${packSlug}`);
  };

  return (
    <Box>
      <Stack spacing={2} sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 800 }}>Choose a Booster Pack</Typography>
        <Typography variant="body1" color="text.secondary">
          Pick a pack. Each pack has its own unique drop and themed art concepts.
        </Typography>
      </Stack>

      <Grid container spacing={3}>
        {PACKS.map((pack, index) => (
          <Grid item key={pack.slug} xs={12} sm={6} md={4} lg={3}>
            <BoosterPackCard 
              pack={pack} 
              onClick={() => handlePackClick(pack.slug)}
              index={index}
            />
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}


