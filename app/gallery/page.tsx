'use client';

import { FC, useEffect, useState } from 'react';
import { 
  Box, 
  Container, 
  Typography, 
  Grid, 
  Card, 
  CardMedia, 
  CardContent, 
  CardActions,
  Button,
  CircularProgress,
  Alert,
  useTheme,
  Chip
} from '@mui/material';
import { Share as ShareIcon } from '@mui/icons-material';
import { useUser } from '@stackframe/stack';
import { SEO } from '@layout';
import Link from 'next/link';
import Routes from '@routes';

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
  createdAt: string;
}

const GalleryPage: FC = () => {
  const user = useUser();
  const theme = useTheme();
  const [cards, setCards] = useState<UserCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUserCards = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`/api/cards?userId=${user.id}`);
        if (!response.ok) {
          throw new Error('Failed to fetch cards');
        }
        const data = await response.json();
        setCards(data.data || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load cards');
      } finally {
        setLoading(false);
      }
    };

    fetchUserCards();
  }, [user]);


  const getPrimaryImageUrl = (card: UserCard): string | undefined => {
    return (
      card.imageData?.dataUrl ||
      (Array.isArray(card.imageData?.generated) && card.imageData!.generated![0]) ||
      undefined
    );
  };

  const shareCard = (card: UserCard) => {
    const primaryImage = getPrimaryImageUrl(card);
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

  if (!user) {
    return (
      <>
        <SEO
          title="My Gallery - Login Required"
          description="View and manage your custom Pokemon card collection"
        />
        <Container maxWidth="md" sx={{ py: 8, textAlign: 'center' }}>
          <Typography variant="h4" component="h1" gutterBottom>
            Login Required
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
            You need to be logged in to view your card gallery.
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
        description="View and manage your custom Pokemon card collection"
      />
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Typography variant="h3" component="h1" gutterBottom sx={{ mb: 4 }}>
          My Card Gallery
        </Typography>

        {loading && (
          <Box display="flex" justifyContent="center" py={4}>
            <CircularProgress />
          </Box>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 4 }}>
            {error}
          </Alert>
        )}

        {!loading && !error && cards.length === 0 && (
          <Box textAlign="center" py={8}>
            <Typography variant="h5" gutterBottom color="text.secondary">
              No cards in your gallery yet
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
              Create your first custom Pokemon card to see it here!
            </Typography>
            <Button
              component={Link}
              href={Routes.Creator}
              variant="contained"
              size="large"
            >
              Create Your First Card
            </Button>
          </Box>
        )}

        {!loading && cards.length > 0 && (
          <Grid container spacing={3}>
            {cards.map((card) => (
              <Grid item xs={12} sm={6} md={4} key={card.id}>
                <Card 
                  sx={{ 
                    height: '100%', 
                    display: 'flex', 
                    flexDirection: 'column',
                    transition: 'transform 0.2s ease-in-out',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: theme.shadows[8],
                    }
                  }}
                >
                  {getPrimaryImageUrl(card) ? (
                    <Box
                      sx={{
                        height: 280,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: '#f5f5f5',
                        overflow: 'hidden'
                      }}
                    >
                      <img
                        src={getPrimaryImageUrl(card)!}
                        alt={card.name}
                        style={{
                          maxWidth: '100%',
                          maxHeight: '100%',
                          objectFit: 'contain'
                        }}
                      />
                    </Box>
                  ) : (
                    <Box
                      sx={{
                        height: 280,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: '#f5f5f5',
                        color: 'text.secondary'
                      }}
                    >
                      <Typography variant="body2">No image available</Typography>
                    </Box>
                  )}
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Typography variant="h6" component="h2" gutterBottom>
                      {card.name}
                    </Typography>
                    
                    <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
                      <Chip 
                        label={card.supertype} 
                        size="small" 
                        color="primary" 
                        variant="outlined" 
                      />
                      <Chip 
                        label={card.type} 
                        size="small" 
                        color="secondary" 
                        variant="outlined" 
                      />
                      {card.subtype && (
                        <Chip 
                          label={card.subtype} 
                          size="small" 
                          variant="outlined" 
                        />
                      )}
                      <Chip 
                        label={card.isPublic ? "Public" : "Private"} 
                        size="small" 
                        color={card.isPublic ? "success" : "default"}
                        variant={card.isPublic ? "filled" : "outlined"}
                      />
                    </Box>

                    {card.hitpoints && (
                      <Typography variant="body2" color="text.secondary">
                        HP: {card.hitpoints}
                      </Typography>
                    )}
                    
                    {card.rarity && (
                      <Typography variant="body2" color="text.secondary">
                        Rarity: {card.rarity}
                      </Typography>
                    )}

                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                      Created: {new Date(card.createdAt).toLocaleDateString()}
                    </Typography>
                  </CardContent>
                  
                  <CardActions>
                    <Button 
                      size="small" 
                      onClick={() => shareCard(card)}
                      startIcon={<ShareIcon />}
                      disabled={!getPrimaryImageUrl(card)}
                      fullWidth
                    >
                      Share
                    </Button>
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Container>
    </>
  );
};

export default GalleryPage;