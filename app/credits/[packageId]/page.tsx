'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { 
  Container, 
  Typography, 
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
  Breadcrumbs,
  Link as MUILink,
  Grid,
  Paper
} from '@mui/material';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import PayPalProvider from '../../../src/components/PayPalProvider';
import PayPalCreditButton from '../../../src/components/PayPalCreditButton';
import { getCreditPackageById, getTotalCredits } from '../../../src/utils/credit-packages';
import { formatUsd } from '../../../src/utils/currency';
import { BOOSTER_COST_CREDITS } from '../../../src/constants';

export default function CreditPackagePage() {
  const params = useParams();
  const router = useRouter();
  const { data: session } = useSession();
  const user = session?.user;
  const packageId = params?.packageId as string;
  
  const [userCredits, setUserCredits] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [successDialog, setSuccessDialog] = useState<{ open: boolean; creditsAdded: number; newBalance: number }>({
    open: false,
    creditsAdded: 0,
    newBalance: 0
  });

  const creditPackage = getCreditPackageById(packageId);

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
    setSuccessDialog({ open: true, creditsAdded, newBalance });
  };

  const handlePurchaseError = (error: any) => {
    console.error('Purchase error:', error);
  };

  if (!creditPackage) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Alert severity="error">
          Credit package not found. <Link href="/credits">View all packages</Link>
        </Alert>
      </Container>
    );
  }

  if (!user) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Breadcrumbs aria-label="breadcrumb">
            <MUILink component={Link} href="/">Home</MUILink>
            <MUILink component={Link} href="/credits">Credits</MUILink>
            <Typography color="text.primary">{creditPackage.name}</Typography>
          </Breadcrumbs>
          
          <Alert severity="info">
            Please sign in to purchase credits.
          </Alert>
          
          <Card>
            <CardContent>
              <Typography variant="h4" fontWeight={700} gutterBottom>
                {creditPackage.name}
              </Typography>
              <Typography variant="h3" color="primary" fontWeight={800}>
                {formatUsd(creditPackage.priceUsd)}
              </Typography>
              <Typography variant="body1" sx={{ mt: 1 }}>
                {creditPackage.credits} credits
              </Typography>
              {creditPackage.bonus && (
                <Typography variant="body2" color="success.main" fontWeight={600}>
                  + {creditPackage.bonus} bonus credits!
                </Typography>
              )}
              <Typography variant="h6" color="text.secondary" sx={{ mt: 1 }}>
                Total: {getTotalCredits(creditPackage)} credits
              </Typography>
            </CardContent>
          </Card>
        </Stack>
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
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Breadcrumbs aria-label="breadcrumb">
            <MUILink component={Link} href="/">Home</MUILink>
            <MUILink component={Link} href="/credits">Credits</MUILink>
            <Typography color="text.primary">{creditPackage.name}</Typography>
          </Breadcrumbs>

          <Box textAlign="center">
            <Typography variant="h3" fontWeight={800} gutterBottom>
              {creditPackage.name}
            </Typography>
            {creditPackage.popular && (
              <Chip 
                label="Most Popular" 
                color="primary" 
                size="medium"
                sx={{ mb: 2 }}
              />
            )}
            <Typography variant="h6" color="text.secondary">
              Get credits to open booster packs and enjoy PlayMore TCG
            </Typography>
            <Box sx={{ mt: 2 }}>
              <Chip 
                label={`Current Balance: ${userCredits} credits`} 
                color="primary" 
                size="medium"
              />
            </Box>
          </Box>

          <Grid container spacing={4} justifyContent="center">
            {/* Package Details */}
            <Grid item xs={12} md={6}>
              <Card sx={{ height: '100%' }}>
                <CardContent>
                  <Typography variant="h4" color="primary" fontWeight={800} gutterBottom>
                    {formatUsd(creditPackage.priceUsd)}
                  </Typography>
                  
                  <Stack spacing={2}>
                    <Box>
                      <Typography variant="h6" fontWeight={600}>
                        {creditPackage.credits} credits
                      </Typography>
                      {creditPackage.bonus && (
                        <Typography variant="body1" color="success.main" fontWeight={600}>
                          + {creditPackage.bonus} bonus credits!
                        </Typography>
                      )}
                      <Typography variant="h5" color="text.secondary" sx={{ mt: 1 }}>
                        Total: {getTotalCredits(creditPackage)} credits
                      </Typography>
                    </Box>

                    <Paper variant="outlined" sx={{ p: 2, bgcolor: 'background.default' }}>
                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        What you can do:
                      </Typography>
                      <Typography variant="body1">
                        📦 Open {Math.floor(getTotalCredits(creditPackage) / BOOSTER_COST_CREDITS)} booster packs
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        ({BOOSTER_COST_CREDITS} credits = {BOOSTER_COST_CREDITS}¢ per pack)
                      </Typography>
                    </Paper>

                    {creditPackage.bonus && (
                      <Alert severity="success" sx={{ mt: 2 }}>
                        Save money with {creditPackage.bonus} bonus credits included!
                      </Alert>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>

            {/* Purchase Section */}
            <Grid item xs={12} md={6}>
              <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                <CardContent sx={{ flexGrow: 1 }}>
                  <Typography variant="h6" fontWeight={700} gutterBottom>
                    Complete Purchase
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                    Pay securely with PayPal. Credits will be added to your account immediately.
                  </Typography>
                  
                  <PayPalCreditButton 
                    creditPackage={creditPackage}
                    onSuccess={handlePurchaseSuccess}
                    onError={handlePurchaseError}
                  />
                </CardContent>
                
                <CardActions sx={{ p: 2, pt: 0 }}>
                  <Button 
                    variant="outlined" 
                    fullWidth
                    component={Link}
                    href="/credits"
                  >
                    View All Packages
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          </Grid>

          <Box textAlign="center" sx={{ mt: 4 }}>
            <Typography variant="body2" color="text.secondary">
              Credits are used to open booster packs ({BOOSTER_COST_CREDITS} credits = {BOOSTER_COST_CREDITS}¢ each) and will be used for future features.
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
