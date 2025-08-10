'use client';

import { FC, useEffect, useState, useCallback, useRef } from 'react';
import { 
  Box, 
  Container, 
  Typography, 
  Grid, 
  Button,
  CircularProgress,
  Alert,
  Fade,
  Stack,
  Chip
} from '@mui/material';
import { useUser } from '@stackframe/stack';
import { SEO } from '@layout';
import Link from 'next/link';
import Routes from '@routes';
import dynamic from 'next/dynamic';
import GalleryCardSkeleton from '../../src/components/GalleryCard/Skeleton';

const GalleryCard = dynamic(() => import('../../src/components/GalleryCard'), {
  loading: () => <GalleryCardSkeleton />,
});

interface UserCard {
  id: number;
  name: string;
  type: string;
  subtype?: string;
  supertype: string;
  rarity?: string;
  hitpoints?: number;
  isPublic: boolean;
  imageData?: {
    dataUrl?: string;
    width?: number;
    height?: number;
    generated?: string[];
  };
  cardEditorState?: any;
  createdAt: string;
}

const GalleryPage: FC = () => {
  const user = useUser();
  const [cards, setCards] = useState<UserCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'public' | 'private'>('all');
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const observer = useRef<IntersectionObserver>();

  const fetchUserCards = useCallback(async () => {
    if (!user || !hasMore) return;
    setLoading(true);
    try {
      const limit = 20;
      const response = await fetch(`/api/cards?userId=${user.id}&limit=${limit}&offset=${page * limit}&view=summary`);
      if (!response.ok) {
        throw new Error('Failed to fetch cards');
      }
      const data = await response.json();
      setCards(prev => {
        const existingIds = new Set(prev.map(c => c.id));
        const newCards = data.data.filter((c: UserCard) => !existingIds.has(c.id));
        return [...prev, ...newCards];
      });
      setHasMore(data.data.length === limit);
      setPage(prev => prev + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load cards');
    } finally {
      setLoading(false);
    }
  }, [user, page, hasMore]);

  useEffect(() => {
    fetchUserCards();
  }, [user]);

  const lastCardElementRef = useCallback((node: HTMLElement | null) => {
    if (loading) return;
    if (observer.current) observer.current.disconnect();
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore) {
        fetchUserCards();
      }
    });
    if (node) observer.current.observe(node);
  }, [loading, hasMore, fetchUserCards]);

  const handleShareCard = (card: UserCard) => {
    const anyCard: any = card as any;
    const primaryImage = (anyCard.primaryImage as string | undefined) ||
                        card.imageData?.dataUrl || 
                        (Array.isArray(card.imageData?.generated) && card.imageData!.generated![0]);
    
    if (navigator.share && primaryImage) {
      // Convert data URL to blob for sharing
      fetch(primaryImage)
        .then(res => res.blob())
        .then(blob => {
          const file = new File([blob], `${card.name || 'Card'}.png`, { type: 'image/png' });
          navigator.share({
            title: `Check out my ${card.name} card!`,
            text: `I created this ${card.name} Pokemon card using PlayMore TCG`,
            files: [file],
          });
        })
        .catch(err => {
          console.error('Sharing failed:', err);
          alert('Sharing is not supported on this device');
        });
    } else {
      // Fallback: copy link or show message
      if (navigator.clipboard) {
        navigator.clipboard.writeText(`Check out my ${card.name} Pokemon card created with PlayMore TCG!`);
        alert('Card description copied to clipboard!');
      } else {
        alert('Sharing is not supported on this device');
      }
    }
  };

  const filteredCards = cards.filter(card => {
    if (filter === 'public') return card.isPublic;
    if (filter === 'private') return !card.isPublic;
    return true;
  });

  const cardStats = {
    total: cards.length,
    public: cards.filter(card => card.isPublic).length,
    private: cards.filter(card => !card.isPublic).length,
  };

  if (!user) {
    return (
      <>
        <SEO
          title="My Colelction - Login Required"
          description="View and manage your custom Pokemon card collection"
        />
        <Container maxWidth="md" sx={{ py: 8, textAlign: 'center' }}>
          <Typography variant="h4" component="h1" gutterBottom>
            Login Required
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
            You need to be logged in to view your card collection.
          </Typography>
          <Button
            component={Link}
            href={Routes.Creator}
            variant="contained"
            size="large"
          >
            Go to Creator
          </Button>
        </Container>
      </>
    );
  }

  return (
    <>
      <SEO
        title="My Gallery"
        description="View and manage your custom Pokemon card collection with proper card frames and styling"
      />
      <Container maxWidth="xl" sx={{ py: 4 }}>
        {/* Header */}
        <Box sx={{ mb: 4 }}>
          <Typography variant="h3" component="h1" gutterBottom>
            My Card Collection
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            Your collection of custom Pokemon cards with complete styling and frames
          </Typography>
          
          {/* Stats & Filter Bar */}
          {cards.length > 0 && (
            <Fade in={!loading}>
              <Box sx={{ 
                display: 'flex', 
                flexDirection: { xs: 'column', md: 'row' },
                justifyContent: 'space-between', 
                alignItems: { xs: 'stretch', md: 'center' },
                gap: 2,
                p: 2,
                bgcolor: 'background.paper',
                borderRadius: 2,
                boxShadow: 1
              }}>
                <Stack direction="row" spacing={2} alignItems="center">
                  <Typography variant="body2" color="text.secondary">
                    Total: {cardStats.total}
                  </Typography>
                  <Chip 
                    label={`${cardStats.public} Public`} 
                    size="small" 
                    color="success" 
                    variant="outlined" 
                  />
                  <Chip 
                    label={`${cardStats.private} Private`} 
                    size="small" 
                    color="default" 
                    variant="outlined" 
                  />
                </Stack>
                
                <Stack direction="row" spacing={1}>
                  <Button
                    size="small"
                    variant={filter === 'all' ? 'contained' : 'outlined'}
                    onClick={() => setFilter('all')}
                  >
                    All
                  </Button>
                  <Button
                    size="small"
                    variant={filter === 'public' ? 'contained' : 'outlined'}
                    onClick={() => setFilter('public')}
                  >
                    Public
                  </Button>
                  <Button
                    size="small"
                    variant={filter === 'private' ? 'contained' : 'outlined'}
                    onClick={() => setFilter('private')}
                  >
                    Private
                  </Button>
                </Stack>
              </Box>
            </Fade>
          )}
        </Box>

        {/* Loading State */}
        {loading && cards.length === 0 && (
          <Grid container spacing={3}>
            {Array.from(new Array(8)).map((_, index) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={index}>
                <GalleryCardSkeleton />
              </Grid>
            ))}
          </Grid>
        )}

        {/* Error State */}
        {error && (
          <Alert severity="error" sx={{ mb: 4 }}>
            {error}
          </Alert>
        )}

        {/* Empty State */}
        {!loading && !error && cards.length === 0 && (
          <Fade in={true}>
            <Box textAlign="center" py={8}>
              <Typography variant="h4" gutterBottom color="text.secondary" sx={{ mb: 2 }}>
                🎴
              </Typography>
              <Typography variant="h5" gutterBottom color="text.secondary">
                No cards in your collection yet
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 4, maxWidth: 500, mx: 'auto' }}>
                Create your first custom Pokemon card or open booster packs to start building your collection!
              </Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="center">
                <Button
                  component={Link}
                  href={Routes.Creator}
                  variant="contained"
                  size="large"
                >
                  Create Your First Card
                </Button>
                <Button
                  component={Link}
                  href="/booster"
                  variant="outlined"
                  size="large"
                >
                  Open Booster Pack
                </Button>
              </Stack>
            </Box>
          </Fade>
        )}

        {/* Cards Grid */}
        {filteredCards.length > 0 && (
          <Fade in={true}>
            <Grid container spacing={3}>
              {filteredCards.map((card, index) => {
                if (filteredCards.length === index + 1) {
                  return (
                    <Grid item xs={12} sm={6} md={4} lg={3} key={card.id} ref={lastCardElementRef}>
                      <GalleryCard card={card} onShare={handleShareCard} />
                    </Grid>
                  );
                } else {
                  return (
                    <Grid item xs={12} sm={6} md={4} lg={3} key={card.id}>
                      <GalleryCard card={card} onShare={handleShareCard} />
                    </Grid>
                  );
                }
              })}
            </Grid>
          </Fade>
        )}
        {loading && cards.length > 0 && (
          <Grid container spacing={3} sx={{ mt: 3 }}>
            {Array.from(new Array(4)).map((_, index) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={index}>
                <GalleryCardSkeleton />
              </Grid>
            ))}
          </Grid>
        )}

        {/* Filtered Empty State */}
        {!loading && cards.length > 0 && filteredCards.length === 0 && (
          <Fade in={true}>
            <Box textAlign="center" py={8}>
              <Typography variant="h6" gutterBottom color="text.secondary">
                No {filter} cards found
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
                Try switching to a different filter or create more cards.
              </Typography>
              <Button onClick={() => setFilter('all')} variant="outlined">
                Show All Cards
              </Button>
            </Box>
          </Fade>
        )}
      </Container>
    </>
  );
};

export default GalleryPage;
