'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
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
  MenuItem,
  Alert,
  Paper,
  IconButton,
  Tooltip,
  useMediaQuery,
  Breadcrumbs,
  Link as MUILink,
  Divider,
  Stepper,
  Step,
  StepLabel,
  StepContent,
  MobileStepper,
  Fab,
  SpeedDial,
  SpeedDialAction,
  SpeedDialIcon,
  Slide,
  Fade,
  useTheme,
  alpha
} from '@mui/material';
import { 
  Add as AddIcon,
  List as ListIcon,
  Search as SearchIcon,
  FilterList as FilterIcon,
  Close as CloseIcon,
  Check as CheckIcon,
  ArrowBack as ArrowBackIcon,
  ArrowForward as ArrowForwardIcon,
  KeyboardArrowUp as KeyboardArrowUpIcon,
  KeyboardArrowDown as KeyboardArrowDownIcon,
  AttachMoney as AttachMoneyIcon,
  ShoppingCart as ShoppingCartIcon
} from '@mui/icons-material';
import { useSession } from 'next-auth/react';
import { 
  CardDisplayWrapper, 
  LazyCardRenderer, 
  useCardLoadingState 
} from '@components/CardDisplayWrapper';

interface UserCard {
  id: number;
  name: string;
  type: string;
  subtype?: string;
  supertype: string;
  rarity?: string;
  hitpoints?: number;
  isPublic?: boolean;
  createdAt: string;
  primaryImage?: string;
  primaryThumb?: string;
  listingStatus?: 'unlisted' | 'active' | 'sold' | 'canceled';
  currentListingId?: number;
  currentPrice?: number;
  imageData?: {
    dataUrl?: string;
    width?: number;
    height?: number;
    generated?: string[];
    thumbs?: string[];
  };
  cardEditorState?: any;
  illustrator?: string;
  description?: string;
  dexStats?: string;
  dexEntry?: string;
  ability?: any;
  moves?: any;
}

interface BulkListingItem {
  cardId: number;
  cardName: string;
  priceUsd: string;
}

interface ListingStep {
  card: UserCard;
  price: string;
  isValid: boolean;
}

export default function CreateListingPage() {
  const { data: session } = useSession();
  const user = session?.user;
  const isMobile = useMediaQuery('(max-width:960px)');
  const isTablet = useMediaQuery('(max-width:1200px)');
  const isSmallMobile = useMediaQuery('(max-width:480px)');
  const theme = useTheme();
  const [cards, setCards] = useState<UserCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [initialRender, setInitialRender] = useState(true);
  
  // Use the card loading hook
  const { handleCardLoad, isCardLoaded } = useCardLoadingState();
  
  // Filters and search
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const itemsPerPage = 24;
  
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

  // Mobile listing flow states
  const [showMobileListingFlow, setShowMobileListingFlow] = useState(false);
  const [listingSteps, setListingSteps] = useState<ListingStep[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [mobileListingBusy, setMobileListingBusy] = useState(false);
  const [showInstructions, setShowInstructions] = useState(true);

  const fetchCards = useCallback(async () => {
    if (!user?.id) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const params = new URLSearchParams({
        userId: user.id,
        limit: String(itemsPerPage),
        offset: String((page - 1) * itemsPerPage),
        view: 'full' // Get full card data for proper rendering
      });
      
      // Include both public and private cards for owner
      // Don't set isPublic parameter to get both public and private cards
      
      if (searchTerm.trim()) {
        params.set('search', searchTerm.trim());
      }
      
      const response = await fetch(`/api/cards?${params.toString()}`);
      if (!response.ok) {
        throw new Error('Failed to fetch cards');
      }
      
      const data = await response.json();
      const cardsWithListingStatus = await enrichCardsWithListingStatus(data.data);
      
      // Always replace cards for pagination (not append)
      setCards(cardsWithListingStatus);
      setTotal(data.total || cardsWithListingStatus.length);
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load cards');
    } finally {
      setLoading(false);
      // Set initial render to false after first load
      if (initialRender) {
        setTimeout(() => setInitialRender(false), 100);
      }
    }
  }, [user?.id, page, searchTerm, initialRender]);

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
        const listing: any = listingMap.get(card.id);
        return {
          ...card,
          listingStatus: listing ? (listing.status as 'active' | 'sold' | 'canceled') : ('unlisted' as const),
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
  }, [searchTerm]);

  useEffect(() => {
    fetchCards();
  }, [fetchCards]);

  // Only show unlisted cards (available to list)
  const filteredCards = cards.filter(card => card.listingStatus === 'unlisted');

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

  // Mobile listing flow functions
  const startMobileListingFlow = () => {
    const selectedCardData = filteredCards.filter(card => selectedCards.includes(card.id));
    const steps: ListingStep[] = selectedCardData.map(card => ({
      card,
      price: bulkPrice || '1.00',
      isValid: !!(bulkPrice && parseFloat(bulkPrice) > 0)
    }));
    
    setListingSteps(steps);
    setCurrentStepIndex(0);
    setShowMobileListingFlow(true);
  };

  const updateStepPrice = (stepIndex: number, price: string) => {
    setListingSteps(prev => prev.map((step, index) => 
      index === stepIndex 
        ? { ...step, price, isValid: !!(price && parseFloat(price) > 0) }
        : step
    ));
  };

  const goToNextStep = () => {
    if (currentStepIndex < listingSteps.length - 1) {
      setCurrentStepIndex(prev => prev + 1);
    }
  };

  const goToPreviousStep = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(prev => prev - 1);
    }
  };

  const handleMobileListingCreate = async () => {
    setMobileListingBusy(true);
    try {
      const promises = listingSteps.map(step => 
        fetch('/api/marketplace', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cardId: step.card.id,
            priceUsd: parseFloat(step.price)
          })
        })
      );
      
      const results = await Promise.allSettled(promises);
      const successful = results.filter(r => r.status === 'fulfilled').length;
      
      if (successful > 0) {
        // Refresh cards to update listing status
        await fetchCards();
        setSelectedCards([]);
        setShowMobileListingFlow(false);
        setListingSteps([]);
        setCurrentStepIndex(0);
      }
      
      if (successful < listingSteps.length) {
        setError(`Created ${successful} of ${listingSteps.length} listings. Some may have failed.`);
      }
      
    } catch (err) {
      setError('Failed to create listings');
    } finally {
      setMobileListingBusy(false);
    }
  };

  const closeMobileListingFlow = () => {
    if (!mobileListingBusy) {
      setShowMobileListingFlow(false);
      setListingSteps([]);
      setCurrentStepIndex(0);
    }
  };

  if (!user?.id) {
    return (
      <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 3, md: 4 }, px: { xs: 1, sm: 2 } }}>
        <Alert severity="warning">
          Please sign in to create listings.
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 3, md: 4 }, px: { xs: 1, sm: 2 } }}>
      {/* Breadcrumbs */}
      <Breadcrumbs aria-label="breadcrumb" sx={{ mb: 2 }}>
        <MUILink component={Link} href="/">Home</MUILink>
        <MUILink component={Link} href="/marketplace">Marketplace</MUILink>
        <MUILink component={Link} href="/marketplace/manage">Manage</MUILink>
        <Typography color="text.primary">Create Listing</Typography>
      </Breadcrumbs>

      {/* Header */}
      <Stack 
        direction={{ xs: 'column', sm: 'row' }} 
        alignItems={{ xs: 'flex-start', sm: 'center' }} 
        justifyContent="space-between" 
        spacing={{ xs: 2, sm: 0 }}
        sx={{ mb: { xs: 2, md: 3 } }}
      >
        <Box>
          <Typography 
            variant={isSmallMobile ? 'h5' : 'h4'} 
            fontWeight={800} 
            gutterBottom
            sx={{ fontSize: { xs: '1.5rem', sm: '2rem', md: '2.125rem' } }}
          >
            Create New Listings
          </Typography>
          <Typography 
            variant="body1" 
            color="text.secondary"
            sx={{ fontSize: { xs: '0.9rem', sm: '1rem' } }}
          >
            Select cards from your collection to list on the marketplace
          </Typography>
        </Box>
        <Stack direction={{ xs: 'row', sm: 'row' }} spacing={1} sx={{ width: { xs: '100%', sm: 'auto' } }}>
          <Button
            component={Link}
            href="/marketplace/manage/listings"
            variant="outlined"
            startIcon={!isSmallMobile && <ListIcon />}
            size={isSmallMobile ? 'small' : 'medium'}
            sx={{ flex: { xs: 1, sm: 'none' } }}
          >
            {isSmallMobile ? 'Listings' : 'View Listings'}
          </Button>
        </Stack>
      </Stack>

      {/* Search and Bulk Actions */}
      <Card sx={{ mb: { xs: 2, md: 3 } }}>
        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
          <Stack spacing={{ xs: 2, md: 3 }}>
            {/* Header Row */}
            <Stack 
              direction={{ xs: 'column', sm: 'row' }} 
              alignItems={{ xs: 'flex-start', sm: 'center' }} 
              justifyContent="space-between"
              spacing={{ xs: 1, sm: 2 }}
            >
              <Typography 
                variant={isSmallMobile ? 'subtitle1' : 'h6'} 
                color="primary" 
                sx={{ fontWeight: 600, fontSize: { xs: '1rem', sm: '1.25rem' } }}
              >
                Cards Available to List
              </Typography>
              
              {/* Search Field */}
              <TextField
                size={isSmallMobile ? 'medium' : 'small'}
                placeholder="Search cards..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                sx={{ 
                  width: { xs: '100%', sm: 280 },
                  maxWidth: '100%'
                }}
                InputProps={{
                  startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />
                }}
              />
            </Stack>
            
            {/* Bulk Actions Row */}
            {filteredCards.length > 0 && (
              <>
                {!isSmallMobile && <Divider />}
                <Stack 
                  direction={{ xs: 'column', sm: 'row' }} 
                  spacing={{ xs: 2, sm: 1 }}
                  alignItems={{ xs: 'stretch', sm: 'center' }}
                  sx={{ flexWrap: 'wrap' }}
                >
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={filteredCards.every(c => selectedCards.includes(c.id))}
                        indeterminate={selectedCards.length > 0 && selectedCards.length < filteredCards.length}
                        onChange={handleSelectAll}
                        size={isSmallMobile ? 'medium' : 'small'}
                      />
                    }
                    label="Select All"
                    sx={{ 
                      mr: { xs: 0, sm: 2 },
                      '& .MuiFormControlLabel-label': {
                        fontSize: { xs: '0.9rem', sm: '0.875rem' }
                      }
                    }}
                  />
                  
                  {selectedCards.length > 0 && (
                    <Stack 
                      direction={{ xs: 'column', sm: 'row' }} 
                      spacing={1}
                      sx={{ 
                        flex: 1, 
                        alignItems: { xs: 'stretch', sm: 'center' },
                        p: { xs: 2, sm: 0 },
                        backgroundColor: { xs: alpha(theme.palette.primary.main, 0.05), sm: 'transparent' },
                        borderRadius: { xs: 2, sm: 0 },
                        border: { xs: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`, sm: 'none' }
                      }}
                    >
                      {isMobile && (
                        <Typography 
                          variant="body2" 
                          color="primary" 
                          sx={{ 
                            textAlign: 'center',
                            fontWeight: 600,
                            mb: { xs: 1, sm: 0 }
                          }}
                        >
                          {selectedCards.length} card{selectedCards.length !== 1 ? 's' : ''} selected
                        </Typography>
                      )}
                      <TextField
                        size={isSmallMobile ? 'medium' : 'small'}
                        label="Bulk Price ($)"
                        type="number"
                        value={bulkPrice}
                        onChange={(e) => setBulkPrice(e.target.value)}
                        sx={{ 
                          width: { xs: '100%', sm: 140 },
                          minWidth: { sm: 120 }
                        }}
                      />
                      {isMobile ? (
                        <Button
                          variant="contained"
                          startIcon={<AddIcon />}
                          onClick={startMobileListingFlow}
                          disabled={!bulkPrice || parseFloat(bulkPrice) <= 0}
                          size="medium"
                          sx={{ 
                            minWidth: '100%',
                            py: 1
                          }}
                        >
                          List {selectedCards.length} Cards
                        </Button>
                      ) : (
                        <Button
                          variant="contained"
                          startIcon={<AddIcon />}
                          onClick={openBulkDialog}
                          disabled={!bulkPrice || parseFloat(bulkPrice) <= 0}
                          size="small"
                          sx={{ 
                            minWidth: { sm: 160 },
                            py: { sm: 0.75 }
                          }}
                        >
                          Bulk List ({selectedCards.length})
                        </Button>
                      )}
                    </Stack>
                  )}
                </Stack>
              </>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* Instructions Banner - Mobile Only */}
      {isMobile && showInstructions && (
        <Alert 
          severity="info" 
          sx={{ mb: { xs: 2, md: 3 } }} 
          onClose={() => setShowInstructions(false)}
          action={
            <Button 
              color="inherit" 
              size="small" 
              onClick={() => setShowInstructions(false)}
            >
              Got it
            </Button>
          }
        >
          <Typography variant="body2" sx={{ mb: 1 }}>
            <strong>How to create listings:</strong>
          </Typography>
          <Typography variant="body2" component="div">
            1. Select cards using the checkboxes
            <br />
            2. Set a bulk price or individual prices
            <br />
            3. Tap "List Cards" to start the pricing flow
            <br />
            4. Review each card and set final prices
          </Typography>
        </Alert>
      )}

      {/* Error Display */}
      {error && (
        <Alert severity="error" sx={{ mb: { xs: 2, md: 3 } }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Cards Grid */}
      <Grid container spacing={{ xs: 1.5, sm: 2, md: 3 }}>
          {loading && cards.length === 0 ? (
            Array.from({ length: 8 }).map((_, idx) => (
              <Grid item xs={6} sm={6} md={4} lg={3} key={`skeleton-${idx}`}>
                <Card>
                  <Box
                    sx={{
                      p: { xs: 0.5, sm: 1 },
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      minHeight: { xs: 200, sm: 250, md: 300 },
                      backgroundColor: '#f8f9fa'
                    }}
                  >
                    <Skeleton 
                      variant="rectangular" 
                      sx={{
                        borderRadius: 2,
                        width: { xs: 120, sm: 160, md: 200 },
                        height: { xs: 160, sm: 220, md: 278 }
                      }}
                    />
                  </Box>
                  <CardContent sx={{ p: { xs: 1, sm: 2 } }}>
                    <Skeleton width="80%" sx={{ height: { xs: 20, sm: 24 }, mb: 1 }} />
                    <Stack direction="row" spacing={1} sx={{ mb: 1 }}>
                      <Skeleton width={60} sx={{ height: { xs: 20, sm: 24 } }} />
                      <Skeleton width={60} sx={{ height: { xs: 20, sm: 24 } }} />
                    </Stack>
                    <Stack direction="row" spacing={1}>
                      <Skeleton width="45%" sx={{ height: { xs: 32, sm: 36 } }} />
                      <Skeleton width="45%" sx={{ height: { xs: 32, sm: 36 } }} />
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            ))
          ) : (
          filteredCards.map((card) => (
            <Grid item xs={6} sm={6} md={4} lg={3} key={card.id}>
              <LazyCardRenderer
                card={card}
                isLoaded={isCardLoaded(card.id)}
                onLoad={() => handleCardLoad(card.id)}
              >
                <Card sx={{ position: 'relative', height: '100%' }}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={selectedCards.includes(card.id)}
                        onChange={(e) => handleCardSelect(card.id, e.target.checked)}
                        size={isSmallMobile ? 'medium' : 'small'}
                      />
                    }
                    label=""
                    sx={{ 
                      position: 'absolute', 
                      top: { xs: 4, sm: 8 }, 
                      left: { xs: 4, sm: 8 }, 
                      zIndex: 1,
                      '& .MuiCheckbox-root': {
                        p: { xs: 0.5, sm: 1 }
                      }
                    }}
                  />
                  
                  <Box
                    sx={{
                      p: { xs: 0.5, sm: 1 },
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      minHeight: { xs: 200, sm: 250, md: 300 },
                      backgroundColor: '#f8f9fa'
                    }}
                  >
                    <CardDisplayWrapper 
                      card={card} 
                      width={isSmallMobile ? 'constrained' : 'responsive'}
                    />
                  </Box>
                  
                  <CardContent sx={{ 
                    p: { xs: 1, sm: 2 },
                    '&:last-child': { pb: { xs: 1, sm: 2 } }
                  }}>
                    <Stack spacing={{ xs: 0.5, sm: 1 }}>
                      <Typography 
                        variant={isSmallMobile ? 'subtitle2' : 'h6'} 
                        noWrap 
                        title={card.name}
                        sx={{ fontSize: { xs: '0.9rem', sm: '1.25rem' } }}
                      >
                        {card.name}
                      </Typography>
                      
                      <Stack 
                        direction={{ xs: 'column', sm: 'row' }} 
                        spacing={{ xs: 0.5, sm: 1 }} 
                        alignItems={{ xs: 'flex-start', sm: 'center' }}
                      >
                        <Chip 
                          size="small" 
                          label={card.type} 
                          sx={{ 
                            fontSize: { xs: '0.7rem', sm: '0.75rem' },
                            height: { xs: 24, sm: 32 }
                          }}
                        />
                        <Chip 
                          size="small" 
                          color="default" 
                          label="Available" 
                          sx={{ 
                            fontSize: { xs: '0.7rem', sm: '0.75rem' },
                            height: { xs: 24, sm: 32 }
                          }}
                        />
                      </Stack>
                      
                      <Stack 
                        direction={{ xs: 'column', sm: 'row' }} 
                        spacing={{ xs: 0.5, sm: 1 }}
                        sx={{ mt: { xs: 0.5, sm: 1 } }}
                      >
                        <Button
                          component={Link}
                          href={`/gallery/${card.id}`}
                          variant="outlined"
                          size={isSmallMobile ? 'small' : 'medium'}
                          fullWidth
                          sx={{ 
                            fontSize: { xs: '0.8rem', sm: '0.875rem' },
                            py: { xs: 0.5, sm: 0.75 }
                          }}
                        >
                          View
                        </Button>
                        
                        <Button
                          variant="contained"
                          size={isSmallMobile ? 'small' : 'medium'}
                          fullWidth
                          onClick={() => setIndividualCard(card)}
                          sx={{ 
                            fontSize: { xs: '0.8rem', sm: '0.875rem' },
                            py: { xs: 0.5, sm: 0.75 }
                          }}
                        >
                          List
                        </Button>
                      </Stack>
                    </Stack>
                  </CardContent>
                </Card>
              </LazyCardRenderer>
            </Grid>
          ))
        )}
        </Grid>

      {/* Pagination */}
      {total > itemsPerPage && (
        <Stack alignItems="center" sx={{ mt: { xs: 3, md: 4 } }}>
          <Pagination
            count={Math.ceil(total / itemsPerPage)}
            page={page}
            onChange={(_, newPage) => setPage(newPage)}
            color="primary"
            size={isSmallMobile ? 'medium' : 'large'}
            showFirstButton={!isSmallMobile}
            showLastButton={!isSmallMobile}
            siblingCount={isSmallMobile ? 0 : 1}
            boundaryCount={1}
          />
          <Typography 
            variant="body2" 
            color="text.secondary" 
            sx={{ 
              mt: 1,
              fontSize: { xs: '0.8rem', sm: '0.875rem' },
              textAlign: 'center'
            }}
          >
            Showing {((page - 1) * itemsPerPage) + 1} - {Math.min(page * itemsPerPage, total)} of {total} cards
          </Typography>
        </Stack>
      )}

      {/* Empty State */}
      {!loading && filteredCards.length === 0 && (
        <Paper sx={{ 
          p: { xs: 3, sm: 4 }, 
          textAlign: 'center',
          mx: { xs: 0, sm: 2 }
        }}>
          <Typography 
            variant={isSmallMobile ? 'subtitle1' : 'h6'} 
            color="text.secondary" 
            gutterBottom
            sx={{ fontSize: { xs: '1.1rem', sm: '1.25rem' } }}
          >
            No cards available to list
          </Typography>
          <Typography 
            variant="body2" 
            color="text.secondary" 
            sx={{ 
              mb: { xs: 2, sm: 3 },
              fontSize: { xs: '0.9rem', sm: '0.875rem' }
            }}
          >
            {searchTerm ? 'No cards match your search. Try adjusting your search terms.' : 'All your cards are already listed or you need to create some new cards first.'}
          </Typography>
          <Button
            component={Link}
            href="/creator"
            variant="contained"
            size={isSmallMobile ? 'medium' : 'large'}
            sx={{ 
              fontSize: { xs: '0.9rem', sm: '1rem' },
              px: { xs: 3, sm: 4 }
            }}
          >
            Create New Card
          </Button>
        </Paper>
      )}

      {/* Mobile Listing Flow - Bottom Sheet */}
      <Dialog
        open={showMobileListingFlow}
        onClose={closeMobileListingFlow}
        fullScreen={true}
        PaperProps={{
          sx: {
            margin: 0,
            borderRadius: 0,
            maxHeight: '100vh',
            display: 'flex',
            flexDirection: 'column'
          }
        }}
      >
        {/* Header */}
        <Box
          sx={{
            p: 2,
            borderBottom: `1px solid ${theme.palette.divider}`,
            background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.primary.dark})`,
            color: 'white',
            position: 'relative'
          }}
        >
          <Stack direction="row" alignItems="center" spacing={2}>
            <IconButton
              onClick={closeMobileListingFlow}
              disabled={mobileListingBusy}
              sx={{ color: 'white' }}
            >
              <CloseIcon />
            </IconButton>
            <Box sx={{ flex: 1 }}>
              <Typography variant="h6" fontWeight={600}>
                Set Prices for {listingSteps.length} Cards
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.9 }}>
                Step {currentStepIndex + 1} of {listingSteps.length}
              </Typography>
            </Box>
          </Stack>
        </Box>

        {/* Progress Bar */}
        <Box sx={{ p: 2, pb: 1 }}>
          <MobileStepper
            variant="progress"
            steps={listingSteps.length}
            position="static"
            activeStep={currentStepIndex}
            sx={{ 
              background: 'transparent',
              '& .MuiLinearProgress-root': {
                height: 8,
                borderRadius: 4
              }
            }}
            nextButton={null}
            backButton={null}
          />
        </Box>

        {/* Content */}
        <Box sx={{ flex: 1, overflow: 'auto', p: 2 }}>
          {listingSteps[currentStepIndex] && (
            <Stack spacing={3}>
              {/* Card Display */}
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  minHeight: 300,
                  backgroundColor: alpha(theme.palette.primary.main, 0.05),
                  borderRadius: 2,
                  p: 2
                }}
              >
                <CardDisplayWrapper 
                  card={listingSteps[currentStepIndex].card} 
                  width="constrained"
                />
              </Box>

              {/* Card Info */}
              <Stack spacing={1}>
                <Typography variant="h6" fontWeight={600}>
                  {listingSteps[currentStepIndex].card.name}
                </Typography>
                <Stack direction="row" spacing={1}>
                  <Chip 
                    size="small" 
                    label={listingSteps[currentStepIndex].card.type}
                    color="primary"
                    variant="outlined"
                  />
                  <Chip 
                    size="small" 
                    label={listingSteps[currentStepIndex].card.rarity || 'Common'}
                    variant="outlined"
                  />
                </Stack>
              </Stack>

              {/* Price Input */}
              <Stack spacing={2}>
                <Typography variant="subtitle1" fontWeight={500}>
                  Set your price
                </Typography>
                <TextField
                  fullWidth
                  label="Price (USD)"
                  type="number"
                  value={listingSteps[currentStepIndex].price}
                  onChange={(e) => updateStepPrice(currentStepIndex, e.target.value)}
                  placeholder="e.g. 5.99"
                  helperText="Set a competitive price for your card"
                  size="medium"
                  InputProps={{
                    startAdornment: <AttachMoneyIcon sx={{ mr: 1, color: 'text.secondary' }} />
                  }}
                  sx={{
                    '& .MuiInputBase-root': {
                      fontSize: '1.1rem',
                      py: 1
                    }
                  }}
                />
              </Stack>

              {/* Quick Price Suggestions */}
              <Stack spacing={1}>
                <Typography variant="body2" color="text.secondary">
                  Quick price options:
                </Typography>
                <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
                  {['1.99', '4.99', '9.99', '19.99'].map((price) => (
                    <Chip
                      key={price}
                      label={`$${price}`}
                      onClick={() => updateStepPrice(currentStepIndex, price)}
                      variant={listingSteps[currentStepIndex].price === price ? 'filled' : 'outlined'}
                      color={listingSteps[currentStepIndex].price === price ? 'primary' : 'default'}
                      sx={{ mb: 1 }}
                    />
                  ))}
                </Stack>
              </Stack>
            </Stack>
          )}
        </Box>

        {/* Navigation */}
        <Box
          sx={{
            p: 2,
            borderTop: `1px solid ${theme.palette.divider}`,
            background: theme.palette.background.paper
          }}
        >
          <Stack direction="row" spacing={2}>
            <Button
              variant="outlined"
              onClick={goToPreviousStep}
              disabled={currentStepIndex === 0 || mobileListingBusy}
              startIcon={<ArrowBackIcon />}
              sx={{ flex: 1 }}
            >
              Previous
            </Button>
            
            {currentStepIndex < listingSteps.length - 1 ? (
              <Button
                variant="contained"
                onClick={goToNextStep}
                disabled={!listingSteps[currentStepIndex]?.isValid || mobileListingBusy}
                endIcon={<ArrowForwardIcon />}
                sx={{ flex: 1 }}
              >
                Next
              </Button>
            ) : (
              <Button
                variant="contained"
                onClick={handleMobileListingCreate}
                disabled={!listingSteps.every(step => step.isValid) || mobileListingBusy}
                startIcon={<ShoppingCartIcon />}
                sx={{ flex: 1 }}
              >
                {mobileListingBusy ? 'Creating...' : `Create ${listingSteps.length} Listings`}
              </Button>
            )}
          </Stack>
        </Box>
      </Dialog>

      {/* Bulk Listing Dialog - Desktop Only */}
      {!isMobile && (
        <Dialog 
          open={showBulkDialog} 
          onClose={() => !bulkBusy && setShowBulkDialog(false)} 
          maxWidth="md" 
          fullWidth
          PaperProps={{
            sx: {
              margin: { xs: 0, sm: 2 },
              maxHeight: { xs: '100vh', sm: 'calc(100vh - 64px)' }
            }
          }}
        >
          <DialogTitle sx={{ 
            pb: { xs: 1, sm: 2 },
            fontSize: { xs: '1.1rem', sm: '1.25rem' }
          }}>
            Create Bulk Listings
          </DialogTitle>
          <DialogContent sx={{ px: { xs: 2, sm: 3 } }}>
            <Typography 
              variant="body2" 
              sx={{ 
                mb: 2,
                fontSize: { xs: '0.9rem', sm: '0.875rem' }
              }}
            >
              Review and adjust prices for {bulkListings.length} cards:
            </Typography>
            
            <Stack 
              spacing={{ xs: 1.5, sm: 2 }} 
              sx={{ 
                maxHeight: { xs: 'calc(100vh - 200px)', sm: 400 }, 
                overflow: 'auto' 
              }}
            >
              {bulkListings.map((item, index) => (
                <Stack 
                  key={item.cardId} 
                  direction={{ xs: 'column', sm: 'row' }} 
                  alignItems={{ xs: 'stretch', sm: 'center' }} 
                  spacing={{ xs: 1, sm: 2 }}
                  sx={{ 
                    p: { xs: 1, sm: 0 },
                    border: { xs: 1, sm: 0 },
                    borderColor: { xs: 'divider', sm: 'transparent' },
                    borderRadius: { xs: 1, sm: 0 }
                  }}
                >
                  <Typography 
                    variant="body2" 
                    sx={{ 
                      flexGrow: 1,
                      fontSize: { xs: '0.9rem', sm: '0.875rem' },
                      fontWeight: { xs: 500, sm: 400 }
                    }}
                  >
                    {item.cardName}
                  </Typography>
                  <TextField
                    size={isSmallMobile ? 'medium' : 'small'}
                    label="Price ($)"
                    type="number"
                    value={item.priceUsd}
                    onChange={(e) => {
                      setBulkListings(prev => prev.map((listing, i) => 
                        i === index ? { ...listing, priceUsd: e.target.value } : listing
                      ));
                    }}
                    sx={{ width: { xs: '100%', sm: 120 } }}
                  />
                </Stack>
              ))}
            </Stack>
          </DialogContent>
          <DialogActions sx={{ 
            px: { xs: 2, sm: 3 },
            py: { xs: 2, sm: 1 },
            flexDirection: { xs: 'column', sm: 'row' },
            gap: { xs: 1, sm: 0 }
          }}>
            <Button 
              onClick={() => setShowBulkDialog(false)} 
              disabled={bulkBusy}
              fullWidth={isMobile}
              size={isSmallMobile ? 'medium' : 'small'}
            >
              Cancel
            </Button>
            <Button
              onClick={handleBulkCreate}
              variant="contained"
              disabled={bulkBusy || bulkListings.some(item => !item.priceUsd || parseFloat(item.priceUsd) <= 0)}
              fullWidth={isMobile}
              size={isSmallMobile ? 'medium' : 'small'}
              sx={{ ml: { xs: 0, sm: 1 } }}
            >
              {bulkBusy ? 'Creating...' : `Create ${bulkListings.length} Listings`}
            </Button>
          </DialogActions>
        </Dialog>
      )}

      {/* Individual Listing Dialog */}
      <Dialog 
        open={!!individualCard} 
        onClose={() => !individualBusy && setIndividualCard(null)}
        maxWidth="sm"
        fullWidth
        fullScreen={isMobile}
        PaperProps={{
          sx: {
            margin: { xs: 0, sm: 2 },
            maxHeight: { xs: '100vh', sm: 'calc(100vh - 64px)' }
          }
        }}
      >
        <DialogTitle sx={{ 
          pb: { xs: 1, sm: 2 },
          fontSize: { xs: '1.1rem', sm: '1.25rem' }
        }}>
          Create Listing
        </DialogTitle>
        <DialogContent sx={{ px: { xs: 2, sm: 3 } }}>
          {individualCard && (
            <>
              <Typography 
                variant="body2" 
                sx={{ 
                  mb: { xs: 2, sm: 3 },
                  fontSize: { xs: '0.9rem', sm: '0.875rem' }
                }}
              >
                Create a listing for <strong>{individualCard.name}</strong>
              </Typography>
              <TextField
                autoFocus={!isMobile}
                fullWidth
                label="Price (USD)"
                type="number"
                value={individualPrice}
                onChange={(e) => setIndividualPrice(e.target.value)}
                placeholder="e.g. 5.99"
                helperText="Set a competitive price for your card"
                size={isSmallMobile ? 'medium' : 'small'}
                sx={{ mt: { xs: 1, sm: 0 } }}
              />
            </>
          )}
        </DialogContent>
        <DialogActions sx={{ 
          px: { xs: 2, sm: 3 },
          py: { xs: 2, sm: 1 },
          flexDirection: { xs: 'column', sm: 'row' },
          gap: { xs: 1, sm: 0 }
        }}>
          <Button 
            onClick={() => setIndividualCard(null)} 
            disabled={individualBusy}
            fullWidth={isMobile}
            size={isSmallMobile ? 'medium' : 'small'}
          >
            Cancel
          </Button>
          <Button
            onClick={handleIndividualCreate}
            variant="contained"
            disabled={individualBusy || !individualPrice || parseFloat(individualPrice) <= 0}
            fullWidth={isMobile}
            size={isSmallMobile ? 'medium' : 'small'}
            sx={{ ml: { xs: 0, sm: 1 } }}
          >
            {individualBusy ? 'Creating...' : 'Create Listing'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
