'use client';

import { useEffect, useMemo, useState } from 'react';
import { Container, Grid, Card, CardContent, Typography, Stack, Skeleton, TextField, MenuItem, Button, Box, Divider, Tooltip, Dialog, DialogTitle, DialogContent, DialogActions, Alert, Chip } from '@mui/material';
import { useSession } from 'next-auth/react';
import { formatUsd } from '../../../../src/utils/currency';

type Listing = {
  id: number;
  priceCredits: number;
  soldAt?: string | null;
  status?: 'active' | 'sold' | 'canceled';
  createdAt?: string;
  cardType?: string;
};

export default function SellerAnalyticsPage() {
  const { data: session } = useSession();
  const user = session?.user;
  const [loading, setLoading] = useState(true);
  const [soldRows, setSoldRows] = useState<Listing[]>([]);
  const [credits, setCredits] = useState<number | null>(null);
  const [windowPreset, setWindowPreset] = useState<'7' | '30' | '90' | 'custom'>('30');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [activeCount, setActiveCount] = useState<number | null>(null);
  
  // Seller balance states
  const [sellerBalance, setSellerBalance] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [withdrawDialog, setWithdrawDialog] = useState({ open: false, amount: '', paypalEmail: '', busy: false });

  useEffect(() => {
    let mounted = true;
    async function load() {
      if (!user?.id) { setLoading(false); setSoldRows([]); return; }
      setLoading(true);
      try {
        const params = new URLSearchParams({ limit: '500', seller: user.id, status: 'sold', sort: 'new' });
        const res = await fetch(`/api/marketplace?${params.toString()}`);
        const data = await res.json();
        const rows: Listing[] = Array.isArray(data?.data) ? data.data : [];
        if (mounted) setSoldRows(rows);
      } catch {
        if (mounted) setSoldRows([]);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    async function loadCredits() {
      try {
        const res = await fetch('/api/credits');
        const data = await res.json();
        setCredits(typeof data?.credits === 'number' ? data.credits : null);
      } catch {
        setCredits(null);
      }
    }
    async function loadActiveCount() {
      if (!user?.id) { setActiveCount(null); return; }
      try {
        const params = new URLSearchParams({ limit: '1', seller: user.id, status: 'active' });
        const res = await fetch(`/api/marketplace?${params.toString()}`);
        const data = await res.json();
        setActiveCount(Number(data?.total || 0));
      } catch {
        setActiveCount(null);
      }
    }
    async function loadSellerBalance() {
      if (!user?.id) return;
      try {
        const [balanceRes, withdrawalsRes] = await Promise.all([
          fetch('/api/seller/balance'),
          fetch('/api/seller/withdraw')
        ]);
        
        if (balanceRes.ok) {
          const balanceData = await balanceRes.json();
          if (mounted) {
            setSellerBalance(balanceData.balance);
            setTransactions(balanceData.transactions);
          }
        }
        
        if (withdrawalsRes.ok) {
          const withdrawalsData = await withdrawalsRes.json();
          if (mounted) setWithdrawals(withdrawalsData.withdrawals);
        }
      } catch (error) {
        console.error('Failed to load seller balance:', error);
      }
    }

    loadCredits();
    load();
    loadActiveCount();
    loadSellerBalance();
    const t = setInterval(() => {
      load();
      loadSellerBalance();
    }, 30000);
    return () => { mounted = false; clearInterval(t); };
  }, [user?.id]);

  const { rowsInWindow, soldCount, gross, net, avg, avgDaysToSell, dailySeries, maxDailyGross, topTypes } = useMemo(() => {
    let startMs: number;
    let endMs: number;
    const now = new Date();
    if (windowPreset === 'custom' && startDate && endDate) {
      startMs = new Date(startDate).getTime();
      endMs = new Date(endDate).getTime() + 24 * 60 * 60 * 1000 - 1;
    } else {
      const days = parseInt(windowPreset, 10);
      startMs = now.getTime() - days * 24 * 60 * 60 * 1000;
      endMs = now.getTime();
    }
    const within = soldRows.filter(r => r.soldAt && (() => { const t = new Date(r.soldAt!).getTime(); return t >= startMs && t <= endMs; })());
    const soldCount = within.length;
    const gross = within.reduce((sum, r) => sum + r.priceCredits, 0);
    const fee = Math.floor(gross * 0.10);
    const net = gross - fee;
    const avg = soldCount ? Math.round(gross / soldCount) : 0;
    const avgDaysToSell = (() => {
      const withCreated = within.filter(r => r.createdAt && r.soldAt);
      if (withCreated.length === 0) return 0;
      const totalDays = withCreated.reduce((sum, r) => sum + Math.max(0, (new Date(r.soldAt!).getTime() - new Date(r.createdAt!).getTime()) / (24 * 60 * 60 * 1000)), 0);
      return Math.round(totalDays / withCreated.length);
    })();
    const byDay: Record<string, number> = {};
    within.forEach(r => {
      const d = new Date(r.soldAt!);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      byDay[key] = (byDay[key] || 0) + r.priceCredits;
    });
    const series = Object.entries(byDay)
      .sort((a, b) => a[0] < b[0] ? -1 : 1)
      .map(([date, total]) => ({ date, total }));
    const maxDailyGross = series.reduce((m, s) => Math.max(m, s.total), 0) || 1;
    const typeMap: Record<string, { revenue: number; count: number }> = {};
    within.forEach(r => {
      const t = r.cardType || 'Unknown';
      if (!typeMap[t]) typeMap[t] = { revenue: 0, count: 0 };
      typeMap[t].revenue += r.priceCredits;
      typeMap[t].count += 1;
    });
    const topTypes = Object.entries(typeMap)
      .sort((a, b) => b[1].revenue - a[1].revenue)
      .slice(0, 5)
      .map(([type, v]) => ({ type, ...v }));
    return { rowsInWindow: within, soldCount, gross, net, avg, avgDaysToSell, dailySeries: series, maxDailyGross, topTypes };
  }, [soldRows, windowPreset, startDate, endDate]);

  function exportCsv() {
    const headers = ['id', 'soldAt', 'priceCredits', 'cardType'];
    const body = rowsInWindow.map(r => [r.id, r.soldAt || '', r.priceCredits, r.cardType || ''].join(','));
    const csv = [headers.join(','), ...body].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sales.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  const handleWithdrawRequest = async () => {
    if (!withdrawDialog.amount || !withdrawDialog.paypalEmail) return;
    
    setWithdrawDialog(prev => ({ ...prev, busy: true }));
    
    try {
      const response = await fetch('/api/seller/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: withdrawDialog.amount,
          paypalEmail: withdrawDialog.paypalEmail
        })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        // Refresh balance data
        const balanceRes = await fetch('/api/seller/balance');
        const withdrawalsRes = await fetch('/api/seller/withdraw');
        
        if (balanceRes.ok) {
          const balanceData = await balanceRes.json();
          setSellerBalance(balanceData.balance);
          setTransactions(balanceData.transactions);
        }
        
        if (withdrawalsRes.ok) {
          const withdrawalsData = await withdrawalsRes.json();
          setWithdrawals(withdrawalsData.withdrawals);
        }
        
        setWithdrawDialog({ open: false, amount: '', paypalEmail: '', busy: false });
      } else {
        alert(data.error || 'Withdrawal request failed');
      }
    } catch (error) {
      console.error('Withdrawal request error:', error);
      alert('Withdrawal request failed');
    } finally {
      setWithdrawDialog(prev => ({ ...prev, busy: false }));
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 2 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Typography variant="h5" fontWeight={800}>Dashboard Analytics</Typography>
        <Stack direction="row" alignItems="center" spacing={1} sx={{ flexWrap: 'wrap' }}>
          <TextField size="small" select label="Window" value={windowPreset} onChange={(e) => setWindowPreset(e.target.value as any)} sx={{ minWidth: 160 }}>
            <MenuItem value={'7'}>Last 7 days</MenuItem>
            <MenuItem value={'30'}>Last 30 days</MenuItem>
            <MenuItem value={'90'}>Last 90 days</MenuItem>
            <MenuItem value={'custom'}>Custom</MenuItem>
          </TextField>
          {windowPreset === 'custom' && (
            <Stack direction="row" spacing={1}>
              <TextField size="small" type="date" label="Start" InputLabelProps={{ shrink: true }} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              <TextField size="small" type="date" label="End" InputLabelProps={{ shrink: true }} value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </Stack>
          )}
          <Button variant="outlined" onClick={exportCsv}>Export CSV</Button>
        </Stack>
      </Stack>

      {!user?.id && (
        <Card>
          <CardContent>
            <Typography>Please sign in to view analytics.</Typography>
          </CardContent>
        </Card>
      )}

      {/* Seller Balance Section */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12}>
          <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>Seller Balance</Typography>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ bgcolor: 'success.main', color: 'success.contrastText' }}>
            <CardContent>
              <Typography variant="overline" color="inherit">Available Balance</Typography>
              <Typography variant="h5" fontWeight={700}>
                {sellerBalance ? formatUsd(parseFloat(sellerBalance.availableBalance)) : '—'}
              </Typography>
              <Button 
                variant="contained" 
                color="inherit" 
                size="small" 
                sx={{ mt: 1, bgcolor: 'rgba(255,255,255,0.2)', '&:hover': { bgcolor: 'rgba(255,255,255,0.3)' } }}
                onClick={() => setWithdrawDialog({ ...withdrawDialog, open: true })}
                disabled={!sellerBalance || parseFloat(sellerBalance.availableBalance) < 1.00}
              >
                Withdraw
              </Button>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="overline" color="text.secondary">Pending Balance</Typography>
              <Typography variant="h6">
                {sellerBalance ? formatUsd(parseFloat(sellerBalance.pendingBalance)) : '—'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="overline" color="text.secondary">Total Earnings</Typography>
              <Typography variant="h6">
                {sellerBalance ? formatUsd(parseFloat(sellerBalance.totalEarnings)) : '—'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="overline" color="text.secondary">Pending Withdrawals</Typography>
              <Typography variant="h6">
                {withdrawals.filter(w => w.status === 'pending' || w.status === 'processing').length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Analytics Section */}
      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid item xs={12}>
          <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>Sales Analytics</Typography>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="overline" color="text.secondary">Available Credits</Typography>
              <Typography variant="h6">{credits ?? (loading ? <Skeleton width={80} /> : '—')}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="overline" color="text.secondary">Units Sold</Typography>
              <Typography variant="h6">{loading ? <Skeleton width={40} /> : soldCount}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="overline" color="text.secondary">Gross Sales</Typography>
              <Typography variant="h6">{loading ? <Skeleton width={80} /> : `${gross} credits`}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="overline" color="text.secondary">Estimated Net</Typography>
              <Typography variant="h6">{loading ? <Skeleton width={80} /> : `${net} credits`}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="overline" color="text.secondary">Average Sale</Typography>
              <Typography variant="h6">{loading ? <Skeleton width={60} /> : `${avg} credits`}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="overline" color="text.secondary">Avg Days to Sell</Typography>
              <Typography variant="h6">{loading ? <Skeleton width={60} /> : `${avgDaysToSell} days`}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="overline" color="text.secondary">Active Listings</Typography>
              <Typography variant="h6">{activeCount ?? (loading ? <Skeleton width={50} /> : '—')}</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>Revenue by Day</Typography>
              {loading ? (
                <Skeleton height={180} />
              ) : dailySeries.length === 0 ? (
                <Typography variant="body2" color="text.secondary">No sales in the selected window.</Typography>
              ) : (
                <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 0.75, height: 180, px: 1 }}>
                  {dailySeries.map(s => (
                    <Tooltip key={s.date} title={`${s.date}: ${s.total} credits`}>
                      <Box sx={{ width: 10, bgcolor: 'primary.main', borderRadius: 0.5, height: `${Math.max(4, Math.round((s.total / maxDailyGross) * 100))}%` }} />
                    </Tooltip>
                  ))}
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>Top Types</Typography>
              {loading ? (
                <Skeleton height={160} />
              ) : topTypes.length === 0 ? (
                <Typography variant="body2" color="text.secondary">No data.</Typography>
              ) : (
                <Stack divider={<Divider flexItem />} spacing={1}>
                  {topTypes.map(t => (
                    <Stack key={t.type} direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="body2">{t.type}</Typography>
                      <Typography variant="body2">{t.count} sold · {t.revenue} credits</Typography>
                    </Stack>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Withdrawal Dialog */}
      <Dialog open={withdrawDialog.open} onClose={() => !withdrawDialog.busy && setWithdrawDialog({ open: false, amount: '', paypalEmail: '', busy: false })} maxWidth="sm" fullWidth>
        <DialogTitle>Request Withdrawal</DialogTitle>
        <DialogContent>
          <Stack spacing={3} sx={{ mt: 1 }}>
            <Alert severity="info">
              Minimum withdrawal amount is $1.00. Processing takes 1-3 business days.
            </Alert>
            
            <TextField
              label="Withdrawal Amount (USD)"
              type="number"
              fullWidth
              value={withdrawDialog.amount}
              onChange={(e) => setWithdrawDialog({ ...withdrawDialog, amount: e.target.value })}
              inputProps={{ min: 1, max: sellerBalance ? parseFloat(sellerBalance.availableBalance) : 0, step: 0.01 }}
              helperText={sellerBalance ? `Available: ${formatUsd(parseFloat(sellerBalance.availableBalance))}` : ''}
            />
            
            <TextField
              label="PayPal Email"
              type="email"
              fullWidth
              value={withdrawDialog.paypalEmail}
              onChange={(e) => setWithdrawDialog({ ...withdrawDialog, paypalEmail: e.target.value })}
              helperText="Enter the email address associated with your PayPal account"
            />
            
            <Box sx={{ bgcolor: 'background.default', p: 2, borderRadius: 1 }}>
              <Typography variant="body2" color="text.secondary">
                • Withdrawals are processed via PayPal
              </Typography>
              <Typography variant="body2" color="text.secondary">
                • 10% platform fee has already been deducted
              </Typography>
              <Typography variant="body2" color="text.secondary">
                • You'll receive an email confirmation when processed
              </Typography>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => setWithdrawDialog({ open: false, amount: '', paypalEmail: '', busy: false })} 
            disabled={withdrawDialog.busy}
          >
            Cancel
          </Button>
          <Button 
            variant="contained" 
            onClick={handleWithdrawRequest}
            disabled={withdrawDialog.busy || !withdrawDialog.amount || !withdrawDialog.paypalEmail || parseFloat(withdrawDialog.amount) < 1}
          >
            {withdrawDialog.busy ? 'Processing...' : 'Request Withdrawal'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Recent Withdrawals */}
      {withdrawals.length > 0 && (
        <Box sx={{ mt: 3 }}>
          <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>Recent Withdrawal Requests</Typography>
          <Card>
            <CardContent>
              <Stack spacing={2}>
                {withdrawals.slice(0, 5).map((withdrawal: any) => (
                  <Box key={withdrawal.id} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1 }}>
                    <Box>
                      <Typography variant="body2" fontWeight={600}>
                        {formatUsd(parseFloat(withdrawal.amount))} → {withdrawal.paypalEmail}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {new Date(withdrawal.requestedAt).toLocaleDateString()}
                      </Typography>
                    </Box>
                    <Chip 
                      label={withdrawal.status} 
                      size="small"
                      color={
                        withdrawal.status === 'completed' ? 'success' :
                        withdrawal.status === 'processing' ? 'warning' :
                        withdrawal.status === 'failed' ? 'error' : 'default'
                      }
                    />
                  </Box>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Box>
      )}
    </Container>
  );
}


