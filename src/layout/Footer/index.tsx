import { 
  Box, 
  Container, 
  Grid, 
  Typography, 
  Link, 
  Divider,
  useTheme,
  alpha
} from '@mui/material';
import Routes from '@routes';
import NextLink from 'next/link';
import { FC } from 'react';

const Footer: FC = () => {
  const theme = useTheme();
  
  return (
    <Box
      component="footer"
      sx={{
        backgroundColor: alpha(theme.palette.background.paper, 0.8),
        backdropFilter: 'blur(8px)',
        borderTop: `1px solid ${alpha(theme.palette.divider, 0.1)}`,
        mt: 'auto',
        py: { xs: 3, md: 4 },
      }}
    >
      <Container maxWidth="lg">
        <Grid container spacing={4}>
          {/* Brand Section */}
          <Grid item xs={12} md={4}>
            <Typography 
              variant="h6" 
              sx={{ 
                fontWeight: 700,
                mb: 2,
                color: theme.palette.primary.main
              }}
            >
              PlayMore TCG
            </Typography>
            <Typography 
              variant="body2" 
              sx={{ 
                color: theme.palette.text.secondary,
                mb: 2,
                lineHeight: 1.6
              }}
            >
              Create, collect, and trade unique Pokémon cards with AI-powered generation 
              and a vibrant community marketplace.
            </Typography>
          </Grid>

          {/* Quick Links */}
          <Grid item xs={6} md={2}>
            <Typography 
              variant="subtitle2" 
              sx={{ 
                fontWeight: 600,
                mb: 2,
                color: theme.palette.text.primary
              }}
            >
              Explore
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Link
                component={NextLink}
                href={Routes.Creator}
                variant="body2"
                sx={{ 
                  color: theme.palette.text.secondary,
                  textDecoration: 'none',
                  transition: 'color 0.2s ease',
                  '&:hover': {
                    color: theme.palette.primary.main,
                    textDecoration: 'none'
                  }
                }}
              >
                Card Creator
              </Link>
              <Link
                component={NextLink}
                href={Routes.Booster}
                variant="body2"
                sx={{ 
                  color: theme.palette.text.secondary,
                  textDecoration: 'none',
                  transition: 'color 0.2s ease',
                  '&:hover': {
                    color: theme.palette.primary.main,
                    textDecoration: 'none'
                  }
                }}
              >
                Booster Packs
              </Link>
              <Link
                component={NextLink}
                href={Routes.Gallery}
                variant="body2"
                sx={{ 
                  color: theme.palette.text.secondary,
                  textDecoration: 'none',
                  transition: 'color 0.2s ease',
                  '&:hover': {
                    color: theme.palette.primary.main,
                    textDecoration: 'none'
                  }
                }}
              >
                Gallery
              </Link>
              <Link
                component={NextLink}
                href={Routes.Feed}
                variant="body2"
                sx={{ 
                  color: theme.palette.text.secondary,
                  textDecoration: 'none',
                  transition: 'color 0.2s ease',
                  '&:hover': {
                    color: theme.palette.primary.main,
                    textDecoration: 'none'
                  }
                }}
              >
                Community
              </Link>
            </Box>
          </Grid>

          {/* Support Links */}
          <Grid item xs={6} md={2}>
            <Typography 
              variant="subtitle2" 
              sx={{ 
                fontWeight: 600,
                mb: 2,
                color: theme.palette.text.primary
              }}
            >
              Support
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Link
                href="mailto:support@playmoretcg.com"
                variant="body2"
                sx={{ 
                  color: theme.palette.text.secondary,
                  textDecoration: 'none',
                  transition: 'color 0.2s ease',
                  '&:hover': {
                    color: theme.palette.primary.main,
                    textDecoration: 'none'
                  }
                }}
              >
                Contact Us
              </Link>
              <Link
                href="/help"
                variant="body2"
                sx={{ 
                  color: theme.palette.text.secondary,
                  textDecoration: 'none',
                  transition: 'color 0.2s ease',
                  '&:hover': {
                    color: theme.palette.primary.main,
                    textDecoration: 'none'
                  }
                }}
              >
                Help Center
              </Link>
              <Link
                href="/feedback"
                variant="body2"
                sx={{ 
                  color: theme.palette.text.secondary,
                  textDecoration: 'none',
                  transition: 'color 0.2s ease',
                  '&:hover': {
                    color: theme.palette.primary.main,
                    textDecoration: 'none'
                  }
                }}
              >
                Feedback
              </Link>
            </Box>
          </Grid>

          {/* Legal Links */}
          <Grid item xs={12} md={4}>
            <Typography 
              variant="subtitle2" 
              sx={{ 
                fontWeight: 600,
                mb: 2,
                color: theme.palette.text.primary
              }}
            >
              Legal
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Link
                component={NextLink}
                href={Routes.PrivacyPolicy}
                variant="body2"
                sx={{ 
                  color: theme.palette.text.secondary,
                  textDecoration: 'none',
                  transition: 'color 0.2s ease',
                  '&:hover': {
                    color: theme.palette.primary.main,
                    textDecoration: 'none'
                  }
                }}
              >
                Privacy Policy
              </Link>
              <Link
                component={NextLink}
                href={Routes.TermsOfService}
                variant="body2"
                sx={{ 
                  color: theme.palette.text.secondary,
                  textDecoration: 'none',
                  transition: 'color 0.2s ease',
                  '&:hover': {
                    color: theme.palette.primary.main,
                    textDecoration: 'none'
                  }
                }}
              >
                Terms of Service
              </Link>
              <Link
                component={NextLink}
                href={Routes.CookiePolicy}
                variant="body2"
                sx={{ 
                  color: theme.palette.text.secondary,
                  textDecoration: 'none',
                  transition: 'color 0.2s ease',
                  '&:hover': {
                    color: theme.palette.primary.main,
                    textDecoration: 'none'
                  }
                }}
              >
                Cookie Policy
              </Link>
            </Box>
          </Grid>
        </Grid>

        <Divider sx={{ my: 3, opacity: 0.1 }} />
        
        {/* Bottom Section */}
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            justifyContent: 'space-between',
            alignItems: { xs: 'center', md: 'center' },
            gap: 2,
            textAlign: { xs: 'center', md: 'left' }
          }}
        >
          <Typography 
            variant="body2" 
            sx={{ 
              color: theme.palette.text.secondary,
              fontSize: '0.875rem'
            }}
          >
            © {new Date().getFullYear()} PlayMore TCG. All rights reserved.
          </Typography>
          
          <Typography 
            variant="body2" 
            sx={{ 
              color: alpha(theme.palette.text.secondary, 0.7),
              fontSize: '0.75rem'
            }}
          >
            Made with ♥ for the Pokémon community
          </Typography>
        </Box>
      </Container>
    </Box>
  );
};

export default Footer;
