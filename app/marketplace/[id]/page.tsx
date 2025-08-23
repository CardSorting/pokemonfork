'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Container, Stack, Typography, Button, Card, CardContent, Chip, Grid, Box, Avatar, Tooltip, Dialog, DialogTitle, DialogContent, DialogActions, Breadcrumbs, Link as MUILink, Divider, CardActionArea, Skeleton, useMediaQuery, IconButton } from '@mui/material';
import Link from 'next/link';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import BoltIcon from '@mui/icons-material/Bolt';
import LockIcon from '@mui/icons-material/Lock';
import ShareIcon from '@mui/icons-material/Share';
import CloseIcon from '@mui/icons-material/Close';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import Routes from '@routes';
import { useSession } from 'next-auth/react';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import PayPalProvider from '../../../src/components/PayPalProvider';
import PayPalButton from '../../../src/components/PayPalButton';
import { 
  CardDisplayWrapper, 
  LazyCardRenderer, 
  useCardLoadingState, 
  normalizeCardData 
} from '@components/CardDisplayWrapper';

export default function ListingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { data: session } = useSession();
  const authUser = session?.user;
  const id = params?.id as string;
  const [listing, setListing] = useState<any | null>(null);
  const [buyDialog, setBuyDialog] = useState<{ open: boolean; busy: boolean }>({ open: false, busy: false });
  const [card, setCard] = useState<any | null>(null);
  const [selectedImageUrl, setSelectedImageUrl] = useState<string | null>(null);
  const isMdUp = useMediaQuery('(min-width:900px)');
  const [imageDialogOpen, setImageDialogOpen] = useState(false);
  const [sellerProfile, setSellerProfile] = useState<{ userId: string; username?: string; avatarUrl?: string } | null>(null);
  const [likesCount, setLikesCount] = useState<number>(0);
  const [isLiked, setIsLiked] = useState<boolean>(false);
  const [likesBusy, setLikesBusy] = useState<boolean>(false);
  
  // Use the card loading hook for related listings
  const { handleCardLoad, isCardLoaded } = useCardLoadingState();

  useEffect(() => {
    let active = true;
    async function load() {
      const res = await fetch(`/api/marketplace/${id}`);
      const data = await res.json();
      if (active) {
        // Normalize the listing data for consistent field naming
        const normalizedListing = data?.data ? normalizeCardData(data.data) : null;
        setListing(normalizedListing);
      }
    }
    if (id) load();
    return () => { active = false; };
  }, [id]);

  // Fetch the card details for richer product info
  useEffect(() => {
    let active = true;
    async function loadCard() {
      if (!listing?.cardId) return;
      try {
        const res = await fetch(`/api/cards/${listing.cardId}`);
        const data = await res.json();
        if (active) setCard(data?.data || null);
      } catch {}
    }
    loadCard();
    return () => { active = false; };
  }, [listing?.cardId]);

  // Fetch seller profile to mirror /u/[username] strategy
  useEffect(() => {
    let active = true;
    async function loadSeller() {
      const handle = listing?.sellerUsername || listing?.sellerUserId;
      if (!handle) return;
      try {
        const res = await fetch(`/api/users/profile/${encodeURIComponent(handle)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;
        setSellerProfile({ userId: data?.data?.userId, username: data?.data?.username, avatarUrl: data?.data?.avatarUrl || undefined });
      } catch {}
    }
    loadSeller();
    return () => { active = false; };
  }, [listing?.sellerUsername, listing?.sellerUserId]);
  // Load likes for the underlying card
  useEffect(() => {
    let active = true;
    async function loadLikes() {
      const cardId = listing?.cardId;
      if (!cardId) return;
      try {
        const res = await fetch(`/api/cards/${cardId}/likes`);
        const data = await res.json();
        if (!active) return;
        setLikesCount(Number(data?.data?.count || 0));
        setIsLiked(Boolean(data?.data?.isLiked));
      } catch {}
    }
    loadLikes();
    return () => { active = false; };
  }, [listing?.cardId]);

  const toggleLike = async () => {
    if (!listing?.cardId) return;
    if (!authUser) {
      router.push(Routes.Login);
      return;
    }
    if (likesBusy) return;
    setLikesBusy(true);
    try {
      const res = await fetch(`/api/cards/${listing.cardId}/likes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: isLiked ? 'unlike' : 'like' }),
      });
      const data = await res.json();
      if (res.ok) {
        setLikesCount(Number(data?.data?.count || 0));
        setIsLiked(Boolean(data?.data?.isLiked));
      }
    } finally {
      setLikesBusy(false);
    }
  };

  const sellerUsername = sellerProfile?.username || listing?.sellerUsername || null;
  const sellerUserId = sellerProfile?.userId || listing?.sellerUserId || null;
  const sellerDisplay = sellerUsername ? `@${sellerUsername}` : (sellerUserId ? `User ${String(sellerUserId).slice(0, 8)}` : '');
  const sellerAvatarLetter = (sellerUsername?.[0] || sellerUserId?.[0] || '?').toUpperCase();
  const sellerLinkHandle = sellerUsername || sellerUserId || '';

  // Add structured data for SEO
  useEffect(() => {
    if (!listing) return;

    const structuredData = {
      '@context': 'https://schema.org/',
      '@type': 'Product',
      name: listing.name,
      sku: String(listing.id),
      category: 'Collectible Card',
      image: listing.imageData?.dataUrl || (Array.isArray(listing.imageData?.generated) && listing.imageData.generated[0]) || listing.primaryImage || undefined,
      brand: { '@type': 'Brand', name: 'PlayMore TCG' },
      description: `Custom ${listing.type} trading card on PlayMore TCG`,
    };

    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(structuredData);
    script.id = 'listing-structured-data';

    document.head.appendChild(script);

    return () => {
      const existingScript = document.getElementById('listing-structured-data');
      if (existingScript) {
        document.head.removeChild(existingScript);
      }
    };
  }, [listing]);


  return (
    <PayPalProvider>
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack spacing={1} sx={{ mb: 2 }}>
        <Breadcrumbs aria-label="breadcrumb">
          <MUILink component={Link} href="/">Home</MUILink>
          <MUILink component={Link} href="/marketplace">Marketplace</MUILink>
          <Typography color="text.primary">{listing?.name || 'Listing'}</Typography>
        </Breadcrumbs>
        <Typography variant="h4" fontWeight={800}>Product Details</Typography>
      </Stack>

      {listing ? (
        <Grid container spacing={4}>
          <Grid item xs={12} md={6}>
            <Card>
              <Box 
                sx={{ 
                  p: 2, 
                  backgroundColor: '#f8f9fa', 
                  display: 'flex', 
                  justifyContent: 'center',
                  cursor: 'zoom-in'
                }}
                onClick={() => setImageDialogOpen(true)}
              >
                {listing ? (
                  <CardDisplayWrapper 
                    card={listing} 
                    width="constrained"
                    fallbackContent={
                      <Skeleton variant="rectangular" width="100%" height={420} sx={{ borderRadius: 1 }} />
                    }
                  />
                ) : (
                  <Skeleton variant="rectangular" width="100%" height={420} sx={{ borderRadius: 1 }} />
                )}
              </Box>
              {(Array.isArray(listing?.imageData?.thumbs) && listing!.imageData!.thumbs!.length > 0) && (
                <Box sx={{ display: 'flex', gap: 1, p: 1.5, justifyContent: 'center', flexWrap: 'wrap' }}>
                  {listing!.imageData!.thumbs!.slice(0, 6).map((t: string, idx: number) => (
                    <Box
                      key={idx}
                      component="img"
                      src={t}
                      alt={`thumb-${idx}`}
                      sx={{
                        width: 56,
                        height: 78,
                        objectFit: 'cover',
                        borderRadius: 1,
                        border: (theme) => `2px solid ${selectedImageUrl === t ? theme.palette.primary.main : 'transparent'}`,
                        cursor: 'pointer',
                      }}
                      onClick={() => setSelectedImageUrl(t)}
                    />
                  ))}
                </Box>
              )}
            </Card>
          </Grid>
          <Grid item xs={12} md={6}>
            <Stack spacing={2} sx={{ position: isMdUp ? 'sticky' : 'static', top: 84 }}>
              <Typography variant="h5" fontWeight={700}>{listing.name}</Typography>
              <Stack direction="row" spacing={1} alignItems="center">
                <Chip size="small" label={listing.type} />
                <Chip size="small" color="success" label={`$${parseFloat(listing.priceUsd || listing.priceCredits / 100 || '0').toFixed(2)}`} />
                <Tooltip title="Share">
                  <IconButton size="small" onClick={() => navigator?.clipboard?.writeText(window.location.href)} aria-label="Copy product link">
                    <ShareIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title={isLiked ? 'Unlike' : 'Like'}>
                  <IconButton size="small" color={isLiked ? 'error' : 'default'} onClick={toggleLike} disabled={likesBusy} aria-label="Toggle like">
                    {isLiked ? <FavoriteIcon fontSize="small" /> : <FavoriteBorderIcon fontSize="small" />}
                  </IconButton>
                </Tooltip>
                <Typography variant="caption" color="text.secondary">{likesCount}</Typography>
              </Stack>
              {(sellerUsername || sellerUserId) && (
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5 }}>
                  <Avatar src={sellerProfile?.avatarUrl || undefined} sx={{ width: 32, height: 32, fontSize: 14 }}>
                    {sellerAvatarLetter}
                  </Avatar>
                  <Typography variant="body2" fontWeight={700}>{sellerDisplay}</Typography>
                </Stack>
              )}
              {(sellerUsername || sellerUserId) && (
                <MUILink
                  component={Link}
                  href={`/u/${encodeURIComponent(sellerLinkHandle)}`}
                  underline="hover"
                  sx={{ fontSize: 13, alignSelf: 'flex-start' }}
                >
                  View {sellerDisplay || 'seller'} profile
                </MUILink>
              )}
              <Divider />
              <Stack spacing={1}>
                <Typography variant="subtitle2" color="text.secondary">About this card</Typography>
                <Typography variant="body2" color="text.secondary">
                  This is a listing for a custom trading card from PlayMore TCG. Review the card details and proceed to purchase if you like it.
                </Typography>
              </Stack>
              <Stack spacing={1}>
                <Typography variant="h4" sx={{ fontWeight: 800 }}>${parseFloat(listing.priceUsd || listing.priceCredits / 100 || '0').toFixed(2)}</Typography>
                <Chip size="small" color="error" label="Only 1 left in stock" sx={{ width: 'fit-content' }} />
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                  <Button size="large" variant="contained" onClick={() => setBuyDialog({ open: true, busy: false })} startIcon={<BoltIcon />}>Buy Now</Button>
                </Stack>
                <Chip icon={<LockIcon />} label="Secure checkout" variant="outlined" sx={{ alignSelf: 'flex-start' }} />
                <Stack spacing={1} sx={{ mt: 1 }}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <LocalShippingIcon color="action" fontSize="small" />
                    <Typography variant="caption">Instant delivery to your collection</Typography>
                  </Stack>
                </Stack>
              </Stack>
              <Box>
                <Typography variant="caption" color="text.secondary">Listing ID: {listing.id}</Typography>
              </Box>

              {/* Card details inline */}
              {listing && (
                <Stack spacing={1} sx={{ mt: 2 }}>
                  <Typography variant="subtitle1" fontWeight={700}>Card Details</Typography>
                  <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                    {listing.supertype && <Chip size="small" label={listing.supertype} />}
                    {listing.subtype && <Chip size="small" variant="outlined" label={listing.subtype} />}
                    {listing.rarity && <Chip size="small" color="warning" label={listing.rarity} />}
                    {typeof listing.hitpoints === 'number' && <Chip size="small" color="info" label={`${listing.hitpoints} HP`} />}
                  </Stack>
                  <Typography variant="body2" color="text.secondary">
                    {listing.illustrator ? `Illustrated by ${listing.illustrator}` : ''}
                  </Typography>
                  {(listing.cardEditorState?.cardNumber && listing.cardEditorState?.totalInSet) && (
                    <Typography variant="body2" color="text.secondary">#{listing.cardEditorState.cardNumber} of {listing.cardEditorState.totalInSet}</Typography>
                  )}
                </Stack>
              )}
            </Stack>
          </Grid>
        </Grid>
      ) : (
        <Grid container spacing={4}>
          <Grid item xs={12} md={6}>
            <Card>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: '#f8f9fa' }}>
                <Skeleton variant="rectangular" width="100%" height={420} sx={{ borderRadius: 1 }} />
              </div>
            </Card>
          </Grid>
          <Grid item xs={12} md={6}>
            <Stack spacing={2}>
              <Skeleton width={240} height={36} />
              <Skeleton width={160} height={28} />
              <Skeleton width="80%" height={18} />
              <Skeleton width="60%" height={18} />
              <Skeleton width={200} height={48} />
            </Stack>
          </Grid>
        </Grid>
      )}

      {/* Mobile sticky buy bar */}
      {!isMdUp && listing && (
        <Box
          sx={{
            position: 'fixed',
            left: 0,
            right: 0,
            bottom: 0,
            bgcolor: 'background.paper',
            borderTop: (theme) => `1px solid ${theme.palette.divider}`,
            p: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            zIndex: 1200,
          }}
        >
          <Typography variant="subtitle1" fontWeight={800}>${parseFloat(listing.priceUsd || listing.priceCredits / 100 || '0').toFixed(2)}</Typography>
          <Button variant="contained" size="large" onClick={() => setBuyDialog({ open: true, busy: false })} startIcon={<BoltIcon />}>Buy Now</Button>
        </Box>
      )}



      <Dialog open={buyDialog.open} onClose={() => !buyDialog.busy && setBuyDialog({ open: false, busy: false })} maxWidth="sm" fullWidth>
        <DialogTitle>Complete Purchase</DialogTitle>
        <DialogContent>
          <Stack spacing={2}>
            <Typography variant="body1">
              Buy <strong>{listing?.name}</strong> for <strong>${listing ? parseFloat(listing.priceUsd || listing.priceCredits / 100 || '0').toFixed(2) : '0.00'}</strong>
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Pay securely with PayPal. You'll receive the card in your collection immediately after payment.
            </Typography>
            {listing && (
              <PayPalButton
                amount={parseFloat(listing.priceUsd || listing.priceCredits / 100 || '0').toFixed(2)}
                listingId={listing.id}
                onSuccess={() => {
                  setBuyDialog({ open: false, busy: false });
                  router.push('/marketplace?purchase=success');
                }}
                onError={(error) => {
                  console.error('Purchase error:', error);
                  setBuyDialog({ open: false, busy: false });
                }}
              />
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBuyDialog({ open: false, busy: false })} disabled={buyDialog.busy}>Cancel</Button>
        </DialogActions>
      </Dialog>

      {/* Image zoom dialog */}
      <Dialog open={imageDialogOpen} onClose={() => setImageDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="subtitle1">{listing?.name}</Typography>
          <IconButton onClick={() => setImageDialogOpen(false)} aria-label="Close image preview">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {(() => {
            const primaryImage = selectedImageUrl || listing?.imageData?.dataUrl || (Array.isArray(listing?.imageData?.generated) && listing.imageData.generated[0]) || listing?.primaryImage;
            if (primaryImage) {
              return (
                <img
                  src={primaryImage as string}
                  alt={listing?.name || 'Card'}
                  style={{ width: '100%', height: 'auto', borderRadius: 8 }}
                />
              );
            }
            return <Skeleton variant="rectangular" width="100%" height={420} sx={{ borderRadius: 1 }} />;
          })()}
        </DialogContent>
      </Dialog>
    </Container>
    </PayPalProvider>
  );
}


