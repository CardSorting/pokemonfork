'use client';

import React, { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Chip,
  CircularProgress,
  Container,
  Link,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import {
  Cancel as CancelledIcon,
  CheckCircle as CompletedIcon,
  HourglassEmpty as PendingIcon,
  Build as ProcessingIcon,
  LocalShipping as ShippingIcon,
} from '@mui/icons-material';
import type { ReactElement } from 'react';
import NextLink from 'next/link';

interface PrintOrder {
  id: number;
  cardId: number;
  cardName: string | null;
  totalPrice: string;
  status: string;
  trackingNumber: string | null;
  createdAt: string;
}

const statusColors: Record<
  string,
  'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning'
> = {
  pending: 'warning',
  processing: 'info',
  shipped: 'primary',
  delivered: 'success',
  cancelled: 'error',
};

const statusIcons: Record<string, ReactElement> = {
  pending: <PendingIcon />,
  processing: <ProcessingIcon />,
  shipped: <ShippingIcon />,
  delivered: <CompletedIcon />,
  cancelled: <CancelledIcon />,
};

export default function UserPrintOrders() {
  const [orders, setOrders] = useState<PrintOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/print-orders');
        if (!response.ok) {
          throw new Error('Failed to fetch your orders');
        }
        const data = await response.json();
        setOrders(data.orders);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load orders');
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 4, textAlign: 'center' }}>
        <CircularProgress />
        <Typography sx={{ mt: 2 }}>Loading your print orders...</Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack spacing={4}>
        <Box>
          <Typography variant="h4" fontWeight={800} gutterBottom>
            My Print Orders
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Track the status of your physical card print requests.
          </Typography>
        </Box>

        {error && <Alert severity="error">{error}</Alert>}

        {orders.length === 0 && !loading && (
          <Paper sx={{ p: 4, textAlign: 'center' }}>
            <Typography variant="h6">No Print Orders Found</Typography>
            <Typography color="text.secondary">
              You haven't ordered any physical prints yet.
            </Typography>
          </Paper>
        )}

        {orders.length > 0 && (
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Order ID</TableCell>
                  <TableCell>Card</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell>Total</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Tracking</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {orders.map(order => (
                  <TableRow key={order.id} hover>
                    <TableCell>
                      <Typography fontWeight={600}>#{order.id}</Typography>
                    </TableCell>
                    <TableCell>
                      <NextLink
                        href={`/gallery/${order.cardId}`}
                        passHref
                        legacyBehavior
                      >
                        <Link underline="hover">
                          {order.cardName || `Card #${order.cardId}`}
                        </Link>
                      </NextLink>
                    </TableCell>
                    <TableCell>{formatDate(order.createdAt)}</TableCell>
                    <TableCell>${order.totalPrice}</TableCell>
                    <TableCell>
                      <Chip
                        icon={statusIcons[order.status] ?? <PendingIcon />}
                        label={
                          order.status.charAt(0).toUpperCase() +
                          order.status.slice(1)
                        }
                        color={statusColors[order.status]}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      {order.trackingNumber ? (
                        <Link
                          href={`https://www.google.com/search?q=${order.trackingNumber}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {order.trackingNumber}
                        </Link>
                      ) : (
                        'N/A'
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Stack>
    </Container>
  );
}
