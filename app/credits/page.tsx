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
  Tooltip
} from '@mui/material';
import { 
  ShoppingCart, 
  Star, 
  CheckCircle, 
  LocalOffer,
  Info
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
  const [userCredits, setUserCredits] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPackage, setSelectedPackage] = useState<CreditPackage | null>(null);
  const [successDialog, setSuccessDialog] = useState<{ open: boolean; creditsAdded: number; newBalance: number }>({
    open: false,
    creditsAdded: 0,
    newBalance: 0
  });

  useEffect(() => {
    async function loadCredits() {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch('/api/credits');
        const data = await response.json();
        setUserCredits(data.credits || 0);
      } catch (error) {
        console.error('Failed to load credits:', error);
        setUserCredits(0);
      } finally {
        setLoading(false);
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

  if (!user) {
    return (
      <Container maxWidth="md" sx={{ py: 6 }}>
        <Paper elevation={0} sx={{ p: 4, textAlign: 'center', bgcolor: 'background.default' }}>
          <Alert severity="info" sx={{ fontSize: '1.1rem', py: 2 }}>
            Please sign in to purchase credits and start your TCG journey!
          </Alert>
        </Paper>
      </Container>
    );
  }

  if (loading) {
    return (
      <Container maxWidth="md" sx={{ py: 8, textAlign: 'center' }}>
        <CircularProgress size={60} thickness={4} />
        <Typography variant="h6" sx={{ mt: 2, color: 'text.secondary' }}>
          Loading your credit balance...
        </Typography>
      </Container>
    );
  }

  return (
    <PayPalProvider>
      <Container maxWidth="lg" sx={{ py: 6 }}>
        <Stack spacing={4}>
          {/* Header Section */}
          <Box textAlign="center" sx={{ mb: 2 }}>
            <Typography 
              variant="h2" 
              fontWeight={900} 
              gutterBottom
              sx={{ 
                background: 'linear-gradient(45deg, #1976d2, #42a5f5)',
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                fontSize: { xs: '2.5rem', md: '3.5rem' }
              }}
            >
              Purchase Credits
            </Typography>
            <Typography 
              variant="h5" 
              color="text.secondary" 
              sx={{ 
                fontWeight: 400,
                maxWidth: '600px',
                mx: 'auto',
                mb: 3
              }}
            >
              Unlock the power of PlayMore TCG with credits to open booster packs and discover amazing cards
            </Typography>
            
            {/* Current Balance Display */}
            <Paper 
              elevation={2} 
              sx={{ 
                display: 'inline-flex', 
                alignItems: 'center', 
                px: 3, 
                py: 2,
                borderRadius: 3,
                background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
                color: 'white'
              }}
            >
              <CheckCircle sx={{ mr: 1.5, fontSize: 28 }} />
              <Typography variant="h6" fontWeight={600}>
                Current Balance: {userCredits?.toLocaleString()} credits
              </Typography>
            </Paper>
          </Box>

          {/* Credit Packages Grid */}
          <Grid container spacing={4} justifyContent="center">
            {CREDIT_PACKAGES.map((pkg) => (
              <Grid item xs={12} sm={6} lg={3} key={pkg.id}>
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
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    boxShadow: pkg.popular 
                      ? '0 8px 32px rgba(25, 118, 210, 0.3)' 
                      : '0 4px 20px rgba(0, 0, 0, 0.1)',
                    '&:hover': {
                      transform: selectedPackage?.id === pkg.id ? 'scale(1.03)' : 'scale(1.02)',
                      boxShadow: pkg.popular 
                        ? '0 12px 40px rgba(25, 118, 210, 0.4)' 
                        : '0 8px 30px rgba(0, 0, 0, 0.15)'
                    }
                  }}
                >
                  {pkg.popular && (
                    <Box
                      sx={{
                        position: 'absolute',
                        top: -12,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        zIndex: 2
                      }}
                    >
                      <Chip 
                        icon={<Star />}
                        label="Most Popular" 
                        color="primary" 
                        size="medium"
                        sx={{ 
                          fontWeight: 700,
                          fontSize: '0.9rem',
                          px: 2,
                          py: 1
                        }}
                      />
                    </Box>
                  )}
                  
                  <CardContent sx={{ 
                    flexGrow: 1, 
                    textAlign: 'center', 
                    pt: pkg.popular ? 4 : 3,
                    pb: 2
                  }}>
                    <Typography 
                      variant="h5" 
                      fontWeight={800} 
                      gutterBottom
                      sx={{ color: pkg.popular ? 'primary.main' : 'text.primary' }}
                    >
                      {pkg.name}
                    </Typography>
                    
                    <Box sx={{ my: 2 }}>
                      <Typography 
                        variant="h3" 
                        color="primary" 
                        fontWeight={900}
                        sx={{ 
                          fontSize: { xs: '2rem', md: '2.5rem' },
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

                    <Divider sx={{ my: 2 }} />
                    
                    <Stack spacing={1.5} sx={{ mb: 2 }}>
                      <Typography variant="h6" fontWeight={700}>
                        {pkg.credits.toLocaleString()} credits
                      </Typography>
                      
                      {pkg.bonus && (
                        <Box sx={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'center',
                          gap: 1
                        }}>
                          <LocalOffer sx={{ color: 'success.main', fontSize: 20 }} />
                          <Typography 
                            variant="body1" 
                            color="success.main" 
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
                            onClick={() => setSelectedPackage(null)}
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
                          onClick={() => setSelectedPackage(pkg)}
                          sx={{ 
                            fontWeight: 700,
                            py: 1.5,
                            fontSize: '1.1rem',
                            borderRadius: 2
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
                        >
                          View Details
                        </Button>
                      </Stack>
                    )}
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>

          {/* Footer Information */}
          <Box textAlign="center" sx={{ mt: 6 }}>
            <Paper 
              elevation={0} 
              sx={{ 
                p: 4, 
                bgcolor: 'background.default',
                borderRadius: 3,
                border: '1px solid',
                borderColor: 'divider'
              }}
            >
              <Stack spacing={2} alignItems="center">
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Info color="primary" />
                  <Typography variant="h6" fontWeight={600}>
                    Secure & Reliable
                  </Typography>
                </Box>
                <Typography variant="body1" color="text.secondary" sx={{ maxWidth: '500px' }}>
                  All payments are securely processed by PayPal. Credits are used to open booster packs and will be available for future features.
                </Typography>
              </Stack>
            </Paper>
          </Box>
        </Stack>

        {/* Success Dialog */}
        <Dialog 
          open={successDialog.open} 
          onClose={() => setSuccessDialog({ open: false, creditsAdded: 0, newBalance: 0 })}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle sx={{ textAlign: 'center', pb: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 2 }}>
              <CheckCircle color="success" sx={{ fontSize: 48, mr: 2 }} />
            </Box>
            <Typography variant="h5" fontWeight={700}>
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
            >
              Open Booster Packs
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </PayPalProvider>
  );
}
