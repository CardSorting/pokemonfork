'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Box, Card, CardActionArea, CardContent, Grid, Stack, Typography, Button, Chip } from '@mui/material';
import { PACKS } from '../../../src/features/booster/packs';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

export default function BoosterPacksPage() {
  const router = useRouter();
  
  const getCardTypeLabel = (cardType?: string) => {
    switch (cardType) {
      case 'baseball':
        return 'Baseball Cards';
      case 'pokemon':
      default:
        return 'Pokémon Cards';
    }
  };

  const getCardTypeColor = (cardType?: string) => {
    switch (cardType) {
      case 'baseball':
        return '#2E7D32';
      case 'pokemon':
      default:
        return '#1976d2';
    }
  };

  return (
    <Box>
      <Stack spacing={2} sx={{ mb: 2 }}>
        <Typography variant="h4" sx={{ fontWeight: 800 }}>Choose a Booster Pack</Typography>
        <Typography variant="body1" color="text.secondary">
          Pick a pack. Each pack has its own unique drop and themed art concepts.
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
                  {/* Card Type Badge */}
                  <Box sx={{ position: 'absolute', top: 8, right: 8 }}>
                    <Chip
                      label={getCardTypeLabel(pack.cardType)}
                      size="small"
                      sx={{
                        backgroundColor: getCardTypeColor(pack.cardType),
                        color: 'white',
                        fontWeight: 600,
                        fontSize: '0.75rem',
                      }}
                    />
                  </Box>
                </Box>
              </CardActionArea>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 800 }}>{pack.name}</Typography>
                {pack.description && (
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>{pack.description}</Typography>
                )}
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
                  Generates {getCardTypeLabel(pack.cardType)}
                </Typography>
                <Box sx={{ mt: 1.5 }}>
                  <Button
                    component={Link}
                    href={`/booster/${pack.slug}`}
                    variant="contained"
                    fullWidth
                    sx={{ 
                      textTransform: 'none', 
                      fontWeight: 700, 
                      justifyContent: 'center',
                      backgroundColor: getCardTypeColor(pack.cardType),
                      '&:hover': {
                        backgroundColor: getCardTypeColor(pack.cardType) + 'dd',
                      }
                    }}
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


