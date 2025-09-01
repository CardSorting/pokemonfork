'use client';

import React, { useCallback, useState, useEffect } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Divider,
  Grid,
  Paper,
  Stack,
  Typography,
  Avatar,
  Chip,
  Link as MUILink,
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  Security as SecurityIcon,
  LocalShipping as LocalShippingIcon,
  ShoppingCart as ShoppingCartIcon,
  Verified as VerifiedIcon,
} from '@mui/icons-material';
import { useRouter, useParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { SEO } from '@layout';
import Link from 'next/link';
import PayPalProvider from '../../../../src/components/PayPalProvider';
import PayPalButton from '../../../../src/components/PayPalButton';
import { CardDisplayWrapper, normalizeCardData } from '@components/CardDisplayWrapper';

interface MarketplaceListing {
  id: number;
  name: string;
  priceUsd?: string;
  priceCredits?: number;
  type: string;
  rarity: string;
  supertype?: string;
  subtype?: string;
  hitpoints?: number;
  illustrator?: string;
  cardId: number;
  sellerUsername?: string;
  sellerUserId?: string;
  imageData?: {
    dataUrl?: string;
    generated?: string[];
    thumbs?: string[];
  };
  primaryImage?: string;
  createdAt: string;
  cardEditorState?: {
    cardNumber?: string;
    totalInSet?: string;
  };
}

interface SellerProfile {
  userId: string;
  username?: string;
  avatarUrl?: string;
}

export default function MarketplaceCheckoutPage() {
  const router = useRouter();
  const params = useParams();
  const { data: session } = useSession();
  const listingId = params?.listingId as string;

  const [listing, setListing] = useState<MarketplaceListing | null>(null);
  const [sellerProfile, setSellerProfile] = useState<SellerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [purchasing, setPurchasing] = useState(false);

  // Load listing data
  useEffect(() => {
    const loadListing = async () => {
      if (!listingId) return;
      
      setLoading(true);
      try {
        const response = await fetch(`/api/marketplace/${listingId}`);
        
        if (!response.ok) {
          throw new Error(response.status === 404 ? 'Listing not found' : 'Failed to load listing');
        }
        
        const data = await response.json();
        if (data?.data) {
          // Don't normalize marketplace data since it has different structure
          setListing(data.data);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load listing');
      } finally {
        setLoading(false);
      }
    };

    loadListing();
  }, [listingId]);

  // Load seller profile
  useEffect(() => {
    const loadSeller = async () => {
      if (!listing) return;
      
      const handle = listing.sellerUsername || String(listing.sellerUserId);
      if (!handle) return;
      
      try {
        const response = await fetch(`/api/users/profile/${encodeURIComponent(handle)}`);
        if (!response.ok) return;
        
        const data = await response.json();
        setSellerProfile({
          userId: data?.data?.userId,
          username: data?.data?.username,
          avatarUrl: data?.data?.avatarUrl || undefined
        });
      } catch (err) {
        console.error('Failed to load seller profile:', err);
      }
    };

    loadSeller();
  }, [listing]);

  const handlePurchaseSuccess = useCallback(() => {
    router.push('/marketplace?purchase=success');
  }, [router]);

  const handlePurchaseError = useCallback((error: any) => {
    console.error('Purchase error:', error);
    setError('Payment failed. Please try again.');
    setPurchasing(false);
  }, []);

  const price = listing ? parseFloat(listing.priceUsd || String((listing.priceCredits || 0) / 100) || '0').toFixed(2) : '0.00';
  const sellerUsername = sellerProfile?.username || listing?.sellerUsername || null;
  const sellerUserId = sellerProfile?.userId || String(listing?.sellerUserId || '') || null;
  const sellerDisplay = sellerUsername ? `@${sellerUsername}` : (sellerUserId ? `User ${String(sellerUserId).slice(0, 8)}` : '');
  const sellerAvatarLetter = (sellerUsername?.[0] || String(sellerUserId)?.[0] || '?').toUpperCase();

  if (!session) {
    return (
      <Container maxWidth="md" sx={{ py: 8, textAlign: 'center' }}>
        <Alert severity="info" sx={{ mb: 4 }}>
          Please sign in to purchase from the marketplace
        </Alert>
        <Button component={Link} href="/api/auth/signin" variant="contained">
          Sign In
        </Button>
      </Container>
    );
  }

  if (loading) {
    return (
      <Container maxWidth="md" sx={{ py: 8, textAlign: 'center' }}>
        <Stack spacing={2} alignItems="center">
          <CircularProgress size={48} />
          <Typography variant="body1" color="text.secondary">
            Loading listing information...
          </Typography>
        </Stack>
      </Container>
    );
  }

  if (error || !listing) {
    return (
      <Container maxWidth="md" sx={{ py: 8 }}>
        <Alert severity="error" sx={{ mb: 4 }}>
          {error || 'Listing not found'}
        </Alert>
        <Button component={Link} href="/marketplace" variant="outlined" startIcon={<ArrowBackIcon />}>
          Back to Marketplace
        </Button>
      </Container>
    );
  }

  return (
    <>
      <SEO
        title={`Checkout - ${listing.name} | PlayMore TCG Marketplace`}
        description={`Complete your purchase of ${listing.name} for $${price}. Secure checkout with PayPal.`}
      />

      <PayPalProvider>
        <Container maxWidth="md" sx={{ py: 4 }}>
          <Stack spacing={4}>
            {/* Header */}
            <Box>
              <Button
                component={Link}
                href={`/marketplace/${listingId}`}
                variant="text"
                startIcon={<ArrowBackIcon />}
                sx={{ mb: 2 }}
              >
                Back to Listing
              </Button>
              
              <Typography variant="h3" fontWeight={800} gutterBottom>
                Complete Purchase
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Review your order and complete payment securely with PayPal
              </Typography>
            </Box>

            <Grid container spacing={4}>
              {/* Product Details */}
              <Grid item xs={12} md={5}>
                <Paper sx={{ p: 3, borderRadius: 3 }}>
                  <Typography variant="h6" fontWeight={700} gutterBottom sx={{ mb: 2 }}>
                    Product Details
                  </Typography>
                  
                  <Box sx={{ mb: 3, textAlign: 'center' }}>
                    {listing.imageData?.dataUrl || listing.primaryImage ? (
                      <img
                        src={listing.imageData?.dataUrl || listing.primaryImage || ''}
                        alt={listing.name}
                        style={{
                          width: '100%',
                          maxWidth: 200,
                          height: 'auto',
                          borderRadius: '8px',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
                        }}
                      />
                    ) : (
                      <Box
                        sx={{
                          width: '100%',
                          maxWidth: 200,
                          aspectRatio: '63/88',
                          backgroundColor: '#f0f0f0',
                          borderRadius: 2,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <Typography variant="body2" color="text.secondary">
                          Card Preview
                        </Typography>
                      </Box>
                    )}
                  </Box>

                  <Typography variant="h6" fontWeight={600} gutterBottom>
                    {listing.name}
                  </Typography>

                  <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mb: 2 }}>
                    <Chip size="small" label={listing.type} />
                    {listing.rarity && <Chip size="small" color="warning" label={listing.rarity} />}
                    {listing.supertype && <Chip size="small" label={listing.supertype} />}
                    {listing.subtype && <Chip size="small" variant="outlined" label={listing.subtype} />}
                    {typeof listing.hitpoints === 'number' && <Chip size="small" color="info" label={`${listing.hitpoints} HP`} />}
                  </Stack>

                  {listing.illustrator && (
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      Illustrated by {listing.illustrator}
                    </Typography>
                  )}

                  {(listing.cardEditorState?.cardNumber && listing.cardEditorState?.totalInSet) && (
                    <Typography variant="body2" color="text.secondary">
                      #{listing.cardEditorState.cardNumber} of {listing.cardEditorState.totalInSet}
                    </Typography>
                  )}

                  <Divider sx={{ my: 2 }} />

                  {/* Seller Info */}
                  <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                    Seller Information
                  </Typography>
                  <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 1 }}>
                    <Avatar 
                      src={sellerProfile?.avatarUrl || undefined} 
                      sx={{ width: 32, height: 32, fontSize: 14 }}
                    >
                      {sellerAvatarLetter}
                    </Avatar>
                    <Box>
                      <Typography variant="body2" fontWeight={600}>
                        {sellerDisplay}
                      </Typography>
                      <Stack direction="row" spacing={0.5} alignItems="center">
                        <VerifiedIcon color="success" sx={{ fontSize: 14 }} />
                        <Typography variant="caption" color="text.secondary">
                          Verified Seller
                        </Typography>
                      </Stack>
                    </Box>
                  </Stack>
                  
                  {(sellerUsername || sellerUserId) && (
                    <MUILink
                      component={Link}
                      href={`/u/${encodeURIComponent(sellerUsername || sellerUserId || '')}`}
                      underline="hover"
                      sx={{ fontSize: '0.875rem' }}
                    >
                      View seller profile
                    </MUILink>
                  )}
                </Paper>
              </Grid>

              {/* Checkout */}
              <Grid item xs={12} md={7}>
                <Paper sx={{ p: 4, borderRadius: 3 }}>
                  <Stack spacing={4}>
                    {error && (
                      <Alert severity="error" onClose={() => setError(null)}>
                        {error}
                      </Alert>
                    )}

                    {/* Order Summary */}
                    <Box>
                      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
                        <ShoppingCartIcon color="primary" />
                        <Typography variant="h6" fontWeight={600}>
                          Order Summary
                        </Typography>
                      </Stack>
                      
                      <Paper sx={{ p: 3, bgcolor: 'background.default', borderRadius: 2 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                          <Typography>Card Price</Typography>
                          <Typography fontWeight={600}>${price}</Typography>
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                          <Typography>Transaction Fee</Typography>
                          <Typography fontWeight={600}>$0.00</Typography>
                        </Box>
                        <Divider sx={{ my: 2 }} />
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="h6" fontWeight={700}>
                            Total
                          </Typography>
                          <Typography variant="h6" fontWeight={700} color="primary">
                            ${price}
                          </Typography>
                        </Box>
                      </Paper>
                    </Box>

                    {/* Delivery Information */}
                    <Box>
                      <Typography variant="h6" fontWeight={600} gutterBottom sx={{ mb: 2 }}>
                        Delivery Information
                      </Typography>
                      <Stack spacing={2}>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <LocalShippingIcon color="success" />
                          <Box>
                            <Typography variant="body2" fontWeight={600}>
                              Instant Digital Delivery
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Card will be delivered to your collection immediately after payment
                            </Typography>
                          </Box>
                        </Stack>
                      </Stack>
                    </Box>

                    {/* Payment Security Notice */}
                    <Paper sx={{ p: 2, bgcolor: 'info.light', borderRadius: 2 }}>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <SecurityIcon color="info" />
                        <Box>
                          <Typography variant="body2" fontWeight={600} color="info.dark">
                            Secure Payment with PayPal
                          </Typography>
                          <Typography variant="caption" color="info.dark">
                            Your payment is processed securely. We never store your payment information.
                          </Typography>
                        </Box>
                      </Stack>
                    </Paper>

                    {/* Payment Button */}
                    <Box sx={{ pt: 2 }}>
                      <PayPalButton
                        amount={price}
                        listingId={listing.id}
                        onSuccess={handlePurchaseSuccess}
                        onError={handlePurchaseError}
                      />
                      
                      <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block', textAlign: 'center' }}>
                        By completing this purchase, you agree to our Terms of Service and Privacy Policy
                      </Typography>
                    </Box>

                    {/* Purchase Protection */}
                    <Box sx={{ mt: 2 }}>
                      <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                        Purchase Protection
                      </Typography>
                      <Stack spacing={1}>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <SecurityIcon color="action" sx={{ fontSize: 16 }} />
                          <Typography variant="caption" color="text.secondary">
                            Secure payment processing with PayPal
                          </Typography>
                        </Stack>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <VerifiedIcon color="action" sx={{ fontSize: 16 }} />
                          <Typography variant="caption" color="text.secondary">
                            Verified seller and authentic digital card
                          </Typography>
                        </Stack>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <LocalShippingIcon color="action" sx={{ fontSize: 16 }} />
                          <Typography variant="caption" color="text.secondary">
                            Instant delivery to your account
                          </Typography>
                        </Stack>
                      </Stack>
                    </Box>
                  </Stack>
                </Paper>
              </Grid>
            </Grid>
          </Stack>
        </Container>
      </PayPalProvider>
    </>
  );
}