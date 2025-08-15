'use client';
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

import { FC, useEffect, useState, useCallback, useRef, memo } from 'react';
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
  Paper,
  Pagination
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
    thumbs?: string[];
  };
  cardEditorState?: any;
  createdAt: string;
}

// Lazy loading card component with intersection observer for gallery
const LazyGalleryCardRenderer = memo(({ 
  card, 
  isLoaded, 
  onLoad,
  children 
}: { 
  card: UserCard;
  isLoaded: boolean;
  onLoad: () => void;
  children: React.ReactNode;
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [hasIntersected, setHasIntersected] = useState(false);
  const [imagePreloaded, setImagePreloaded] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  // Preload images when visible
  useEffect(() => {
    if (isVisible && !imagePreloaded) {
      const preloadImages = async () => {
        const promises: Promise<void>[] = [];
        
        // Preload primary image
        const anyCard: any = card as any;
        const primaryImage = anyCard.primaryImage || 
                           card.imageData?.dataUrl || 
                           (Array.isArray(card.imageData?.generated) && card.imageData!.generated![0]);
        
        if (primaryImage) {
          promises.push(
            new Promise<void>((resolve) => {
              const img = new Image();
              img.onload = () => resolve();
              img.onerror = () => resolve(); // Don't fail on error
              img.src = primaryImage;
            })
          );
        }
        
        // Preload thumbnails if available
        if (card.imageData?.thumbs) {
          card.imageData.thumbs.forEach((thumb: string) => {
            if (thumb) {
              promises.push(
                new Promise<void>((resolve) => {
                  const img = new Image();
                  img.onload = () => resolve();
                  img.onerror = () => resolve();
                  img.src = thumb;
                })
              );
            }
          });
        }
        
        await Promise.allSettled(promises);
        setImagePreloaded(true);
      };
      
      preloadImages();
    }
  }, [isVisible, imagePreloaded, card]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasIntersected) {
          setIsVisible(true);
          setHasIntersected(true);
          onLoad();
        }
      },
      {
        threshold: 0.01, // Load earlier
        rootMargin: '300px' // Even larger margin for smoother experience
      }
    );

    if (cardRef.current) {
      observer.observe(cardRef.current);
    }

    return () => observer.disconnect();
  }, [hasIntersected, onLoad]);

  return (
    <div ref={cardRef} style={{ minHeight: '500px' }}>
      {isVisible || isLoaded ? (
        <Fade in={imagePreloaded} timeout={150}>
          <div>
            {children}
          </div>
        </Fade>
      ) : (
        <GalleryCardSkeleton />
      )}
    </div>
  );
});

LazyGalleryCardRenderer.displayName = 'LazyGalleryCardRenderer';

const ClientGalleryPage: FC = () => {
  const user = useUser();
  const [cards, setCards] = useState<UserCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Private filtering removed; gallery shows public cards only
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const itemsPerPage = 20;
  const [cardsLoaded, setCardsLoaded] = useState<Set<number>>(new Set());
  const [initialRender, setInitialRender] = useState(true);
  const [isClient, setIsClient] = useState(false);

  const fetchUserCards = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/cards?userId=${user.id}&isPublic=true&limit=${itemsPerPage}&offset=${(page - 1) * itemsPerPage}&view=summary`);
      if (!response.ok) {
        throw new Error('Failed to fetch cards');
      }
      const data = await response.json();
      
      // Replace cards for pagination (not append)
      setCards(data.data || []);
      setTotal(data.total || data.data?.length || 0);
      
      // Reset loaded cards set when new cards arrive
      setCardsLoaded(new Set());
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load cards');
    } finally {
      setLoading(false);
      // Set initial render to false after first load
      if (initialRender) {
        setInitialRender(false);
      }
    }
  }, [user, page, itemsPerPage, initialRender]);

  useEffect(() => {
    setIsClient(true);
    fetchUserCards();
  }, [fetchUserCards]);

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

  const handleCardLoad = useCallback((cardId: number) => {
    setCardsLoaded(prev => new Set(prev).add(cardId));
  }, []);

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

        {error && (
          <Alert severity="error" sx={{ mb: 4 }}>
            {error}
          </Alert>
        )}

        {loading && cards.length === 0 && (
          <Grid container spacing={3}>
            {Array.from(new Array(8)).map((_, index) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={index}>
                <GalleryCardSkeleton />
              </Grid>
            ))}
          </Grid>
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
          <Grid container spacing={3}>
            {cards.map((card) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={card.id}>
                <LazyGalleryCardRenderer
                  card={card}
                  isLoaded={cardsLoaded.has(card.id)}
                  onLoad={() => handleCardLoad(card.id)}
                >
                  <GalleryCard card={card} onShare={handleShareCard} />
                </LazyGalleryCardRenderer>
              </Grid>
            ))}
          </Grid>
        )}

        {/* Pagination */}
        {total > itemsPerPage && (
          <Stack alignItems="center" sx={{ mt: 4 }}>
            <Pagination
              count={Math.ceil(total / itemsPerPage)}
              page={page}
              onChange={(_, newPage) => setPage(newPage)}
              color="primary"
              size="large"
              showFirstButton
              showLastButton
            />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Showing {((page - 1) * itemsPerPage) + 1} - {Math.min(page * itemsPerPage, total)} of {total} cards
            </Typography>
          </Stack>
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


