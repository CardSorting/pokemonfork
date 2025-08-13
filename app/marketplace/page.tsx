'use client';

import { useEffect, useState } from 'react';
import { Container, Grid, Card, CardContent, Typography, Button, Stack, Chip, TextField, MenuItem } from '@mui/material';
import Link from 'next/link';
import { useUser } from '@stackframe/stack';

type Listing = {
  id: number;
  cardId: number;
  priceCredits: number;
  sellerUserId: string;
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

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const params = new URLSearchParams({ limit: '30' });
        if (search.trim()) params.set('search', search.trim());
        if (sort) params.set('sort', sort);
        const res = await fetch(`/api/marketplace?${params.toString()}`);
        const data = await res.json();
        if (active) setListings(Array.isArray(data?.data) ? data.data : []);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [search, sort]);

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

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }}>
        <Typography variant="h4" fontWeight={800}>Marketplace</Typography>
        <Button component={Link} href="/gallery" variant="text">My Collection</Button>
      </Stack>
      <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
        <TextField size="small" placeholder="Search name" value={search} onChange={(e) => setSearch(e.target.value)} />
        <TextField size="small" select label="Sort" value={sort} onChange={(e) => setSort(e.target.value as any)} sx={{ minWidth: 180 }}>
          <MenuItem value="new">Newest</MenuItem>
          <MenuItem value="price_asc">Price: Low to High</MenuItem>
          <MenuItem value="price_desc">Price: High to Low</MenuItem>
        </TextField>
      </Stack>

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
        {listings.map((l) => (
          <Grid item xs={12} sm={6} md={4} key={l.id}>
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
                  </Stack>
                  <Stack direction="row" spacing={1}>
                    <Button component={Link} href={`/gallery/${l.cardId}`} variant="contained" size="small">View</Button>
                    <Button component={Link} href={`/marketplace/${l.id}`} variant="outlined" size="small">Details</Button>
                  </Stack>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
      {!loading && listings.length === 0 && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 4 }}>
          No active listings yet.
        </Typography>
      )}
    </Container>
  );
}


