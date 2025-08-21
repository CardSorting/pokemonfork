'use client';

import { useEffect, useState } from 'react';
import { Container, Grid, Card, CardContent, Typography, Button, Stack, Chip, TextField, MenuItem, Skeleton, Divider, ToggleButtonGroup, ToggleButton, Dialog, DialogTitle, DialogContent, DialogActions, Box, Avatar, Tooltip, Pagination, Drawer, useMediaQuery, CardActionArea, Breadcrumbs, Link as MUILink, Paper, IconButton, Badge, Fade, Zoom, Tabs, Tab } from '@mui/material';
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
import CardGiftcardIcon from '@mui/icons-material/CardGiftcard';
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

interface BoosterPackListing {
  id: number;
  packId: number;
  name: string;
  description?: string;
  packSize: number;
  packsAvailable: number;
  priceCredits: number;
  priceUsd: string;
  sellerUserId: string;
  sellerUsername?: string;
  createdAt: string;
  previewCards?: CardData[];
}

function FilterContent({ 
  activeFiltersCount, 
  clearAllFilters, 
  search, 
  setSearch, 
  selectedTypes, 
  setSelectedTypes, 
  debouncedMin, 
  debouncedMax, 
  minPrice, 
  setMinPrice, 
  maxPrice, 
  setMaxPrice,
  cardTypes,
  isSmallMobile 
}: any) {
  return (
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
            {selectedTypes.map((type: string) => (
              <Chip
                key={type}
                size="small"
                label={type}
                onDelete={() => setSelectedTypes((prev: string[]) => prev.filter(t => t !== type))}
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
          {cardTypes.map((type: string) => (
            <Grid item xs={6} key={type}>
              <Button
                fullWidth
                size={isSmallMobile ? 'medium' : 'small'}
                variant={selectedTypes.includes(type) ? 'contained' : 'outlined'}
                onClick={() => {
                  if (selectedTypes.includes(type)) {
                    setSelectedTypes((prev: string[]) => prev.filter(t => t !== type));
                  } else {
                    setSelectedTypes((prev: string[]) => [...prev, type]);
                  }
                }}
                sx={{ 
                  textTransform: 'none',
                  fontSize: { xs: '0.8rem', sm: '0.75rem' },
                  py: { xs: 0.75, sm: 0.5 },
                  minHeight: { xs: 40, sm: 32 }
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
            size={isSmallMobile ? 'medium' : 'small'}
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
            size={isSmallMobile ? 'medium' : 'small'}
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
  );
}

export default function MarketplacePage() {
  const { data: session } = useSession();
  const user = session?.user;
  const router = useRouter();
  const isMobile = useMediaQuery('(max-width:960px)');
  const isTablet = useMediaQuery('(max-width:1200px)');
  const isSmallMobile = useMediaQuery('(max-width:480px)');
  
  // Tab state
  const [currentTab, setCurrentTab] = useState<'cards' | 'packs'>('cards');
  
  // Card listings state
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Booster pack listings state
  const [boosterPacks, setBoosterPacks] = useState<BoosterPackListing[]>([]);
  const [packsLoading, setPacksLoading] = useState(false);
  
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

  // Fetch booster packs
  useEffect(() => {
    if (currentTab !== 'packs') return;
    
    let active = true;
    async function loadPacks() {
      setPacksLoading(true);
      try {
        const params = new URLSearchParams({ limit: '30', offset: String((page - 1) * 30) });
        if (search.trim()) params.set('search', search.trim());
        if (sort) params.set('sort', sort);
        
        const res = await fetch(`/api/marketplace/booster-packs?${params.toString()}`);
        if (!res.ok) {
          console.error('Booster packs API error:', res.status, res.statusText);
          return;
        }
        const data = await res.json();
        if (!active) return;
        
        setBoosterPacks(Array.isArray(data?.data) ? data.data : []);
        setTotal(Number(data?.total || 0));
      } catch (error) {
        console.error('Error fetching booster packs:', error);
        if (active) setBoosterPacks([]);
      } finally {
        if (active) setPacksLoading(false);
      }
    }
    loadPacks();
    return () => { active = false; };
  }, [currentTab, search, sort, page]);

  // Reset pagination when filters change (except page)
  useEffect(() => {
    setPage(1);
  }, [search, sort, debouncedMin, debouncedMax, currentTab]);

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
    <Container maxWidth="xl" sx={{ py: { xs: 2, sm: 3, md: 4 }, px: { xs: 1, sm: 2 } }}>
      {/* Header Section */}
      <Stack spacing={{ xs: 1.5, sm: 2 }} sx={{ mb: { xs: 3, md: 4 } }}>
        <Breadcrumbs aria-label="breadcrumb">
          <MUILink component={Link} href="/">Home</MUILink>
          <Typography color="text.primary">Marketplace</Typography>
        </Breadcrumbs>
        
        <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'flex-start', sm: 'center' }} justifyContent="space-between" gap={2}>
          <Box>
            <Typography variant={isSmallMobile ? 'h4' : 'h3'} fontWeight={700} sx={{ mb: 1 }}>
              Marketplace
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ fontSize: { xs: '0.9rem', sm: '1rem' } }}>
              Discover and collect unique trading cards and custom booster packs from the community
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

        {/* Marketplace Tabs */}
        <Paper elevation={1} sx={{ mt: 2 }}>
          <Tabs
            value={currentTab}
            onChange={(_, newTab) => setCurrentTab(newTab)}
            variant="fullWidth"
            sx={{ borderBottom: 1, borderColor: 'divider' }}
          >
            <Tab
              icon={<ShoppingCartIcon />}
              iconPosition="start"
              label="Trading Cards"
              value="cards"
              sx={{ textTransform: 'none', fontSize: '1rem' }}
            />
            <Tab
              icon={<CardGiftcardIcon />}
              iconPosition="start"
              label="Booster Packs"
              value="packs"
              sx={{ textTransform: 'none', fontSize: '1rem' }}
            />
          </Tabs>
        </Paper>

        {/* Search and Quick Actions Bar */}
        <Paper elevation={1} sx={{ p: { xs: 1.5, sm: 2 } }}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={{ xs: 1.5, md: 2 }} alignItems={{ xs: 'stretch', md: 'center' }}>
            {/* Search */}
            <Box sx={{ position: 'relative', flex: 1, maxWidth: { xs: '100%', md: 400 } }}>
              <TextField
                fullWidth
                size={isSmallMobile ? 'medium' : 'small'}
                placeholder="Search cards..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                InputProps={{
                  startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />,
                  endAdornment: search && (
                    <IconButton size={isSmallMobile ? 'medium' : 'small'} onClick={() => setSearch('')}>
                      <ClearIcon fontSize="small" />
                    </IconButton>
                  )
                }}
              />
            </Box>

            {/* Sort and Filter Row for Mobile */}
            <Stack direction="row" spacing={1} sx={{ width: { xs: '100%', md: 'auto' } }}>
              {/* Sort Dropdown */}
              <TextField
                select
                size={isSmallMobile ? 'medium' : 'small'}
                value={sort}
                onChange={(e) => setSort(e.target.value as any)}
                sx={{ 
                  minWidth: { xs: 140, sm: 180 },
                  flex: { xs: 1, md: 'none' }
                }}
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
                  size={isSmallMobile ? 'medium' : 'small'}
                  startIcon={<FilterListIcon />}
                  endIcon={activeFiltersCount > 0 && <Badge badgeContent={activeFiltersCount} color="primary" />}
                  onClick={() => setFiltersOpen(!filtersOpen)}
                  sx={{ 
                    minWidth: { xs: 100, sm: 120 },
                    px: { xs: 1, sm: 2 }
                  }}
                >
                  {isSmallMobile ? '' : 'Filters'}
                </Button>
              )}
            </Stack>

            {/* Results Count */}
            {!(currentTab === 'cards' ? loading : packsLoading) && (
              <Typography 
                variant="body2" 
                color="text.secondary" 
                sx={{ 
                  whiteSpace: 'nowrap',
                  fontSize: { xs: '0.8rem', sm: '0.875rem' },
                  textAlign: { xs: 'center', md: 'left' }
                }}
              >
                {total} {currentTab === 'cards' 
                  ? (total === 1 ? 'card' : 'cards') 
                  : (total === 1 ? 'pack' : 'packs')
                } found
              </Typography>
            )}
          </Stack>
        </Paper>
      </Stack>
      <Grid container spacing={{ xs: 1, sm: 2, md: 3 }}>
        {/* Sidebar Filters */}
        {(filtersOpen || !isMobile) && (
          <Grid item xs={12} md={3}>
            {isMobile ? (
              <Drawer
                anchor="bottom"
                open={filtersOpen}
                onClose={() => setFiltersOpen(false)}
                PaperProps={{
                  sx: {
                    maxHeight: '80vh',
                    borderTopLeftRadius: 16,
                    borderTopRightRadius: 16,
                  }
                }}
              >
                <Box sx={{ p: { xs: 2, sm: 3 } }}>
                  <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
                    <Typography variant="h6" fontWeight={600}>
                      Filters
                    </Typography>
                    <IconButton onClick={() => setFiltersOpen(false)}>
                      <ClearIcon />
                    </IconButton>
                  </Stack>
                  <FilterContent 
                    activeFiltersCount={activeFiltersCount}
                    clearAllFilters={clearAllFilters}
                    search={search}
                    setSearch={setSearch}
                    selectedTypes={selectedTypes}
                    setSelectedTypes={setSelectedTypes}
                    debouncedMin={debouncedMin}
                    debouncedMax={debouncedMax}
                    minPrice={minPrice}
                    setMinPrice={setMinPrice}
                    maxPrice={maxPrice}
                    setMaxPrice={setMaxPrice}
                    cardTypes={cardTypes}
                    isSmallMobile={isSmallMobile}
                  />
                </Box>
              </Drawer>
            ) : (
              <Paper 
                elevation={1} 
                sx={{ 
                  position: 'sticky', 
                  top: 100, 
                  maxHeight: 'calc(100vh - 120px)',
                  overflowY: 'auto'
                }}
              >
                <Box sx={{ p: 3 }}>
                  <FilterContent 
                    activeFiltersCount={activeFiltersCount}
                    clearAllFilters={clearAllFilters}
                    search={search}
                    setSearch={setSearch}
                    selectedTypes={selectedTypes}
                    setSelectedTypes={setSelectedTypes}
                    debouncedMin={debouncedMin}
                    debouncedMax={debouncedMax}
                    minPrice={minPrice}
                    setMinPrice={setMinPrice}
                    maxPrice={maxPrice}
                    setMaxPrice={setMaxPrice}
                    cardTypes={cardTypes}
                    isSmallMobile={isSmallMobile}
                  />
                </Box>
              </Paper>
            )}
          </Grid>
        )}

        {/* Main Content */}
        <Grid item xs={12} md={filtersOpen && !isMobile ? 9 : 12}>
          {/* Top Pagination */}
          {total > 0 && (
            <Stack 
              direction={{ xs: 'column', sm: 'row' }} 
              justifyContent="space-between" 
              alignItems={{ xs: 'center', sm: 'center' }} 
              spacing={{ xs: 1, sm: 0 }}
              sx={{ mb: { xs: 2, md: 3 } }}
            >
              <Typography 
                variant="body2" 
                color="text.secondary"
                sx={{ 
                  fontSize: { xs: '0.8rem', sm: '0.875rem' },
                  textAlign: 'center'
                }}
              >
                Showing {Math.min((page - 1) * 30 + 1, total)} - {Math.min(page * 30, total)} of {total} results
              </Typography>
              <Pagination 
                count={Math.ceil(total / 30)} 
                page={page} 
                onChange={(_, p) => setPage(p)} 
                color="primary" 
                size={isSmallMobile ? 'small' : 'medium'}
                showFirstButton={!isSmallMobile}
                showLastButton={!isSmallMobile}
                siblingCount={isSmallMobile ? 0 : 1}
                boundaryCount={1}
              />
            </Stack>
          )}

          {/* Product Grid */}
          <Grid container spacing={{ xs: 1.5, sm: 2, md: viewMode === 'list' ? 2 : 3 }}>
            {currentTab === 'cards' ? (
              // Trading Cards Tab Content
              <>
                {loading ? (
              // Loading Skeletons
              (Array.from({ length: 8 }).map((_, idx) => (
                <Grid 
                  item 
                  xs={6} 
                  sm={6} 
                  md={viewMode === 'list' ? 12 : 4} 
                  lg={viewMode === 'list' ? 12 : 3} 
                  key={`skeleton-${idx}`}
                >
                  <Card elevation={2}>
                    <Box sx={{ 
                      p: { xs: 1, sm: 2 }, 
                      bgcolor: '#f8f9fa', 
                      display: 'flex', 
                      justifyContent: 'center' 
                    }}>
                      <Skeleton 
                        variant="rectangular" 
                        sx={{ 
                          borderRadius: 2,
                          width: { xs: 120, sm: 180, md: 240 },
                          height: { xs: 160, sm: 240, md: 320 }
                        }} 
                      />
                    </Box>
                    <CardContent sx={{ p: { xs: 1, sm: 2 } }}>
                      <Stack spacing={1}>
                        <Skeleton width="80%" sx={{ height: { xs: 20, sm: 28 } }} />
                        <Skeleton width="60%" sx={{ height: { xs: 18, sm: 24 } }} />
                        <Skeleton width="40%" sx={{ height: { xs: 16, sm: 20 } }} />
                      </Stack>
                    </CardContent>
                  </Card>
                </Grid>
              )))
            ) : filteredListings(listings).length === 0 ? (
              // No Results
              (<Grid item xs={12}>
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
              </Grid>)
            ) : (
              // Product Cards
              (filteredListings(listings).map((listing) => (
                <Grid 
                  item 
                  xs={6} 
                  sm={6} 
                  md={viewMode === 'list' ? 12 : 4} 
                  lg={viewMode === 'list' ? 12 : 3} 
                  key={listing.id}
                >
                  <Fade in timeout={300}>
                    <Card
                      elevation={2}
                      sx={{
                        height: '100%',
                        display: 'flex',
                        flexDirection: viewMode === 'list' && !isMobile ? 'row' : 'column',
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        cursor: 'pointer',
                        '&:hover': {
                          transform: viewMode === 'grid' && !isMobile ? 'translateY(-8px)' : isMobile ? 'translateY(-4px)' : 'none',
                          boxShadow: (theme) => theme.shadows[12],
                          '& .cardImage': {
                            transform: isMobile ? 'scale(1.02)' : 'scale(1.05)'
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
                          p: { 
                            xs: 1, 
                            sm: viewMode === 'list' && !isMobile ? 1 : 2 
                          },
                          display: 'flex',
                          justifyContent: 'center',
                          alignItems: 'center',
                          minHeight: { 
                            xs: 160, 
                            sm: viewMode === 'list' && !isMobile ? 120 : 200,
                            md: viewMode === 'list' ? 120 : 280 
                          },
                          width: viewMode === 'list' && !isMobile ? 160 : '100%',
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
                              width: { 
                                xs: 80, 
                                sm: viewMode === 'list' && !isMobile ? 100 : 140,
                                md: viewMode === 'list' ? 100 : 240 
                              },
                              display: 'flex',
                              justifyContent: 'center'
                            }}
                          >
                            <CardDisplayWrapper 
                              card={listing} 
                              width="responsive"
                            />
                          </Box>
                        </LazyCardRenderer>

                        {/* Price Tag */}
                        <Zoom in timeout={500}>
                          <Box
                            className="priceTag"
                            sx={{
                              position: 'absolute',
                              top: { xs: 8, sm: 12 },
                              left: { xs: 8, sm: 12 },
                              bgcolor: 'success.main',
                              color: 'white',
                              px: { xs: 1, sm: 1.5 },
                              py: { xs: 0.25, sm: 0.5 },
                              borderRadius: 2,
                              fontSize: { xs: '0.75rem', sm: '0.875rem' },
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
                          size={isSmallMobile ? 'medium' : 'small'}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavorite(listing.id);
                          }}
                          sx={{
                            position: 'absolute',
                            top: { xs: 8, sm: 12 },
                            right: { xs: 8, sm: 12 },
                            bgcolor: 'rgba(255, 255, 255, 0.9)',
                            opacity: { xs: 1, sm: 0 },
                            transition: 'opacity 0.2s ease',
                            minWidth: { xs: 36, sm: 'auto' },
                            minHeight: { xs: 36, sm: 'auto' },
                            '&:hover': {
                              bgcolor: 'rgba(255, 255, 255, 1)',
                              transform: 'scale(1.1)'
                            }
                          }}
                        >
                          {favoriteListings.has(listing.id) ? (
                            <FavoriteIcon color="error" fontSize={isSmallMobile ? 'medium' : 'small'} />
                          ) : (
                            <FavoriteBorderIcon fontSize={isSmallMobile ? 'medium' : 'small'} />
                          )}
                        </IconButton>
                      </Box>

                      {/* Card Details */}
                      <CardContent sx={{ 
                        flex: 1, 
                        p: { xs: 1, sm: 1.5, md: 2 },
                        '&:last-child': { pb: { xs: 1, sm: 1.5, md: 2 } }
                      }}>
                        <Stack spacing={{ xs: 1, sm: 1.5 }} sx={{ height: '100%' }}>
                          {/* Card Name */}
                          <Typography 
                            variant={isSmallMobile ? 'subtitle2' : 'h6'} 
                            fontWeight={600}
                            sx={{ 
                              lineHeight: 1.2,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              display: '-webkit-box',
                              WebkitLineClamp: { xs: 1, sm: 2 },
                              WebkitBoxOrient: 'vertical',
                              fontSize: { xs: '0.9rem', sm: '1rem', md: '1.25rem' }
                            }}
                          >
                            {listing.name}
                          </Typography>

                          {/* Card Type and Price */}
                          <Stack 
                            direction={{ xs: 'column', sm: 'row' }} 
                            justifyContent="space-between" 
                            alignItems={{ xs: 'flex-start', sm: 'center' }}
                            spacing={{ xs: 0.5, sm: 0 }}
                          >
                            <Chip 
                              size="small" 
                              label={listing.type} 
                              variant="outlined"
                              sx={{ 
                                fontSize: { xs: '0.7rem', sm: '0.75rem' },
                                height: { xs: 24, sm: 32 }
                              }}
                            />
                            <Typography 
                              variant={isSmallMobile ? 'subtitle1' : 'h6'} 
                              fontWeight={700} 
                              color="success.main"
                              sx={{ fontSize: { xs: '0.9rem', sm: '1rem', md: '1.1rem' } }}
                            >
                              ${parseFloat(listing.priceUsd || String(listing.priceCredits / 100) || '0').toFixed(2)}
                            </Typography>
                          </Stack>

                          {/* Action Area */}
                          <Box sx={{ mt: 'auto', pt: { xs: 0.5, sm: 1 } }}>
                            <Stack direction="row" spacing={1} alignItems="center">
                              <Button
                                variant="contained"
                                size={isSmallMobile ? 'small' : 'medium'}
                                startIcon={!isSmallMobile && <ShoppingCartIcon />}
                                sx={{ 
                                  flex: 1,
                                  fontSize: { xs: '0.8rem', sm: '0.875rem' },
                                  py: { xs: 0.5, sm: 0.75 }
                                }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  router.push(`/marketplace/${listing.id}`);
                                }}
                              >
                                {isSmallMobile ? 'View' : 'View Details'}
                              </Button>
                            </Stack>
                          </Box>
                        </Stack>
                      </CardContent>
                    </Card>
                  </Fade>
                </Grid>
              )))
                )}
              </>
            ) : (
              // Booster Packs Tab Content
              <>
                {packsLoading ? (
                  // Loading Skeletons for Booster Packs
                  Array.from({ length: 6 }).map((_, idx) => (
                    <Grid 
                      item 
                      xs={12} 
                      sm={6} 
                      md={4} 
                      key={`pack-skeleton-${idx}`}
                    >
                      <Card elevation={2}>
                        <Box sx={{ 
                          p: { xs: 2, sm: 3 }, 
                          bgcolor: 'linear-gradient(135deg, #f5f5f5, #e0e0e0)',
                          minHeight: 200,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          <CardGiftcardIcon sx={{ fontSize: 64, color: 'text.disabled' }} />
                        </Box>
                        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                          <Stack spacing={1}>
                            <Skeleton width="80%" sx={{ height: { xs: 24, sm: 28 } }} />
                            <Skeleton width="60%" sx={{ height: { xs: 20, sm: 24 } }} />
                            <Skeleton width="40%" sx={{ height: { xs: 18, sm: 20 } }} />
                          </Stack>
                        </CardContent>
                      </Card>
                    </Grid>
                  ))
                ) : boosterPacks.length === 0 ? (
                  // No Booster Packs Found
                  <Grid item xs={12}>
                    <Paper elevation={0} sx={{ p: 6, textAlign: 'center', bgcolor: 'grey.50' }}>
                      <CardGiftcardIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
                      <Typography variant="h6" color="text.secondary" sx={{ mb: 2 }}>
                        No booster packs found
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                        Be the first to create and list a custom booster pack!
                      </Typography>
                      <Button 
                        component={Link} 
                        href="/gallery/create-pack" 
                        variant="outlined"
                        startIcon={<CardGiftcardIcon />}
                      >
                        Create Booster Pack
                      </Button>
                    </Paper>
                  </Grid>
                ) : (
                  // Booster Pack Cards
                  boosterPacks.map((pack) => (
                    <Grid 
                      item 
                      xs={12} 
                      sm={6} 
                      md={4} 
                      key={pack.id}
                    >
                      <Fade in timeout={300}>
                        <Card
                          elevation={2}
                          sx={{
                            height: '100%',
                            display: 'flex',
                            flexDirection: 'column',
                            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                            cursor: 'pointer',
                            '&:hover': {
                              transform: 'translateY(-8px)',
                              boxShadow: (theme) => theme.shadows[12],
                              '& .packIcon': {
                                transform: 'scale(1.1) rotate(5deg)'
                              },
                              '& .priceTag': {
                                transform: 'scale(1.1)'
                              }
                            }
                          }}
                          onClick={() => router.push(`/marketplace/packs/${pack.id}`)}
                        >
                          {/* Pack Header */}
                          <Box
                            sx={{
                              position: 'relative',
                              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                              p: { xs: 3, sm: 4 },
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              justifyContent: 'center',
                              minHeight: 160,
                              color: 'white'
                            }}
                          >
                            <CardGiftcardIcon 
                              className="packIcon"
                              sx={{ 
                                fontSize: { xs: 48, sm: 64 }, 
                                mb: 1,
                                transition: 'transform 0.3s ease'
                              }} 
                            />
                            <Typography variant="h6" fontWeight={700} textAlign="center">
                              {pack.name}
                            </Typography>
                            <Typography variant="body2" sx={{ opacity: 0.9, textAlign: 'center' }}>
                              {pack.packSize} cards per pack
                            </Typography>

                            {/* Price Tag */}
                            <Zoom in timeout={500}>
                              <Box
                                className="priceTag"
                                sx={{
                                  position: 'absolute',
                                  top: 12,
                                  right: 12,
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
                                ${parseFloat(pack.priceUsd).toFixed(2)}
                              </Box>
                            </Zoom>
                          </Box>

                          {/* Pack Details */}
                          <CardContent sx={{ 
                            flex: 1, 
                            p: { xs: 2, sm: 3 },
                            '&:last-child': { pb: { xs: 2, sm: 3 } }
                          }}>
                            <Stack spacing={2} sx={{ height: '100%' }}>
                              {pack.description && (
                                <Typography 
                                  variant="body2" 
                                  color="text.secondary"
                                  sx={{ 
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    display: '-webkit-box',
                                    WebkitLineClamp: 2,
                                    WebkitBoxOrient: 'vertical'
                                  }}
                                >
                                  {pack.description}
                                </Typography>
                              )}

                              <Stack direction="row" spacing={1} flexWrap="wrap">
                                <Chip 
                                  size="small" 
                                  label={`${pack.packsAvailable} available`}
                                  color="primary"
                                  variant="outlined"
                                />
                                <Chip 
                                  size="small" 
                                  label={`${pack.packSize} cards`}
                                  variant="outlined"
                                />
                              </Stack>

                              {/* Action Area */}
                              <Box sx={{ mt: 'auto' }}>
                                <Button
                                  variant="contained"
                                  fullWidth
                                  startIcon={<ShoppingCartIcon />}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    router.push(`/marketplace/packs/${pack.id}`);
                                  }}
                                >
                                  View Pack
                                </Button>
                              </Box>
                            </Stack>
                          </CardContent>
                        </Card>
                      </Fade>
                    </Grid>
                  ))
                )}
              </>
            )}
          </Grid>
          {/* Bottom Pagination */}
          {total > 0 && (
            <Stack alignItems="center" sx={{ mt: { xs: 3, md: 4 } }}>
              <Pagination 
                count={Math.ceil(total / 30)} 
                page={page} 
                onChange={(_, p) => setPage(p)} 
                color="primary" 
                size={isSmallMobile ? 'medium' : 'large'}
                showFirstButton={!isSmallMobile}
                showLastButton={!isSmallMobile}
                siblingCount={isSmallMobile ? 0 : 2}
                boundaryCount={1}
              />
            </Stack>
          )}
        </Grid>
      </Grid>
    </Container>
  );
}


