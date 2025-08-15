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
import { CardOptionsProvider } from '@cardEditor/cardOptions';
import { CardStylesProvider } from '@cardEditor/cardStyles/Context';
import CardDisplay from '@cardEditor/cardStyles/components/CardDisplay';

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

// Lazy loading card component with intersection observer
const LazyCardRenderer = ({ 
  card, 
  generateCardState, 
  isLoaded, 
  onLoad,
  children 
}: { 
  card: UserCard;
  generateCardState: (card: UserCard) => any;
  isLoaded: boolean;
  onLoad: () => void;
  children: React.ReactNode;
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [hasIntersected, setHasIntersected] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasIntersected) {
          setIsVisible(true);
          setHasIntersected(true);
          onLoad();
        }
      },
      {
        threshold: 0.1,
        rootMargin: '50px'
      }
    );

    if (cardRef.current) {
      observer.observe(cardRef.current);
    }

    return () => observer.disconnect();
  }, [hasIntersected, onLoad]);

  return (
    <div ref={cardRef}>
      {isVisible || isLoaded ? (
        <Fade in={true} timeout={500}>
          <div>
            {children}
          </div>
        </Fade>
      ) : (
        <Card>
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
            <Skeleton 
              variant="rectangular" 
              width={200} 
              height={278}
              sx={{ borderRadius: 2 }}
            />
          </Box>
          <CardContent>
            <Skeleton width="80%" height={24} sx={{ mb: 1 }} />
            <Stack direction="row" spacing={1} sx={{ mb: 1 }}>
              <Skeleton width={60} height={24} />
              <Skeleton width={60} height={24} />
              <Skeleton width={60} height={24} />
            </Stack>
            <Stack direction="row" spacing={1}>
              <Skeleton width="45%" height={36} />
              <Skeleton width="45%" height={36} />
            </Stack>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default function CreateListingPage() {
  const user = useUser();
  const [cards, setCards] = useState<UserCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cardsLoaded, setCardsLoaded] = useState<Set<number>>(new Set());
  const [initialRender, setInitialRender] = useState(true);
  
  // Filters and search
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState<'all' | 'unlisted' | 'listed'>('unlisted');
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

  // Generate card state for rendering (exactly like GalleryCard logic)
  const generateCardState = useCallback((card: UserCard) => {
    if (card.cardEditorState) {
      console.log(`[${card.name}] Using cardEditorState - Rarity: ${card.rarity} (ID: ${card.cardEditorState.rarityId}), Type: ${card.type} (ID: ${card.cardEditorState.typeId})`);
      
      // Check if the cardEditorState has incorrect rarity or type data
      const isCharacterRare = card.rarity === 'Character Rare';
      const hasWrongRarity = isCharacterRare && card.cardEditorState.rarityId !== 8;
      const hasWrongType = card.cardEditorState.typeId === 11 && card.type !== 'Colorless'; // typeId 11 is Colorless
      
      if (hasWrongRarity || hasWrongType) {
        console.log('Fixing incorrect cardEditorState for:', card.name);
        
        // Map type string to ID
        const getTypeIdFromName = (typeName: string): number => {
          const typeMap: Record<string, number> = {
            'Grass': 1, 'Fire': 2, 'Water': 3, 'Lightning': 4, 'Psychic': 5,
            'Fighting': 6, 'Dark': 7, 'Metal': 8, 'Dragon': 9, 'Fairy': 10, 'Colorless': 11
          };
          return typeMap[typeName] || 1;
        };
        
        const correctedTypeId = getTypeIdFromName(card.type);
        
        // Create corrected state
        const correctedState = {
          ...card.cardEditorState,
          rarityId: isCharacterRare ? 8 : card.cardEditorState.rarityId,
          typeId: correctedTypeId,
          typeImgId: correctedTypeId, // Fix type image as well
          rarityIconId: isCharacterRare ? 8 : card.cardEditorState.rarityIconId,
          subtypeId: 1, // Force Basic subtype which supports Character Rare for most types
        };
        
        console.log(`[${card.name}] CORRECTED: Rarity ${card.cardEditorState.rarityId} → ${correctedState.rarityId}, Type ${card.cardEditorState.typeId} → ${correctedState.typeId}, Subtype: ${correctedState.subtypeId}`);
        
        return correctedState;
      } else {
        return card.cardEditorState;
      }
    } else {
      console.log('Using fallback state for:', card.name, 'rarity:', card.rarity);
      // Fallback for older cards - map type strings to IDs
      const getTypeIdFromName = (typeName: string): number => {
        const typeMap: Record<string, number> = {
          'Grass': 1, 'Fire': 2, 'Water': 3, 'Lightning': 4, 'Psychic': 5,
          'Fighting': 6, 'Dark': 7, 'Metal': 8, 'Dragon': 9, 'Fairy': 10, 'Colorless': 11
        };
        return typeMap[typeName] || 11;
      };

      const getSupertypeIdFromName = (supertypeName: string): number => {
        return supertypeName === 'Trainer' ? 2 : supertypeName === 'Energy' ? 3 : 1;
      };

      const getSubtypeIdFromName = (subtypeName?: string): number => {
        if (!subtypeName) return 1;
        const subtypeMap: Record<string, number> = {
          'Basic': 1, 'Stage 1': 2, 'Stage 2': 3, 'Baby': 4, 'Restored': 5,
          'Level-Up': 6, 'MEGA': 7, 'BREAK': 8, 'GX': 9, 'TAG TEAM': 10,
          'V': 11, 'VMAX': 12, 'VSTAR': 13
        };
        return subtypeMap[subtypeName] || 1;
      };

      const getRarityIdFromName = (rarityName?: string): number => {
        if (!rarityName) return 1;
        const rarityMap: Record<string, number> = {
          'Promo': 1, 'Full Art': 2, 'Golden Full Art': 3, 'Rainbow': 4,
          'Supporter Full Art': 5, 'Gold Star': 6, 'Gilded': 7, 'Character Rare': 8,
          'Common': 1, 'Uncommon': 1, 'Rare': 1, 'Rare Holo': 2, 
          'Rare Holo EX': 2, 'Rare Holo GX': 2, 'Rare Holo V': 2,
          'Rare Holo VMAX': 2, 'Rare Secret': 3
        };
        return rarityMap[rarityName] || 1;
      };

      return {
        name: card.name || '',
        subname: '',
        backgroundImg: card.imageData?.generated?.[0] ? { src: card.imageData.generated[0] } : undefined,
        imgLayer1: undefined,
        imgLayer2: undefined,
        customSetIconSrc: undefined,
        prevolveImgSrc: undefined,
        customTypeImgSrc: undefined,
        typeImgAmount: 1,
        cardNumber: '001',
        totalInSet: '150',
        hitpoints: card.hitpoints?.toString() || '100',
        illustrator: card.illustrator || 'PlayMore TCG',
        weaknessAmount: 2,
        resistanceAmount: 30,
        retreatCost: 1,
        prevolveName: undefined,
        dexStats: card.dexStats || '',
        dexEntry: card.dexEntry || '',
        description: card.description || '',
        hasAbility: !!card.ability,
        ability: {
          name: card.ability?.name || '',
          description: card.ability?.description || '',
        },
        move1: {
          name: (card.moves as any)?.move1?.name || '',
          description: (card.moves as any)?.move1?.description || '',
          damageAmount: (card.moves as any)?.move1?.damageAmount || (card.moves as any)?.move1?.damage || '',
          damageModifier: (card.moves as any)?.move1?.damageModifier || undefined,
          energyCost: (card.moves as any)?.move1?.energyCost || [],
        },
        hasMove2: !!(card.moves as any)?.move2,
        move2: {
          name: (card.moves as any)?.move2?.name || '',
          description: (card.moves as any)?.move2?.description || '',
          damageAmount: (card.moves as any)?.move2?.damageAmount || (card.moves as any)?.move2?.damage || '',
          damageModifier: (card.moves as any)?.move2?.damageModifier || undefined,
          energyCost: (card.moves as any)?.move2?.energyCost || [],
        },
        // Map actual card data to IDs - ensure compatibility
        baseSetId: 1,
        supertypeId: getSupertypeIdFromName(card.supertype),
        typeId: getTypeIdFromName(card.type),
        subtypeId: 1, // Force Basic subtype for compatibility
        rarityId: card.rarity === 'Character Rare' ? 8 : 1, // Only set Character Rare for exact match
        variationId: undefined,
        weaknessTypeId: undefined,
        resistanceTypeId: undefined,
        setIconId: 1,
        rotationIconId: 1,
        rarityIconId: 1, // Set to common rarity icon ID for now to avoid conflicts
        typeImgId: getTypeIdFromName(card.type),
      };
    }
  }, []);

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
      
      // Reset loaded cards set when new cards arrive
      setCardsLoaded(new Set());
      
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
  }, [searchTerm, filter]);

  useEffect(() => {
    fetchCards();
  }, [fetchCards]);

  const filteredCards = cards.filter(card => {
    if (filter === 'unlisted') return card.listingStatus === 'unlisted';
    if (filter === 'listed') return card.listingStatus === 'active';
    return true;
  });

  const handleCardLoad = useCallback((cardId: number) => {
    setCardsLoaded(prev => new Set(prev).add(cardId));
  }, []);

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
      <Fade in={!initialRender} timeout={300}>
        <Grid container spacing={3}>
          {loading && cards.length === 0 ? (
            Array.from({ length: 8 }).map((_, idx) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={`skeleton-${idx}`}>
                <Card>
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
                    <Skeleton 
                      variant="rectangular" 
                      width={200} 
                      height={278}
                      sx={{ borderRadius: 2 }}
                    />
                  </Box>
                  <CardContent>
                    <Skeleton width="80%" height={24} sx={{ mb: 1 }} />
                    <Stack direction="row" spacing={1} sx={{ mb: 1 }}>
                      <Skeleton width={60} height={24} />
                      <Skeleton width={60} height={24} />
                      <Skeleton width={60} height={24} />
                    </Stack>
                    <Stack direction="row" spacing={1}>
                      <Skeleton width="45%" height={36} />
                      <Skeleton width="45%" height={36} />
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            ))
          ) : (
          filteredCards.map((card) => (
            <Grid item xs={12} sm={6} md={4} lg={3} key={card.id}>
              <LazyCardRenderer
                card={card}
                generateCardState={generateCardState}
                isLoaded={cardsLoaded.has(card.id)}
                onLoad={() => handleCardLoad(card.id)}
              >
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
                    <Box
                      sx={{
                        width: 200,
                        maxWidth: 200,
                        aspectRatio: '747/1038',
                        position: 'relative',
                      }}
                    >
                      {(() => {
                        const cardState = generateCardState(card);
                        return cardState ? (
                          <CardOptionsProvider key={`${card.id}-${cardState.rarityId}-${cardState.typeId}`} initialState={cardState}>
                            <CardStylesProvider>
                              <CardDisplay showFrame={true} disableParallax={true} />
                            </CardStylesProvider>
                          </CardOptionsProvider>
                        ) : (
                          <Box
                            sx={{
                              width: '100%',
                              height: '100%',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              backgroundColor: '#f5f5f5',
                              borderRadius: 2,
                            }}
                          >
                            <Typography variant="body2" color="text.secondary">
                              Loading...
                            </Typography>
                          </Box>
                        );
                      })()}
                    </Box>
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
              </LazyCardRenderer>
            </Grid>
          ))
        )}
        </Grid>
      </Fade>

      {/* Pagination */}
      {total > itemsPerPage && (
        <Stack alignItems="center" sx={{ mt: 4 }}>
          <Pagination
            count={Math.ceil(total / itemsPerPage)}
            page={page}
            onChange={(_, newPage) => setPage(newPage)}
            color="primary"
            size="large"
            showFirstButton
            showLastButton
          />
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Showing {((page - 1) * itemsPerPage) + 1} - {Math.min(page * itemsPerPage, total)} of {total} cards
          </Typography>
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
          {filter !== 'listed' && (
            <Button
              component={Link}
              href="/creator"
              variant="contained"
            >
              Create New Card
            </Button>
          )}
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
