'use client';

import { useEffect, useState } from 'react';
import { Container, Grid, Card, CardContent, Typography, Button, Stack, Chip, TextField, MenuItem, Skeleton, Divider, ToggleButtonGroup, ToggleButton, Dialog, DialogTitle, DialogContent, DialogActions, Box, Avatar, Tooltip, Pagination, Drawer, useMediaQuery, CardActionArea, Breadcrumbs, Link as MUILink } from '@mui/material';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { useUser } from '@stackframe/stack';
import { CardOptionsProvider } from '@cardEditor/cardOptions';
import { CardStylesProvider } from '@cardEditor/cardStyles/Context';
import CardDisplay from '@cardEditor/cardStyles/components/CardDisplay';
import { cardImgWidth, cardImgHeight } from '@cardEditor/cardStyles';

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
  // Extended card data for CardDisplay
  cardSupertype?: string;
  cardSubtype?: string;
  cardRarity?: string;
  cardHitpoints?: number;
  cardIllustrator?: string;
  cardNumber?: string;
  cardTotalInSet?: string;
  cardEditorState?: any;
  cardImageData?: {
    dataUrl?: string;
    generated?: string[];
    thumbs?: string[];
  };
};

// Helper function to create card state from listing data
const createCardStateFromListing = (listing: Listing): any | null => {
  if (!listing.cardName || !listing.cardType) return null;

  // Use existing card editor state if available
  if (listing.cardEditorState) {
    const isCharacterRare = listing.cardRarity === 'Character Rare';
    const hasWrongRarity = isCharacterRare && listing.cardEditorState.rarityId !== 8;
    const hasWrongType = listing.cardEditorState.typeId === 11 && listing.cardType !== 'Colorless';
    
    if (hasWrongRarity || hasWrongType) {
      const getTypeIdFromName = (typeName: string): number => {
        const typeMap: Record<string, number> = {
          'Grass': 1, 'Fire': 2, 'Water': 3, 'Lightning': 4, 'Psychic': 5,
          'Fighting': 6, 'Dark': 7, 'Metal': 8, 'Dragon': 9, 'Fairy': 10, 'Colorless': 11
        };
        return typeMap[typeName] || 1;
      };
      
      const correctedTypeId = getTypeIdFromName(listing.cardType);
      
      return {
        ...listing.cardEditorState,
        rarityId: isCharacterRare ? 8 : listing.cardEditorState.rarityId,
        typeId: correctedTypeId,
        typeImgId: correctedTypeId,
        rarityIconId: isCharacterRare ? 8 : listing.cardEditorState.rarityIconId,
        subtypeId: 1, // Force Basic subtype for compatibility
      };
    }
    
    return listing.cardEditorState;
  }

  // Create basic state from available listing data
  const getTypeIdFromName = (typeName: string): number => {
    const typeMap: Record<string, number> = {
      'Grass': 1, 'Fire': 2, 'Water': 3, 'Lightning': 4, 'Psychic': 5,
      'Fighting': 6, 'Dark': 7, 'Metal': 8, 'Dragon': 9, 'Fairy': 10, 'Colorless': 11
    };
    return typeMap[typeName] || 1;
  };
  
  const getRarityIdFromName = (rarityName?: string): number => {
    if (rarityName === 'Character Rare') return 8;
    return 1; // Default to common
  };
  
  const typeId = getTypeIdFromName(listing.cardType);
  const rarityId = getRarityIdFromName(listing.cardRarity);
  
  return {
    name: listing.cardName,
    hitpoints: listing.cardHitpoints || 100,
    supertypeId: 1, // Pokemon
    typeId: typeId,
    subtypeId: 1, // Basic
    rarityId: rarityId,
    rarityIconId: rarityId,
    typeImgId: typeId,
    hasAbility: false,
    hasMove2: false,
    baseSetId: 1,
    illustrator: listing.cardIllustrator || 'PlayMore TCG',
    cardNumber: listing.cardNumber || '001',
    totalInSet: listing.cardTotalInSet || '150',
    dexEntry: '',
    dexStats: '',
    setIconId: 1,
    rotationIconId: 1,
    ...(listing.cardImageData?.generated?.[0] && {
      backgroundImg: {
        src: listing.cardImageData.generated[0]
      }
    })
  };
};

export default function MarketplacePage() {
  const user = useUser();
  const router = useRouter();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'new'|'price_asc'|'price_desc'>('new');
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

  // Management has been moved to /marketplace/manage

  const isMdUp = useMediaQuery('(min-width:900px)');

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack spacing={1} sx={{ mb: 2 }}>
        <Breadcrumbs aria-label="breadcrumb">
          <MUILink component={Link} href="/">Home</MUILink>
          <Typography color="text.primary">Marketplace</Typography>
        </Breadcrumbs>
        <Stack direction="row" alignItems="center" justifyContent="flex-start">
          <Typography variant="h4" fontWeight={800}>Marketplace</Typography>
        </Stack>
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

        {/* Listings column */}
        <Grid item xs={12} md={9}>
          {/* Top toolbar: results + sort */}
          <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'flex-start', sm: 'center' }} justifyContent="space-between" sx={{ mb: 1 }} spacing={1}>
            <Typography variant="subtitle2" color="text.secondary">{total} results</Typography>
            <TextField size="small" select label="Sort" value={sort} onChange={(e) => setSort(e.target.value as any)} sx={{ minWidth: 200 }}>
              <MenuItem value="new">Newest</MenuItem>
              <MenuItem value="price_asc">Price: Low to High</MenuItem>
              <MenuItem value="price_desc">Price: High to Low</MenuItem>
            </TextField>
          </Stack>

          {/* Active filters */}
          {(selectedTypes.length > 0 || debouncedMin != null || debouncedMax != null || search.trim()) && (
            <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mb: 2 }}>
              {search.trim() && (
                <Chip label={`Search: ${search.trim()}`} onDelete={() => setSearch('')} />
              )}
              {selectedTypes.map((t) => (
                <Chip key={t} label={t} onDelete={() => setSelectedTypes(selectedTypes.filter(x => x !== t))} />
              ))}
              {debouncedMin != null && (
                <Chip label={`Min: ${debouncedMin}`} onDelete={() => setMinPrice('')} />
              )}
              {debouncedMax != null && (
                <Chip label={`Max: ${debouncedMax}`} onDelete={() => setMaxPrice('')} />
              )}
              <Button size="small" onClick={() => { setSearch(''); setSelectedTypes([]); setMinPrice(''); setMaxPrice(''); }}>
                Clear all
              </Button>
            </Stack>
          )}

          {/* Top pagination */}
          {!!total && (
            <Stack alignItems="flex-end" sx={{ mb: 2 }}>
              <Pagination count={Math.ceil(total / 30)} page={page} onChange={(_, p) => setPage(p)} color="primary" size="small" />
            </Stack>
          )}

          <Grid container spacing={3}>
            {loading ? Array.from({ length: 6 }).map((_, idx) => (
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
                  <CardActionArea
                    onClick={() => router.push(`/marketplace/${l.id}`)}
                    aria-label={`View ${l.cardName} listing for ${l.priceCredits} credits`}
                    sx={{ position: 'relative', cursor: 'pointer', '&:hover .viewHint, &:focus-visible .viewHint': { opacity: 1, transform: 'translateY(0)' } }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: '#f8f9fa', position: 'relative' }}>
                      {(() => {
                        const cardState = createCardStateFromListing(l);
                        if (cardState) {
                          return (
                            <div style={{ 
                              width: 200, 
                              aspectRatio: `${cardImgWidth}/${cardImgHeight}`,
                              position: 'relative'
                            }}>
                              <CardOptionsProvider initialState={cardState}>
                                <CardStylesProvider>
                                  <CardDisplay showFrame={true} disableParallax={true} />
                                </CardStylesProvider>
                              </CardOptionsProvider>
                            </div>
                          );
                        }
                        
                        if (l.primaryImage) {
                          return <img src={l.primaryImage} alt={l.cardName} style={{ width: 200, height: 'auto', borderRadius: 8 }} />;
                        }
                        
                        return <div style={{ width: 200, height: 280, background: '#eee', borderRadius: 8 }} />;
                      })()}
                      <Box sx={{ position: 'absolute', top: 12, left: 12, bgcolor: 'success.main', color: 'success.contrastText', px: 1, py: 0.5, borderRadius: 1, fontSize: 12, fontWeight: 700 }}>
                        {l.priceCredits} credits
                      </Box>
                    </div>
                    <CardContent>
                      <Stack spacing={1}>
                        <Typography variant="h6">{l.cardName}</Typography>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Chip size="small" label={l.cardType} />
                          {l.sellerUsername && (
                            <Tooltip title={`Seller: @${l.sellerUsername}`}>
                              <Avatar sx={{ width: 24, height: 24, fontSize: 12 }}>{l.sellerUsername.charAt(0).toUpperCase()}</Avatar>
                            </Tooltip>
                          )}
                          {user?.id === l.sellerUserId && <Chip size="small" label="My listing" />}
                        </Stack>
                        <Stack direction="row" alignItems="center" spacing={0.5} sx={{ color: 'text.secondary', opacity: 0, transform: 'translateY(4px)', transition: 'all 0.2s ease' }} className="viewHint">
                          <Typography variant="caption" sx={{ fontWeight: 600 }}>View details</Typography>
                          <ChevronRightIcon fontSize="small" />
                        </Stack>
                      </Stack>
                    </CardContent>
                  </CardActionArea>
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


