'use client';

import React from 'react';
import {
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  CardActions,
  Button,
  Box,
  Stack,
  Chip,
  CardMedia,
  Paper,
} from '@mui/material';
import { useRouter } from 'next/navigation';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import StyleIcon from '@mui/icons-material/Style';
import PsychologyIcon from '@mui/icons-material/Psychology';
import FlashOnIcon from '@mui/icons-material/FlashOn';
import CasinoIcon from '@mui/icons-material/Casino';
import BrushIcon from '@mui/icons-material/Brush';

export default function CreateCardPage() {
  const router = useRouter();

  const cardTypes = [
    {
      id: 'pokemon',
      title: 'Pokémon-Inspired Cards',
      description: 'Create custom Pokémon-style trading cards with professional templates and comprehensive customization options.',
      image: '/assets/preview/pokemon-preview.png', // You may need to add this image
      route: '/creator',
      features: [
        'AI-powered card generation',
        'Professional card template',
        'Custom creature design'
      ],
      color: '#3B82F6', // Blue
      icon: <AutoAwesomeIcon />,
      badge: 'Popular'
    },
    {
      id: 'yugioh',
      title: 'Yu-Gi-Oh! Cards',
      description: 'Design authentic Yu-Gi-Oh! cards with classic styling, multiple card types, and comprehensive customization options.',
      image: '/assets/preview/yugioh-preview.png', // You may need to add this image
      route: '/yugioh/create',
      features: [
        'Authentic Yu-Gi-Oh! styling',
        'Monster, Spell & Trap cards',
        'Effect and Normal monsters',
        'Custom artwork support',
        'Traditional card layouts'
      ],
      color: '#8B5CF6', // Purple
      icon: <StyleIcon />,
      badge: 'Classic'
    },
    {
      id: 'mtg',
      title: 'MTG',
      description: 'Create professional MTG cards with authentic frame designs, comprehensive mana system, and all card types.',
      image: '/assets/preview/mtg-preview.png', // You may need to add this image
      route: '/mtg-editor',
      features: [
        'Authentic MTG card frames',
        'Complete mana cost system',
        'All card types supported',
        'Professional typography',
        'Real-time card preview'
      ],
      color: '#F59E0B', // Orange/Gold
      icon: <CasinoIcon />,
      badge: 'New'
    },
    {
      id: 'atc',
      title: 'Artist Trading Cards',
      description: 'Create custom Artist Trading Cards with simple image uploads and clean 2.5x3.5 inch design format.',
      image: '/assets/preview/atc-preview.png', // You may need to add this image
      route: '/create/atc',
      features: [
        'Simple image upload',
        'Standard ATC 2.5x3.5 size',
        'Clean rounded corners',
        'Instant preview'
      ],
      color: '#10B981', // Emerald green
      icon: <BrushIcon />,
      badge: 'Simple'
    }
  ];

  const handleCreateCard = (route: string) => {
    router.push(route);
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack spacing={4}>
        {/* Header */}
        <Box textAlign="center">
          <Typography variant="h3" fontWeight={800} gutterBottom>
            ✨ Create Your Cards
          </Typography>
          <Typography variant="h6" color="text.secondary" sx={{ maxWidth: 600, mx: 'auto' }}>
            Choose your card creation experience. Design professional-quality trading cards
            with AI-powered tools and authentic styling.
          </Typography>
        </Box>

        {/* Card Type Selection */}
        <Grid container spacing={4} sx={{ mt: 2 }}>
          {cardTypes.map((cardType) => (
            <Grid item xs={12} md={cardType.id === 'atc' ? 6 : 4} key={cardType.id}>
              <Card 
                sx={{ 
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'all 0.3s ease',
                  cursor: 'pointer',
                  border: '2px solid transparent',
                  position: 'relative',
                  '&:hover': {
                    transform: 'translateY(-8px)',
                    boxShadow: `0 12px 40px ${cardType.color}20`,
                    borderColor: cardType.color,
                  }
                }}
                onClick={() => handleCreateCard(cardType.route)}
              >
                {/* Badge */}
                {cardType.badge && (
                  <Chip
                    label={cardType.badge}
                    size="small"
                    sx={{
                      position: 'absolute',
                      top: 16,
                      right: 16,
                      backgroundColor: cardType.color,
                      color: 'white',
                      fontWeight: 600,
                      zIndex: 1,
                    }}
                  />
                )}

                {/* Header with Icon */}
                <Box
                  sx={{
                    background: `linear-gradient(135deg, ${cardType.color}15, ${cardType.color}05)`,
                    p: 3,
                    borderBottom: `1px solid ${cardType.color}20`,
                  }}
                >
                  <Stack direction="row" spacing={2} alignItems="center">
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: 48,
                        height: 48,
                        borderRadius: '12px',
                        backgroundColor: cardType.color,
                        color: 'white',
                        fontSize: '24px',
                      }}
                    >
                      {cardType.icon}
                    </Box>
                    <Box>
                      <Typography variant="h5" fontWeight={700} gutterBottom>
                        {cardType.title}
                      </Typography>
                    </Box>
                  </Stack>
                </Box>

                <CardContent sx={{ flexGrow: 1, p: 3 }}>
                  <Typography 
                    variant="body1" 
                    color="text.secondary" 
                    sx={{ mb: 3, lineHeight: 1.6 }}
                  >
                    {cardType.description}
                  </Typography>

                  <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                    Features:
                  </Typography>
                  <Stack spacing={1}>
                    {cardType.features.map((feature, index) => (
                      <Stack key={index} direction="row" spacing={1} alignItems="center">
                        <FlashOnIcon 
                          sx={{ 
                            fontSize: 16, 
                            color: cardType.color,
                          }} 
                        />
                        <Typography variant="body2" color="text.secondary">
                          {feature}
                        </Typography>
                      </Stack>
                    ))}
                  </Stack>
                </CardContent>

                <CardActions sx={{ p: 3, pt: 0 }}>
                  <Button
                    variant="contained"
                    fullWidth
                    size="large"
                    startIcon={<PsychologyIcon />}
                    sx={{
                      backgroundColor: cardType.color,
                      borderRadius: 2,
                      textTransform: 'none',
                      fontWeight: 600,
                      fontSize: '1.1rem',
                      py: 1.5,
                      '&:hover': {
                        backgroundColor: cardType.color,
                        filter: 'brightness(0.9)',
                        transform: 'translateY(-2px)',
                      }
                    }}
                    onClick={() => handleCreateCard(cardType.route)}
                  >
                    Start Creating
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>

        {/* Additional Info */}
        <Paper sx={{ p: 4, mt: 4, bgcolor: 'background.paper', borderRadius: 2 }}>
          <Typography variant="h6" gutterBottom textAlign="center">
            🎯 Which Should You Choose?
          </Typography>
          <Grid container spacing={3} sx={{ mt: 2 }}>
            <Grid item xs={12} md={3}>
              <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                Choose Pokémon-Inspired Cards if you want:
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Creature-based gameplay mechanics, AI-generated card, professional card templates,
                and comprehensive customization options for all card types.
              </Typography>
            </Grid>
            <Grid item xs={12} md={3}>
              <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                Choose Yu-Gi-Oh! Cards if you want:
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Classic strategic card game design, spell and trap mechanics, monster summoning,
                and authentic Yu-Gi-Oh! card styling and layouts.
              </Typography>
            </Grid>
            <Grid item xs={12} md={3}>
              <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                Choose MTG Cards if you want:
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Complex strategic gameplay, comprehensive mana system, authentic MTG frame designs,
                and support for all card types including creatures, spells, and planeswalkers.
              </Typography>
            </Grid>
            <Grid item xs={12} md={3}>
              <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                Choose Artist Trading Cards if you want:
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Simple, clean card creation with just image upload and preview. Perfect for artists
                who want a minimal, distraction-free way to create standard 2.5x3.5 inch trading cards.
              </Typography>
            </Grid>
          </Grid>
        </Paper>
      </Stack>
    </Container>
  );
}