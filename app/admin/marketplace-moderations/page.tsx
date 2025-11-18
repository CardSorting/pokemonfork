'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Container,
  Typography,
  Box,
  Card,
  CardContent,
  CardMedia,
  Button,
  Chip,
  Grid,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  CircularProgress,
  Stack,
  Divider,
  Paper,
  Tabs,
  Tab,
  Pagination,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  CheckCircle as ApproveIcon,
  Cancel as RejectIcon,
  Visibility as ViewIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import { useSession } from 'next-auth/react';

interface MarketplaceListing {
  id: number;
  cardId: number;
  cardCategory: string;
  sellerUserId: string;
  sellerUsername: string;
  priceCredits: number;
  status: string;
  moderationStatus: 'pending' | 'approved' | 'rejected';
  moderationReason?: string;
  moderatedBy?: string;
  moderatedAt?: string;
  createdAt: string;
  cardName?: string;
  imageUrl?: string;
  rarity?: string;
  categoryName?: string;
}

interface ModerationResponse {
  data: MarketplaceListing[];
  total: number;
  limit: number;
  page: number;
  status: string;
}

export default function MarketplaceModerationPage() {
  const { data: session } = useSession();
  const [listings, setListings] = useState<MarketplaceListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [selectedTab, setSelectedTab] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Rejection dialog state
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [selectedListing, setSelectedListing] =
    useState<MarketplaceListing | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const tabs = [
    { label: 'Pending Review', status: 'pending' },
    { label: 'Approved', status: 'approved' },
    { label: 'Rejected', status: 'rejected' },
  ];

  const fetchListings = useCallback(async (page = 1, status = 'pending') => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(
        `/api/admin/marketplace-moderations?status=${status}&limit=10&offset=${
          (page - 1) * 10
        }`,
      );

      if (!response.ok) {
        throw new Error('Failed to fetch listings');
      }

      const data: ModerationResponse = await response.json();
      setListings(data.data);
      setTotalPages(Math.ceil(data.total / data.limit));
      setTotalCount(data.total);
      setCurrentPage(page);
    } catch (err) {
      console.error('Error fetching listings:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch listings');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleModerationAction = async (
    listingId: number,
    action: 'approve' | 'reject',
    reason?: string,
  ) => {
    try {
      setActionLoading(listingId);
      setError(null);

      const response = await fetch('/api/admin/marketplace-moderations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          listingId,
          action,
          reason,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to moderate listing');
      }

      const result = await response.json();
      setSuccess(result.message);

      // Refresh the current tab
      const currentStatus = tabs[selectedTab].status;
      await fetchListings(currentPage, currentStatus);

      // Close rejection dialog if open
      if (action === 'reject') {
        setRejectDialogOpen(false);
        setRejectionReason('');
        setSelectedListing(null);
      }
    } catch (err) {
      console.error('Error moderating listing:', err);
      setError(
        err instanceof Error ? err.message : 'Failed to moderate listing',
      );
    } finally {
      setActionLoading(null);
    }
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setSelectedTab(newValue);
    setCurrentPage(1);
    fetchListings(1, tabs[newValue].status);
  };

  const handlePageChange = (
    event: React.ChangeEvent<unknown>,
    page: number,
  ) => {
    fetchListings(page, tabs[selectedTab].status);
  };

  const openRejectDialog = (listing: MarketplaceListing) => {
    setSelectedListing(listing);
    setRejectionReason('');
    setRejectDialogOpen(true);
  };

  const handleReject = () => {
    if (selectedListing && rejectionReason.trim()) {
      handleModerationAction(
        selectedListing.id,
        'reject',
        rejectionReason.trim(),
      );
    }
  };

  useEffect(() => {
    if (session?.user) {
      fetchListings(1, 'pending');
    }
  }, [session, fetchListings]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'warning';
      case 'approved':
        return 'success';
      case 'rejected':
        return 'error';
      default:
        return 'default';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Stack spacing={3}>
        {/* Header */}
        <Box>
          <Typography variant="h4" fontWeight={800} gutterBottom>
            Marketplace Moderation
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Review and approve ATC card marketplace listings for quality and
            compliance.
          </Typography>
        </Box>

        {/* Alerts */}
        {error && (
          <Alert severity="error" onClose={() => setError(null)}>
            {error}
          </Alert>
        )}
        {success && (
          <Alert severity="success" onClose={() => setSuccess(null)}>
            {success}
          </Alert>
        )}

        {/* Stats */}
        <Grid container spacing={2}>
          <Grid item xs={12} sm={4}>
            <Paper sx={{ p: 2, textAlign: 'center' }}>
              <Typography variant="h4" fontWeight={700} color="warning.main">
                {totalCount}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {tabs[selectedTab].label}
              </Typography>
            </Paper>
          </Grid>
          <Grid item xs={12} sm={4}>
            <Paper sx={{ p: 2, textAlign: 'center' }}>
              <Typography variant="h4" fontWeight={700} color="primary">
                —
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Total Processed
              </Typography>
            </Paper>
          </Grid>
          <Grid item xs={12} sm={4}>
            <Paper sx={{ p: 2, textAlign: 'center' }}>
              <Typography variant="h4" fontWeight={700} color="primary">
                —
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Average Review Time
              </Typography>
            </Paper>
          </Grid>
        </Grid>

        {/* Tabs */}
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={selectedTab} onChange={handleTabChange}>
            {tabs.map((tab, index) => (
              <Tab
                key={tab.status}
                label={`${tab.label} (${
                  index === selectedTab ? totalCount : '—'
                })`}
              />
            ))}
          </Tabs>
        </Box>

        {/* Listings */}
        {loading ? (
          <Box display="flex" justifyContent="center" py={4}>
            <CircularProgress />
          </Box>
        ) : listings.length === 0 ? (
          <Paper sx={{ p: 4, textAlign: 'center' }}>
            <Typography variant="h6" color="text.secondary">
              No {tabs[selectedTab].label.toLowerCase()} listings found.
            </Typography>
          </Paper>
        ) : (
          <Grid container spacing={3}>
            {listings.map(listing => (
              <Grid item xs={12} md={6} lg={4} key={listing.id}>
                <Card
                  sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  {/* Card Image */}
                  {listing.imageUrl && (
                    <CardMedia
                      component="img"
                      height="200"
                      image={listing.imageUrl}
                      alt={listing.cardName || 'Card'}
                      sx={{ objectFit: 'cover' }}
                    />
                  )}

                  <CardContent sx={{ flexGrow: 1 }}>
                    <Stack spacing={2}>
                      {/* Header */}
                      <Box>
                        <Typography variant="h6" fontWeight={600} noWrap>
                          {listing.cardName || 'Unknown Card'}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          by {listing.sellerUsername}
                        </Typography>
                      </Box>

                      {/* Details */}
                      <Stack spacing={1}>
                        <Box display="flex" justifyContent="space-between">
                          <Typography variant="body2" color="text.secondary">
                            Price:
                          </Typography>
                          <Typography variant="body2" fontWeight={600}>
                            {listing.priceCredits} credits
                          </Typography>
                        </Box>
                        <Box display="flex" justifyContent="space-between">
                          <Typography variant="body2" color="text.secondary">
                            Category:
                          </Typography>
                          <Chip
                            label={listing.categoryName || listing.cardCategory}
                            size="small"
                            color={
                              listing.categoryName === 'ATC'
                                ? 'primary'
                                : 'default'
                            }
                          />
                        </Box>
                        <Box display="flex" justifyContent="space-between">
                          <Typography variant="body2" color="text.secondary">
                            Listed:
                          </Typography>
                          <Typography variant="body2">
                            {formatDate(listing.createdAt)}
                          </Typography>
                        </Box>
                        {listing.moderatedAt && (
                          <Box display="flex" justifyContent="space-between">
                            <Typography variant="body2" color="text.secondary">
                              Moderated:
                            </Typography>
                            <Typography variant="body2">
                              {formatDate(listing.moderatedAt)}
                            </Typography>
                          </Box>
                        )}
                      </Stack>

                      {/* Rejection Reason */}
                      {listing.moderationStatus === 'rejected' &&
                        listing.moderationReason && (
                          <Alert severity="error">
                            <Typography variant="caption">
                              <strong>Rejection Reason:</strong>{' '}
                              {listing.moderationReason}
                            </Typography>
                          </Alert>
                        )}

                      {/* Actions */}
                      {listing.moderationStatus === 'pending' && (
                        <Stack direction="row" spacing={1}>
                          <Button
                            variant="contained"
                            color="success"
                            size="small"
                            startIcon={
                              actionLoading === listing.id ? (
                                <CircularProgress size={16} />
                              ) : (
                                <ApproveIcon />
                              )
                            }
                            onClick={() =>
                              handleModerationAction(listing.id, 'approve')
                            }
                            disabled={actionLoading === listing.id}
                            sx={{ flex: 1 }}
                          >
                            Approve
                          </Button>
                          <Button
                            variant="contained"
                            color="error"
                            size="small"
                            startIcon={
                              actionLoading === listing.id ? (
                                <CircularProgress size={16} />
                              ) : (
                                <RejectIcon />
                              )
                            }
                            onClick={() => openRejectDialog(listing)}
                            disabled={actionLoading === listing.id}
                            sx={{ flex: 1 }}
                          >
                            Reject
                          </Button>
                        </Stack>
                      )}

                      {/* Status Chip */}
                      <Box display="flex" justifyContent="center">
                        <Chip
                          label={listing.moderationStatus.toUpperCase()}
                          color={
                            getStatusColor(listing.moderationStatus) as any
                          }
                          size="small"
                        />
                      </Box>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <Box display="flex" justifyContent="center" mt={4}>
            <Pagination
              count={totalPages}
              page={currentPage}
              onChange={handlePageChange}
              color="primary"
            />
          </Box>
        )}
      </Stack>

      {/* Rejection Dialog */}
      <Dialog
        open={rejectDialogOpen}
        onClose={() => setRejectDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Reject Listing</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Please provide a reason for rejecting this listing. This will be
            shown to the seller.
          </Typography>
          <TextField
            autoFocus
            margin="dense"
            label="Rejection Reason"
            fullWidth
            multiline
            rows={3}
            variant="outlined"
            value={rejectionReason}
            onChange={e => setRejectionReason(e.target.value)}
            placeholder="e.g., Inappropriate content, poor quality image, violates community guidelines..."
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleReject}
            color="error"
            variant="contained"
            disabled={!rejectionReason.trim()}
          >
            Reject Listing
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
