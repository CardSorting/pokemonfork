'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Container, Grid, Card, CardContent, Typography, Button, Stack, Chip, Skeleton, Dialog, DialogTitle, DialogContent, DialogActions, Avatar, Tooltip, Tabs, Tab, TextField, MenuItem, Checkbox, FormControlLabel, Box, Pagination } from '@mui/material';
import { useSession } from 'next-auth/react';
import { 
  CardDisplayWrapper, 
  LazyCardRenderer, 
  useCardLoadingState, 
  normalizeCardData,
  CardData 
} from '@components/CardDisplayWrapper';

interface Listing extends CardData {
  // Marketplace-specific fields
  id: number; // listing ID
  priceCredits: number;
  priceUsd: string;
  sellerUserId: string;
  sellerUsername?: string;
  createdAt: string;
  status?: 'active' | 'sold' | 'canceled';
  soldAt?: string | null;
}



export default function ManageMarketplaceListingsPage() {
  const { data: session } = useSession();
  const user = session?.user;
  const [activeTab, setActiveTab] = useState<'active' | 'sold' | 'canceled'>('active');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'new'|'price_asc'|'price_desc'>('new');
  const [myListings, setMyListings] = useState<Listing[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [confirmDialog, setConfirmDialog] = useState<{ open: boolean, listing: Listing | null, busy: boolean }>({ open: false, listing: null, busy: false });
  const [editId, setEditId] = useState<number | null>(null);
  const [editPrice, setEditPrice] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkDialog, setBulkDialog] = useState<{ open: boolean, price: string, busy: boolean }>({ open: false, price: '', busy: false });
  const [bulkCancelDialog, setBulkCancelDialog] = useState<{ open: boolean, busy: boolean }>({ open: false, busy: false });
  
  // Use the new card loading hook
  const { handleCardLoad, isCardLoaded } = useCardLoadingState();

  useEffect(() => {
    let mounted = true;
    async function loadMine() {
      if (!user?.id) { setMyListings(null); setLoading(false); return; }
      setLoading(true);
      try {
        const params = new URLSearchParams({ limit: '24', offset: String((page - 1) * 24), seller: user.id, status: activeTab });
        if (search.trim()) params.set('search', search.trim());
        if (sort) params.set('sort', sort);
        const res = await fetch(`/api/marketplace?${params.toString()}`);
        const data = await res.json();
        if (mounted) {
          setTotal(Number(data?.total || 0));
          // Normalize the card data for consistent field naming
          const normalizedListings = Array.isArray(data?.data) 
            ? data.data.map((listing: any) => ({
                ...normalizeCardData(listing),
                // Keep marketplace-specific fields
                id: listing.id,
                priceCredits: listing.priceCredits,
                priceUsd: listing.priceUsd,
                sellerUserId: listing.sellerUserId,
                sellerUsername: listing.sellerUsername,
                createdAt: listing.createdAt,
                status: listing.status,
                soldAt: listing.soldAt
              }))
            : [];
          setMyListings(normalizedListings);
        }
      } catch {
        if (mounted) setMyListings([]);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadMine();
    const t = setInterval(loadMine, 20000);
    return () => { mounted = false; clearInterval(t); };
  }, [user?.id, activeTab, search, sort, page]);

  // Reset page when filters change
  useEffect(() => { setPage(1); }, [activeTab, search, sort]);

  // Clear selections and inline edit state on context changes
  useEffect(() => {
    setSelectedIds([]);
    setEditId(null);
    setEditPrice('');
  }, [activeTab, search, page]);



  return (
    <Container maxWidth="lg" sx={{ py: 2 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Typography variant="h5" fontWeight={800}>Manage Listings</Typography>
        <Stack direction="row" spacing={1}>
          <Button component={Link} href="/marketplace/manage/create" variant="contained">Create New Listing</Button>
        </Stack>
      </Stack>

      {!user?.id && (
        <Card>
          <CardContent>
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Typography>Please sign in to manage your listings.</Typography>
              <Button component={Link} href="/handler/sign-in" variant="contained">Sign In</Button>
            </Stack>
          </CardContent>
        </Card>
      )}

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Stack direction="row" alignItems="center" spacing={2} sx={{ flexWrap: 'wrap' }}>
            <Tabs value={activeTab} onChange={(_, v) => setActiveTab(v)}>
              <Tab value="active" label="Active" />
              <Tab value="sold" label="Sold" />
              <Tab value="canceled" label="Canceled" />
            </Tabs>
            <Box sx={{ flexGrow: 1 }} />
            <TextField size="small" placeholder="Search name" value={search} onChange={(e) => setSearch(e.target.value)} />
            <TextField size="small" select label="Sort" value={sort} onChange={(e) => setSort(e.target.value as any)} sx={{ minWidth: 180 }}>
              <MenuItem value="new">Newest</MenuItem>
              <MenuItem value="price_asc">Price: Low to High</MenuItem>
              <MenuItem value="price_desc">Price: High to Low</MenuItem>
            </TextField>
            {activeTab === 'active' && (
              <>
                <Button disabled={selectedIds.length === 0} onClick={() => setBulkDialog({ open: true, price: '', busy: false })}>Bulk Update Price</Button>
                <Button color="error" disabled={selectedIds.length === 0} onClick={() => setBulkCancelDialog({ open: true, busy: false })}>Cancel Selected</Button>
              </>
            )}
          </Stack>
        </CardContent>
      </Card>

      <Grid container spacing={3} sx={{ mt: 1 }}>
        {loading ? (
          Array.from({ length: 8 }).map((_, idx) => (
            <Grid item xs={12} sm={6} md={4} lg={3} key={`sk-${idx}`}>
              <Card>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: '#f8f9fa' }}>
                  <Skeleton variant="rectangular" width={200} height={280} sx={{ borderRadius: 1 }} />
                </div>
                <CardContent>
                  <Skeleton width="60%" height={24} sx={{ mb: 1 }} />
                  <Skeleton width="40%" height={20} />
                </CardContent>
              </Card>
            </Grid>
          ))
        ) : (myListings && myListings.length > 0 ? (
          myListings.map((l) => (
            <Grid item xs={12} sm={6} md={4} lg={3} key={`mine-${l.id}`}>
              <LazyCardRenderer
                card={l}
                isLoaded={isCardLoaded(l.id)}
                onLoad={() => handleCardLoad(l.id)}
              >
                <Card sx={{ position: 'relative' }}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={selectedIds.includes(l.id)}
                        onChange={(e) => {
                          setSelectedIds(prev => e.target.checked ? [...prev, l.id] : prev.filter(id => id !== l.id));
                        }}
                      />
                    }
                    label=""
                    sx={{ position: 'absolute', top: 8, left: 8, zIndex: 1 }}
                  />
                  
                  <Box
                    sx={{
                      p: 1,
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      minHeight: 300,
                      backgroundColor: '#f8f9fa'
                    }}
                  >
                    <CardDisplayWrapper card={l} />
                  </Box>
                  
                  <CardContent>
                    <Stack spacing={1}>
                      <Typography variant="h6" sx={{ fontSize: '1rem' }}>{l.name}</Typography>
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ flexWrap: 'wrap' }}>
                        <Chip size="small" label={l.type} />
                        {editId === l.id ? (
                          <Stack direction="row" spacing={1} alignItems="center">
                            <TextField size="small" type="number" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} sx={{ width: 80 }} />
                            <Button size="small" variant="contained" onClick={async () => {
                              const next = parseFloat(editPrice);
                              if (!Number.isFinite(next) || next <= 0) return;
                              try {
                                const res = await fetch(`/api/marketplace/${l.id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'update_price', priceUsd: next }) });
                                if (res.ok) {
                                  setMyListings(prev => (prev || []).map(x => x.id === l.id ? { ...x, priceUsd: next.toFixed(2) } : x));
                                  setEditId(null);
                                  setEditPrice('');
                                }
                              } catch {}
                            }}>Save</Button>
                            <Button size="small" onClick={() => { setEditId(null); setEditPrice(''); }}>Cancel</Button>
                          </Stack>
                        ) : (
                          <Chip size="small" color="success" label={`$${l.priceUsd}`} />
                        )}
                        {l.status && l.status !== 'active' && <Chip size="small" label={l.status} />}
                      </Stack>
                      <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
                        <Button component={Link} href={`/marketplace/${l.id}`} variant="outlined" size="small">View Public</Button>
                        {activeTab === 'active' && (
                          <>
                            {editId === l.id ? null : (
                              <Button variant="text" size="small" onClick={() => { setEditId(l.id); setEditPrice(String(l.priceUsd)); }}>Edit Price</Button>
                            )}
                            <Button variant="text" size="small" color="error" onClick={() => setConfirmDialog({ open: true, listing: l, busy: false })}>Cancel</Button>
                          </>
                        )}
                      </Stack>
                    </Stack>
                  </CardContent>
                </Card>
              </LazyCardRenderer>
            </Grid>
          ))
        ) : (
          <Grid item xs={12}>
            <Typography variant="body2" color="text.secondary">{activeTab === 'active' ? 'You have no active listings.' : activeTab === 'sold' ? 'No sold listings yet.' : 'No canceled listings.'}</Typography>
          </Grid>
        ))}
      </Grid>

      {!!total && (
        <Stack alignItems="center" sx={{ mt: 3 }}>
          <Pagination count={Math.ceil(total / 24)} page={page} onChange={(_, p) => setPage(p)} color="primary" />
        </Stack>
      )}

      <Dialog open={confirmDialog.open} onClose={() => !confirmDialog.busy && setConfirmDialog({ open: false, listing: null, busy: false })}>
        <DialogTitle>Cancel Listing</DialogTitle>
        <DialogContent>
          <Typography variant="body2">Cancel listing for {confirmDialog.listing?.cardName}? This cannot be undone.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDialog({ open: false, listing: null, busy: false })} disabled={confirmDialog.busy}>Close</Button>
          <Button
            variant="contained"
            color="error"
            onClick={async () => {
              if (!confirmDialog.listing) return;
              setConfirmDialog(prev => ({ ...prev, busy: true }));
              try {
                const res = await fetch(`/api/marketplace/${confirmDialog.listing.id}`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ action: 'cancel' }),
                });
                if (res.ok) {
                  setMyListings(prev => (prev || []).filter(x => x.id !== confirmDialog.listing!.id));
                  setConfirmDialog({ open: false, listing: null, busy: false });
                } else {
                  const d = await res.json().catch(() => ({}));
                  alert(d?.error || 'Cancel failed');
                  setConfirmDialog(prev => ({ ...prev, busy: false }));
                }
              } catch {
                setConfirmDialog(prev => ({ ...prev, busy: false }));
              }
            }}
            disabled={confirmDialog.busy}
          >
            {confirmDialog.busy ? 'Canceling…' : 'Confirm Cancel'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={bulkDialog.open} onClose={() => !bulkDialog.busy && setBulkDialog({ open: false, price: '', busy: false })}>
        <DialogTitle>Bulk Update Price</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 2 }}>Update price for {selectedIds.length} selected listing(s).</Typography>
          <TextField autoFocus size="small" label="New Price" type="number" value={bulkDialog.price} onChange={(e) => setBulkDialog(prev => ({ ...prev, price: e.target.value }))} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBulkDialog({ open: false, price: '', busy: false })} disabled={bulkDialog.busy}>Close</Button>
          <Button
            variant="contained"
                          onClick={async () => {
                const next = parseFloat(bulkDialog.price);
                if (!Number.isFinite(next) || next <= 0) return;
                setBulkDialog(prev => ({ ...prev, busy: true }));
                try {
                  for (const id of selectedIds) {
                    await fetch(`/api/marketplace/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'update_price', priceUsd: next }) });
                  }
                  setMyListings(prev => (prev || []).map(x => selectedIds.includes(x.id) ? { ...x, priceUsd: next.toFixed(2) } : x));
                  setBulkDialog({ open: false, price: '', busy: false });
                } catch {
                  setBulkDialog(prev => ({ ...prev, busy: false }));
                }
              }}
            disabled={bulkDialog.busy}
          >
            {bulkDialog.busy ? 'Updating…' : 'Apply'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={bulkCancelDialog.open} onClose={() => !bulkCancelDialog.busy && setBulkCancelDialog({ open: false, busy: false })}>
        <DialogTitle>Cancel Selected Listings</DialogTitle>
        <DialogContent>
          <Typography variant="body2">Cancel {selectedIds.length} selected listing(s)? This cannot be undone.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBulkCancelDialog({ open: false, busy: false })} disabled={bulkCancelDialog.busy}>Close</Button>
          <Button
            variant="contained"
            color="error"
            onClick={async () => {
              setBulkCancelDialog(prev => ({ ...prev, busy: true }));
              try {
                for (const id of selectedIds) {
                  await fetch(`/api/marketplace/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'cancel' }) });
                }
                setMyListings(prev => (prev || []).filter(x => !selectedIds.includes(x.id)));
                setSelectedIds([]);
                setBulkCancelDialog({ open: false, busy: false });
              } catch {
                setBulkCancelDialog(prev => ({ ...prev, busy: false }));
              }
            }}
            disabled={bulkCancelDialog.busy}
          >
            {bulkCancelDialog.busy ? 'Canceling…' : 'Confirm Cancel'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}


