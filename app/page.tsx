'use client';

import { FC } from 'react';
import { SEO } from '@layout';
import {
  Box,
  Button,
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  useTheme,
} from '@mui/material';
import {
  AutoAwesome,
  Speed,
  Palette,
  Share,
} from '@mui/icons-material';
import Image from 'next/image';
import Link from 'next/link';
import Routes from '@routes';
import banner from '@assets/images/banner.png';
import { useUser } from '@stackframe/stack';

const HomePage: FC = () => {
  const theme = useTheme();
  const user = useUser();

  const features = [
    {
      icon: <AutoAwesome />,
      title: 'AI-Powered Generation',
      description: 'Create authentic Pokémon cards with intelligent AI assistance',
    },
    {
      icon: <Speed />,
      title: 'Lightning Fast',
      description: 'Generate professional cards in seconds, not hours',
    },
    {
      icon: <Palette />,
      title: 'Full Customization',
      description: 'Complete control over every aspect of your card design',
    },
    {
      icon: <Share />,
      title: 'Easy Sharing',
      description: 'Export high-quality images and share instantly',
    },
  ];

  return (
    <>
      <SEO
        fullTitle="PlayMoreTCG.com | AI-Powered Pokémon Card Creator"
        description="Create stunning custom Pokémon cards in seconds with AI. Professional templates, authentic styling, and instant generation."
      />
      {/* Hero Section */}
      <Box
        sx={{
          minHeight: '70vh',
          display: 'flex',
          alignItems: 'center',
          background: `linear-gradient(135deg, ${theme.palette.primary.main}20, ${theme.palette.secondary.main}20)`,
          py: 8,
        }}
      >
        <Container maxWidth="lg">
          <Grid container spacing={6} alignItems="center">
            <Grid item xs={12} md={6}>
              <Typography
                variant="h1"
                component="h1"
                sx={{
                  fontSize: { xs: '2.5rem', md: '3.5rem' },
                  fontWeight: 700,
                  mb: 3,
                  background: `linear-gradient(45deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
                  backgroundClip: 'text',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                Create Epic Pokémon Cards with AI
              </Typography>
              
              <Typography
                variant="h6"
                color="text.secondary"
                sx={{ mb: 4, lineHeight: 1.6 }}
              >
                Design professional custom Pokémon cards in seconds using our
                AI-powered creator. Upload your artwork, let AI generate stats,
                and customize to perfection.
              </Typography>

              <Button
                component={Link}
                href={user ? Routes.Creator : Routes.Login}
                variant="contained"
                size="large"
                sx={{
                  px: 4,
                  py: 1.5,
                  fontSize: '1.1rem',
                  borderRadius: 3,
                  background: `linear-gradient(45deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    transition: 'transform 0.2s ease-in-out',
                  },
                }}
              >
                Start Creating
              </Button>
            </Grid>

            <Grid item xs={12} md={6}>
              <Box
                sx={{
                  position: 'relative',
                  textAlign: 'center',
                }}
              >
                <Image
                  src={banner}
                  alt="Pokémon Card Creator Preview"
                  style={{
                    maxWidth: '100%',
                    height: 'auto',
                    borderRadius: '16px',
                    boxShadow: theme.shadows[8],
                  }}
                />
              </Box>
            </Grid>
          </Grid>
        </Container>
      </Box>
      {/* Features Section */}
      <Container maxWidth="lg" sx={{ py: 8 }}>
        <Typography
          variant="h2"
          component="h2"
          textAlign="center"
          sx={{
            fontSize: { xs: '2rem', md: '2.5rem' },
            fontWeight: 600,
            mb: 6,
          }}
        >
          Why Choose Our Creator?
        </Typography>

        <Grid container spacing={4}>
          {features.map((feature, index) => (
            <Grid item xs={12} sm={6} md={3} key={index}>
              <Card
                sx={{
                  height: '100%',
                  p: 3,
                  textAlign: 'center',
                  border: `1px solid ${theme.palette.divider}`,
                  transition: 'all 0.3s ease-in-out',
                  '&:hover': {
                    transform: 'translateY(-8px)',
                    boxShadow: theme.shadows[8],
                  },
                }}
              >
                <CardContent>
                  <Box
                    sx={{
                      color: theme.palette.primary.main,
                      mb: 2,
                      '& svg': { fontSize: 48 },
                    }}
                  >
                    {feature.icon}
                  </Box>
                  <Typography
                    variant="h6"
                    component="h3"
                    gutterBottom
                    sx={{ fontWeight: 600 }}
                  >
                    {feature.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {feature.description}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
      {/* CTA Section */}
      <Box
        sx={{
          background: `linear-gradient(135deg, ${theme.palette.primary.main}10, ${theme.palette.secondary.main}10)`,
          py: 8,
        }}
      >
        <Container maxWidth="md" sx={{ textAlign: 'center' }}>
          <Typography
            variant="h3"
            component="h2"
            sx={{
              fontSize: { xs: '1.8rem', md: '2.2rem' },
              fontWeight: 600,
              mb: 3,
            }}
          >
            Ready to Create Your Dream Cards?
          </Typography>
          
          <Typography
            variant="body1"
            color="text.secondary"
            sx={{ mb: 4, fontSize: '1.1rem' }}
          >
            Join thousands of creators making amazing Pokémon cards
          </Typography>

          <Button
            component={Link}
            href={user ? Routes.Creator : Routes.Login}
            variant="contained"
            size="large"
            sx={{
              px: 6,
              py: 2,
              fontSize: '1.1rem',
              borderRadius: 3,
              background: `linear-gradient(45deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
            }}
          >
            Get Started Free
          </Button>
        </Container>
      </Box>
    </>
  );
};

export default HomePage;