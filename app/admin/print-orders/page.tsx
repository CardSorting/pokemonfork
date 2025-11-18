'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Container,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Box,
  Stack,
  IconButton,
  Tooltip,
  Alert,
  CircularProgress,
  Pagination,
  Grid,
  Card,
  CardContent,
} from '@mui/material';
import {
  Edit as EditIcon,
  Visibility as ViewIcon,
  LocalShipping as ShippingIcon,
  Print as PrintIcon,
  CheckCircle as CompletedIcon,
  Cancel as CancelledIcon,
  HourglassEmpty as PendingIcon,
  Build as ProcessingIcon,
} from '@mui/icons-material';
import type { ReactElement } from 'react';

interface PrintOrder {
  id: number;
  cardId: number | null;
  specialCardId: number | null;
  cardType: string;
  cardName: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  shippingAddress: {
    address: string;
    address2: string;
    city: string;
    state: string;
    zip: string;
    country: string;
    countryCode: string;
  };
  printPrice: string;
  shippingPrice: string;
  totalPrice: string;
  isInternational: boolean;
  status: string;
  trackingNumber: string | null;
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
  regularCardName: string | null;
  specialCardName: string | null;
  paypalOrderId: string | null;
  paypalCaptureId: string | null;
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

export default function PrintOrdersAdmin() {
  const [orders, setOrders] = useState<PrintOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<PrintOrder | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [updating, setUpdating] = useState(false);

  // Form state for editing
  const [editStatus, setEditStatus] = useState('');
  const [editTrackingNumber, setEditTrackingNumber] = useState('');
  const [editAdminNotes, setEditAdminNotes] = useState('');

  const itemsPerPage = 20;

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        limit: itemsPerPage.toString(),
        offset: ((page - 1) * itemsPerPage).toString(),
      });

      if (statusFilter) {
        params.append('status', statusFilter);
      }

      const response = await fetch(`/api/admin/print-orders?${params}`);
      if (!response.ok) {
        throw new Error('Failed to fetch orders');
      }

      const data = await response.json();
      setOrders(data.orders);
      setTotalPages(Math.ceil(data.total / itemsPerPage));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleEditOrder = (order: PrintOrder) => {
    setSelectedOrder(order);
    setEditStatus(order.status);
    setEditTrackingNumber(order.trackingNumber || '');
    setEditAdminNotes(order.adminNotes || '');
    setEditDialogOpen(true);
  };

  const handleViewOrder = (order: PrintOrder) => {
    setSelectedOrder(order);
    setViewDialogOpen(true);
  };

  const handleUpdateOrder = async () => {
    if (!selectedOrder) return;

    try {
      setUpdating(true);
      const response = await fetch(
        `/api/admin/print-orders/${selectedOrder.id}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            status: editStatus,
            trackingNumber: editTrackingNumber || null,
            adminNotes: editAdminNotes || null,
          }),
        },
      );

      if (!response.ok) {
        throw new Error('Failed to update order');
      }

      setEditDialogOpen(false);
      await fetchOrders(); // Refresh the list
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update order');
    } finally {
      setUpdating(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatAddress = (address: PrintOrder['shippingAddress']) => {
    return `${address.address}${
      address.address2 ? `, ${address.address2}` : ''
    }, ${address.city}, ${address.state} ${address.zip}, ${address.country}`;
  };

  if (loading && orders.length === 0) {
    return (
      <Container maxWidth="xl" sx={{ py: 4, textAlign: 'center' }}>
        <CircularProgress size={48} />
        <Typography variant="body1" color="text.secondary" sx={{ mt: 2 }}>
          Loading print orders...
        </Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Stack spacing={4}>
        {/* Header */}
        <Box>
          <Typography variant="h4" fontWeight={800} gutterBottom>
            Print Orders Management
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Manage physical card print orders and track fulfillment status.
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        {/* Summary Cards */}
        <Grid container spacing={3}>
          {['pending', 'processing', 'shipped', 'delivered'].map(status => {
            const count = orders.filter(
              order => order.status === status,
            ).length;
            return (
              <Grid item xs={12} sm={6} md={3} key={status}>
                <Card>
                  <CardContent>
                    <Stack direction="row" alignItems="center" spacing={2}>
                      {statusIcons[status]}
                      <Box>
                        <Typography variant="h4" fontWeight={700}>
                          {count}
                        </Typography>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{ textTransform: 'capitalize' }}
                        >
                          {status}
                        </Typography>
                      </Box>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>

        {/* Filters */}
        <Paper sx={{ p: 3 }}>
          <Stack direction="row" spacing={2} alignItems="center">
            <FormControl variant="outlined" sx={{ minWidth: 200 }}>
              <InputLabel>Filter by Status</InputLabel>
              <Select
                value={statusFilter}
                onChange={e => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                label="Filter by Status"
              >
                <MenuItem value="">All Orders</MenuItem>
                <MenuItem value="pending">Pending</MenuItem>
                <MenuItem value="processing">Processing</MenuItem>
                <MenuItem value="shipped">Shipped</MenuItem>
                <MenuItem value="delivered">Delivered</MenuItem>
                <MenuItem value="cancelled">Cancelled</MenuItem>
              </Select>
            </FormControl>
            <Button onClick={fetchOrders} disabled={loading}>
              Refresh
            </Button>
          </Stack>
        </Paper>

        {/* Orders Table */}
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Order ID</TableCell>
                <TableCell>Card</TableCell>
                <TableCell>Customer</TableCell>
                <TableCell>Total</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Created</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {orders.map(order => (
                <TableRow key={order.id} hover>
                  <TableCell>
                    <Typography fontWeight={600}>#{order.id}</Typography>
                  </TableCell>
                  <TableCell>
                    <Box>
                      <Typography variant="body2" fontWeight={600}>
                        {order.cardName ||
                          order.regularCardName ||
                          order.specialCardName ||
                          'Unknown Card'}
                      </Typography>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ textTransform: 'capitalize' }}
                      >
                        {order.cardType} Card{' '}
                        {order.cardId
                          ? `#${order.cardId}`
                          : order.specialCardId
                          ? `#${order.specialCardId}`
                          : ''}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Box>
                      <Typography variant="body2" fontWeight={600}>
                        {order.customerName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {order.customerEmail}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      ${order.totalPrice}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {order.isInternational ? 'International' : 'Domestic'}
                    </Typography>
                  </TableCell>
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
                    <Typography variant="body2">
                      {formatDate(order.createdAt)}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={1}>
                      <Tooltip title="View Details">
                        <IconButton
                          size="small"
                          onClick={() => handleViewOrder(order)}
                        >
                          <ViewIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Edit Order">
                        <IconButton
                          size="small"
                          onClick={() => handleEditOrder(order)}
                        >
                          <EditIcon />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Pagination */}
        {totalPages > 1 && (
          <Box display="flex" justifyContent="center">
            <Pagination
              count={totalPages}
              page={page}
              onChange={(_, newPage) => setPage(newPage)}
              color="primary"
            />
          </Box>
        )}

        {/* Edit Dialog */}
        <Dialog
          open={editDialogOpen}
          onClose={() => setEditDialogOpen(false)}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>Edit Order #{selectedOrder?.id}</DialogTitle>
          <DialogContent>
            <Stack spacing={3} sx={{ mt: 1 }}>
              <FormControl fullWidth>
                <InputLabel>Status</InputLabel>
                <Select
                  value={editStatus}
                  onChange={e => setEditStatus(e.target.value)}
                  label="Status"
                >
                  <MenuItem value="pending">Pending</MenuItem>
                  <MenuItem value="processing">Processing</MenuItem>
                  <MenuItem value="shipped">Shipped</MenuItem>
                  <MenuItem value="delivered">Delivered</MenuItem>
                  <MenuItem value="cancelled">Cancelled</MenuItem>
                </Select>
              </FormControl>

              <TextField
                fullWidth
                label="Tracking Number"
                value={editTrackingNumber}
                onChange={e => setEditTrackingNumber(e.target.value)}
                placeholder="Enter tracking number (optional)"
              />

              <TextField
                fullWidth
                label="Admin Notes"
                value={editAdminNotes}
                onChange={e => setEditAdminNotes(e.target.value)}
                placeholder="Internal notes for this order"
                multiline
                rows={3}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
            <Button
              onClick={handleUpdateOrder}
              variant="contained"
              disabled={updating}
              startIcon={updating ? <CircularProgress size={16} /> : null}
            >
              {updating ? 'Updating...' : 'Update Order'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* View Dialog */}
        <Dialog
          open={viewDialogOpen}
          onClose={() => setViewDialogOpen(false)}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle>Order Details #{selectedOrder?.id}</DialogTitle>
          <DialogContent>
            {selectedOrder && (
              <Stack spacing={3} sx={{ mt: 1 }}>
                <Grid container spacing={3}>
                  <Grid item xs={12} md={6}>
                    <Typography variant="h6" gutterBottom>
                      Customer Information
                    </Typography>
                    <Stack spacing={1}>
                      <Typography>
                        <strong>Name:</strong> {selectedOrder.customerName}
                      </Typography>
                      <Typography>
                        <strong>Email:</strong> {selectedOrder.customerEmail}
                      </Typography>
                      {selectedOrder.customerPhone && (
                        <Typography>
                          <strong>Phone:</strong> {selectedOrder.customerPhone}
                        </Typography>
                      )}
                    </Stack>
                  </Grid>

                  <Grid item xs={12} md={6}>
                    <Typography variant="h6" gutterBottom>
                      Order Information
                    </Typography>
                    <Stack spacing={1}>
                      <Typography>
                        <strong>Card:</strong>{' '}
                        {selectedOrder.cardName ||
                          selectedOrder.regularCardName ||
                          selectedOrder.specialCardName ||
                          'Unknown Card'}{' '}
                        ({selectedOrder.cardType} #
                        {selectedOrder.cardId || selectedOrder.specialCardId})
                      </Typography>
                      <Typography>
                        <strong>Print Price:</strong> $
                        {selectedOrder.printPrice}
                      </Typography>
                      <Typography>
                        <strong>Shipping:</strong> $
                        {selectedOrder.shippingPrice} (
                        {selectedOrder.isInternational
                          ? 'International'
                          : 'Domestic'}
                        )
                      </Typography>
                      <Typography>
                        <strong>Total:</strong> ${selectedOrder.totalPrice}
                      </Typography>
                    </Stack>
                  </Grid>

                  <Grid item xs={12}>
                    <Typography variant="h6" gutterBottom>
                      Shipping Address
                    </Typography>
                    <Typography>
                      {formatAddress(selectedOrder.shippingAddress)}
                    </Typography>
                  </Grid>

                  <Grid item xs={12} md={6}>
                    <Typography variant="h6" gutterBottom>
                      Status & Tracking
                    </Typography>
                    <Stack spacing={1}>
                      <Typography>
                        <strong>Status:</strong>{' '}
                        <Chip
                          icon={
                            statusIcons[selectedOrder.status] ?? <PendingIcon />
                          }
                          label={
                            selectedOrder.status.charAt(0).toUpperCase() +
                            selectedOrder.status.slice(1)
                          }
                          color={statusColors[selectedOrder.status]}
                          size="small"
                        />
                      </Typography>
                      {selectedOrder.trackingNumber && (
                        <Typography>
                          <strong>Tracking:</strong>{' '}
                          {selectedOrder.trackingNumber}
                        </Typography>
                      )}
                    </Stack>
                  </Grid>

                  <Grid item xs={12} md={6}>
                    <Typography variant="h6" gutterBottom>
                      Payment Information
                    </Typography>
                    <Stack spacing={1}>
                      {selectedOrder.paypalOrderId && (
                        <Typography>
                          <strong>PayPal Order:</strong>{' '}
                          {selectedOrder.paypalOrderId}
                        </Typography>
                      )}
                      {selectedOrder.paypalCaptureId && (
                        <Typography>
                          <strong>PayPal Capture:</strong>{' '}
                          {selectedOrder.paypalCaptureId}
                        </Typography>
                      )}
                    </Stack>
                  </Grid>

                  {selectedOrder.adminNotes && (
                    <Grid item xs={12}>
                      <Typography variant="h6" gutterBottom>
                        Admin Notes
                      </Typography>
                      <Typography>{selectedOrder.adminNotes}</Typography>
                    </Grid>
                  )}

                  <Grid item xs={12}>
                    <Typography variant="h6" gutterBottom>
                      Timestamps
                    </Typography>
                    <Stack spacing={1}>
                      <Typography>
                        <strong>Created:</strong>{' '}
                        {formatDate(selectedOrder.createdAt)}
                      </Typography>
                      <Typography>
                        <strong>Updated:</strong>{' '}
                        {formatDate(selectedOrder.updatedAt)}
                      </Typography>
                    </Stack>
                  </Grid>
                </Grid>
              </Stack>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setViewDialogOpen(false)}>Close</Button>
            <Button
              onClick={() => {
                setViewDialogOpen(false);
                if (selectedOrder) handleEditOrder(selectedOrder);
              }}
              variant="contained"
              startIcon={<EditIcon />}
            >
              Edit Order
            </Button>
          </DialogActions>
        </Dialog>
      </Stack>
    </Container>
  );
}
