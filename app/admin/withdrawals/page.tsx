'use client';

import { useEffect, useState } from 'react';
import {
  Container,
  Typography,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Chip,
  Stack,
  Box,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  CircularProgress,
  Tabs,
  Tab,
  TextField,
  Paper,
} from '@mui/material';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { formatUsd } from '../../../src/utils/currency';

interface WithdrawalRequest {
  id: number;
  userId: string;
  amount: string;
  paypalEmail: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  paypalPayoutId?: string;
  notes?: string;
  requestedAt: string;
  processedAt?: string;
  completedAt?: string;
}

export default function AdminWithdrawalsPage() {
  const { data: session } = useSession();
  const user = session?.user;
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [selectedTab, setSelectedTab] = useState(0);
  const [reviewDialog, setReviewDialog] = useState<{
    open: boolean;
    withdrawal: WithdrawalRequest | null;
    action: 'approve' | 'reject' | null;
    notes: string;
    busy: boolean;
  }>({
    open: false,
    withdrawal: null,
    action: null,
    notes: '',
    busy: false,
  });

  // Check if user is admin (you can implement your own admin check logic)
  const isAdmin =
    user?.email === process.env.NEXT_PUBLIC_ADMIN_EMAIL ||
    user?.id === process.env.NEXT_PUBLIC_ADMIN_USER_ID;

  useEffect(() => {
    if (!user) return;
    if (!isAdmin) {
      router.push('/');
      return;
    }
    loadWithdrawals();
  }, [user, isAdmin, router]);

  const loadWithdrawals = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/withdrawals');
      if (response.ok) {
        const data = await response.json();
        setWithdrawals(data.withdrawals || []);
      }
    } catch (error) {
      console.error('Failed to load withdrawals:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleReviewWithdrawal = async () => {
    if (!reviewDialog.withdrawal || !reviewDialog.action) return;

    setReviewDialog(prev => ({ ...prev, busy: true }));

    try {
      const response = await fetch('/api/admin/withdrawals/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          withdrawalId: reviewDialog.withdrawal.id,
          action: reviewDialog.action,
          notes: reviewDialog.notes,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        await loadWithdrawals(); // Refresh the list
        setReviewDialog({
          open: false,
          withdrawal: null,
          action: null,
          notes: '',
          busy: false,
        });
      } else {
        alert(data.error || 'Failed to process withdrawal');
      }
    } catch (error) {
      console.error('Error processing withdrawal:', error);
      alert('Failed to process withdrawal');
    } finally {
      setReviewDialog(prev => ({ ...prev, busy: false }));
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'warning';
      case 'processing':
        return 'info';
      case 'completed':
        return 'success';
      case 'failed':
        return 'error';
      case 'cancelled':
        return 'default';
      default:
        return 'default';
    }
  };

  const filterWithdrawals = (status?: string) => {
    if (!status) return withdrawals;
    return withdrawals.filter(w => w.status === status);
  };

  const getTabWithdrawals = () => {
    switch (selectedTab) {
      case 0:
        return filterWithdrawals('pending');
      case 1:
        return filterWithdrawals('processing');
      case 2:
        return filterWithdrawals('completed');
      case 3:
        return filterWithdrawals('failed');
      case 4:
        return withdrawals; // All
      default:
        return withdrawals;
    }
  };

  if (!user) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Alert severity="info">
          Please sign in to access the admin dashboard.
        </Alert>
      </Container>
    );
  }

  if (!isAdmin) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Alert severity="error">
          Access denied. Admin privileges required.
        </Alert>
      </Container>
    );
  }

  const tabData = [
    { label: 'Pending', count: filterWithdrawals('pending').length },
    { label: 'Processing', count: filterWithdrawals('processing').length },
    { label: 'Completed', count: filterWithdrawals('completed').length },
    { label: 'Failed', count: filterWithdrawals('failed').length },
    { label: 'All', count: withdrawals.length },
  ];

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack spacing={3}>
        <Box>
          <Typography variant="h4" fontWeight={800} gutterBottom>
            Withdrawal Management
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Review and process seller withdrawal requests
          </Typography>
        </Box>

        {/* Summary Cards */}
        <Stack direction="row" spacing={2} sx={{ overflowX: 'auto' }}>
          {tabData.map((tab, index) => (
            <Card
              key={tab.label}
              sx={{
                minWidth: 120,
                bgcolor:
                  selectedTab === index ? 'primary.main' : 'background.paper',
                color:
                  selectedTab === index
                    ? 'primary.contrastText'
                    : 'text.primary',
                cursor: 'pointer',
              }}
              onClick={() => setSelectedTab(index)}
            >
              <CardContent sx={{ textAlign: 'center', py: 2 }}>
                <Typography variant="h6" fontWeight={700}>
                  {tab.count}
                </Typography>
                <Typography variant="caption">{tab.label}</Typography>
              </CardContent>
            </Card>
          ))}
        </Stack>

        {/* Withdrawals Table */}
        <Card>
          <CardContent>
            <Tabs
              value={selectedTab}
              onChange={(_, newValue) => setSelectedTab(newValue)}
              sx={{ mb: 2 }}
            >
              {tabData.map((tab, index) => (
                <Tab key={tab.label} label={`${tab.label} (${tab.count})`} />
              ))}
            </Tabs>

            {loading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                <CircularProgress />
              </Box>
            ) : (
              <TableContainer component={Paper} variant="outlined">
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Withdrawal ID</TableCell>
                      <TableCell>User ID</TableCell>
                      <TableCell>Amount</TableCell>
                      <TableCell>PayPal Email</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Requested</TableCell>
                      <TableCell>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {getTabWithdrawals().map(withdrawal => (
                      <TableRow key={withdrawal.id} hover>
                        <TableCell>{withdrawal.id}</TableCell>
                        <TableCell
                          sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}
                        >
                          {withdrawal.userId.slice(0, 8)}...
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600}>
                            {formatUsd(parseFloat(withdrawal.amount))}
                          </Typography>
                        </TableCell>
                        <TableCell>{withdrawal.paypalEmail}</TableCell>
                        <TableCell>
                          <Chip
                            label={withdrawal.status}
                            color={getStatusColor(withdrawal.status) as any}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>
                          {new Date(
                            withdrawal.requestedAt,
                          ).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={1}>
                            {withdrawal.status === 'pending' && (
                              <>
                                <Button
                                  size="small"
                                  variant="contained"
                                  color="success"
                                  onClick={() =>
                                    setReviewDialog({
                                      open: true,
                                      withdrawal,
                                      action: 'approve',
                                      notes: '',
                                      busy: false,
                                    })
                                  }
                                >
                                  Approve
                                </Button>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  color="error"
                                  onClick={() =>
                                    setReviewDialog({
                                      open: true,
                                      withdrawal,
                                      action: 'reject',
                                      notes: '',
                                      busy: false,
                                    })
                                  }
                                >
                                  Reject
                                </Button>
                              </>
                            )}
                            {withdrawal.paypalPayoutId && (
                              <Typography
                                variant="caption"
                                color="text.secondary"
                              >
                                Payout: {withdrawal.paypalPayoutId.slice(0, 8)}
                                ...
                              </Typography>
                            )}
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))}
                    {getTabWithdrawals().length === 0 && (
                      <TableRow>
                        <TableCell
                          colSpan={7}
                          sx={{ textAlign: 'center', py: 4 }}
                        >
                          <Typography color="text.secondary">
                            No withdrawals found for this category
                          </Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </CardContent>
        </Card>
      </Stack>

      {/* Review Dialog */}
      <Dialog
        open={reviewDialog.open}
        onClose={() =>
          !reviewDialog.busy &&
          setReviewDialog({
            open: false,
            withdrawal: null,
            action: null,
            notes: '',
            busy: false,
          })
        }
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {reviewDialog.action === 'approve'
            ? 'Approve Withdrawal'
            : 'Reject Withdrawal'}
        </DialogTitle>
        <DialogContent>
          {reviewDialog.withdrawal && (
            <Stack spacing={3} sx={{ mt: 1 }}>
              <Alert
                severity={
                  reviewDialog.action === 'approve' ? 'success' : 'warning'
                }
              >
                {reviewDialog.action === 'approve'
                  ? 'This will automatically process the PayPal payout to the seller.'
                  : "This will reject the withdrawal and return funds to the seller's available balance."}
              </Alert>

              <Box>
                <Typography variant="subtitle2">Withdrawal Details:</Typography>
                <Typography variant="body2">
                  ID: {reviewDialog.withdrawal.id}
                </Typography>
                <Typography variant="body2">
                  Amount:{' '}
                  {formatUsd(parseFloat(reviewDialog.withdrawal.amount))}
                </Typography>
                <Typography variant="body2">
                  PayPal Email: {reviewDialog.withdrawal.paypalEmail}
                </Typography>
                <Typography variant="body2">
                  User: {reviewDialog.withdrawal.userId}
                </Typography>
              </Box>

              <TextField
                label="Admin Notes (Optional)"
                multiline
                rows={3}
                fullWidth
                value={reviewDialog.notes}
                onChange={e =>
                  setReviewDialog({ ...reviewDialog, notes: e.target.value })
                }
                placeholder="Add any notes about this decision..."
              />
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() =>
              setReviewDialog({
                open: false,
                withdrawal: null,
                action: null,
                notes: '',
                busy: false,
              })
            }
            disabled={reviewDialog.busy}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            color={reviewDialog.action === 'approve' ? 'success' : 'error'}
            onClick={handleReviewWithdrawal}
            disabled={reviewDialog.busy}
          >
            {reviewDialog.busy
              ? 'Processing...'
              : reviewDialog.action === 'approve'
              ? 'Approve & Payout'
              : 'Reject'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
