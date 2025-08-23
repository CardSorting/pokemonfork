'use client';

import { useEffect, useState } from 'react';
import { 
  Container, 
  Typography, 
  Grid, 
  Card, 
  CardContent, 
  CardActions, 
  Button, 
  Box, 
  Chip,
  Stack,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Paper,
  Divider,
  IconButton,
  Tooltip,
  Fade,
  Zoom,
  Slide,
  Grow,
  Skeleton,
  Badge,
  Avatar,
  useTheme,
  useMediaQuery
} from '@mui/material';
import { 
  ShoppingCart, 
  Star, 
  CheckCircle, 
  LocalOffer,
  Info,
  Security,
  TrendingUp,
  Bolt,
  Diamond,
  MonetizationOn,
  Favorite,
  FavoriteBorder,
  ArrowForward,
  CreditCard,
  Verified
} from '@mui/icons-material';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import PayPalProvider from '../../src/components/PayPalProvider';
import PayPalCreditButton from '../../src/components/PayPalCreditButton';
import { CREDIT_PACKAGES, CreditPackage, getTotalCredits } from '../../src/utils/credit-packages';
import { BOOSTER_COST_CREDITS } from '../../src/constants';

export default function CreditsPage() {
  const { data: session } = useSession();
  const user = session?.user;
  const router = useRouter();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [userCredits, setUserCredits] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPackage, setSelectedPackage] = useState<CreditPackage | null>(null);
  const [favoritePackage, setFavoritePackage] = useState<string | null>(null);
  const [successDialog, setSuccessDialog] = useState<{ open: boolean; creditsAdded: number; newBalance: number }>({
    open: false,
    creditsAdded: 0,
    newBalance: 0
  });
  const [animateIn, setAnimateIn] = useState(false);

  useEffect(() => {
    async function loadCredits() {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch('/api/credits', {
        credentials: 'include',
      });
        const data = await response.json();
        setUserCredits(data.credits || 0);
      } catch (error) {
        console.error('Failed to load credits:', error);
        setUserCredits(0);
      } finally {
        setLoading(false);
        // Trigger entrance animation
        setTimeout(() => setAnimateIn(true), 100);
      }
    }

    loadCredits();
  }, [user]);

  const handlePurchaseSuccess = (creditsAdded: number, newBalance: number) => {
    setUserCredits(newBalance);
    setSelectedPackage(null);
    setSuccessDialog({ open: true, creditsAdded, newBalance });
  };

  const handlePurchaseError = (error: any) => {
    console.error('Purchase error:', error);
    setSelectedPackage(null);
  };

  const handleFavoriteToggle = (packageId: string) => {
    setFavoritePackage(favoritePackage === packageId ? null : packageId);
  };

  const getPackageIcon = (pkg: CreditPackage) => {
    switch (pkg.id) {
      case 'starter': return <Bolt />;
      case 'value': return <TrendingUp />;
      case 'premium': return <Diamond />;
      case 'mega': return <MonetizationOn />;
      default: return <Star />;
    }
  };

  const getValueRating = (pkg: CreditPackage) => {
    const totalCredits = getTotalCredits(pkg);
    const pricePerCredit = pkg.priceUsd / totalCredits;
    const basePrice = CREDIT_PACKAGES[0].priceUsd / getTotalCredits(CREDIT_PACKAGES[0]);
    const savings = ((basePrice - pricePerCredit) / basePrice) * 100;
    return Math.max(0, Math.round(savings));
  };

  if (!user) {
    return (
      <Container maxWidth="md" sx={{ py: 6 }}>
        <Fade in timeout={800}>
          <Paper 
            elevation={0} 
            sx={{ 
              p: 6, 
              textAlign: 'center', 
              bgcolor: 'background.default',
              borderRadius: 4,
              background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)'
            }}
          >
            <Avatar sx={{ width: 80, height: 80, mx: 'auto', mb: 3, bgcolor: 'primary.main' }}>
              <CreditCard sx={{ fontSize: 40 }} />
            </Avatar>
            <Typography variant="h4" fontWeight={700} gutterBottom>
              Ready to Start Your Journey?
            </Typography>
            <Alert severity="info" sx={{ fontSize: '1.1rem', py: 2, mt: 2 }}>
              Please sign in to purchase credits and unlock the full PlayMore TCG experience!
            </Alert>
          </Paper>
        </Fade>
      </Container>
    );
  }

  if (loading) {
    return (
      <Container maxWidth="md" sx={{ py: 8, textAlign: 'center' }}>
        <Stack spacing={3} alignItems="center">
          <CircularProgress size={80} thickness={4} />
          <Typography variant="h6" sx={{ color: 'text.secondary' }}>
            Loading your credit balance...
          </Typography>
          <Stack spacing={1} sx={{ width: '100%', maxWidth: 400 }}>
            <Skeleton variant="rectangular" height={60} sx={{ borderRadius: 2 }} />
            <Skeleton variant="rectangular" height={40} sx={{ borderRadius: 2 }} />
          </Stack>
        </Stack>
      </Container>
    );
  }

  return (
    <PayPalProvider>
      <Container maxWidth="lg" sx={{ py: 6 }}>
        <Fade in={animateIn} timeout={1000}>
          <Stack spacing={6}>
            {/* Enhanced Header Section */}
            <Box textAlign="center" sx={{ mb: 2 }}>
              <Zoom in={animateIn} timeout={1200}>
                <Typography 
                  variant="h1" 
                  fontWeight={900} 
                  gutterBottom
                  sx={{ 
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    backgroundClip: 'text',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    fontSize: { xs: '2.5rem', sm: '3rem', md: '4rem' },
                    mb: 2
                  }}
                >
                  Purchase Credits
                </Typography>
              </Zoom>
              
              <Slide direction="up" in={animateIn} timeout={1400}>
                <Typography 
                  variant="h5" 
                  color="text.secondary" 
                  sx={{ 
                    fontWeight: 400,
                    maxWidth: '700px',
                    mx: 'auto',
                    mb: 4,
                    lineHeight: 1.6
                  }}
                >
                  Unlock the power of PlayMore TCG with credits to open booster packs and discover amazing cards
                </Typography>
              </Slide>
              
              {/* Enhanced Current Balance Display */}
              <Grow in={animateIn} timeout={1600}>
                <Paper 
                  elevation={8} 
                  sx={{ 
                    display: 'inline-flex', 
                    alignItems: 'center', 
                    px: 4, 
                    py: 3,
                    borderRadius: 4,
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: 'white',
                    position: 'relative',
                    overflow: 'hidden',
                    '&::before': {
                      content: '""',
                      position: 'absolute',
                      top: 0,
                      left: '-100%',
                      width: '100%',
                      height: '100%',
                      background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent)',
                      animation: 'shimmer 2s infinite',
                    }
                  }}
                >
                  <Box sx={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: 2,
                    position: 'relative',
                    zIndex: 1
                  }}>
                    <Avatar sx={{ bgcolor: 'rgba(255,255,255,0.2)', width: 48, height: 48 }}>
                      <MonetizationOn sx={{ fontSize: 24 }} />
                    </Avatar>
                    <Box>
                      <Typography variant="body2" sx={{ opacity: 0.9, mb: 0.5 }}>
                        Current Balance
                      </Typography>
                      <Typography variant="h4" fontWeight={700}>
                        {userCredits?.toLocaleString()} credits
                      </Typography>
                    </Box>
                  </Box>
                </Paper>
              </Grow>
            </Box>

            {/* Enhanced Credit Packages Grid */}
            <Grid container spacing={4} justifyContent="center">
              {CREDIT_PACKAGES.map((pkg, index) => (
                <Grid item xs={12} sm={6} lg={3} key={pkg.id}>
                  <Grow in={animateIn} timeout={1800 + index * 200}>
                    <Card 
                      sx={{ 
                        height: '100%', 
                        display: 'flex', 
                        flexDirection: 'column',
                        position: 'relative',
                        borderRadius: 4,
                        border: pkg.popular ? 3 : 1,
                        borderColor: pkg.popular ? 'primary.main' : 'divider',
                        transform: selectedPackage?.id === pkg.id ? 'scale(1.03)' : 'scale(1)',
                        transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                        boxShadow: pkg.popular 
                          ? '0 12px 40px rgba(102, 126, 234, 0.4)' 
                          : '0 8px 30px rgba(0, 0, 0, 0.12)',
                        '&:hover': {
                          transform: selectedPackage?.id === pkg.id ? 'scale(1.03)' : 'scale(1.02)',
                          boxShadow: pkg.popular 
                            ? '0 16px 50px rgba(102, 126, 234, 0.5)' 
                            : '0 12px 40px rgba(0, 0, 0, 0.2)'
                        },
                        cursor: 'pointer'
                      }}
                      onClick={() => !selectedPackage && setSelectedPackage(pkg)}
                    >
                      {/* Favorite Button */}
                      <IconButton
                        sx={{
                          position: 'absolute',
                          top: 12,
                          right: 12,
                          zIndex: 3,
                          bgcolor: 'rgba(255,255,255,0.9)',
                          '&:hover': {
                            bgcolor: 'rgba(255,255,255,1)',
                            transform: 'scale(1.1)'
                          }
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleFavoriteToggle(pkg.id);
                        }}
                      >
                        {favoritePackage === pkg.id ? (
                          <Favorite color="error" />
                        ) : (
                          <FavoriteBorder />
                        )}
                      </IconButton>

                      {pkg.popular && (
                        <Box
                          sx={{
                            position: 'absolute',
                            top: -16,
                            left: '50%',
                            transform: 'translateX(-50%)',
                            zIndex: 2
                          }}
                        >
                          <Badge
                            badgeContent={<Star sx={{ fontSize: 16 }} />}
                            color="primary"
                            sx={{
                              '& .MuiBadge-badge': {
                                bgcolor: 'primary.main',
                                color: 'white',
                                fontSize: '0.75rem',
                                height: 20,
                                minWidth: 20,
                                top: -8,
                                right: -8
                              }
                            }}
                          >
                            <Chip 
                              label="Most Popular" 
                              color="primary" 
                              size="medium"
                              sx={{ 
                                fontWeight: 700,
                                fontSize: '0.9rem',
                                px: 2,
                                py: 1,
                                bgcolor: 'primary.main',
                                color: 'white'
                              }}
                            />
                          </Badge>
                        </Box>
                      )}
                      
                      <CardContent sx={{ 
                        flexGrow: 1, 
                        textAlign: 'center', 
                        pt: pkg.popular ? 5 : 4,
                        pb: 2
                      }}>
                        {/* Package Icon */}
                        <Avatar 
                          sx={{ 
                            width: 60, 
                            height: 60, 
                            mx: 'auto', 
                            mb: 2,
                            bgcolor: pkg.popular ? 'primary.main' : 'grey.200',
                            color: pkg.popular ? 'white' : 'grey.700'
                          }}
                        >
                          {getPackageIcon(pkg)}
                        </Avatar>

                        <Typography 
                          variant="h5" 
                          fontWeight={800} 
                          gutterBottom
                          sx={{ color: pkg.popular ? 'primary.main' : 'text.primary' }}
                        >
                          {pkg.name}
                        </Typography>
                        
                        {/* Value Rating */}
                        {getValueRating(pkg) > 0 && (
                          <Chip
                            label={`${getValueRating(pkg)}% better value`}
                            color="success"
                            size="small"
                            sx={{ mb: 2, fontWeight: 600 }}
                          />
                        )}
                        
                        <Box sx={{ my: 3 }}>
                          <Typography 
                            variant="h2" 
                            color="primary" 
                            fontWeight={900}
                            sx={{ 
                              fontSize: { xs: '2.5rem', md: '3rem' },
                              mb: 0.5
                            }}
                          >
                            ${pkg.priceUsd.toFixed(2)}
                          </Typography>
                          <Typography 
                            variant="body2" 
                            color="text.secondary"
                            sx={{ fontWeight: 500 }}
                          >
                            One-time payment
                          </Typography>
                        </Box>

                        <Divider sx={{ my: 3 }} />
                        
                        <Stack spacing={2} sx={{ mb: 3 }}>
                          <Typography variant="h6" fontWeight={700}>
                            {pkg.credits.toLocaleString()} credits
                          </Typography>
                          
                          {pkg.bonus && (
                            <Box sx={{ 
                              display: 'flex', 
                              alignItems: 'center', 
                              justifyContent: 'center',
                              gap: 1,
                              p: 1.5,
                              borderRadius: 2,
                              bgcolor: 'success.light',
                              color: 'success.contrastText'
                            }}>
                              <LocalOffer sx={{ fontSize: 24 }} />
                              <Typography 
                                variant="body1" 
                                fontWeight={700}
                              >
                                + {pkg.bonus.toLocaleString()} bonus credits!
                              </Typography>
                            </Box>
                          )}
                          
                          <Typography 
                            variant="h5" 
                            color="primary" 
                            fontWeight={800}
                            sx={{ mt: 1 }}
                          >
                            Total: {getTotalCredits(pkg).toLocaleString()} credits
                          </Typography>
                          
                          <Typography 
                            variant="body2" 
                            color="text.secondary"
                            sx={{ fontWeight: 500 }}
                          >
                            ≈ {Math.floor(getTotalCredits(pkg) / BOOSTER_COST_CREDITS)} booster packs
                          </Typography>
                        </Stack>
                      </CardContent>
                      
                      <CardActions sx={{ p: 3, pt: 0 }}>
                        {selectedPackage?.id === pkg.id ? (
                          <Box sx={{ width: '100%' }}>
                            <PayPalCreditButton 
                              creditPackage={pkg}
                              onSuccess={handlePurchaseSuccess}
                              onError={handlePurchaseError}
                            />
                            <Stack direction="row" spacing={1.5} sx={{ mt: 2 }}>
                              <Button 
                                variant="text" 
                                size="medium" 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedPackage(null);
                                }}
                                sx={{ flex: 1, fontWeight: 600 }}
                              >
                                Cancel
                              </Button>
                              <Button 
                                variant="outlined" 
                                size="medium"
                                component={Link}
                                href={`/credits/${pkg.id}`}
                                sx={{ flex: 1, fontWeight: 600 }}
                                endIcon={<ArrowForward />}
                              >
                                Details
                              </Button>
                            </Stack>
                          </Box>
                        ) : (
                          <Stack spacing={2} sx={{ width: '100%' }}>
                            <Button 
                              variant={pkg.popular ? "contained" : "outlined"} 
                              size="large"
                              fullWidth
                              startIcon={<ShoppingCart />}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedPackage(pkg);
                              }}
                              sx={{ 
                                fontWeight: 700,
                                py: 1.5,
                                fontSize: '1.1rem',
                                borderRadius: 2,
                                background: pkg.popular 
                                  ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                                  : undefined
                              }}
                            >
                              Buy Now
                            </Button>
                            <Button 
                              variant="text" 
                              size="medium"
                              component={Link}
                              href={`/credits/${pkg.id}`}
                              fullWidth
                              sx={{ fontWeight: 600 }}
                              endIcon={<ArrowForward />}
                            >
                              View Details
                            </Button>
                          </Stack>
                        )}
                      </CardActions>
                    </Card>
                  </Grow>
                </Grid>
              ))}
            </Grid>

            {/* Enhanced Footer Information */}
            <Box textAlign="center" sx={{ mt: 6 }}>
              <Slide direction="up" in={animateIn} timeout={2000}>
                <Paper 
                  elevation={0} 
                  sx={{ 
                    p: 5, 
                    bgcolor: 'background.default',
                    borderRadius: 4,
                    border: '1px solid',
                    borderColor: 'divider',
                    background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)'
                  }}
                >
                  <Stack spacing={3} alignItems="center">
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Avatar sx={{ bgcolor: 'primary.main', width: 48, height: 48 }}>
                        <Security />
                      </Avatar>
                      <Typography variant="h5" fontWeight={700}>
                        Secure & Reliable
                      </Typography>
                    </Box>
                    <Typography variant="body1" color="text.secondary" sx={{ maxWidth: '600px', lineHeight: 1.7 }}>
                      All payments are securely processed by PayPal with industry-standard encryption. 
                      Credits are used to open booster packs and will be available for future features.
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'success.main' }}>
                      <Verified />
                      <Typography variant="body2" fontWeight={600}>
                        SSL Encrypted • PCI Compliant • 24/7 Support
                      </Typography>
                    </Box>
                  </Stack>
                </Paper>
              </Slide>
            </Box>
          </Stack>
        </Fade>

        {/* Enhanced Success Dialog */}
        <Dialog 
          open={successDialog.open} 
          onClose={() => setSuccessDialog({ open: false, creditsAdded: 0, newBalance: 0 })}
          maxWidth="sm"
          fullWidth
          TransitionComponent={Zoom}
        >
          <DialogTitle sx={{ textAlign: 'center', pb: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 2 }}>
              <Avatar sx={{ width: 80, height: 80, bgcolor: 'success.main', mr: 2 }}>
                <CheckCircle sx={{ fontSize: 48 }} />
              </Avatar>
            </Box>
            <Typography variant="h4" fontWeight={700}>
              Purchase Successful!
            </Typography>
          </DialogTitle>
          <DialogContent sx={{ textAlign: 'center' }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              You've successfully purchased {successDialog.creditsAdded.toLocaleString()} credits!
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Your new balance is {successDialog.newBalance.toLocaleString()} credits.
            </Typography>
          </DialogContent>
          <DialogActions sx={{ p: 3, pt: 1 }}>
            <Button 
              onClick={() => setSuccessDialog({ open: false, creditsAdded: 0, newBalance: 0 })}
              variant="outlined"
              size="large"
            >
              Continue Shopping
            </Button>
            <Button 
              variant="contained" 
              onClick={() => router.push('/booster')}
              size="large"
              startIcon={<ShoppingCart />}
              sx={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
              }}
            >
              Open Booster Packs
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </PayPalProvider>
  );
}
