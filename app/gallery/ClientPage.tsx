'use client';
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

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
  Chip,
  Paper
} from '@mui/material';
import { useUser } from '@stackframe/stack';
import { SEO } from '@layout';
import Link from 'next/link';
import OpenPackButton from '../../src/components/OpenPackButton';
import BoosterCardBackSkeleton from '../../src/components/BoosterCardBack/Skeleton';
import Routes from '@routes';
import NextDynamic from 'next/dynamic';
import GalleryCardSkeleton from '../../src/components/GalleryCard/Skeleton';

const GalleryCard = NextDynamic(() => import('../../src/components/GalleryCard'), {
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

const ClientGalleryPage: FC = () => {
  const user = useUser();
  const [cards, setCards] = useState<UserCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Private filtering removed; gallery shows public cards only
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const observer = useRef<IntersectionObserver>();

  const fetchUserCards = useCallback(async () => {
    if (!user || !hasMore) return;
    setLoading(true);
    try {
      const limit = 20;
      const response = await fetch(`/api/cards?userId=${user.id}&isPublic=true&limit=${limit}&offset=${page * limit}&view=summary`);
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
      if (navigator.clipboard) {
        navigator.clipboard.writeText(`Check out my ${card.name} Pokemon card created with PlayMore TCG!`);
        alert('Card description copied to clipboard!');
      } else {
        alert('Sharing is not supported on this device');
      }
    }
  };

  const totalPublic = cards.length;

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
        <Box sx={{ mb: 4 }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
            <Typography variant="h3" component="h1" gutterBottom sx={{ mb: 0 }}>
              My Card Collection
            </Typography>
            {user?.id && (
              <Stack direction="row" spacing={2}>
                <Button component={Link} href="/marketplace/manage/create" variant="contained">
                  Create Listings
                </Button>
                <Button component={Link} href="/marketplace/manage/listings" variant="outlined">
                  Manage Listings
                </Button>
              </Stack>
            )}
          </Stack>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            Your collection of custom Pokemon cards with complete styling and frames
          </Typography>
          {cards.length > 0 && (
            <Fade in={!loading}>
              <Box sx={{ 
                display: 'flex', 
                justifyContent: 'flex-start', 
                alignItems: 'center',
                gap: 2,
                p: 2,
                bgcolor: 'background.paper',
                borderRadius: 2,
                boxShadow: 1
              }}>
                <Typography variant="body2" color="text.secondary">
                  Total public: {totalPublic}
                </Typography>
              </Box>
            </Fade>
          )}
        </Box>

        {loading && cards.length === 0 && (
          <Grid container spacing={3}>
            {Array.from(new Array(8)).map((_, index) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={index}>
                <GalleryCardSkeleton />
              </Grid>
            ))}
          </Grid>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 4 }}>
            {error}
          </Alert>
        )}

        {!loading && !error && cards.length === 0 && (
          <Fade in={true}>
            <Paper
              variant="outlined"
              sx={{
                p: { xs: 4, md: 6 },
                borderStyle: 'dashed',
                borderColor: 'divider',
                bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'background.default' : 'grey.50'),
              }}
            >
              <Grid container spacing={4} alignItems="center" justifyContent="center">
                <Grid item xs={12} md={5}>
                  <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                    <BoosterCardBackSkeleton />
                  </Box>
                </Grid>
                <Grid item xs={12} md={7}>
                  <Box textAlign={{ xs: 'center', md: 'left' }}>
                    <Typography variant="overline" color="text.secondary">
                      Empty gallery
                    </Typography>
                    <Typography variant="h4" component="h2" gutterBottom>
                      Start your collection
                    </Typography>
                    <Typography variant="body1" color="text.secondary" sx={{ mb: 3, maxWidth: 700 }}>
                      Open a booster pack to reveal a set of randomized cards and begin building your personal gallery.
                    </Typography>
                    <Stack direction="row" spacing={1} sx={{ mb: 3, flexWrap: 'wrap' }} justifyContent={{ xs: 'center', md: 'flex-start' }}>
                      <Chip label="Randomized pulls" size="small" variant="outlined" />
                      <Chip label="Collect & share" size="small" variant="outlined" />
                      <Chip label="Fast & fun" size="small" variant="outlined" />
                    </Stack>
                    <OpenPackButton label="Open a Booster Pack" variant="contained" size="large" />
                  </Box>
                </Grid>
              </Grid>
            </Paper>
          </Fade>
        )}

        {cards.length > 0 && (
          <Fade in={true}>
            <Grid container spacing={3}>
              {cards.map((card, index) => {
                if (cards.length === index + 1) {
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

        {!loading && cards.length === 0 && (
          <Fade in={true}>
            <Box textAlign="center" py={8}>
              <Typography variant="h6" gutterBottom color="text.secondary">
                No public cards found
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
                Create and publish cards to see them here.
              </Typography>
            </Box>
          </Fade>
        )}
      </Container>
    </>
  );
};

export default ClientGalleryPage;


