import { Box, Typography, Container, Grid, Link } from '@mui/material';
import Routes from '@routes';
import NextLink from 'next/link';
import { FC } from 'react';
import FooterDivider from './components/FooterDivider';

const Footer: FC = () => (
  <Box
    component="footer"
    sx={{
      bgcolor: 'grey.900',
      color: 'white',
      py: 6,
      mt: 8,
    }}
  >
    <Container maxWidth="lg">
      <Grid container spacing={4}>
        <Grid item xs={12} sm={3}>
          <Typography variant="h6" color="white" gutterBottom>
            PlayMore TCG
          </Typography>
          <Typography variant="body2" color="grey.400">
            Discover unique AI-generated Pokemon-style artwork in every pack. 
            Collect, trade, and showcase robot-made masterpieces.
          </Typography>
        </Grid>
        
        <Grid item xs={12} sm={3}>
          <Typography variant="h6" color="white" gutterBottom>
            Features
          </Typography>
          <Link component={NextLink} href={Routes.Booster} color="grey.400" display="block" sx={{ mb: 1 }}>
            Open Packs
          </Link>
          <Link component={NextLink} href={Routes.Gallery} color="grey.400" display="block" sx={{ mb: 1 }}>
            Gallery
          </Link>
          <Link component={NextLink} href={Routes.Create} color="grey.400" display="block" sx={{ mb: 1 }}>
            Create Cards
          </Link>
          <Link component={NextLink} href="/marketplace" color="grey.400" display="block" sx={{ mb: 1 }}>
            Marketplace
          </Link>
        </Grid>
        
        <Grid item xs={12} sm={3}>
          <Typography variant="h6" color="white" gutterBottom>
            Community
          </Typography>
          <Link component={NextLink} href={Routes.Feed} color="grey.400" display="block" sx={{ mb: 1 }}>
            Activity Feed
          </Link>
          <Link component={NextLink} href="/credits" color="grey.400" display="block" sx={{ mb: 1 }}>
            Credits & Pricing
          </Link>
          <Link href="https://discord.gg/playmoretcg" color="grey.400" display="block" sx={{ mb: 1 }} target="_blank" rel="noopener">
            Discord Community
          </Link>
          <Link href="https://twitter.com/playmoretcg" color="grey.400" display="block" sx={{ mb: 1 }} target="_blank" rel="noopener">
            Twitter
          </Link>
        </Grid>
        
        <Grid item xs={12} sm={3}>
          <Typography variant="h6" color="white" gutterBottom>
            Legal
          </Typography>
          <Link component={NextLink} href={Routes.PrivacyPolicy} color="grey.400" display="block" sx={{ mb: 1 }}>
            Privacy Policy
          </Link>
          <Link component={NextLink} href={Routes.TermsOfService} color="grey.400" display="block" sx={{ mb: 1 }}>
            Terms of Service
          </Link>
          <Link href="mailto:support@playmoretcg.com" color="grey.400" display="block" sx={{ mb: 1 }}>
            Contact Support
          </Link>
        </Grid>
      </Grid>
      
      <Box
        sx={{
          borderTop: 1,
          borderColor: 'grey.700',
          pt: 3,
          mt: 4,
          textAlign: 'center'
        }}
      >
        <Typography variant="body2" color="grey.400">
          © {new Date().getFullYear()} PlayMore TCG. All rights reserved.
        </Typography>
      </Box>
    </Container>
  </Box>
);

export default Footer;
