'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { 
  Container, 
  Grid, 
  Card, 
  CardContent, 
  Typography, 
  Button, 
  Stack, 
  Chip, 
  Skeleton, 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions, 
  TextField, 
  Box, 
  Pagination,
  Checkbox,
  FormControlLabel,
  Tabs,
  Tab,
  MenuItem,
  Alert,
  Fade,
  Paper,
  IconButton,
  Tooltip
} from '@mui/material';
import { 
  Add as AddIcon,
  List as ListIcon,
  Search as SearchIcon,
  FilterList as FilterIcon
} from '@mui/icons-material';
import { useUser } from '@stackframe/stack';

interface UserCard {
  id: number;
  name: string;
  type: string;
  subtype: string | null;
  supertype: string;
  rarity: string | null;
  hitpoints: number | null;
  isPublic: boolean | null;
  createdAt: string;
  primaryImage?: string;
  primaryThumb?: string;
  listingStatus?: 'unlisted' | 'active' | 'sold' | 'canceled';
  currentListingId?: number;
  currentPrice?: number;
}

interface BulkListingItem {
  cardId: number;
  cardName: string;
  priceUsd: string;
}

export default function CreateListingPage() {
  const user = useUser();
  const [cards, setCards] = useState<UserCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Filters and search
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState<'all' | 'unlisted' | 'listed'>('unlisted');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  
  // Selection and bulk operations
  const [selectedCards, setSelectedCards] = useState<number[]>([]);
  const [bulkPrice, setBulkPrice] = useState('');
  const [showBulkDialog, setShowBulkDialog] = useState(false);
  const [bulkListings, setBulkListings] = useState<BulkListingItem[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  
  // Individual listing
  const [individualCard, setIndividualCard] = useState<UserCard | null>(null);
  const [individualPrice, setIndividualPrice] = useState('');
  const [individualBusy, setIndividualBusy] = useState(false);

  const fetchCards = useCallback(async () => {
    if (!user?.id) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const params = new URLSearchParams({
        userId: user.id,
        limit: '24',
        offset: String((page - 1) * 24),
        view: 'summary'
      });
      
      // Include both public and private cards for owner
      // This requires API modification to allow owners to see their private cards
      
      if (searchTerm.trim()) {
        params.set('search', searchTerm.trim());
      }
      
      const response = await fetch(`/api/cards?${params.toString()}`);
      if (!response.ok) {
        throw new Error('Failed to fetch cards');
      }
      
      const data = await response.json();
      const cardsWithListingStatus = await enrichCardsWithListingStatus(data.data);
      
      if (page === 1) {
        setCards(cardsWithListingStatus);
      } else {
        setCards(prev => [...prev, ...cardsWithListingStatus]);
      }
      
      setTotal(data.total || cardsWithListingStatus.length);
      setHasMore(cardsWithListingStatus.length === 24);
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load cards');
    } finally {
      setLoading(false);
    }
  }, [user?.id, page, searchTerm]);

  // Enrich cards with current listing status
  const enrichCardsWithListingStatus = async (cards: UserCard[]): Promise<UserCard[]> => {
    if (!cards.length) return cards;
    
    try {
      const cardIds = cards.map(c => c.id);
      const response = await fetch('/api/marketplace/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cardIds })
      });
      
      if (!response.ok) {
        return cards.map(card => ({ ...card, listingStatus: 'unlisted' as const }));
      }
      
      const listingData = await response.json();
      const listingMap = new Map(listingData.data?.map((l: any) => [l.cardId, l]) || []);
      
      return cards.map(card => {
        const listing = listingMap.get(card.id);
        return {
          ...card,
          listingStatus: listing ? (listing.status as 'active' | 'sold' | 'canceled') : 'unlisted',
          currentListingId: listing?.id,
          currentPrice: listing?.priceUsd ? parseFloat(listing.priceUsd) : undefined
        };
      });
    } catch {
      return cards.map(card => ({ ...card, listingStatus: 'unlisted' as const }));
    }
  };

  useEffect(() => {
    setPage(1);
    setCards([]);
  }, [searchTerm, filter]);

  useEffect(() => {
    fetchCards();
  }, [fetchCards]);

  const filteredCards = cards.filter(card => {
    if (filter === 'unlisted') return card.listingStatus === 'unlisted';
    if (filter === 'listed') return card.listingStatus === 'active';
    return true;
  });

  const handleCardSelect = (cardId: number, selected: boolean) => {
    setSelectedCards(prev => 
      selected 
        ? [...prev, cardId]
        : prev.filter(id => id !== cardId)
    );
  };

  const handleSelectAll = () => {
    const selectableCards = filteredCards.filter(card => card.listingStatus === 'unlisted');
    const allSelected = selectableCards.every(card => selectedCards.includes(card.id));
    
    if (allSelected) {
      setSelectedCards([]);
    } else {
      setSelectedCards(selectableCards.map(card => card.id));
    }
  };

  const openBulkDialog = () => {
    const selectedCardData = filteredCards.filter(card => selectedCards.includes(card.id));
    setBulkListings(selectedCardData.map(card => ({
      cardId: card.id,
      cardName: card.name,
      priceUsd: bulkPrice || '1.00'
    })));
    setShowBulkDialog(true);
  };

  const handleBulkCreate = async () => {
    setBulkBusy(true);
    try {
      const promises = bulkListings.map(item => 
        fetch('/api/marketplace', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cardId: item.cardId,
            priceUsd: parseFloat(item.priceUsd)
          })
        })
      );
      
      const results = await Promise.allSettled(promises);
      const successful = results.filter(r => r.status === 'fulfilled').length;
      
      if (successful > 0) {
        // Refresh cards to update listing status
        await fetchCards();
        setSelectedCards([]);
        setShowBulkDialog(false);
        setBulkListings([]);
      }
      
      if (successful < bulkListings.length) {
        setError(`Created ${successful} of ${bulkListings.length} listings. Some may have failed.`);
      }
      
    } catch (err) {
      setError('Failed to create bulk listings');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleIndividualCreate = async () => {
    if (!individualCard) return;
    
    setIndividualBusy(true);
    try {
      const response = await fetch('/api/marketplace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cardId: individualCard.id,
          priceUsd: parseFloat(individualPrice)
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create listing');
      }
      
      // Refresh cards to update listing status
      await fetchCards();
      setIndividualCard(null);
      setIndividualPrice('');
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create listing');
    } finally {
      setIndividualBusy(false);
    }
  };

  if (!user?.id) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Alert severity="warning">
          Please sign in to create listings.
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 2 }}>
      {/* Header */}
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h4" fontWeight={800} gutterBottom>
            Create New Listings
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Select cards from your collection to list on the marketplace
          </Typography>
        </Box>
        <Stack direction="row" spacing={2}>
          <Button
            component={Link}
            href="/marketplace/manage/listings"
            variant="outlined"
            startIcon={<ListIcon />}
          >
            View Listings
          </Button>
        </Stack>
      </Stack>

      {/* Filters and Search */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Stack direction="row" alignItems="center" spacing={2} sx={{ flexWrap: 'wrap' }}>
            <Tabs value={filter} onChange={(_, v) => setFilter(v)}>
              <Tab value="unlisted" label="Available to List" />
              <Tab value="listed" label="Already Listed" />
              <Tab value="all" label="All Cards" />
            </Tabs>
            
            <Box sx={{ flexGrow: 1 }} />
            
            <TextField
              size="small"
              placeholder="Search cards..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />
              }}
            />
            
            {filter === 'unlisted' && filteredCards.length > 0 && (
              <Stack direction="row" spacing={1}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={filteredCards.filter(c => c.listingStatus === 'unlisted').every(c => selectedCards.includes(c.id))}
                      indeterminate={selectedCards.length > 0 && selectedCards.length < filteredCards.filter(c => c.listingStatus === 'unlisted').length}
                      onChange={handleSelectAll}
                    />
                  }
                  label="Select All"
                />
                
                {selectedCards.length > 0 && (
                  <>
                    <TextField
                      size="small"
                      label="Bulk Price ($)"
                      type="number"
                      value={bulkPrice}
                      onChange={(e) => setBulkPrice(e.target.value)}
                      sx={{ width: 120 }}
                    />
                    <Button
                      variant="contained"
                      startIcon={<AddIcon />}
                      onClick={openBulkDialog}
                      disabled={!bulkPrice || parseFloat(bulkPrice) <= 0}
                    >
                      Bulk List ({selectedCards.length})
                    </Button>
                  </>
                )}
              </Stack>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* Error Display */}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Cards Grid */}
      <Grid container spacing={3}>
        {loading && cards.length === 0 ? (
          Array.from({ length: 8 }).map((_, idx) => (
            <Grid item xs={12} sm={6} md={4} lg={3} key={`skeleton-${idx}`}>
              <Card>
                <Skeleton variant="rectangular" height={280} />
                <CardContent>
                  <Skeleton width="80%" height={24} />
                  <Skeleton width="60%" height={20} />
                </CardContent>
              </Card>
            </Grid>
          ))
        ) : (
          filteredCards.map((card) => (
            <Grid item xs={12} sm={6} md={4} lg={3} key={card.id}>
              <Card sx={{ position: 'relative' }}>
                {card.listingStatus === 'unlisted' && (
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={selectedCards.includes(card.id)}
                        onChange={(e) => handleCardSelect(card.id, e.target.checked)}
                      />
                    }
                    label=""
                    sx={{ position: 'absolute', top: 8, left: 8, zIndex: 1 }}
                  />
                )}
                
                <Box sx={{ p: 2, textAlign: 'center', bgcolor: '#f8f9fa' }}>
                  {card.primaryImage || card.primaryThumb ? (
                    <img
                      src={card.primaryImage || card.primaryThumb}
                      alt={card.name}
                      style={{ width: '100%', maxWidth: 200, height: 'auto', borderRadius: 8 }}
                    />
                  ) : (
                    <Box
                      sx={{
                        width: '100%',
                        height: 280,
                        bgcolor: '#eee',
                        borderRadius: 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <Typography variant="body2" color="text.secondary">
                        No Preview
                      </Typography>
                    </Box>
                  )}
                </Box>
                
                <CardContent>
                  <Stack spacing={1}>
                    <Typography variant="h6" noWrap title={card.name}>
                      {card.name}
                    </Typography>
                    
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Chip size="small" label={card.type} />
                      {card.listingStatus === 'active' && card.currentPrice && (
                        <Chip 
                          size="small" 
                          color="success" 
                          label={`$${card.currentPrice.toFixed(2)}`} 
                        />
                      )}
                      <Chip
                        size="small"
                        color={
                          card.listingStatus === 'active' ? 'success' :
                          card.listingStatus === 'unlisted' ? 'default' : 'warning'
                        }
                        label={
                          card.listingStatus === 'active' ? 'Listed' :
                          card.listingStatus === 'unlisted' ? 'Available' : 
                          card.listingStatus
                        }
                      />
                    </Stack>
                    
                    <Stack direction="row" spacing={1}>
                      <Button
                        component={Link}
                        href={`/gallery/${card.id}`}
                        variant="outlined"
                        size="small"
                        fullWidth
                      >
                        View
                      </Button>
                      
                      {card.listingStatus === 'unlisted' && (
                        <Button
                          variant="contained"
                          size="small"
                          fullWidth
                          onClick={() => setIndividualCard(card)}
                        >
                          List
                        </Button>
                      )}
                      
                      {card.listingStatus === 'active' && (
                        <Button
                          component={Link}
                          href={`/marketplace/${card.currentListingId}`}
                          variant="contained"
                          size="small"
                          fullWidth
                        >
                          Manage
                        </Button>
                      )}
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          ))
        )}
      </Grid>

      {/* Load More */}
      {hasMore && cards.length > 0 && (
        <Stack alignItems="center" sx={{ mt: 4 }}>
          <Button
            variant="outlined"
            onClick={() => setPage(p => p + 1)}
            disabled={loading}
          >
            {loading ? 'Loading...' : 'Load More'}
          </Button>
        </Stack>
      )}

      {/* Empty State */}
      {!loading && filteredCards.length === 0 && (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            {filter === 'unlisted' ? 'No cards available to list' : 
             filter === 'listed' ? 'No active listings' : 'No cards found'}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {filter === 'unlisted' ? 'All your cards are already listed or create some new cards first.' :
             filter === 'listed' ? 'You haven\'t created any listings yet.' :
             searchTerm ? 'Try adjusting your search terms.' : 'Create some cards first to get started.'}
          </Typography>
          <Button
            component={Link}
            href="/creator"
            variant="contained"
          >
            Create New Card
          </Button>
        </Paper>
      )}

      {/* Bulk Listing Dialog */}
      <Dialog open={showBulkDialog} onClose={() => !bulkBusy && setShowBulkDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>Create Bulk Listings</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 2 }}>
            Review and adjust prices for {bulkListings.length} cards:
          </Typography>
          
          <Stack spacing={2} sx={{ maxHeight: 400, overflow: 'auto' }}>
            {bulkListings.map((item, index) => (
              <Stack key={item.cardId} direction="row" alignItems="center" spacing={2}>
                <Typography variant="body2" sx={{ flexGrow: 1 }}>
                  {item.cardName}
                </Typography>
                <TextField
                  size="small"
                  label="Price ($)"
                  type="number"
                  value={item.priceUsd}
                  onChange={(e) => {
                    setBulkListings(prev => prev.map((listing, i) => 
                      i === index ? { ...listing, priceUsd: e.target.value } : listing
                    ));
                  }}
                  sx={{ width: 100 }}
                />
              </Stack>
            ))}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowBulkDialog(false)} disabled={bulkBusy}>
            Cancel
          </Button>
          <Button
            onClick={handleBulkCreate}
            variant="contained"
            disabled={bulkBusy || bulkListings.some(item => !item.priceUsd || parseFloat(item.priceUsd) <= 0)}
          >
            {bulkBusy ? 'Creating...' : `Create ${bulkListings.length} Listings`}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Individual Listing Dialog */}
      <Dialog open={!!individualCard} onClose={() => !individualBusy && setIndividualCard(null)}>
        <DialogTitle>Create Listing</DialogTitle>
        <DialogContent>
          {individualCard && (
            <>
              <Typography variant="body2" sx={{ mb: 2 }}>
                Create a listing for <strong>{individualCard.name}</strong>
              </Typography>
              <TextField
                autoFocus
                fullWidth
                label="Price (USD)"
                type="number"
                value={individualPrice}
                onChange={(e) => setIndividualPrice(e.target.value)}
                placeholder="e.g. 5.99"
                helperText="Set a competitive price for your card"
              />
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIndividualCard(null)} disabled={individualBusy}>
            Cancel
          </Button>
          <Button
            onClick={handleIndividualCreate}
            variant="contained"
            disabled={individualBusy || !individualPrice || parseFloat(individualPrice) <= 0}
          >
            {individualBusy ? 'Creating...' : 'Create Listing'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
