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
  DialogActions
} from '@mui/material';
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
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Alert severity="info">
          Please sign in to purchase credits.
        </Alert>
      </Container>
    );
  }

  if (loading) {
    return (
      <Container maxWidth="md" sx={{ py: 4, textAlign: 'center' }}>
        <CircularProgress />
      </Container>
    );
  }

  return (
    <PayPalProvider>
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Box textAlign="center">
            <Typography variant="h3" fontWeight={800} gutterBottom>
              Purchase Credits
            </Typography>
            <Typography variant="h6" color="text.secondary">
              Buy credits to open booster packs and enjoy PlayMore TCG
            </Typography>
            <Box sx={{ mt: 2 }}>
              <Chip 
                label={`Current Balance: ${userCredits} credits`} 
                color="primary" 
                size="medium"
              />
            </Box>
          </Box>

          <Grid container spacing={3} justifyContent="center">
            {CREDIT_PACKAGES.map((pkg) => (
              <Grid item xs={12} sm={6} md={3} key={pkg.id}>
                <Card 
                  sx={{ 
                    height: '100%', 
                    display: 'flex', 
                    flexDirection: 'column',
                    position: 'relative',
                    border: pkg.popular ? 2 : 1,
                    borderColor: pkg.popular ? 'primary.main' : 'divider',
                    transform: selectedPackage?.id === pkg.id ? 'scale(1.02)' : 'scale(1)',
                    transition: 'transform 0.2s ease'
                  }}
                >
                  {pkg.popular && (
                    <Chip 
                      label="Most Popular" 
                      color="primary" 
                      size="small"
                      sx={{ 
                        position: 'absolute', 
                        top: -8, 
                        left: '50%', 
                        transform: 'translateX(-50%)',
                        zIndex: 1
                      }}
                    />
                  )}
                  <CardContent sx={{ flexGrow: 1, textAlign: 'center', pt: pkg.popular ? 3 : 2 }}>
                    <Typography variant="h5" fontWeight={700} gutterBottom>
                      {pkg.name}
                    </Typography>
                    <Typography variant="h4" color="primary" fontWeight={800}>
                      ${pkg.priceUsd.toFixed(2)}
                    </Typography>
                    <Typography variant="body1" sx={{ mt: 1 }}>
                      {pkg.credits} credits
                    </Typography>
                    {pkg.bonus && (
                      <Typography variant="body2" color="success.main" fontWeight={600}>
                        + {pkg.bonus} bonus credits!
                      </Typography>
                    )}
                    <Typography variant="h6" color="text.secondary" sx={{ mt: 1 }}>
                      Total: {getTotalCredits(pkg)} credits
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {Math.floor(getTotalCredits(pkg) / BOOSTER_COST_CREDITS)} booster packs
                    </Typography>
                  </CardContent>
                  <CardActions sx={{ p: 2, justifyContent: 'center' }}>
                    {selectedPackage?.id === pkg.id ? (
                      <Box sx={{ width: '100%' }}>
                        <PayPalCreditButton 
                          creditPackage={pkg}
                          onSuccess={handlePurchaseSuccess}
                          onError={handlePurchaseError}
                        />
                        <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                          <Button 
                            variant="text" 
                            size="small" 
                            onClick={() => setSelectedPackage(null)}
                            sx={{ flex: 1 }}
                          >
                            Cancel
                          </Button>
                          <Button 
                            variant="outlined" 
                            size="small"
                            component={Link}
                            href={`/credits/${pkg.id}`}
                            sx={{ flex: 1 }}
                          >
                            Details
                          </Button>
                        </Stack>
                      </Box>
                    ) : (
                      <Stack spacing={1}>
                        <Button 
                          variant={pkg.popular ? "contained" : "outlined"} 
                          size="large"
                          fullWidth
                          onClick={() => setSelectedPackage(pkg)}
                        >
                          Buy Now
                        </Button>
                        <Button 
                          variant="text" 
                          size="small"
                          component={Link}
                          href={`/credits/${pkg.id}`}
                          fullWidth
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

          <Box textAlign="center" sx={{ mt: 4 }}>
            <Typography variant="body2" color="text.secondary">
              Credits are used to open booster packs (38 credits = 38¢ each) and will be used for future features.
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Payments are securely processed by PayPal.
            </Typography>
          </Box>
        </Stack>

        {/* Success Dialog */}
        <Dialog open={successDialog.open} onClose={() => setSuccessDialog({ open: false, creditsAdded: 0, newBalance: 0 })}>
          <DialogTitle>Purchase Successful!</DialogTitle>
          <DialogContent>
            <Typography>
              You've successfully purchased {successDialog.creditsAdded} credits!
            </Typography>
            <Typography sx={{ mt: 1 }}>
              Your new balance is {successDialog.newBalance} credits.
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setSuccessDialog({ open: false, creditsAdded: 0, newBalance: 0 })}>
              Close
            </Button>
            <Button variant="contained" onClick={() => router.push('/booster')}>
              Open Booster Packs
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </PayPalProvider>
  );
}
