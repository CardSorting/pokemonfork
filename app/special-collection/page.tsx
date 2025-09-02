'use client';

import React, { useEffect, useState } from 'react';
import {
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  CardMedia,
  Button,
  Box,
  Alert,
  Chip,
  CircularProgress,
  Stack,
  Paper,
  Tabs,
  Tab,
  Fade,
  Divider,
  IconButton,
  Tooltip,
} from '@mui/material';
import { useRouter, useSearchParams } from 'next/navigation';
import CollectionIcon from '@mui/icons-material/CollectionsBookmark';
import StarIcon from '@mui/icons-material/Star';
import StyleIcon from '@mui/icons-material/Style';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import CategoryIcon from '@mui/icons-material/Category';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';

interface ClaimedCard {
  id: number;
  cardName: string;
  imageUrl: string;
  rarity: string;
  categoryId?: number | null;
  categoryName?: string | null;
  categoryColor?: string | null;
  claimedAt: string;
  originalSlotNumber: number;
  packClaimId: number;
}

interface PackClaim {
  id: number;
  packDisplayName: string;
  categoryId?: number | null;
  categoryName?: string | null;
  categoryColor?: string | null;
  claimedAt: string;
  totalCards: number;
  cardsReceived: number;
  status: string;
  cards: ClaimedCard[];
}

interface CollectionStats {
  totalCards: number;
  totalPacks: number;
  categoriesCount: number;
  recentClaimsCount: number;
}

export default function SpecialCollectionPage() {
  const [collection, setCollection] = useState<PackClaim[]>([]);
  const [stats, setStats] = useState<CollectionStats>({
    totalCards: 0,
    totalPacks: 0,
    categoriesCount: 0,
    recentClaimsCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tabValue, setTabValue] = useState(0);
  const [expandedPacks, setExpandedPacks] = useState<Set<number>>(new Set());
  const [highlightPackId, setHighlightPackId] = useState<number | null>(null);

  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    loadCollection();
    loadStats();
    
    // Check for highlight parameter (from claiming flow)
    const highlight = searchParams.get('highlight');
    if (highlight) {
      const packId = parseInt(highlight);
      if (!isNaN(packId)) {
        setHighlightPackId(packId);
        setExpandedPacks(new Set([packId]));
        // Clear highlight after a few seconds
        setTimeout(() => setHighlightPackId(null), 5000);
      }
    }
  }, [searchParams]);

  const loadCollection = async () => {
    try {
      const response = await fetch('/api/special-collection');
      const data = await response.json();

      if (response.ok) {
        setCollection(data.collection || []);
        setError(null);
      } else {
        setError(data.error || 'Failed to load collection');
      }
    } catch (err) {
      setError('Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const response = await fetch('/api/special-collection/stats');
      const data = await response.json();

      if (response.ok) {
        setStats(data.stats || stats);
      }
    } catch (err) {
      console.error('Failed to load stats:', err);
    }
  };

  const togglePackExpansion = (packId: number) => {
    const newExpanded = new Set(expandedPacks);
    if (newExpanded.has(packId)) {
      newExpanded.delete(packId);
    } else {
      newExpanded.add(packId);
    }
    setExpandedPacks(newExpanded);
  };

  const getCategoryColor = (color: string | null | undefined) => {
    return color || '#1976d2';
  };

  const getRarityColor = (rarity: string) => {
    switch (rarity.toLowerCase()) {
      case 'common': return '#9e9e9e';
      case 'uncommon': return '#4caf50';
      case 'rare': return '#2196f3';
      case 'epic': return '#9c27b0';
      case 'legendary': return '#ff9800';
      default: return '#1976d2';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 4, textAlign: 'center' }}>
        <CircularProgress size={60} />
        <Typography variant="h6" sx={{ mt: 2 }}>
          Loading your special collection...
        </Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack spacing={4}>
        {/* Header */}
        <Box textAlign="center">
          <Typography variant="h3" fontWeight={800} gutterBottom>
            ✨ Special Collection
          </Typography>
          <Typography variant="h6" color="text.secondary" sx={{ maxWidth: 600, mx: 'auto' }}>
            Your exclusive collection of claimed PlayMore packs and premium cards
          </Typography>
        </Box>

        {/* Stats Cards */}
        <Grid container spacing={3}>
          <Grid item xs={6} sm={3}>
            <Paper sx={{ p: 3, textAlign: 'center', bgcolor: 'primary.50' }}>
              <StyleIcon sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
              <Typography variant="h4" fontWeight={700} color="primary.main">
                {stats.totalCards}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Special Cards
              </Typography>
            </Paper>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Paper sx={{ p: 3, textAlign: 'center', bgcolor: 'success.50' }}>
              <CollectionIcon sx={{ fontSize: 40, color: 'success.main', mb: 1 }} />
              <Typography variant="h4" fontWeight={700} color="success.main">
                {stats.totalPacks}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Packs Claimed
              </Typography>
            </Paper>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Paper sx={{ p: 3, textAlign: 'center', bgcolor: 'warning.50' }}>
              <CategoryIcon sx={{ fontSize: 40, color: 'warning.main', mb: 1 }} />
              <Typography variant="h4" fontWeight={700} color="warning.main">
                {stats.categoriesCount}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Categories
              </Typography>
            </Paper>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Paper sx={{ p: 3, textAlign: 'center', bgcolor: 'info.50' }}>
              <TrendingUpIcon sx={{ fontSize: 40, color: 'info.main', mb: 1 }} />
              <Typography variant="h4" fontWeight={700} color="info.main">
                {stats.recentClaimsCount}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Recent Claims
              </Typography>
            </Paper>
          </Grid>
        </Grid>

        {error && (
          <Alert severity="error" onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        {/* Navigation */}
        <Box sx={{ width: '100%' }}>
          <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
            <Tabs value={tabValue} onChange={(_, newValue) => setTabValue(newValue)}>
              <Tab icon={<CollectionIcon />} label="Pack Collection" />
              <Tab icon={<StyleIcon />} label="All Cards" />
            </Tabs>
          </Box>

          {/* Pack Collection View */}
          {tabValue === 0 && (
            <Box sx={{ pt: 3 }}>
              {collection.length === 0 ? (
                <Card sx={{ textAlign: 'center', py: 6 }}>
                  <CardContent>
                    <CollectionIcon sx={{ fontSize: 80, color: 'text.secondary', mb: 2 }} />
                    <Typography variant="h5" gutterBottom>
                      No Special Cards Claimed Yet
                    </Typography>
                    <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                      Start collecting by claiming PlayMore packs from your available collections!
                    </Typography>
                    <Button
                      variant="contained"
                      onClick={() => router.push('/special-packs')}
                      size="large"
                    >
                      Browse PlayMore Packs
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <Stack spacing={3}>
                  {collection.map((pack) => (
                    <Fade key={pack.id} in timeout={500}>
                      <Card 
                        sx={{ 
                          border: highlightPackId === pack.id ? 3 : 1,
                          borderColor: highlightPackId === pack.id ? 'primary.main' : 'divider',
                          transition: 'all 0.3s ease',
                        }}
                      >
                        <CardContent>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                              {pack.categoryColor && (
                                <Box
                                  sx={{
                                    width: 16,
                                    height: 16,
                                    borderRadius: '50%',
                                    backgroundColor: getCategoryColor(pack.categoryColor),
                                    mr: 1.5,
                                  }}
                                />
                              )}
                              <Typography variant="h6" fontWeight={700}>
                                {pack.packDisplayName}
                              </Typography>
                              {pack.categoryName && (
                                <Chip
                                  label={pack.categoryName}
                                  size="small"
                                  sx={{ ml: 1, backgroundColor: getCategoryColor(pack.categoryColor), color: 'white' }}
                                />
                              )}
                            </Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                              <Box sx={{ display: 'flex', alignItems: 'center', color: 'text.secondary' }}>
                                <CalendarTodayIcon sx={{ fontSize: 16, mr: 0.5 }} />
                                <Typography variant="caption">
                                  {formatDate(pack.claimedAt)}
                                </Typography>
                              </Box>
                              <Tooltip title={expandedPacks.has(pack.id) ? 'Collapse' : 'Expand'}>
                                <IconButton onClick={() => togglePackExpansion(pack.id)}>
                                  {expandedPacks.has(pack.id) ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                                </IconButton>
                              </Tooltip>
                            </Box>
                          </Box>

                          <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
                            <Chip 
                              icon={<StyleIcon />}
                              label={`${pack.cardsReceived}/${pack.totalCards} cards`}
                              size="small"
                              color="primary"
                              variant="outlined"
                            />
                            {pack.status === 'completed' && (
                              <Chip 
                                icon={<StarIcon />}
                                label="Complete"
                                size="small"
                                color="success"
                              />
                            )}
                          </Stack>

                          {expandedPacks.has(pack.id) && (
                            <>
                              <Divider sx={{ my: 2 }} />
                              <Grid container spacing={2}>
                                {pack.cards.map((card) => (
                                  <Grid item xs={6} sm={4} md={3} lg={2} key={card.id}>
                                    <Card sx={{ textAlign: 'center', height: '100%' }}>
                                      <CardMedia
                                        component="img"
                                        height="120"
                                        image={card.imageUrl}
                                        alt={card.cardName}
                                        sx={{ objectFit: 'cover' }}
                                      />
                                      <CardContent sx={{ p: 1.5 }}>
                                        <Typography variant="body2" fontWeight={600} noWrap>
                                          {card.cardName}
                                        </Typography>
                                        <Chip
                                          label={card.rarity}
                                          size="small"
                                          sx={{
                                            mt: 0.5,
                                            backgroundColor: getRarityColor(card.rarity),
                                            color: 'white',
                                            fontWeight: 'bold',
                                            fontSize: '0.7rem',
                                          }}
                                        />
                                      </CardContent>
                                    </Card>
                                  </Grid>
                                ))}
                              </Grid>
                            </>
                          )}
                        </CardContent>
                      </Card>
                    </Fade>
                  ))}
                </Stack>
              )}
            </Box>
          )}

          {/* All Cards View */}
          {tabValue === 1 && (
            <Box sx={{ pt: 3 }}>
              <Grid container spacing={2}>
                {collection.flatMap(pack => pack.cards).map((card) => (
                  <Grid item xs={6} sm={4} md={3} lg={2} key={card.id}>
                    <Card sx={{ textAlign: 'center', height: '100%' }}>
                      <CardMedia
                        component="img"
                        height="140"
                        image={card.imageUrl}
                        alt={card.cardName}
                        sx={{ objectFit: 'cover' }}
                      />
                      <CardContent sx={{ p: 2 }}>
                        <Typography variant="body2" fontWeight={600} sx={{ mb: 1 }}>
                          {card.cardName}
                        </Typography>
                        <Stack spacing={1}>
                          <Chip
                            label={card.rarity}
                            size="small"
                            sx={{
                              backgroundColor: getRarityColor(card.rarity),
                              color: 'white',
                              fontWeight: 'bold',
                            }}
                          />
                          {card.categoryName && (
                            <Chip
                              label={card.categoryName}
                              size="small"
                              sx={{
                                backgroundColor: getCategoryColor(card.categoryColor),
                                color: 'white',
                              }}
                            />
                          )}
                        </Stack>
                        <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                          Claimed: {formatDate(card.claimedAt)}
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </Box>
          )}
        </Box>

        {/* Footer Actions */}
        <Box textAlign="center" sx={{ pt: 4 }}>
          <Button
            variant="outlined"
            onClick={() => router.push('/special-packs')}
            size="large"
            sx={{ mr: 2 }}
          >
            Browse More Packs
          </Button>
          <Button
            variant="contained"
            onClick={() => window.location.reload()}
            size="large"
          >
            Refresh Collection
          </Button>
        </Box>
      </Stack>
    </Container>
  );
}