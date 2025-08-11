'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Box, Card, CardActionArea, CardContent, Grid, Stack, Typography, Button } from '@mui/material';
import { PACKS } from '../../../src/features/booster/packs';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

export default function BoosterPacksPage() {
  const router = useRouter();
  return (
    <Box>
      <Stack spacing={2} sx={{ mb: 2 }}>
        <Typography variant="h4" sx={{ fontWeight: 800 }}>Choose a Booster Pack</Typography>
        <Typography variant="body1" color="text.secondary">
          Pick a theme to style your booster experience. All packs open the current drop.
        </Typography>
      </Stack>

      <Grid container spacing={3}>
        {PACKS.map((pack) => (
          <Grid item key={pack.slug} xs={12} sm={6} md={4} lg={3}>
            <Card sx={{ overflow: 'hidden', borderRadius: 2, boxShadow: 4 }}>
              <CardActionArea onClick={() => router.push(`/booster/${pack.slug}`)}>
                <Box sx={{ position: 'relative', height: 160, background: pack.gradient }}>
                  <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Box sx={{ fontSize: 42 }}>{pack.emoji || '🎴'}</Box>
                  </Box>
                </Box>
              </CardActionArea>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 800 }}>{pack.name}</Typography>
                {pack.description && (
                  <Typography variant="body2" color="text.secondary">{pack.description}</Typography>
                )}
                <Box sx={{ mt: 1.5 }}>
                  <Button
                    component={Link}
                    href={`/booster/${pack.slug}`}
                    variant="contained"
                    fullWidth
                    sx={{ textTransform: 'none', fontWeight: 700, justifyContent: 'center' }}
                  >
                    Open Pack
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}


