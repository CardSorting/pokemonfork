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
      title: 'Instant Booster Packs',
      description: 'Open digital booster packs and discover what cards you\'ll get.',
    },
    {
      icon: <Speed />,
      title: 'Lightning Fast',
      description: 'Get your cards in seconds, not hours.',
    },
    {
      icon: <Palette />,
      title: 'Build Your Collection',
      description: 'Collect your favorite cards and build your dream deck.',
    },
    {
      icon: <Share />,
      title: 'Easy Sharing',
      description: 'Show off your pulls to your friends with a single click.',
    },
  ];

  return (
    <>
      <SEO
        fullTitle="PlayMoreTCG.com | AI-Powered Pokémon Booster Pack Opener"
        description="Open stunning custom Pokémon booster packs in seconds with AI. Discover rare cards, build your collection, and share with your friends."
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
                Open Epic Pokémon Booster Packs with AI
              </Typography>
              
              <Typography
                variant="h6"
                color="text.secondary"
                sx={{ mb: 4, lineHeight: 1.6 }}
              >
                Experience the thrill of opening virtual booster packs. Our AI
                generates unique cards for you to collect and trade.
              </Typography>

              <Button
                component={Link}
                href={user ? Routes.Booster : Routes.Login}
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
                Open a Pack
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
                  alt="Pokémon Booster Pack Opening"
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
          Why Open Our Booster Packs?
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
            Ready to Open Your First Pack?
          </Typography>
          
          <Typography
            variant="body1"
            color="text.secondary"
            sx={{ mb: 4, fontSize: '1.1rem' }}
          >
            Join thousands of collectors opening amazing Pokémon cards
          </Typography>

          <Button
            component={Link}
            href={user ? Routes.Booster : Routes.Login}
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
