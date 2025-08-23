'use client';

import { PayPalButtons } from '@paypal/react-paypal-js';
import { useState } from 'react';
import { Alert, Box } from '@mui/material';
import { CreditPackage } from '../utils/credit-packages';

interface PayPalCreditButtonProps {
  creditPackage: CreditPackage;
  onSuccess?: (creditsAdded: number, newBalance: number) => void;
  onError?: (error: unknown) => void;
}

export default function PayPalCreditButton({
  creditPackage,
  onSuccess,
  onError,
}: PayPalCreditButtonProps) {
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
          color: 'blue',
          label: 'pay',
        }}
        createOrder={async () => {
          try {
            const response = await fetch('/api/paypal/create-credit-order', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                packageId: creditPackage.id,
              }),
            });

            const data = await response.json();

            if (!response.ok) {
              throw new Error(data.error || 'Failed to create order');
            }

            return data.id;
          } catch (error) {
            console.error('Error creating PayPal credit order:', error);
            setError(
              error instanceof Error ? error.message : 'Failed to create order',
            );
            throw error;
          }
        }}
        onApprove={async data => {
          try {
            const response = await fetch('/api/paypal/capture-credit-order', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                orderID: data.orderID,
                packageId: creditPackage.id,
              }),
            });

            const result = await response.json();

            if (!response.ok) {
              throw new Error(result.error || 'Failed to capture payment');
            }

            setError(null);
            onSuccess?.(result.creditsAdded, result.newBalance);
          } catch (error) {
            console.error('Error capturing PayPal credit payment:', error);
            const errorMessage =
              error instanceof Error ? error.message : 'Payment failed';
            setError(errorMessage);
            onError?.(error);
          }
        }}
        onError={err => {
          console.error('PayPal credit button error:', err);
          setError('Payment failed. Please try again.');
          onError?.(err);
        }}
      />
    </Box>
  );
}
