'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Box, Card, CardActionArea, CardContent, Grid, Stack, Typography, Button, Chip, Skeleton } from '@mui/material';
import { PACKS } from '../../../src/features/booster/packs';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

interface PackStock {
  [packSlug: string]: number;
}

export default function BoosterPacksPage() {
  const router = useRouter();
  const [packStock, setPackStock] = useState<PackStock>({});
  const [loadingStock, setLoadingStock] = useState(true);

  useEffect(() => {
    const fetchPackStock = async () => {
      try {
        const response = await fetch('/api/pack-stock');
        const data = await response.json();
        if (data.success) {
          setPackStock(data.stock);
        }
      } catch (error) {
        console.error('Failed to fetch pack stock:', error);
      } finally {
        setLoadingStock(false);
      }
    };

    fetchPackStock();
  }, []);

  return (
    <Box>
      <Stack spacing={2} sx={{ mb: 2 }}>
        <Typography variant="h4" sx={{ fontWeight: 800 }}>Choose a Booster Pack</Typography>
        <Typography variant="body1" color="text.secondary">
          Pick a pack. Each pack has its own unique drop and themed art concepts.
        </Typography>
      </Stack>

      <Grid container spacing={3}>
        {PACKS.map((pack) => {
          const stock = packStock[pack.slug];
          const isOutOfStock = stock === 0;
          const isLowStock = stock > 0 && stock <= 5;
          
          return (
            <Grid item key={pack.slug} xs={12} sm={6} md={4} lg={3}>
              <Card sx={{ 
                overflow: 'hidden', 
                borderRadius: 2, 
                boxShadow: 4,
                opacity: isOutOfStock ? 0.6 : 1,
                position: 'relative'
              }}>
                <CardActionArea 
                  onClick={() => !isOutOfStock && router.push(`/booster/${pack.slug}`)}
                  disabled={isOutOfStock}
                >
                  <Box sx={{ position: 'relative', height: 160, background: pack.gradient }}>
                    <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Box sx={{ fontSize: 42 }}>{pack.emoji || '🎴'}</Box>
                    </Box>
                    
                    {/* Stock indicator in top right */}
                    <Box sx={{ position: 'absolute', top: 8, right: 8 }}>
                      {loadingStock ? (
                        <Skeleton variant="rectangular" width={60} height={24} sx={{ borderRadius: 1 }} />
                      ) : (
                        <Chip
                          label={
                            isOutOfStock 
                              ? 'Sold Out' 
                              : isLowStock 
                                ? `${stock} left` 
                                : `${stock} available`
                          }
                          size="small"
                          color={
                            isOutOfStock 
                              ? 'error' 
                              : isLowStock 
                                ? 'warning' 
                                : 'success'
                          }
                          sx={{
                            fontWeight: 600,
                            bgcolor: isOutOfStock 
                              ? 'error.main' 
                              : isLowStock 
                                ? 'warning.main' 
                                : 'success.main',
                            color: 'white',
                            '& .MuiChip-label': {
                              px: 1,
                            },
                          }}
                        />
                      )}
                    </Box>
                  </Box>
                </CardActionArea>
                <CardContent>
                  <Typography variant="h6" sx={{ fontWeight: 800 }}>{pack.name}</Typography>
                  {pack.description && (
                    <Typography variant="body2" color="text.secondary">{pack.description}</Typography>
                  )}
                  
                  {/* Stock details */}
                  {!loadingStock && (
                    <Box sx={{ mt: 1, mb: 1.5 }}>
                      <Typography 
                        variant="caption" 
                        color={isOutOfStock ? 'error.main' : isLowStock ? 'warning.main' : 'success.main'}
                        sx={{ fontWeight: 600 }}
                      >
                        {isOutOfStock 
                          ? 'Out of stock - Pool needs refilling'
                          : isLowStock 
                            ? `Low stock - Only ${stock} packs remaining`
                            : `${stock} packs in stock`
                        }
                      </Typography>
                    </Box>
                  )}
                  
                  <Box sx={{ mt: 1.5 }}>
                    <Button
                      component={Link}
                      href={`/booster/${pack.slug}`}
                      variant="contained"
                      fullWidth
                      disabled={isOutOfStock}
                      sx={{ 
                        textTransform: 'none', 
                        fontWeight: 700, 
                        justifyContent: 'center',
                        bgcolor: isOutOfStock ? 'grey.400' : undefined,
                        '&:hover': {
                          bgcolor: isOutOfStock ? 'grey.400' : undefined,
                        }
                      }}
                    >
                      {isOutOfStock ? 'Out of Stock' : 'Open Pack'}
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>
    </Box>
  );
}


