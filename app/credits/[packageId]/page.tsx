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
  Paper,
  Divider,
  Avatar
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
      <Box
        sx={{
          minHeight: '100vh',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          py: 4
        }}
      >
        <Container maxWidth="lg">
          <Stack spacing={4}>
            {/* Header */}
            <Box textAlign="center" sx={{ color: 'white' }}>
              <Breadcrumbs aria-label="breadcrumb" sx={{ mb: 3, justifyContent: 'center' }}>
                <MUILink component={Link} href="/" sx={{ color: 'rgba(255,255,255,0.8)', textDecoration: 'none' }}>
                  Home
                </MUILink>
                <MUILink component={Link} href="/credits" sx={{ color: 'rgba(255,255,255,0.8)', textDecoration: 'none' }}>
                  Credits
                </MUILink>
                <Typography sx={{ color: 'white' }}>{creditPackage.name}</Typography>
              </Breadcrumbs>
              
              <Typography variant="h2" fontWeight={900} gutterBottom sx={{ textShadow: '0 2px 4px rgba(0,0,0,0.3)' }}>
                {creditPackage.name}
              </Typography>
              
              {creditPackage.popular && (
                <Chip 
                  label="🔥 Most Popular" 
                  sx={{ 
                    mb: 2,
                    background: 'linear-gradient(45deg, #FF6B6B, #FFE66D)',
                    color: 'white',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    py: 1
                  }}
                />
              )}
              
              <Typography variant="h5" sx={{ opacity: 0.9, mb: 3 }}>
                Unlock the full PlayMore TCG experience
              </Typography>
              
              <Paper 
                sx={{ 
                  display: 'inline-block', 
                  px: 3, 
                  py: 1.5, 
                  borderRadius: 3,
                  background: 'rgba(255,255,255,0.15)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255,255,255,0.2)'
                }}
              >
                <Typography variant="h6" fontWeight={600}>
                  Current Balance: {userCredits?.toLocaleString()} credits
                </Typography>
              </Paper>
            </Box>

            {/* Main Content */}
            <Grid container spacing={4} justifyContent="center">
              {/* Package Details */}
              <Grid item xs={12} lg={7}>
                <Card 
                  sx={{ 
                    height: '100%',
                    background: 'linear-gradient(145deg, #ffffff 0%, #f8f9fa 100%)',
                    borderRadius: 4,
                    boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
                    border: '1px solid rgba(255,255,255,0.2)'
                  }}
                >
                  <CardContent sx={{ p: 4 }}>
                    {/* Price Section */}
                    <Box textAlign="center" sx={{ mb: 4 }}>
                      <Typography variant="h1" color="primary" fontWeight={900} sx={{ mb: 1 }}>
                        {formatUsd(creditPackage.priceUsd)}
                      </Typography>
                      <Typography variant="h4" color="text.secondary" fontWeight={600}>
                        One-time payment
                      </Typography>
                    </Box>

                    <Divider sx={{ my: 3 }} />

                    {/* Credits Breakdown */}
                    <Stack spacing={3}>
                      <Box textAlign="center">
                        <Typography variant="h3" fontWeight={700} color="primary" gutterBottom>
                          {creditPackage.credits.toLocaleString()} Credits
                        </Typography>
                        {creditPackage.bonus && (
                          <Box sx={{ mt: 2 }}>
                            <Chip 
                              label={`+${creditPackage.bonus.toLocaleString()} BONUS CREDITS`}
                              sx={{ 
                                background: 'linear-gradient(45deg, #4CAF50, #45a049)',
                                color: 'white',
                                fontWeight: 700,
                                fontSize: '1rem',
                                py: 1.5,
                                px: 2
                              }}
                            />
                          </Box>
                        )}
                        <Typography variant="h5" color="text.secondary" sx={{ mt: 2, fontWeight: 600 }}>
                          Total: {getTotalCredits(creditPackage).toLocaleString()} credits
                        </Typography>
                      </Box>

                      {/* What you can do */}
                      <Paper 
                        sx={{ 
                          p: 3, 
                          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                          color: 'white',
                          borderRadius: 3
                        }}
                      >
                        <Typography variant="h6" fontWeight={700} gutterBottom sx={{ mb: 2 }}>
                          🎮 What you can do with these credits:
                        </Typography>
                        <Stack spacing={2}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                            <Avatar sx={{ bgcolor: 'rgba(255,255,255,0.2)', width: 40, height: 40 }}>
                              📦
                            </Avatar>
                            <Box>
                              <Typography variant="body1" fontWeight={600}>
                                Open {Math.floor(getTotalCredits(creditPackage) / BOOSTER_COST_CREDITS)} booster packs
                              </Typography>
                              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                                Discover amazing custom cards
                              </Typography>
                            </Box>
                          </Box>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                            <Avatar sx={{ bgcolor: 'rgba(255,255,255,0.2)', width: 40, height: 40 }}>
                              ✨
                            </Avatar>
                            <Box>
                              <Typography variant="body1" fontWeight={600}>
                                Generate AI-powered cards
                              </Typography>
                              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                                Create unique Pokémon cards with AI
                              </Typography>
                            </Box>
                          </Box>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                            <Avatar sx={{ bgcolor: 'rgba(255,255,255,0.2)', width: 40, height: 40 }}>
                              🎨
                            </Avatar>
                            <Box>
                              <Typography variant="body1" fontWeight={600}>
                                Animate your cards
                              </Typography>
                              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                                Bring your cards to life
                              </Typography>
                            </Box>
                          </Box>
                        </Stack>
                      </Paper>

                      {creditPackage.bonus && (
                        <Alert 
                          severity="success" 
                          sx={{ 
                            borderRadius: 2,
                            '& .MuiAlert-icon': { fontSize: '1.5rem' }
                          }}
                        >
                          <Typography variant="h6" fontWeight={700}>
                            🎉 Great Value!
                          </Typography>
                          <Typography>
                            You're getting {creditPackage.bonus.toLocaleString()} bonus credits included - that's extra value for free!
                          </Typography>
                        </Alert>
                      )}
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>

              {/* Purchase Section */}
              <Grid item xs={12} lg={5}>
                <Card 
                  sx={{ 
                    height: '100%', 
                    display: 'flex', 
                    flexDirection: 'column',
                    background: 'linear-gradient(145deg, #ffffff 0%, #f8f9fa 100%)',
                    borderRadius: 4,
                    boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
                    border: '1px solid rgba(255,255,255,0.2)'
                  }}
                >
                  <CardContent sx={{ flexGrow: 1, p: 4 }}>
                    <Box textAlign="center" sx={{ mb: 4 }}>
                      <Typography variant="h4" fontWeight={700} gutterBottom>
                        Ready to Purchase?
                      </Typography>
                      <Typography variant="body1" color="text.secondary">
                        Secure payment via PayPal. Credits added instantly to your account.
                      </Typography>
                    </Box>
                    
                    <PayPalCreditButton 
                      creditPackage={creditPackage}
                      onSuccess={handlePurchaseSuccess}
                      onError={handlePurchaseError}
                    />
                  </CardContent>
                  
                  <CardActions sx={{ p: 4, pt: 0 }}>
                    <Button 
                      variant="outlined" 
                      fullWidth
                      component={Link}
                      href="/credits"
                      sx={{ 
                        py: 1.5,
                        borderRadius: 2,
                        textTransform: 'none',
                        fontSize: '1rem'
                      }}
                    >
                      ← View All Packages
                    </Button>
                  </CardActions>
                </Card>
              </Grid>
            </Grid>

            {/* Footer Info */}
            <Box textAlign="center" sx={{ color: 'white', opacity: 0.8 }}>
              <Typography variant="body1" sx={{ mb: 1 }}>
                Credits never expire and can be used for all premium features
              </Typography>
              <Typography variant="body2">
                All payments are securely processed by PayPal
              </Typography>
            </Box>
          </Stack>
        </Container>

        {/* Success Dialog */}
        <Dialog 
          open={successDialog.open} 
          onClose={() => setSuccessDialog({ open: false, creditsAdded: 0, newBalance: 0 })}
          maxWidth="sm"
          fullWidth
          PaperProps={{
            sx: {
              borderRadius: 3,
              background: 'linear-gradient(145deg, #ffffff 0%, #f8f9fa 100%)'
            }
          }}
        >
          <DialogTitle sx={{ textAlign: 'center', pb: 1 }}>
            <Typography variant="h5" fontWeight={700} color="primary">
              🎉 Purchase Successful!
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
          <DialogActions sx={{ p: 3, pt: 0, justifyContent: 'center' }}>
            <Button 
              onClick={() => setSuccessDialog({ open: false, creditsAdded: 0, newBalance: 0 })}
              sx={{ mr: 2 }}
            >
              Close
            </Button>
            <Button 
              variant="contained" 
              onClick={() => router.push('/booster')}
              sx={{ 
                background: 'linear-gradient(45deg, #667eea, #764ba2)',
                '&:hover': {
                  background: 'linear-gradient(45deg, #764ba2, #667eea)'
                }
              }}
            >
              Open Booster Packs
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </PayPalProvider>
  );
}
