'use client';

import { useEffect, useState } from 'react';
import { Container, Grid, Card, CardContent, Typography, Button, Stack, Chip, TextField, MenuItem, Skeleton, Divider, ToggleButtonGroup, ToggleButton, Dialog, DialogTitle, DialogContent, DialogActions, Box, Avatar, Tooltip, Pagination, Drawer, useMediaQuery } from '@mui/material';
import Link from 'next/link';
import { useUser } from '@stackframe/stack';

type Listing = {
  id: number;
  cardId: number;
  priceCredits: number;
  sellerUserId: string;
  sellerUsername?: string;
  createdAt: string;
  cardName: string;
  cardType: string;
  primaryImage?: string;
  primaryThumb?: string;
};

export default function MarketplacePage() {
  const user = useUser();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'new'|'price_asc'|'price_desc'>('new');
  const [myListings, setMyListings] = useState<Listing[] | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [buyDialog, setBuyDialog] = useState<{ open: boolean, listing: Listing | null, busy: boolean }>({ open: false, listing: null, busy: false });
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [debouncedMin, setDebouncedMin] = useState<number | undefined>(undefined);
  const [debouncedMax, setDebouncedMax] = useState<number | undefined>(undefined);

  const filteredListings = (items: Listing[]) => {
    const typeFiltered = selectedTypes.length > 0 ? items.filter(i => selectedTypes.includes(i.cardType)) : items;
    return typeFiltered;
  };

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const params = new URLSearchParams({ limit: '30', offset: String((page - 1) * 30) });
        if (debouncedMin != null) params.set('minPrice', String(debouncedMin));
        if (debouncedMax != null) params.set('maxPrice', String(debouncedMax));
        if (search.trim()) params.set('search', search.trim());
        if (sort) params.set('sort', sort);
        const res = await fetch(`/api/marketplace?${params.toString()}`);
        const data = await res.json();
        if (!active) return;
        const rows: Listing[] = Array.isArray(data?.data) ? data.data : [];
        setTotal(Number(data?.total || 0));
        setListings(rows);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [search, sort, page, debouncedMin, debouncedMax]);

  // Reset pagination when filters change (except page)
  useEffect(() => {
    setPage(1);
  }, [search, sort, debouncedMin, debouncedMax]);

  // Debounce min/max price inputs to avoid frequent fetches
  useEffect(() => {
    const t = setTimeout(() => {
      const val = parseInt(minPrice, 10);
      setDebouncedMin(Number.isFinite(val) && val >= 0 ? val : undefined);
    }, 300);
    return () => clearTimeout(t);
  }, [minPrice]);
  useEffect(() => {
    const t = setTimeout(() => {
      const val = parseInt(maxPrice, 10);
      setDebouncedMax(Number.isFinite(val) && val >= 0 ? val : undefined);
    }, 300);
    return () => clearTimeout(t);
  }, [maxPrice]);

  // Load my listings when signed in
  useEffect(() => {
    let active = true;
    async function loadMine() {
      if (!user?.id) { setMyListings(null); return; }
      try {
        const params = new URLSearchParams({ limit: '50', seller: user.id });
        const res = await fetch(`/api/marketplace?${params.toString()}`);
        const data = await res.json();
        if (active) setMyListings(Array.isArray(data?.data) ? data.data : []);
      } catch {
        if (active) setMyListings([]);
      }
    }
    loadMine();
    const t = setInterval(loadMine, 15000);
    return () => { active = false; clearInterval(t); };
  }, [user?.id]);

  const isMdUp = useMediaQuery('(min-width:900px)');

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }}>
        <Typography variant="h4" fontWeight={800}>Marketplace</Typography>
        <Button component={Link} href="/gallery" variant="text">My Collection</Button>
      </Stack>

      <Grid container spacing={3}>
        {/* Sidebar filters */}
        <Grid item xs={12} md={3}>
          <Box sx={{ position: isMdUp ? 'sticky' : 'static', top: 84 }}>
            <Card>
              <CardContent>
                <Stack spacing={2}>
                  <TextField size="small" placeholder="Search name" value={search} onChange={(e) => setSearch(e.target.value)} />
                  <TextField size="small" select label="Sort" value={sort} onChange={(e) => setSort(e.target.value as any)} sx={{ minWidth: 180 }}>
                    <MenuItem value="new">Newest</MenuItem>
                    <MenuItem value="price_asc">Price: Low to High</MenuItem>
                    <MenuItem value="price_desc">Price: High to Low</MenuItem>
                  </TextField>
                  <Divider />
                  <Typography variant="subtitle2">Type</Typography>
                  <ToggleButtonGroup
                    size="small"
                    value={selectedTypes}
                    onChange={(_, val) => setSelectedTypes(val)}
                    aria-label="Filter by type"
                    sx={{ flexWrap: 'wrap' }}
                  >
                    {['Fire','Water','Grass','Electric','Lightning','Psychic','Fighting','Dark','Darkness','Metal','Dragon','Fairy','Colorless'].map(t => (
                      <ToggleButton key={t} value={t} aria-label={t} sx={{ px: 1.5, m: 0.5 }}>{t}</ToggleButton>
                    ))}
                  </ToggleButtonGroup>
                  <Divider />
                  <Typography variant="subtitle2">Price</Typography>
                  <Stack direction="row" spacing={1}>
                    <TextField
                      size="small"
                      label="Min"
                      type="number"
                      inputProps={{ min: 0 }}
                      value={minPrice}
                      onChange={(e) => setMinPrice(e.target.value)}
                    />
                    <TextField
                      size="small"
                      label="Max"
                      type="number"
                      inputProps={{ min: 0 }}
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                    />
                  </Stack>
                  <Button variant="text" onClick={() => { setSearch(''); setSelectedTypes([]); setMinPrice(''); setMaxPrice(''); }}>Reset filters</Button>
                </Stack>
              </CardContent>
            </Card>
          </Box>
        </Grid>

        {/* Listings grid */}
        <Grid item xs={12} md={9}>
          <Grid container spacing={3}>
            {(loading && page === 0) ? Array.from({ length: 6 }).map((_, idx) => (
              <Grid item xs={12} sm={6} md={4} key={`sk-${idx}`}>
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
            )) : filteredListings(listings).map((l) => (
              <Grid item xs={12} sm={6} md={4} key={l.id}>
                <Card sx={{ transition: 'transform 0.2s ease, box-shadow 0.2s ease', '&:hover': { transform: 'translateY(-4px)', boxShadow: 6 } }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: '#f8f9fa' }}>
                    {l.primaryImage ? (
                      <img src={l.primaryImage} alt={l.cardName} style={{ width: 200, height: 'auto', borderRadius: 8 }} />
                    ) : (
                      <div style={{ width: 200, height: 280, background: '#eee', borderRadius: 8 }} />
                    )}
                  </div>
                  <CardContent>
                    <Stack spacing={1}>
                      <Typography variant="h6">{l.cardName}</Typography>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Chip size="small" label={l.cardType} />
                        <Chip size="small" color="success" label={`${l.priceCredits} credits`} />
                        {l.sellerUsername && (
                          <Tooltip title={`Seller: @${l.sellerUsername}`}>
                            <Avatar sx={{ width: 24, height: 24, fontSize: 12 }}>{l.sellerUsername.charAt(0).toUpperCase()}</Avatar>
                          </Tooltip>
                        )}
                        {user?.id === l.sellerUserId && <Chip size="small" label="My listing" />}
                      </Stack>
                      <Stack direction="row" spacing={1}>
                        <Button component={Link} href={`/gallery/${l.cardId}`} variant="contained" size="small">View</Button>
                        <Button variant="outlined" size="small" onClick={() => setBuyDialog({ open: true, listing: l, busy: false })}>Buy</Button>
                      </Stack>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
          {!!total && (
            <Stack alignItems="center" sx={{ mt: 3 }}>
              <Pagination count={Math.ceil(total / 30)} page={page} onChange={(_, p) => setPage(p)} color="primary" />
            </Stack>
          )}
        </Grid>
      </Grid>

      {user && myListings && (
        <>
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1, mt: 2 }}>
            <Typography variant="h6" fontWeight={700}>My Listings</Typography>
            <Button component={Link} href="/gallery" variant="text">List a Card</Button>
          </Stack>
          <Grid container spacing={3} sx={{ mb: 3 }}>
            {myListings.length === 0 ? (
              <Grid item xs={12}><Typography variant="body2" color="text.secondary">You have no active listings.</Typography></Grid>
            ) : myListings.map((l) => (
              <Grid item xs={12} sm={6} md={4} key={`mine-${l.id}`}>
                <Card>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: '#f8f9fa' }}>
                    {l.primaryImage ? (
                      <img src={l.primaryImage} alt={l.cardName} style={{ width: 200, height: 'auto', borderRadius: 8 }} />
                    ) : (
                      <div style={{ width: 200, height: 280, background: '#eee', borderRadius: 8 }} />
                    )}
                  </div>
                  <CardContent>
                    <Stack spacing={1}>
                      <Typography variant="h6">{l.cardName}</Typography>
                      <Stack direction="row" spacing={1}>
                        <Chip size="small" label={l.cardType} />
                        <Chip size="small" color="success" label={`${l.priceCredits} credits`} />
                        <Chip size="small" label="My listing" />
                      </Stack>
                      <Stack direction="row" spacing={1}>
                        <Button component={Link} href={`/gallery/${l.cardId}`} variant="contained" size="small">View</Button>
                        <Button component={Link} href={`/marketplace/${l.id}`} variant="outlined" size="small">Manage</Button>
                      </Stack>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </>
      )}
      <Grid container spacing={3}>
        {(loading && page === 0) ? Array.from({ length: 6 }).map((_, idx) => (
          <Grid item xs={12} sm={6} md={4} key={`sk-${idx}`}>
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
        )) : filteredListings(listings).map((l) => (
          <Grid item xs={12} sm={6} md={4} key={l.id}>
            <Card sx={{ transition: 'transform 0.2s ease, box-shadow 0.2s ease', '&:hover': { transform: 'translateY(-4px)', boxShadow: 6 } }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: '#f8f9fa' }}>
                {l.primaryImage ? (
                  <img src={l.primaryImage} alt={l.cardName} style={{ width: 200, height: 'auto', borderRadius: 8 }} />
                ) : (
                  <div style={{ width: 200, height: 280, background: '#eee', borderRadius: 8 }} />
                )}
              </div>
              <CardContent>
                <Stack spacing={1}>
                  <Typography variant="h6">{l.cardName}</Typography>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Chip size="small" label={l.cardType} />
                    <Chip size="small" color="success" label={`${l.priceCredits} credits`} />
                    {l.sellerUsername && (
                      <Tooltip title={`Seller: @${l.sellerUsername}`}>
                        <Avatar sx={{ width: 24, height: 24, fontSize: 12 }}>{l.sellerUsername.charAt(0).toUpperCase()}</Avatar>
                      </Tooltip>
                    )}
                    {user?.id === l.sellerUserId && <Chip size="small" label="My listing" />}
                  </Stack>
                  <Stack direction="row" spacing={1}>
                    <Button component={Link} href={`/gallery/${l.cardId}`} variant="contained" size="small">View</Button>
                    <Button variant="outlined" size="small" onClick={() => setBuyDialog({ open: true, listing: l, busy: false })}>Buy</Button>
                  </Stack>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
      {!!total && (
        <Stack alignItems="center" sx={{ mt: 3 }}>
          <Pagination count={Math.ceil(total / 30)} page={page} onChange={(_, p) => setPage(p)} color="primary" />
        </Stack>
      )}
      {!loading && listings.length === 0 && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 4 }}>
          No active listings yet.
        </Typography>
      )}

      <Dialog open={buyDialog.open} onClose={() => !buyDialog.busy && setBuyDialog({ open: false, listing: null, busy: false })}>
        <DialogTitle>Confirm Purchase</DialogTitle>
        <DialogContent>
          <Typography variant="body2">Buy {buyDialog.listing?.cardName} for {buyDialog.listing?.priceCredits} credits?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBuyDialog({ open: false, listing: null, busy: false })} disabled={buyDialog.busy}>Cancel</Button>
          <Button
            variant="contained"
            onClick={async () => {
              if (!buyDialog.listing) return;
              setBuyDialog(prev => ({ ...prev, busy: true }));
              try {
                const res = await fetch(`/api/marketplace/${buyDialog.listing.id}`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ action: 'buy' }),
                });
                if (res.ok) {
                  // Refresh lists
                  setPage(1);
                  setListings([]);
                  // reload my listings as well
                  // leave effect to reload
                  setBuyDialog({ open: false, listing: null, busy: false });
                } else {
                  const d = await res.json().catch(() => ({}));
                  alert(d?.error || 'Purchase failed');
                  setBuyDialog(prev => ({ ...prev, busy: false }));
                }
              } catch {
                setBuyDialog(prev => ({ ...prev, busy: false }));
              }
            }}
            disabled={buyDialog.busy}
          >
            {buyDialog.busy ? 'Processing…' : 'Buy'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}


