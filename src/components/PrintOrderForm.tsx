'use client';

import React, { useCallback, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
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
  Print as PrintIcon,
  LocalShipping as ShippingIcon,
} from '@mui/icons-material';

// Print pricing constants
const PRINT_PRICE = 4.99;
const DOMESTIC_SHIPPING = 0.0;
const INTERNATIONAL_SHIPPING = 10.0;
const DOMESTIC_COUNTRIES = ['US', 'USA', 'United States'];

interface PrintOrderFormProps {
  open: boolean;
  onClose: () => void;
  cardId: number;
  cardName: string;
  onSuccess?: (orderId: string) => void;
}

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

export default function PrintOrderForm({
  open,
  onClose,
  cardId,
  cardName,
  onSuccess,
}: PrintOrderFormProps) {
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

  // Calculate pricing
  const isInternational = !DOMESTIC_COUNTRIES.includes(
    shippingAddress.country?.toUpperCase(),
  );
  const shippingPrice = isInternational
    ? INTERNATIONAL_SHIPPING
    : DOMESTIC_SHIPPING;
  const totalPrice = PRINT_PRICE + shippingPrice;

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

    setLoading(true);
    setError(null);

    try {
      // Create PayPal order
      const createResponse = await fetch('/api/paypal/create-print-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          cardId,
          customerInfo,
          shippingAddress,
        }),
      });

      const createData = await createResponse.json();

      if (!createResponse.ok) {
        throw new Error(createData.error || 'Failed to create order');
      }

      // Call onSuccess callback if provided
      if (onSuccess && createData.orderId) {
        onSuccess(createData.orderId);
      }

      // Redirect to PayPal for payment
      const approvalUrl = `https://www.paypal.com/checkoutnow?token=${createData.id}`;
      window.location.href = approvalUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process order');
      setLoading(false);
    }
  }, [cardId, customerInfo, shippingAddress, validateForm, onSuccess]);

  const handleClose = useCallback(() => {
    if (!loading) {
      onClose();
      // Reset form
      setCustomerInfo({ name: '', email: '', phone: '' });
      setShippingAddress({
        address: '',
        address2: '',
        city: '',
        state: '',
        zip: '',
        country: 'United States',
        countryCode: 'US',
      });
      setError(null);
    }
  }, [loading, onClose]);

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: { borderRadius: 3 },
      }}
    >
      <DialogTitle sx={{ pb: 1 }}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <PrintIcon color="primary" />
          <Typography variant="h6" fontWeight={700}>
            Order Physical Print
          </Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Get a high-quality physical print of your {cardName} card
        </Typography>
      </DialogTitle>

      <DialogContent>
        <Stack spacing={3} sx={{ mt: 1 }}>
          {error && (
            <Alert severity="error" onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          {/* Pricing Summary */}
          <Paper sx={{ p: 2, bgcolor: 'background.default' }}>
            <Typography variant="h6" fontWeight={600} gutterBottom>
              Order Summary
            </Typography>
            <Box
              sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}
            >
              <Typography>Print Cost</Typography>
              <Typography fontWeight={600}>
                ${PRINT_PRICE.toFixed(2)}
              </Typography>
            </Box>
            <Box
              sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}
            >
              <Typography>
                Shipping{' '}
                {isInternational ? '(International)' : '(Domestic - Free)'}
              </Typography>
              <Typography fontWeight={600}>
                ${shippingPrice.toFixed(2)}
              </Typography>
            </Box>
            <Divider sx={{ my: 1 }} />
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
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
                    handleShippingAddressChange('address', e.target.value)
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
                    handleShippingAddressChange('address2', e.target.value)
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
        </Stack>
      </DialogContent>

      <DialogActions sx={{ p: 3, pt: 1 }}>
        <Button onClick={handleClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={loading}
          startIcon={loading ? <CircularProgress size={16} /> : <PrintIcon />}
          size="large"
        >
          {loading
            ? 'Processing...'
            : `Pay $${totalPrice.toFixed(2)} via PayPal`}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
