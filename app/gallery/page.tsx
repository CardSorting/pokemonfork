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
import { Download as DownloadIcon, Share as ShareIcon, Delete as DeleteIcon } from '@mui/icons-material';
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
    dataUrl: string;
    width: number;
    height: number;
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

  const downloadCard = (card: UserCard) => {
    if (!card.imageData?.dataUrl) return;
    
    const link = document.createElement('a');
    link.href = card.imageData.dataUrl;
    link.download = `${card.name || 'Card'}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const shareCard = (card: UserCard) => {
    if (navigator.share && card.imageData?.dataUrl) {
      // Convert data URL to blob for sharing
      fetch(card.imageData.dataUrl)
        .then(res => res.blob())
        .then(blob => {
          const file = new File([blob], `${card.name || 'Card'}.png`, { type: 'image/png' });
          navigator.share({
            title: `Check out my ${card.name} card!`,
            text: `I created this ${card.name} Pokemon card using PlayMore TCG`,
            files: [file],
          });
        });
    } else {
      // Fallback: copy to clipboard or download
      downloadCard(card);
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
                  {card.imageData?.dataUrl && (
                    <CardMedia
                      component="img"
                      height="280"
                      image={card.imageData.dataUrl}
                      alt={card.name}
                      sx={{ objectFit: 'contain', backgroundColor: '#f5f5f5' }}
                    />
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
                      onClick={() => downloadCard(card)}
                      startIcon={<DownloadIcon />}
                      disabled={!card.imageData?.dataUrl}
                    >
                      Download
                    </Button>
                    <Button 
                      size="small" 
                      onClick={() => shareCard(card)}
                      startIcon={<ShareIcon />}
                      disabled={!card.imageData?.dataUrl}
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