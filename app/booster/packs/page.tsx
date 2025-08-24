'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Box, Card, CardActionArea, CardContent, Grid, Stack, Typography, Button, Chip, alpha } from '@mui/material';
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
      <Stack spacing={2} sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 800 }}>Choose a Booster Pack</Typography>
        <Typography variant="body1" color="text.secondary">
          Pick a pack. Each pack has its own unique drop and themed art concepts.
        </Typography>
      </Stack>

      <Grid container spacing={3}>
        {PACKS.map((pack) => (
          <Grid item key={pack.slug} xs={12} sm={6} md={4} lg={3}>
            <Card sx={{ 
              overflow: 'hidden', 
              borderRadius: 4, 
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              background: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(0, 0, 0, 0.08)',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              '&:hover': {
                transform: 'translateY(-4px) scale(1.02)',
                boxShadow: '0 12px 32px rgba(0, 0, 0, 0.15)',
                border: '1px solid rgba(0, 0, 0, 0.12)',
              }
            }}>
              <CardActionArea 
                onClick={() => router.push(`/booster/${pack.slug}`)}
                sx={{ 
                  flex: 1, 
                  display: 'flex', 
                  flexDirection: 'column', 
                  alignItems: 'stretch',
                  p: 0
                }}
              >
                {/* Hero Image Section */}
                <Box sx={{ 
                  position: 'relative', 
                  height: 180, 
                  background: pack.gradient,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'linear-gradient(45deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0) 100%)',
                    zIndex: 1
                  }
                }}>
                  <Box sx={{ 
                    fontSize: 56, 
                    zIndex: 2,
                    filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))',
                    transition: 'transform 0.3s ease',
                    '&:hover': {
                      transform: 'scale(1.05) rotate(3deg)'
                    }
                  }}>
                    {pack.emoji || '🎴'}
                  </Box>
                  
                  {/* Card Type Badge */}
                  <Box sx={{ 
                    position: 'absolute', 
                    top: 12, 
                    right: 12,
                    zIndex: 3
                  }}>
                    <Chip
                      label={getCardTypeLabel(pack.cardType)}
                      size="small"
                      sx={{
                        background: alpha(getCardTypeColor(pack.cardType), 0.9),
                        color: 'white',
                        fontWeight: 700,
                        fontSize: '0.75rem',
                        backdropFilter: 'blur(8px)',
                        border: '1px solid rgba(255,255,255,0.2)',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
                      }}
                    />
                  </Box>
                </Box>
              </CardActionArea>
              
              {/* Content Section */}
              <CardContent sx={{ 
                flex: 1, 
                display: 'flex', 
                flexDirection: 'column',
                p: 3,
                '&:last-child': { pb: 3 }
              }}>
                <Typography 
                  variant="h6" 
                  sx={{ 
                    fontWeight: 800,
                    mb: 2,
                    minHeight: '2.5rem',
                    display: 'flex',
                    alignItems: 'center',
                    color: 'text.primary'
                  }}
                >
                  {pack.name}
                </Typography>
                
                <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {pack.description && (
                    <Typography 
                      variant="body2" 
                      sx={{ 
                        mb: 1,
                        minHeight: '2.5rem',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        lineHeight: '1.4rem',
                        color: 'text.secondary',
                        fontWeight: 400
                      }}
                    >
                      {pack.description}
                    </Typography>
                  )}
                  
                  <Typography 
                    variant="body2" 
                    sx={{ 
                      display: 'block',
                      mb: 2,
                      minHeight: '1.5rem',
                      fontWeight: 600,
                      color: getCardTypeColor(pack.cardType),
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px',
                      fontSize: '0.875rem'
                    }}
                  >
                    Reveals Art Inspired by {getCardTypeLabel(pack.cardType)}
                  </Typography>
                </Box>
                
                {/* Action Button */}
                <Box sx={{ mt: 'auto', pt: 2 }}>
                  <Button
                    component={Link}
                    href={`/booster/${pack.slug}`}
                    variant="contained"
                    fullWidth
                    sx={{ 
                      textTransform: 'none', 
                      fontWeight: 700, 
                      justifyContent: 'center',
                      background: `linear-gradient(135deg, ${getCardTypeColor(pack.cardType)}, ${alpha(getCardTypeColor(pack.cardType), 0.8)})`,
                      height: 44,
                      borderRadius: 2.5,
                      fontSize: '0.95rem',
                      boxShadow: `0 4px 16px ${alpha(getCardTypeColor(pack.cardType), 0.3)}`,
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      '&:hover': {
                        background: `linear-gradient(135deg, ${alpha(getCardTypeColor(pack.cardType), 0.9)}, ${getCardTypeColor(pack.cardType)})`,
                        transform: 'translateY(-1px)',
                        boxShadow: `0 6px 20px ${alpha(getCardTypeColor(pack.cardType), 0.4)}`,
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


