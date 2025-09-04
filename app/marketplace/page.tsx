'use client';

import { Container, Grid, Card, CardContent, Typography, Button, Stack, Box, useMediaQuery, Breadcrumbs, Link as MUILink, Paper, CardActionArea } from '@mui/material';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';

export default function MarketplaceHomePage() {
  const { data: session } = useSession();
  const router = useRouter();
  const isMobile = useMediaQuery('(max-width:960px)');
  const isSmallMobile = useMediaQuery('(max-width:480px)');

  const cardCategories = [
    {
      id: 'pokemon',
      title: 'Pokémon Cards',
      description: 'Discover and collect unique Pokémon trading cards',
      image: '/assets/pokemon-category.png',
      color: 'linear-gradient(135deg, #FF6B6B 0%, #4ECDC4 100%)',
      href: '/marketplace/pokemon'
    },
    {
      id: 'yugioh',
      title: 'Yu-Gi-Oh! Cards',
      description: 'Find powerful Yu-Gi-Oh! monsters, spells, and traps',
      image: '/assets/yugioh-category.png',
      color: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      href: '/marketplace/yugioh'
    },
    {
      id: 'mtg',
      title: 'MTG Cards',
      description: 'Discover powerful spells, creatures, and artifacts',
      image: '/assets/mtg-category.png',
      color: 'linear-gradient(135deg, #ff8a00 0%, #e52e71 100%)',
      href: '/marketplace/mtg'
    },
    {
      id: 'special',
      title: 'Special Collection',
      description: 'Exclusive special cards from limited edition packs',
      image: '/assets/special-category.png',
      color: 'linear-gradient(135deg, #9c27b0 0%, #673ab7 100%)',
      href: '/marketplace/special'
    }
  ];

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 2, sm: 3, md: 4 }, px: { xs: 1, sm: 2 } }}>
      {/* Header Section */}
      <Stack spacing={{ xs: 1.5, sm: 2 }} sx={{ mb: { xs: 3, md: 4 } }}>
        <Breadcrumbs aria-label="breadcrumb">
          <MUILink component={Link} href="/">Home</MUILink>
          <Typography color="text.primary">Marketplace</Typography>
        </Breadcrumbs>
        
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Typography variant={isSmallMobile ? 'h3' : 'h2'} fontWeight={700} sx={{ mb: 2 }}>
            Card Marketplace
          </Typography>
          <Typography variant="h6" color="text.secondary" sx={{ maxWidth: 600, mx: 'auto' }}>
            Choose your card type to explore unique trading cards from the community
          </Typography>
        </Box>
      </Stack>

      {/* Category Cards */}
      <Grid container spacing={{ xs: 2, sm: 3, md: 4 }} justifyContent="center">
        {cardCategories.map((category) => (
          <Grid item xs={12} sm={6} md={5} lg={4} key={category.id}>
            <Card
              elevation={3}
              sx={{
                height: '100%',
                position: 'relative',
                overflow: 'hidden',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                '&:hover': {
                  transform: 'translateY(-8px)',
                  boxShadow: (theme) => theme.shadows[12],
                  '& .categoryImage': {
                    transform: 'scale(1.1)',
                  },
                  '& .categoryOverlay': {
                    opacity: 0.9,
                  }
                }
              }}
            >
              <CardActionArea
                component={Link}
                href={category.href}
                sx={{ height: '100%' }}
              >
                {/* Background Gradient */}
                <Box
                  sx={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: category.color,
                    zIndex: 1,
                  }}
                />

                {/* Overlay for better text readability */}
                <Box
                  className="categoryOverlay"
                  sx={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: 'rgba(0, 0, 0, 0.3)',
                    zIndex: 2,
                    opacity: 0.7,
                    transition: 'opacity 0.3s ease',
                  }}
                />

                {/* Content */}
                <Box
                  sx={{
                    position: 'relative',
                    zIndex: 3,
                    height: { xs: 200, sm: 250, md: 300 },
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    p: 3,
                    color: 'white',
                    textAlign: 'center',
                  }}
                >
                  <Typography
                    variant={isSmallMobile ? 'h4' : 'h3'}
                    fontWeight={700}
                    sx={{
                      mb: 2,
                      textShadow: '2px 2px 4px rgba(0,0,0,0.5)',
                    }}
                  >
                    {category.title}
                  </Typography>
                  
                  <Typography
                    variant="body1"
                    sx={{
                      mb: 3,
                      textShadow: '1px 1px 2px rgba(0,0,0,0.5)',
                      maxWidth: 300,
                    }}
                  >
                    {category.description}
                  </Typography>

                  <Button
                    variant="contained"
                    size="large"
                    sx={{
                      backgroundColor: 'rgba(255, 255, 255, 0.9)',
                      color: 'text.primary',
                      fontWeight: 600,
                      px: 4,
                      py: 1.5,
                      borderRadius: 2,
                      '&:hover': {
                        backgroundColor: 'white',
                        transform: 'scale(1.05)',
                      },
                      transition: 'all 0.2s ease',
                    }}
                  >
                    Explore {category.title}
                  </Button>
                </Box>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Stats Section */}
      <Paper elevation={1} sx={{ mt: 6, p: 4, textAlign: 'center' }}>
        <Typography variant="h5" fontWeight={600} sx={{ mb: 3 }}>
          Marketplace Stats
        </Typography>
        
        <Grid container spacing={3} justifyContent="center">
          <Grid item xs={6} sm={3}>
            <Box>
              <Typography variant="h4" fontWeight={700} color="primary.main">
                1,234
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Cards Listed
              </Typography>
            </Box>
          </Grid>
          
          <Grid item xs={6} sm={3}>
            <Box>
              <Typography variant="h4" fontWeight={700} color="success.main">
                567
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Cards Sold
              </Typography>
            </Box>
          </Grid>
          
          <Grid item xs={6} sm={3}>
            <Box>
              <Typography variant="h4" fontWeight={700} color="secondary.main">
                89
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Active Sellers
              </Typography>
            </Box>
          </Grid>
          
          <Grid item xs={6} sm={3}>
            <Box>
              <Typography variant="h4" fontWeight={700} color="warning.main">
                345
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Happy Buyers
              </Typography>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* Quick Actions */}
      {session?.user && (
        <Paper elevation={1} sx={{ mt: 4, p: 3 }}>
          <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
            Quick Actions
          </Typography>
          
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <Button
              component={Link}
              href="/marketplace/manage"
              variant="outlined"
              size="large"
              sx={{ flex: 1 }}
            >
              Manage My Listings
            </Button>
            
            <Button
              component={Link}
              href="/marketplace/manage/create"
              variant="contained"
              size="large"
              sx={{ flex: 1 }}
            >
              Create New Listing
            </Button>
          </Stack>
        </Paper>
      )}
    </Container>
  );
}