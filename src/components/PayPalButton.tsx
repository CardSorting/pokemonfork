'use client';

import { PayPalButtons } from '@paypal/react-paypal-js';
import { useState } from 'react';
import { Alert, Box } from '@mui/material';

interface PayPalButtonProps {
  amount: string;
  listingId: number;
  onSuccess?: () => void;
  onError?: (error: unknown) => void;
}

export default function PayPalButton({
  amount,
  listingId,
  onSuccess,
  onError,
}: PayPalButtonProps) {
  const [error, setError] = useState<string | null>(null);

  return (
    <Box>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      <PayPalButtons
        style={{
          shape: 'rect',
          layout: 'vertical',
          color: 'gold',
          label: 'paypal',
        }}
        createOrder={async () => {
          try {
            const response = await fetch('/api/paypal/create-order', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                amount,
                listingId,
                currency: 'USD',
              }),
            });

            const data = await response.json();

            if (!response.ok) {
              throw new Error(data.error || 'Failed to create order');
            }

            return data.id;
          } catch (error) {
            console.error('Error creating PayPal order:', error);
            setError(
              error instanceof Error ? error.message : 'Failed to create order',
            );
            throw error;
          }
        }}
        onApprove={async data => {
          try {
            const response = await fetch('/api/paypal/capture-order', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                orderID: data.orderID,
                listingId,
              }),
            });

            const result = await response.json();

            if (!response.ok) {
              throw new Error(result.error || 'Failed to capture payment');
            }

            setError(null);
            onSuccess?.();
          } catch (error) {
            console.error('Error capturing PayPal payment:', error);
            const errorMessage =
              error instanceof Error ? error.message : 'Payment failed';
            setError(errorMessage);
            onError?.(error);
          }
        }}
        onError={err => {
          console.error('PayPal button error:', err);
          setError('Payment failed. Please try again.');
          onError?.(err);
        }}
      />
    </Box>
  );
}
