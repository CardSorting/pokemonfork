'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Pagination,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  CheckCircle as ActiveIcon,
  Cancel as CancelledIcon,
  Edit as EditIcon,
  ShoppingCart as SoldIcon,
  Visibility as ViewIcon,
} from '@mui/icons-material';
import type { ReactElement } from 'react';
import { MarketplaceListing } from '../../../src/db/schema/marketplace';

const statusColors: Record<
  string,
  'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning'
> = {
  active: 'success',
  sold: 'primary',
  cancelled: 'error',
};

const statusIcons: Record<string, ReactElement> = {
  active: <ActiveIcon />,
  sold: <SoldIcon />,
  cancelled: <CancelledIcon />,
};

export default function ListingsAdmin() {
  const [listings, setListings] = useState<MarketplaceListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedListing, setSelectedListing] =
    useState<MarketplaceListing | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [updating, setUpdating] = useState(false);

  // Form state for editing
  const [editStatus, setEditStatus] = useState('');

  const itemsPerPage = 20;

  const fetchListings = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        limit: itemsPerPage.toString(),
        offset: ((page - 1) * itemsPerPage).toString(),
      });

      if (statusFilter) {
        params.append('status', statusFilter);
      }

      const response = await fetch(`/api/admin/listings?${params}`);
      if (!response.ok) {
        throw new Error('Failed to fetch listings');
      }

      const data = await response.json();
      setListings(data.listings);
      setTotalPages(Math.ceil(data.total / itemsPerPage));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load listings');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  const handleEditListing = (listing: MarketplaceListing) => {
    setSelectedListing(listing);
    setEditStatus(listing.status);
    setEditDialogOpen(true);
  };

  const handleViewListing = (listing: MarketplaceListing) => {
    setSelectedListing(listing);
    setViewDialogOpen(true);
  };

  const handleUpdateListing = async () => {
    if (!selectedListing) return;

    try {
      setUpdating(true);
      const response = await fetch(
        `/api/admin/listings/${selectedListing.id}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            status: editStatus,
          }),
        },
      );

      if (!response.ok) {
        throw new Error('Failed to update listing');
      }

      setEditDialogOpen(false);
      await fetchListings(); // Refresh the list
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update listing');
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

  if (loading) {
    return (
      <Container maxWidth="xl" sx={{ py: 4, textAlign: 'center' }}>
        <CircularProgress size={48} />
        <Typography variant="body1" color="text.secondary" sx={{ mt: 2 }}>
          Loading listings...
        </Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Stack spacing={4}>
        <Box>
          <Typography variant="h4" fontWeight={800} gutterBottom>
            Marketplace Listings Management
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Manage all marketplace listings.
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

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
                <MenuItem value="">All Listings</MenuItem>
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="sold">Sold</MenuItem>
                <MenuItem value="cancelled">Cancelled</MenuItem>
              </Select>
            </FormControl>
            <Button onClick={fetchListings} disabled={loading}>
              Refresh
            </Button>
          </Stack>
        </Paper>

        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Listing ID</TableCell>
                <TableCell>Card ID</TableCell>
                <TableCell>Seller</TableCell>
                <TableCell>Price</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Created</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {listings.map(listing => (
                <TableRow key={listing.id} hover>
                  <TableCell>
                    <Typography fontWeight={600}>#{listing.id}</Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {`Card #${listing.cardId}`}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      {listing.sellerUserId}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      {listing.priceCredits} Credits
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      icon={statusIcons[listing.status] ?? <ActiveIcon />}
                      label={
                        listing.status.charAt(0).toUpperCase() +
                        listing.status.slice(1)
                      }
                      color={statusColors[listing.status]}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {formatDate(listing.createdAt.toISOString())}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={1}>
                      <Tooltip title="View Details">
                        <IconButton
                          size="small"
                          onClick={() => handleViewListing(listing)}
                        >
                          <ViewIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Edit Listing">
                        <IconButton
                          size="small"
                          onClick={() => handleEditListing(listing)}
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
          <DialogTitle>Edit Listing #{selectedListing?.id}</DialogTitle>
          <DialogContent>
            <Stack spacing={3} sx={{ mt: 1 }}>
              <FormControl fullWidth>
                <InputLabel>Status</InputLabel>
                <Select
                  value={editStatus}
                  onChange={e => setEditStatus(e.target.value)}
                  label="Status"
                >
                  <MenuItem value="active">Active</MenuItem>
                  <MenuItem value="sold">Sold</MenuItem>
                  <MenuItem value="cancelled">Cancelled</MenuItem>
                </Select>
              </FormControl>
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
            <Button
              onClick={handleUpdateListing}
              variant="contained"
              disabled={updating}
              startIcon={updating ? <CircularProgress size={16} /> : null}
            >
              {updating ? 'Updating...' : 'Update Listing'}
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
          <DialogTitle>Listing Details #{selectedListing?.id}</DialogTitle>
          <DialogContent>
            {selectedListing && (
              <Stack spacing={3} sx={{ mt: 1 }}>
                <Typography>
                  <strong>Card ID:</strong> {selectedListing.cardId}
                </Typography>
                <Typography>
                  <strong>Seller ID:</strong> {selectedListing.sellerUserId}
                </Typography>
                <Typography>
                  <strong>Price:</strong> {selectedListing.priceCredits} Credits
                </Typography>
                <Typography>
                  <strong>Status:</strong> {selectedListing.status}
                </Typography>
                <Typography>
                  <strong>Created At:</strong>{' '}
                  {formatDate(selectedListing.createdAt.toISOString())}
                </Typography>
                <Typography>
                  <strong>Updated At:</strong>{' '}
                  {formatDate(selectedListing.updatedAt.toISOString())}
                </Typography>
              </Stack>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setViewDialogOpen(false)}>Close</Button>
          </DialogActions>
        </Dialog>
      </Stack>
    </Container>
  );
}
