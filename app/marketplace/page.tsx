'use client';

import { useEffect, useState } from 'react';
import { Container, Grid, Card, CardContent, Typography, Button, Stack, Chip, TextField, MenuItem, Skeleton, Divider, ToggleButtonGroup, ToggleButton, Dialog, DialogTitle, DialogContent, DialogActions, Box, Avatar, Tooltip, Pagination, Drawer, useMediaQuery, CardActionArea, Breadcrumbs, Link as MUILink, Paper, IconButton, Badge, Fade, Zoom } from '@mui/material';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import FilterListIcon from '@mui/icons-material/FilterList';
import ViewGridIcon from '@mui/icons-material/ViewModule';
import ViewListIcon from '@mui/icons-material/ViewList';
import SortIcon from '@mui/icons-material/Sort';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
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
}



export default function MarketplacePage() {
  const { data: session } = useSession();
  const user = session?.user;
  const router = useRouter();
  const isMobile = useMediaQuery('(max-width:960px)');
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Use the new card loading hook
  const { handleCardLoad, isCardLoaded } = useCardLoadingState();
  
  // Search and filtering state
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'new'|'price_asc'|'price_desc'>('new');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [debouncedMin, setDebouncedMin] = useState<number | undefined>(undefined);
  const [debouncedMax, setDebouncedMax] = useState<number | undefined>(undefined);
  
  // UI state
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filtersOpen, setFiltersOpen] = useState(!isMobile);
  const [buyDialog, setBuyDialog] = useState<{ open: boolean, listing: Listing | null, busy: boolean }>({ open: false, listing: null, busy: false });
  const [favoriteListings, setFavoriteListings] = useState<Set<number>>(new Set());
  
  // Available card types for filtering
  const cardTypes = ['Fire', 'Water', 'Grass', 'Electric', 'Psychic', 'Fighting', 'Dark', 'Metal', 'Dragon', 'Fairy', 'Colorless'];
  const sortOptions = [
    { value: 'new', label: 'Newest First' },
    { value: 'price_asc', label: 'Price: Low to High' },
    { value: 'price_desc', label: 'Price: High to Low' }
  ];

  const filteredListings = (items: Listing[]) => {
    const typeFiltered = selectedTypes.length > 0 ? items.filter(i => selectedTypes.includes(i.type)) : items;
    return typeFiltered;
  };

  const toggleFavorite = (listingId: number) => {
    setFavoriteListings(prev => {
      const newSet = new Set(prev);
      if (newSet.has(listingId)) {
        newSet.delete(listingId);
      } else {
        newSet.add(listingId);
      }
      return newSet;
    });
  };

  const activeFiltersCount = selectedTypes.length + (debouncedMin ? 1 : 0) + (debouncedMax ? 1 : 0) + (search.trim() ? 1 : 0);

  const clearAllFilters = () => {
    setSearch('');
    setSelectedTypes([]);
    setMinPrice('');
    setMaxPrice('');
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
        if (!res.ok) {
          console.error('Marketplace API error:', res.status, res.statusText);
          return;
        }
        const data = await res.json();
        if (!active) return;
        // Normalize the listing data for consistent field naming
        const normalizedListings: Listing[] = Array.isArray(data?.data) 
          ? data.data.map((listing: any) => ({
              ...normalizeCardData(listing),
              // Keep marketplace-specific fields
              id: listing.id,
              priceCredits: listing.priceCredits,
              priceUsd: listing.priceUsd,
              sellerUserId: listing.sellerUserId,
              sellerUsername: listing.sellerUsername,
              createdAt: listing.createdAt
            }))
          : [];
        console.log('Marketplace API response:', { data, normalizedListings, total: data?.total }); // Debug log
        setTotal(Number(data?.total || 0));
        setListings(normalizedListings);
      } catch (error) {
        console.error('Error fetching marketplace data:', error);
        if (active) setListings([]);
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
    <Container maxWidth="xl" sx={{ py: 4 }}>
      {/* Header Section */}
      <Stack spacing={2} sx={{ mb: 4 }}>
        <Breadcrumbs aria-label="breadcrumb">
          <MUILink component={Link} href="/">Home</MUILink>
          <Typography color="text.primary">Marketplace</Typography>
        </Breadcrumbs>
        
        <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={2}>
          <Box>
            <Typography variant="h3" fontWeight={700} sx={{ mb: 1 }}>
              Card Marketplace
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Discover and collect unique trading cards from the community
            </Typography>
          </Box>
          
          {/* Desktop View Toggle */}
          {!isMobile && (
            <ToggleButtonGroup
              value={viewMode}
              exclusive
              onChange={(_, newMode) => newMode && setViewMode(newMode)}
              size="small"
            >
              <ToggleButton value="grid" aria-label="grid view">
                <ViewGridIcon fontSize="small" />
              </ToggleButton>
              <ToggleButton value="list" aria-label="list view">
                <ViewListIcon fontSize="small" />
              </ToggleButton>
            </ToggleButtonGroup>
          )}
        </Stack>

        {/* Search and Quick Actions Bar */}
        <Paper elevation={1} sx={{ p: 2 }}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ xs: 'stretch', md: 'center' }}>
            {/* Search */}
            <Box sx={{ position: 'relative', flex: 1, maxWidth: { xs: '100%', md: 400 } }}>
              <TextField
                fullWidth
                size="small"
                placeholder="Search cards..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                InputProps={{
                  startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />,
                  endAdornment: search && (
                    <IconButton size="small" onClick={() => setSearch('')}>
                      <ClearIcon fontSize="small" />
                    </IconButton>
                  )
                }}
              />
            </Box>

            {/* Sort Dropdown */}
            <TextField
              select
              size="small"
              value={sort}
              onChange={(e) => setSort(e.target.value as any)}
              sx={{ minWidth: 180 }}
              InputProps={{
                startAdornment: <SortIcon sx={{ mr: 1, color: 'text.secondary' }} />
              }}
            >
              {sortOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>

            {/* Mobile Filter Toggle */}
            {isMobile && (
              <Button
                variant="outlined"
                startIcon={<FilterListIcon />}
                endIcon={activeFiltersCount > 0 && <Badge badgeContent={activeFiltersCount} color="primary" />}
                onClick={() => setFiltersOpen(!filtersOpen)}
              >
                Filters
              </Button>
            )}

            {/* Results Count */}
            {!loading && (
              <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
                {total} {total === 1 ? 'card' : 'cards'} found
              </Typography>
            )}
          </Stack>
        </Paper>
      </Stack>

      <Grid container spacing={3}>
        {/* Sidebar Filters */}
        {(filtersOpen || !isMobile) && (
          <Grid item xs={12} md={3}>
            <Paper 
              elevation={isMobile ? 0 : 1} 
              sx={{ 
                position: !isMobile ? 'sticky' : 'static', 
                top: !isMobile ? 100 : 0, 
                maxHeight: !isMobile ? 'calc(100vh - 120px)' : 'auto',
                overflowY: 'auto'
              }}
            >
              <Box sx={{ p: 3 }}>
                <Stack spacing={3}>
                  {/* Filter Header */}
                  <Stack direction="row" alignItems="center" justifyContent="space-between">
                    <Typography variant="h6" fontWeight={600}>
                      Filters
                    </Typography>
                    {activeFiltersCount > 0 && (
                      <Button size="small" onClick={clearAllFilters} startIcon={<ClearIcon />}>
                        Clear All
                      </Button>
                    )}
                  </Stack>

                  {/* Active Filters */}
                  {activeFiltersCount > 0 && (
                    <Box>
                      <Typography variant="subtitle2" sx={{ mb: 1 }}>Active Filters</Typography>
                      <Stack direction="row" flexWrap="wrap" gap={0.5}>
                        {search.trim() && (
                          <Chip 
                            size="small" 
                            label={`"${search.trim()}"`} 
                            onDelete={() => setSearch('')}
                            color="primary"
                            variant="outlined"
                          />
                        )}
                        {selectedTypes.map((type) => (
                          <Chip
                            key={type}
                            size="small"
                            label={type}
                            onDelete={() => setSelectedTypes(prev => prev.filter(t => t !== type))}
                            color="primary"
                            variant="outlined"
                          />
                        ))}
                        {debouncedMin && (
                          <Chip
                            size="small"
                            label={`Min: $${debouncedMin}`}
                            onDelete={() => setMinPrice('')}
                            color="primary"
                            variant="outlined"
                          />
                        )}
                        {debouncedMax && (
                          <Chip
                            size="small"
                            label={`Max: $${debouncedMax}`}
                            onDelete={() => setMaxPrice('')}
                            color="primary"
                            variant="outlined"
                          />
                        )}
                      </Stack>
                    </Box>
                  )}

                  <Divider />

                  {/* Card Type Filter */}
                  <Box>
                    <Typography variant="subtitle2" sx={{ mb: 2 }}>Card Type</Typography>
                    <Grid container spacing={0.5}>
                      {cardTypes.map((type) => (
                        <Grid item xs={6} key={type}>
                          <Button
                            fullWidth
                            size="small"
                            variant={selectedTypes.includes(type) ? 'contained' : 'outlined'}
                            onClick={() => {
                              if (selectedTypes.includes(type)) {
                                setSelectedTypes(prev => prev.filter(t => t !== type));
                              } else {
                                setSelectedTypes(prev => [...prev, type]);
                              }
                            }}
                            sx={{ 
                              textTransform: 'none',
                              fontSize: '0.75rem',
                              py: 0.5
                            }}
                          >
                            {type}
                          </Button>
                        </Grid>
                      ))}
                    </Grid>
                  </Box>

                  <Divider />

                  {/* Price Range Filter */}
                  <Box>
                    <Typography variant="subtitle2" sx={{ mb: 2 }}>Price Range</Typography>
                    <Stack spacing={2}>
                      <TextField
                        fullWidth
                        size="small"
                        label="Minimum Price"
                        type="number"
                        inputProps={{ min: 0, step: 0.01 }}
                        value={minPrice}
                        onChange={(e) => setMinPrice(e.target.value)}
                        InputProps={{
                          startAdornment: <Typography variant="body2" sx={{ mr: 1 }}>$</Typography>
                        }}
                      />
                      <TextField
                        fullWidth
                        size="small"
                        label="Maximum Price"
                        type="number"
                        inputProps={{ min: 0, step: 0.01 }}
                        value={maxPrice}
                        onChange={(e) => setMaxPrice(e.target.value)}
                        InputProps={{
                          startAdornment: <Typography variant="body2" sx={{ mr: 1 }}>$</Typography>
                        }}
                      />
                    </Stack>
                  </Box>
                </Stack>
              </Box>
            </Paper>
          </Grid>
        )}

        {/* Main Content */}
        <Grid item xs={12} md={filtersOpen && !isMobile ? 9 : 12}>
          {/* Top Pagination */}
          {total > 0 && (
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
              <Typography variant="body2" color="text.secondary">
                Showing {Math.min((page - 1) * 30 + 1, total)} - {Math.min(page * 30, total)} of {total} results
              </Typography>
              <Pagination 
                count={Math.ceil(total / 30)} 
                page={page} 
                onChange={(_, p) => setPage(p)} 
                color="primary" 
                size="small"
                showFirstButton
                showLastButton
              />
            </Stack>
          )}

          {/* Product Grid */}
          <Grid container spacing={viewMode === 'list' ? 2 : 3}>
            {loading ? (
              // Loading Skeletons
              Array.from({ length: 8 }).map((_, idx) => (
                <Grid item xs={12} sm={6} md={viewMode === 'list' ? 12 : 4} lg={viewMode === 'list' ? 12 : 3} key={`skeleton-${idx}`}>
                  <Card elevation={2}>
                    <Box sx={{ p: 2, bgcolor: '#f8f9fa', display: 'flex', justifyContent: 'center' }}>
                      <Skeleton variant="rectangular" width={240} height={320} sx={{ borderRadius: 2 }} />
                    </Box>
                    <CardContent>
                      <Stack spacing={1}>
                        <Skeleton width="80%" height={28} />
                        <Skeleton width="60%" height={24} />
                        <Skeleton width="40%" height={20} />
                      </Stack>
                    </CardContent>
                  </Card>
                </Grid>
              ))
            ) : filteredListings(listings).length === 0 ? (
              // No Results
              <Grid item xs={12}>
                <Paper elevation={0} sx={{ p: 6, textAlign: 'center', bgcolor: 'grey.50' }}>
                  <Typography variant="h6" color="text.secondary" sx={{ mb: 2 }}>
                    No cards found
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                    Try adjusting your filters or search terms
                  </Typography>
                  {activeFiltersCount > 0 && (
                    <Button variant="outlined" onClick={clearAllFilters}>
                      Clear All Filters
                    </Button>
                  )}
                </Paper>
              </Grid>
            ) : (
              // Product Cards
              filteredListings(listings).map((listing) => (
                <Grid item xs={12} sm={6} md={viewMode === 'list' ? 12 : 4} lg={viewMode === 'list' ? 12 : 3} key={listing.id}>
                  <Fade in timeout={300}>
                    <Card
                      elevation={2}
                      sx={{
                        height: '100%',
                        display: 'flex',
                        flexDirection: viewMode === 'list' ? 'row' : 'column',
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        cursor: 'pointer',
                        '&:hover': {
                          transform: viewMode === 'grid' ? 'translateY(-8px)' : 'none',
                          boxShadow: (theme) => theme.shadows[12],
                          '& .cardImage': {
                            transform: 'scale(1.05)'
                          },
                          '& .priceTag': {
                            transform: 'scale(1.1)'
                          },
                          '& .favoriteBtn': {
                            opacity: 1
                          }
                        }
                      }}
                      onClick={() => router.push(`/marketplace/${listing.id}`)}
                    >
                      {/* Card Image Section */}
                      <Box
                        sx={{
                          position: 'relative',
                          bgcolor: '#f8f9fa',
                          p: viewMode === 'list' ? 1 : 2,
                          display: 'flex',
                          justifyContent: 'center',
                          alignItems: 'center',
                          minHeight: viewMode === 'list' ? 120 : 280,
                          width: viewMode === 'list' ? 160 : '100%',
                          overflow: 'hidden'
                        }}
                      >
                        <LazyCardRenderer
                          card={listing}
                          isLoaded={isCardLoaded(listing.id)}
                          onLoad={() => handleCardLoad(listing.id)}
                        >
                          <Box
                            className="cardImage"
                            sx={{
                              transition: 'transform 0.3s ease',
                              width: viewMode === 'list' ? 100 : 240,
                              display: 'flex',
                              justifyContent: 'center'
                            }}
                          >
                            <CardDisplayWrapper 
                              card={listing} 
                              width={viewMode === 'list' ? 100 : 240}
                            />
                          </Box>
                        </LazyCardRenderer>

                        {/* Price Tag */}
                        <Zoom in timeout={500}>
                          <Box
                            className="priceTag"
                            sx={{
                              position: 'absolute',
                              top: 12,
                              left: 12,
                              bgcolor: 'success.main',
                              color: 'white',
                              px: 1.5,
                              py: 0.5,
                              borderRadius: 2,
                              fontSize: '0.875rem',
                              fontWeight: 700,
                              boxShadow: 2,
                              transition: 'transform 0.2s ease'
                            }}
                          >
                            ${parseFloat(listing.priceUsd || String(listing.priceCredits / 100) || '0').toFixed(2)}
                          </Box>
                        </Zoom>

                        {/* Favorite Button */}
                        <IconButton
                          className="favoriteBtn"
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavorite(listing.id);
                          }}
                          sx={{
                            position: 'absolute',
                            top: 12,
                            right: 12,
                            bgcolor: 'rgba(255, 255, 255, 0.9)',
                            opacity: 0,
                            transition: 'opacity 0.2s ease',
                            '&:hover': {
                              bgcolor: 'rgba(255, 255, 255, 1)',
                              transform: 'scale(1.1)'
                            }
                          }}
                        >
                          {favoriteListings.has(listing.id) ? (
                            <FavoriteIcon color="error" fontSize="small" />
                          ) : (
                            <FavoriteBorderIcon fontSize="small" />
                          )}
                        </IconButton>
                      </Box>

                      {/* Card Details */}
                      <CardContent sx={{ flex: 1, p: 2 }}>
                        <Stack spacing={1.5} sx={{ height: '100%' }}>
                          {/* Card Name */}
                          <Typography 
                            variant={viewMode === 'list' ? 'h6' : 'h6'} 
                            fontWeight={600}
                            sx={{ 
                              lineHeight: 1.2,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical'
                            }}
                          >
                            {listing.name}
                          </Typography>

                          {/* Card Type and Price */}
                          <Stack direction="row" justifyContent="space-between" alignItems="center">
                            <Chip 
                              size="small" 
                              label={listing.type} 
                              variant="outlined"
                              sx={{ fontSize: '0.75rem' }}
                            />
                            <Typography 
                              variant="h6" 
                              fontWeight={700} 
                              color="success.main"
                              sx={{ fontSize: '1.1rem' }}
                            >
                              ${parseFloat(listing.priceUsd || String(listing.priceCredits / 100) || '0').toFixed(2)}
                            </Typography>
                          </Stack>

                          {/* Action Area */}
                          <Box sx={{ mt: 'auto', pt: 1 }}>
                            <Stack direction="row" spacing={1} alignItems="center">
                              <Button
                                variant="contained"
                                size="small"
                                startIcon={<ShoppingCartIcon />}
                                sx={{ flex: 1 }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  router.push(`/marketplace/${listing.id}`);
                                }}
                              >
                                View Details
                              </Button>
                            </Stack>
                          </Box>
                        </Stack>
                      </CardContent>
                    </Card>
                  </Fade>
                </Grid>
              ))
            )}
          </Grid>
          {/* Bottom Pagination */}
          {total > 0 && (
            <Stack alignItems="center" sx={{ mt: 4 }}>
              <Pagination 
                count={Math.ceil(total / 30)} 
                page={page} 
                onChange={(_, p) => setPage(p)} 
                color="primary" 
                size="large"
                showFirstButton
                showLastButton
                siblingCount={2}
                boundaryCount={1}
              />
            </Stack>
          )}
        </Grid>
      </Grid>
    </Container>
  );
}


