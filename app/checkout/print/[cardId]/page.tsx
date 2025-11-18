'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Divider,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  Print as PrintIcon,
  Security as SecurityIcon,
  LocalShipping as ShippingIcon,
} from '@mui/icons-material';
import { useParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { SEO } from '@layout';
import Link from 'next/link';

// Print pricing constants
const PRINT_PRICE = 4.99;
const DOMESTIC_SHIPPING = 0.0;
const INTERNATIONAL_SHIPPING = 10.0;
const DOMESTIC_COUNTRIES = ['US', 'USA', 'United States'];

interface CustomerInfo {
  name: string;
  email: string;
  phone: string;
}

interface ShippingAddress {
  address: string;
  address2: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  countryCode: string;
}

interface CardInfo {
  id: number;
  name: string;
  imageUrl?: string;
}

const COUNTRIES = [
  { code: 'US', name: 'United States' },
  { code: 'CA', name: 'Canada' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'AU', name: 'Australia' },
  { code: 'DE', name: 'Germany' },
  { code: 'FR', name: 'France' },
  { code: 'JP', name: 'Japan' },
  { code: 'IT', name: 'Italy' },
  { code: 'ES', name: 'Spain' },
  { code: 'NL', name: 'Netherlands' },
  // Add more countries as needed
];

export default function PrintCheckoutPage() {
  const router = useRouter();
  const params = useParams();
  const { data: session } = useSession();
  const cardId = params?.cardId as string;

  const [card, setCard] = useState<CardInfo | null>(null);
  const [cardLoading, setCardLoading] = useState(true);
  const [isSpecialCard, setIsSpecialCard] = useState(false);
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo>({
    name: '',
    email: '',
    phone: '',
  });

  const [shippingAddress, setShippingAddress] = useState<ShippingAddress>({
    address: '',
    address2: '',
    city: '',
    state: '',
    zip: '',
    country: 'United States',
    countryCode: 'US',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userCredits, setUserCredits] = useState<number>(0);

  // Calculate pricing
  const isInternational = !DOMESTIC_COUNTRIES.includes(
    shippingAddress.country?.toUpperCase(),
  );
  const shippingPrice = isInternational
    ? INTERNATIONAL_SHIPPING
    : DOMESTIC_SHIPPING;
  const totalPrice = PRINT_PRICE + shippingPrice;

  // Load card data
  useEffect(() => {
    const loadCard = async () => {
      if (!cardId) return;

      setCardLoading(true);
      try {
        // Try both regular cards API and special collection API
        let response = await fetch(`/api/cards/${cardId}`);
        let isSpecialCard = false;

        if (!response.ok && response.status === 404) {
          // Try special collection API
          response = await fetch(`/api/special-collection/card/${cardId}`);
          isSpecialCard = true;
        }

        if (!response.ok) {
          throw new Error('Card not found');
        }

        const data = await response.json();

        if (isSpecialCard) {
          setCard({
            id: data.card.id,
            name: data.card.cardName,
            imageUrl: data.card.imageUrl,
          });
          setIsSpecialCard(true);
        } else {
          setCard({
            id: data.data.id,
            name: data.data.name,
            imageUrl:
              data.data.imageData?.dataUrl ||
              data.data.imageData?.generated?.[0],
          });
          setIsSpecialCard(false);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load card');
      } finally {
        setCardLoading(false);
      }
    };

    loadCard();
  }, [cardId]);

  // Load user credits
  useEffect(() => {
    const loadCredits = async () => {
      if (!session?.user?.id) return;

      try {
        const response = await fetch('/api/credits');
        if (response.ok) {
          const data = await response.json();
          setUserCredits(data.credits || 0);
        }
      } catch (err) {
        console.error('Failed to load user credits:', err);
      }
    };

    loadCredits();
  }, [session?.user?.id]);

  // Pre-fill user info if logged in
  useEffect(() => {
    if (session?.user) {
      setCustomerInfo(prev => ({
        ...prev,
        name: session.user?.name || '',
        email: session.user?.email || '',
      }));
    }
  }, [session]);

  const handleCustomerInfoChange = useCallback(
    (field: keyof CustomerInfo, value: string) => {
      setCustomerInfo(prev => ({
        ...prev,
        [field]: value,
      }));
    },
    [],
  );

  const handleShippingAddressChange = useCallback(
    (field: keyof ShippingAddress, value: string) => {
      setShippingAddress(prev => ({
        ...prev,
        [field]: value,
      }));
    },
    [],
  );

  const handleCountryChange = useCallback(
    (countryName: string, countryCode: string) => {
      setShippingAddress(prev => ({
        ...prev,
        country: countryName,
        countryCode: countryCode,
      }));
    },
    [],
  );

  const validateForm = useCallback(() => {
    if (!customerInfo.name.trim()) return 'Name is required';
    if (!customerInfo.email.trim()) return 'Email is required';
    if (!shippingAddress.address.trim()) return 'Address is required';
    if (!shippingAddress.city.trim()) return 'City is required';
    if (!shippingAddress.state.trim()) return 'State/Province is required';
    if (!shippingAddress.zip.trim()) return 'ZIP/Postal code is required';
    if (!shippingAddress.country.trim()) return 'Country is required';

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(customerInfo.email))
      return 'Please enter a valid email address';

    return null;
  }, [customerInfo, shippingAddress]);

  const handleSubmit = useCallback(async () => {
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    // Check if user has enough credits (convert dollars to credits: $4.99 = 500 credits approx)
    const totalCreditsNeeded = Math.ceil(totalPrice * 100); // $4.99 becomes 499 credits rounded up
    if (userCredits < totalCreditsNeeded) {
      setError(
        `Insufficient credits. You have ${userCredits} credits but need ${totalCreditsNeeded} credits.`,
      );
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Create print order using credits
      const createResponse = await fetch('/api/print-orders/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          cardId: isSpecialCard ? null : parseInt(cardId),
          specialCardId: isSpecialCard ? parseInt(cardId) : null,
          customerInfo,
          shippingAddress,
          paymentMethod: 'credits',
          totalCredits: totalCreditsNeeded,
          totalAmount: totalPrice,
        }),
      });

      const createData = await createResponse.json();

      if (!createResponse.ok) {
        throw new Error(createData.error || 'Failed to create order');
      }

      // Success - redirect to orders page
      router.push('/orders?success=true');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process order');
      setLoading(false);
    }
  }, [
    cardId,
    customerInfo,
    isSpecialCard,
    router,
    shippingAddress,
    totalPrice,
    userCredits,
    validateForm,
  ]);

  if (!session) {
    return (
      <Container maxWidth="md" sx={{ py: 8, textAlign: 'center' }}>
        <Alert severity="info" sx={{ mb: 4 }}>
          Please sign in to order physical prints
        </Alert>
        <Button component={Link} href="/api/auth/signin" variant="contained">
          Sign In
        </Button>
      </Container>
    );
  }

  if (cardLoading) {
    return (
      <Container maxWidth="md" sx={{ py: 8, textAlign: 'center' }}>
        <Stack spacing={2} alignItems="center">
          <CircularProgress size={48} />
          <Typography variant="body1" color="text.secondary">
            Loading card information...
          </Typography>
        </Stack>
      </Container>
    );
  }

  if (error && !card) {
    return (
      <Container maxWidth="md" sx={{ py: 8 }}>
        <Alert severity="error" sx={{ mb: 4 }}>
          {error}
        </Alert>
        <Button
          component={Link}
          href="/gallery"
          variant="outlined"
          startIcon={<ArrowBackIcon />}
        >
          Back to Gallery
        </Button>
      </Container>
    );
  }

  return (
    <>
      <SEO
        title={`Order Print - ${card?.name || 'Card'}`}
        description={`Order a high-quality physical print of your ${
          card?.name || 'card'
        }.`}
      />

      <Container maxWidth="md" sx={{ py: 4 }}>
        <Stack spacing={4}>
          {/* Header */}
          <Box>
            <Button
              component={Link}
              href={`/gallery/${cardId}`}
              variant="text"
              startIcon={<ArrowBackIcon />}
              sx={{ mb: 2 }}
            >
              Back to Card
            </Button>

            <Typography variant="h3" fontWeight={800} gutterBottom>
              Order Physical Print
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Get a high-quality physical print of your {card?.name || 'card'}
            </Typography>
          </Box>

          <Grid container spacing={4}>
            {/* Card Preview */}
            <Grid item xs={12} md={4}>
              <Paper sx={{ p: 3, borderRadius: 3, textAlign: 'center' }}>
                <Typography variant="h6" fontWeight={700} gutterBottom>
                  Card Preview
                </Typography>
                {card?.imageUrl && (
                  <Box sx={{ mb: 2 }}>
                    <img
                      src={card.imageUrl}
                      alt={card.name}
                      style={{
                        width: '100%',
                        maxWidth: 200,
                        height: 'auto',
                        borderRadius: '8px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                      }}
                    />
                  </Box>
                )}
                <Typography variant="h6" fontWeight={600}>
                  {card?.name || 'Card'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  High-quality print on premium cardstock
                </Typography>
              </Paper>
            </Grid>

            {/* Order Form */}
            <Grid item xs={12} md={8}>
              <Paper sx={{ p: 4, borderRadius: 3 }}>
                <Stack spacing={4}>
                  {error && (
                    <Alert severity="error" onClose={() => setError(null)}>
                      {error}
                    </Alert>
                  )}

                  {/* Pricing Summary */}
                  <Paper
                    sx={{
                      p: 3,
                      bgcolor: 'background.default',
                      borderRadius: 2,
                    }}
                  >
                    <Stack
                      direction="row"
                      alignItems="center"
                      spacing={1}
                      sx={{ mb: 2 }}
                    >
                      <PrintIcon color="primary" />
                      <Typography variant="h6" fontWeight={600}>
                        Order Summary
                      </Typography>
                    </Stack>
                    <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        mb: 1,
                      }}
                    >
                      <Typography>Print Cost</Typography>
                      <Typography fontWeight={600}>
                        ${PRINT_PRICE.toFixed(2)}
                      </Typography>
                    </Box>
                    <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        mb: 1,
                      }}
                    >
                      <Typography>
                        Shipping{' '}
                        {isInternational
                          ? '(International)'
                          : '(Domestic - Free)'}
                      </Typography>
                      <Typography fontWeight={600}>
                        ${shippingPrice.toFixed(2)}
                      </Typography>
                    </Box>
                    <Divider sx={{ my: 2 }} />
                    <Box
                      sx={{ display: 'flex', justifyContent: 'space-between' }}
                    >
                      <Typography variant="h6" fontWeight={700}>
                        Total
                      </Typography>
                      <Typography variant="h6" fontWeight={700} color="primary">
                        ${totalPrice.toFixed(2)}
                      </Typography>
                    </Box>
                  </Paper>

                  {/* Customer Information */}
                  <Box>
                    <Typography variant="h6" fontWeight={600} gutterBottom>
                      Customer Information
                    </Typography>
                    <Grid container spacing={2}>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          fullWidth
                          label="Full Name"
                          value={customerInfo.name}
                          onChange={e =>
                            handleCustomerInfoChange('name', e.target.value)
                          }
                          required
                        />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          fullWidth
                          label="Email Address"
                          type="email"
                          value={customerInfo.email}
                          onChange={e =>
                            handleCustomerInfoChange('email', e.target.value)
                          }
                          required
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <TextField
                          fullWidth
                          label="Phone Number (Optional)"
                          value={customerInfo.phone}
                          onChange={e =>
                            handleCustomerInfoChange('phone', e.target.value)
                          }
                        />
                      </Grid>
                    </Grid>
                  </Box>

                  {/* Shipping Address */}
                  <Box>
                    <Typography
                      variant="h6"
                      fontWeight={600}
                      gutterBottom
                      sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
                    >
                      <ShippingIcon />
                      Shipping Address
                    </Typography>
                    <Grid container spacing={2}>
                      <Grid item xs={12}>
                        <TextField
                          fullWidth
                          label="Street Address"
                          value={shippingAddress.address}
                          onChange={e =>
                            handleShippingAddressChange(
                              'address',
                              e.target.value,
                            )
                          }
                          required
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <TextField
                          fullWidth
                          label="Apartment, suite, etc. (Optional)"
                          value={shippingAddress.address2}
                          onChange={e =>
                            handleShippingAddressChange(
                              'address2',
                              e.target.value,
                            )
                          }
                        />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          fullWidth
                          label="City"
                          value={shippingAddress.city}
                          onChange={e =>
                            handleShippingAddressChange('city', e.target.value)
                          }
                          required
                        />
                      </Grid>
                      <Grid item xs={12} sm={3}>
                        <TextField
                          fullWidth
                          label="State/Province"
                          value={shippingAddress.state}
                          onChange={e =>
                            handleShippingAddressChange('state', e.target.value)
                          }
                          required
                        />
                      </Grid>
                      <Grid item xs={12} sm={3}>
                        <TextField
                          fullWidth
                          label="ZIP/Postal Code"
                          value={shippingAddress.zip}
                          onChange={e =>
                            handleShippingAddressChange('zip', e.target.value)
                          }
                          required
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <FormControl fullWidth required>
                          <InputLabel>Country</InputLabel>
                          <Select
                            value={shippingAddress.countryCode}
                            label="Country"
                            onChange={e => {
                              const selectedCountry = COUNTRIES.find(
                                c => c.code === e.target.value,
                              );
                              if (selectedCountry) {
                                handleCountryChange(
                                  selectedCountry.name,
                                  selectedCountry.code,
                                );
                              }
                            }}
                          >
                            {COUNTRIES.map(country => (
                              <MenuItem key={country.code} value={country.code}>
                                {country.name}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      </Grid>
                    </Grid>
                  </Box>

                  {/* Credit Balance Notice */}
                  <Paper sx={{ p: 2, bgcolor: 'info.light', borderRadius: 2 }}>
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <SecurityIcon color="info" />
                      <Box>
                        <Typography
                          variant="body2"
                          fontWeight={600}
                          color="info.dark"
                        >
                          Payment with Credits
                        </Typography>
                        <Typography variant="caption" color="info.dark">
                          You have {userCredits} credits. This order will cost{' '}
                          {Math.ceil(totalPrice * 100)} credits.
                        </Typography>
                      </Box>
                    </Stack>
                  </Paper>

                  {/* Submit Button */}
                  <Box sx={{ pt: 2 }}>
                    <Button
                      fullWidth
                      variant="contained"
                      size="large"
                      onClick={handleSubmit}
                      disabled={loading}
                      startIcon={
                        loading ? <CircularProgress size={20} /> : <PrintIcon />
                      }
                      sx={{ py: 1.5, fontSize: '1.1rem' }}
                    >
                      {loading
                        ? 'Processing...'
                        : `Order Print (${Math.ceil(
                            totalPrice * 100,
                          )} Credits)`}
                    </Button>
                  </Box>
                </Stack>
              </Paper>
            </Grid>
          </Grid>
        </Stack>
      </Container>
    </>
  );
}
