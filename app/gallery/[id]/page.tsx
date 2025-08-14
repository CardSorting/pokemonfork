'use client';
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

import React, { FC, useEffect, useState, useCallback } from 'react';
import { 
  Box, 
  Container, 
  Typography, 
  Button,
  CircularProgress,
  Alert,
  Card,
  CardContent,
  CardActions,
  Stack,
  Chip,
  IconButton,
  Tooltip,
  Fade,
  Paper,
  Grid,
  Dialog,
  DialogContent,
  DialogActions,
  AppBar,
  Toolbar,
  Slide,
  Zoom,
  Avatar,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Skeleton,
  Backdrop
} from '@mui/material';
import { 
  ArrowBack as ArrowBackIcon,
  Share as ShareIcon,
  Download as DownloadIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Fullscreen as FullscreenIcon,
  ZoomIn as ZoomInIcon,
  ZoomOut as ZoomOutIcon,
  Close as CloseIcon,
  Visibility as VisibilityIcon,
  FavoriteOutlined as FavoriteIcon,
  Schedule as ScheduleIcon,
  Person as PersonIcon,
  Info as InfoIcon,
  PhotoLibrary as PhotoLibraryIcon,
  Public as PublicIcon,
  Lock as LockIcon
} from '@mui/icons-material';
import { useRouter, useParams } from 'next/navigation';
import { useUser } from '@stackframe/stack';
import { SEO } from '@layout';
import Link from 'next/link';
import Routes from '@routes';
import { CardOptionsProvider } from '@cardEditor/cardOptions';
import { CardStylesProvider } from '@cardEditor/cardStyles/Context';
import CardDisplay from '@cardEditor/cardStyles/components/CardDisplay';
import { cardImgWidth, cardImgHeight } from '@cardEditor/cardStyles';

const Transition = React.forwardRef(function Transition(
  props: any,
  ref: React.Ref<unknown>,
) {
  return <Slide direction="up" ref={ref} {...props} />;
});

interface UserCard {
  id: number;
  name: string;
  type: string;
  subtype?: string;
  supertype: string;
  rarity?: string;
  hitpoints?: number;
  isPublic: boolean;
  illustrator?: string;
  cardNumber?: string;
  totalInSet?: string;
  dexEntry?: string;
  dexStats?: string;
  imageData?: {
    dataUrl?: string;
    width?: number;
    height?: number;
    generated?: string[];
    thumbs?: string[];
  };
  cardEditorState?: any;
  createdAt: string;
  updatedAt?: string;
  userId?: string;
}

const CardDetailPage: FC = () => {
  const router = useRouter();
  const params = useParams();
  const user = useUser();
  const cardId = params?.id as string;
  
  const [card, setCard] = useState<UserCard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cardState, setCardState] = useState<any>(null);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [showDetails, setShowDetails] = useState(true);
  const [listing, setListing] = useState<any | null>(null);
  const [listPrice, setListPrice] = useState<string>('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const fetchCard = async () => {
      if (!cardId) {
        setError('Card ID is required');
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`/api/cards/${cardId}`);
        if (!response.ok) {
          if (response.status === 404) {
            setError('Card not found');
          } else {
            setError('Failed to fetch card');
          }
          return;
        }
        
        const data = await response.json();
        setCard(data.data);
        
        // Restore card editor state
        if (data.data.cardEditorState) {
          // Check if the cardEditorState has incorrect rarity or type data and fix it
          const isCharacterRare = data.data.rarity === 'Character Rare';
          const hasWrongRarity = isCharacterRare && data.data.cardEditorState.rarityId !== 8;
          const hasWrongType = data.data.cardEditorState.typeId === 11 && data.data.type !== 'Colorless';
          
          if (hasWrongRarity || hasWrongType) {
            // Map type string to ID
            const getTypeIdFromName = (typeName: string): number => {
              const typeMap: Record<string, number> = {
                'Grass': 1, 'Fire': 2, 'Water': 3, 'Lightning': 4, 'Psychic': 5,
                'Fighting': 6, 'Dark': 7, 'Metal': 8, 'Dragon': 9, 'Fairy': 10, 'Colorless': 11
              };
              return typeMap[typeName] || 1;
            };
            
            const correctedTypeId = getTypeIdFromName(data.data.type);
            
            // Create corrected state
            const correctedState = {
              ...data.data.cardEditorState,
              rarityId: isCharacterRare ? 8 : data.data.cardEditorState.rarityId,
              typeId: correctedTypeId,
              typeImgId: correctedTypeId,
              rarityIconId: isCharacterRare ? 8 : data.data.cardEditorState.rarityIconId,
              subtypeId: 1, // Force Basic subtype for compatibility
            };
            
            setCardState(correctedState);
          } else {
            setCardState(data.data.cardEditorState);
          }
        } else {
          // Fallback: create basic state from available card data with correct type mapping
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
          
          const typeId = getTypeIdFromName(data.data.type);
          const rarityId = getRarityIdFromName(data.data.rarity);
          
          setCardState({
            name: data.data.name,
            hitpoints: data.data.hitpoints || 100,
            supertypeId: 1, // Pokemon
            typeId: typeId,
            subtypeId: 1, // Basic
            rarityId: rarityId,
            rarityIconId: rarityId,
            typeImgId: typeId,
            hasAbility: false,
            hasMove2: false,
            baseSetId: 1,
            illustrator: data.data.illustrator || 'PlayMore TCG',
            cardNumber: data.data.cardNumber || '001',
            totalInSet: data.data.totalInSet || '150',
            dexEntry: data.data.dexEntry || '',
            dexStats: data.data.dexStats || '',
            setIconId: 1,
            rotationIconId: 1,
            ...(data.data.imageData?.generated?.[0] && {
              backgroundImg: {
                src: data.data.imageData.generated[0]
              }
            })
          });
        }
        // Load active listing for this card
        try {
          const res = await fetch(`/api/marketplace?seller=${data.data.userId}&limit=50`);
          if (res.ok) {
            const market = await res.json();
            const found = Array.isArray(market?.data) ? market.data.find((l: any) => l.cardId === data.data.id) : null;
            setListing(found || null);
          }
        } catch {}
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load card');
      } finally {
        setLoading(false);
      }
    };

    fetchCard();
  }, [cardId]);

  const getPrimaryImageUrl = (): string | undefined => {
    if (!card) return undefined;
    return (
      card.imageData?.dataUrl ||
      (Array.isArray(card.imageData?.generated) && card.imageData!.generated![0]) ||
      undefined
    );
  };

  const getThumbImageUrl = (): string | undefined => {
    if (!card) return undefined;
    return (Array.isArray(card.imageData?.thumbs) && card.imageData!.thumbs![0]) || undefined;
  };

  const handleShare = () => {
    const primaryImage = getPrimaryImageUrl();
    if (navigator.share && primaryImage) {
      fetch(primaryImage)
        .then(res => res.blob())
        .then(blob => {
          const file = new File([blob], `${card?.name || 'Card'}.png`, { type: 'image/png' });
          navigator.share({
            title: `Check out my ${card?.name} card!`,
            text: `I created this ${card?.name} Pokemon card using PlayMore TCG`,
            files: [file],
          });
        })
        .catch(err => {
          console.error('Sharing failed:', err);
          // Fallback to URL sharing
          if (navigator.share) {
            navigator.share({
              title: `${card?.name} Pokemon Card`,
              text: `Check out my ${card?.name} Pokemon card created with PlayMore TCG!`,
              url: window.location.href,
            });
          }
        });
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      alert('Card link copied to clipboard!');
    }
  };

  const handleCopyEmbed = async () => {
    const pageUrl = typeof window !== 'undefined' ? window.location.href : '';
    const oembed = `${process.env.NEXT_PUBLIC_SITE_URL || 'https://playmoretcg.com'}/api/oembed?url=${encodeURIComponent(pageUrl)}`;
    const iframe = `<iframe src="${(process.env.NEXT_PUBLIC_SITE_URL || 'https://playmoretcg.com')}/embed/card/${card?.id}" width="420" height="680" frameborder="0" allowfullscreen loading="lazy" style="max-width:100%;border:0;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,0.15);"></iframe>`;
    try {
      await navigator.clipboard?.writeText(iframe);
      alert('Embed code copied to clipboard!');
    } catch {
      try {
        await navigator.clipboard?.writeText(oembed);
        alert('oEmbed link copied to clipboard!');
      } catch {}
    }
  };

  const handleDownload = useCallback(() => {
    if (!isOwner) return;
    const primaryImage = getPrimaryImageUrl();
    if (primaryImage) {
      const link = document.createElement('a');
      link.download = `${card?.name || 'Pokemon-Card'}.png`;
      link.href = primaryImage;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  }, [card, getPrimaryImageUrl]);

  const handleFullscreenOpen = useCallback(() => {
    setFullscreenOpen(true);
    setZoomLevel(1);
  }, []);

  const handleFullscreenClose = useCallback(() => {
    setFullscreenOpen(false);
    setZoomLevel(1);
  }, []);

  const handleZoomIn = useCallback(() => {
    setZoomLevel(prev => Math.min(prev + 0.5, 3));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoomLevel(prev => Math.max(prev - 0.5, 0.5));
  }, []);

  const handleImageLoad = useCallback(() => {
    setImageLoaded(true);
  }, []);

  const getCardTypeColor = useCallback((type: string) => {
    const typeColors: Record<string, string> = {
      'Fire': '#FF4444',
      'Water': '#4488FF',
      'Grass': '#44AA44',
      'Electric': '#FFCC00',
      'Lightning': '#FFCC00',
      'Psychic': '#AA44AA',
      'Fighting': '#CC6644',
      'Darkness': '#444444',
      'Dark': '#444444',
      'Metal': '#888888',
      'Dragon': '#7744AA',
      'Fairy': '#FF88CC',
      'Colorless': '#888888',
    };
    return typeColors[type] || '#888888';
  }, []);

  const getTypeGradient = useCallback((type: string) => {
    const color = getCardTypeColor(type);
    return `linear-gradient(135deg, ${color}22, ${color}08)`;
  }, [getCardTypeColor]);

  const isOwner = user?.id === card?.userId;

  const createListing = async () => {
    if (!card) return;
    const price = parseInt(listPrice, 10);
    if (!Number.isFinite(price) || price <= 0) return alert('Enter a valid price in credits');
    try {
      setBusy(true);
      const res = await fetch('/api/marketplace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cardId: card.id, priceCredits: price }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        alert(d?.error || 'Failed to list card');
        return;
      }
      const d = await res.json();
      setListing(d.data);
      setListPrice('');
    } finally {
      setBusy(false);
    }
  };

  const cancelListing = async () => {
    if (!listing) return;
    try {
      setBusy(true);
      const res = await fetch(`/api/marketplace/${listing.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel' }),
      });
      if (res.ok) setListing(null);
    } finally {
      setBusy(false);
    }
  };

  const buyListing = async () => {
    if (!listing) return;
    try {
      setBusy(true);
      const res = await fetch(`/api/marketplace/${listing.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'buy' }),
      });
      if (res.ok) {
        // Refresh card owner
        setListing(null);
        const response = await fetch(`/api/cards/${card!.id}`);
        const data = await response.json();
        setCard(data.data);
      } else {
        const d = await res.json().catch(() => ({}));
        alert(d?.error || 'Purchase failed');
      }
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 8, textAlign: 'center' }}>
        <Stack spacing={2} alignItems="center">
          <CircularProgress size={48} />
          <Typography variant="body1" color="text.secondary">
            Loading card...
          </Typography>
        </Stack>
      </Container>
    );
  }

  if (error || !card) {
    return (
      <Container maxWidth="lg" sx={{ py: 8 }}>
        <Alert severity="error" sx={{ mb: 4 }}>
          {error || 'Card not found'}
        </Alert>
        <Button
          component={Link}
          href="/gallery"
          variant="outlined"
        >
          Back to My Collection
        </Button>
      </Container>
    );
  }

  return (
    <>
      <SEO
        title={`${card.name} - Pokemon Card Collection`}
        description={`Explore ${card.name}, a custom ${card.type}-type Pokemon card with ${card.hitpoints} HP. Created with PlayMore TCG.`}
      />
      
      {/* Hero Section */}
      <Box 
        sx={{ 
          background: getTypeGradient(card.type),
          borderBottom: `2px solid ${getCardTypeColor(card.type)}40`,
          pb: 2,
          pt: 1
        }}
      >
        <Container maxWidth="xl">
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ py: 2 }}>
            <Button
              component={Link}
              href="/gallery"
              variant="text"
              sx={{ 
                color: 'text.primary',
                '&:hover': {
                  backgroundColor: `${getCardTypeColor(card.type)}20`
                }
              }}
            >
              Back to My Collection
            </Button>
            
            <Stack direction="row" spacing={1}>
              <Chip 
                icon={card.isPublic ? <PublicIcon /> : <LockIcon />}
                label={card.isPublic ? "Public" : "Private"} 
                size="small" 
                color={card.isPublic ? "success" : "default"}
                variant="filled"
              />
              
              <Tooltip title="View Fullscreen">
                <IconButton 
                  onClick={handleFullscreenOpen} 
                  disabled={!getPrimaryImageUrl()}
                  sx={{ 
                    color: 'text.primary',
                    '&:hover': {
                      backgroundColor: `${getCardTypeColor(card.type)}20`
                    }
                  }}
                >
                  <FullscreenIcon />
                </IconButton>
              </Tooltip>
              
                <Tooltip title="Copy Embed">
                  <IconButton 
                    onClick={handleCopyEmbed}
                    sx={{ 
                      color: 'text.primary',
                      '&:hover': {
                        backgroundColor: `${getCardTypeColor(card.type)}20`
                      }
                    }}
                  >
                    <ShareIcon />
                  </IconButton>
                </Tooltip>
                
              <Tooltip title="Share Card">
                <IconButton 
                  onClick={handleShare} 
                  sx={{ 
                    color: 'text.primary',
                    '&:hover': {
                      backgroundColor: `${getCardTypeColor(card.type)}20`
                    }
                  }}
                >
                  <ShareIcon />
                </IconButton>
              </Tooltip>
              
              {isOwner && (
                <Tooltip title="Download Card">
                  <IconButton 
                    onClick={handleDownload} 
                    disabled={!getPrimaryImageUrl()}
                    sx={{ 
                      color: 'text.primary',
                      '&:hover': {
                        backgroundColor: `${getCardTypeColor(card.type)}20`
                      }
                    }}
                  >
                    <DownloadIcon />
                  </IconButton>
                </Tooltip>
              )}
            </Stack>
          </Stack>
          
          {/* Card Title and Metadata */}
          <Box sx={{ pb: 2 }}>
            <Stack direction={{ xs: 'column', md: 'row' }} alignItems={{ xs: 'flex-start', md: 'flex-end' }} spacing={2} sx={{ mb: 2 }}>
              <Box sx={{ flex: 1 }}>
                <Typography 
                  variant="h2" 
                  component="h1" 
                  sx={{ 
                    fontWeight: 800,
                    mb: 1,
                    fontSize: { xs: '2.5rem', md: '3.5rem' },
                    textShadow: `2px 2px 4px ${getCardTypeColor(card.type)}40`
                  }}
                >
                  {card.name}
                </Typography>
                
                <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mb: 2 }}>
                  <Chip 
                    label={card.supertype} 
                    size="medium" 
                    sx={{ 
                      backgroundColor: `${getCardTypeColor(card.type)}40`,
                      color: 'text.primary',
                      fontWeight: 600
                    }}
                  />
                  <Chip 
                    label={card.type} 
                    size="medium" 
                    sx={{ 
                      backgroundColor: getCardTypeColor(card.type),
                      color: 'white',
                      fontWeight: 600
                    }}
                  />
                  {card.subtype && (
                    <Chip 
                      label={card.subtype} 
                      size="medium" 
                      variant="outlined"
                      sx={{ borderColor: `${getCardTypeColor(card.type)}80` }}
                    />
                  )}
                  {card.rarity && (
                    <Chip 
                      label={card.rarity} 
                      size="medium" 
                      color="warning"
                      variant="filled"
                    />
                  )}
                </Stack>
              </Box>
              
              {card.hitpoints && (
                <Box 
                  sx={{ 
                    backgroundColor: `${getCardTypeColor(card.type)}20`,
                    border: `2px solid ${getCardTypeColor(card.type)}80`,
                    borderRadius: 2,
                    p: 2,
                    minWidth: 120,
                    textAlign: 'center'
                  }}
                >
                  <Typography variant="h3" component="div" sx={{ fontWeight: 800, color: getCardTypeColor(card.type) }}>
                    {card.hitpoints}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                    Hit Points
                  </Typography>
                </Box>
              )}
            </Stack>
            
            <Stack direction="row" spacing={3} alignItems="center" flexWrap="wrap">
              <Stack direction="row" spacing={1} alignItems="center">
                <ScheduleIcon color="action" />
                <Typography variant="body2" color="text.secondary">
                  Created {new Date(card.createdAt).toLocaleDateString('en-US', { 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })}
                </Typography>
              </Stack>
              
              {card.illustrator && (
                <Stack direction="row" spacing={1} alignItems="center">
                  <PersonIcon color="action" />
                  <Typography variant="body2" color="text.secondary">
                    Illustrated by {card.illustrator}
                  </Typography>
                </Stack>
              )}
              
              {card.cardNumber && card.totalInSet && (
                <Stack direction="row" spacing={1} alignItems="center">
                  <PhotoLibraryIcon color="action" />
                  <Typography variant="body2" color="text.secondary">
                    #{card.cardNumber} of {card.totalInSet}
                  </Typography>
                </Stack>
              )}
            </Stack>
          </Box>
        </Container>
      </Box>

      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Grid container spacing={4}>
          {/* Main Card Display */}
          <Grid item xs={12} lg={8}>
            <Paper
              elevation={8}
              sx={{
                p: { xs: 2, md: 4 },
                borderRadius: 4,
                background: 'linear-gradient(145deg, #fafafa 0%, #f0f0f0 100%)',
                position: 'relative',
                overflow: 'hidden',
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  height: 4,
                  background: `linear-gradient(90deg, ${getCardTypeColor(card.type)}, ${getCardTypeColor(card.type)}80)`
                }
              }}
            >
              <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }}>
                <Typography variant="h5" sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <VisibilityIcon color="primary" />
                  Card Preview
                </Typography>
                
                <Stack direction="row" spacing={1}>
                  <Tooltip title="Toggle Details">
                    <IconButton onClick={() => setShowDetails(!showDetails)} size="small">
                      <InfoIcon />
                    </IconButton>
                  </Tooltip>
                  
                  <Tooltip title="Fullscreen View">
                    <IconButton onClick={handleFullscreenOpen} size="small" disabled={!getPrimaryImageUrl()}>
                      <FullscreenIcon />
                    </IconButton>
                  </Tooltip>
                </Stack>
              </Stack>
              
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  minHeight: { xs: 400, md: 600 },
                  position: 'relative'
                }}
              >
                {!imageLoaded && getPrimaryImageUrl() && (
                  <Skeleton 
                    variant="rectangular" 
                    width="80%" 
                    height="100%" 
                    sx={{ 
                      borderRadius: 3,
                      position: 'absolute'
                    }} 
                  />
                )}
                
                <Zoom in={true} timeout={600}>
                  <Box
                    sx={{
                      width: { xs: '100%', sm: '80%', md: '70%' },
                      maxWidth: 500,
                      aspectRatio: `${cardImgWidth}/${cardImgHeight}`,
                      position: 'relative'
                    }}
                  >
                    {cardState ? (
                      <div onClick={handleFullscreenOpen} style={{ cursor: 'pointer' }}>
                        <CardOptionsProvider initialState={cardState}>
                          <CardStylesProvider>
                            <CardDisplay showFrame={true} disableParallax={false} />
                          </CardStylesProvider>
                        </CardOptionsProvider>
                      </div>
                    ) : getPrimaryImageUrl() ? (
                      <picture>
                        <source
                          type="image/webp"
                          srcSet={`${getThumbImageUrl() || getPrimaryImageUrl()} 480w, ${getPrimaryImageUrl()} 800w`}
                          sizes="(max-width: 600px) 80vw, 500px"
                        />
                        <img
                          src={getPrimaryImageUrl()!}
                          alt={card.name}
                          onLoad={handleImageLoad}
                          onClick={handleFullscreenOpen}
                          decoding="async"
                          fetchPriority="high"
                          style={{
                            width: '100%',
                            height: 'auto',
                            borderRadius: '12px',
                            boxShadow: `0 20px 40px ${getCardTypeColor(card.type)}30, 0 8px 16px rgba(0,0,0,0.15)`,
                            objectFit: 'contain',
                            cursor: 'pointer',
                            transition: 'all 0.3s ease',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.transform = 'scale(1.02) translateY(-4px)';
                            e.currentTarget.style.boxShadow = `0 25px 50px ${getCardTypeColor(card.type)}40, 0 12px 20px rgba(0,0,0,0.2)`;
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.transform = '';
                            e.currentTarget.style.boxShadow = `0 20px 40px ${getCardTypeColor(card.type)}30, 0 8px 16px rgba(0,0,0,0.15)`;
                          }}
                        />
                      </picture>
                    ) : (
                      <Box
                        sx={{
                          width: '100%',
                          height: '100%',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: '#f0f0f0',
                          borderRadius: 3,
                          color: 'text.secondary',
                          border: '2px dashed #ddd'
                        }}
                      >
                        <PhotoLibraryIcon sx={{ fontSize: 48, mb: 2, opacity: 0.5 }} />
                        <Typography variant="h6">Card not available</Typography>
                        <Typography variant="body2" color="text.secondary">
                          The card image could not be loaded
                        </Typography>
                      </Box>
                    )}
                  </Box>
                </Zoom>
              </Box>
            </Paper>
          </Grid>

          {/* Sidebar with Card Information */}
          <Grid item xs={12} lg={4}>
            <Stack spacing={3}>
              {/* Quick Actions */}
              <Paper sx={{ p: 3, borderRadius: 3 }}>
                <Typography variant="h6" gutterBottom sx={{ mb: 2, fontWeight: 700 }}>
                  Quick Actions
                </Typography>
                <Stack spacing={2}>
                  <Button
                    fullWidth
                    variant="contained"
                    size="large"
                    startIcon={<ShareIcon />}
                    onClick={handleShare}
                    sx={{ 
                      backgroundColor: getCardTypeColor(card.type),
                      '&:hover': {
                        backgroundColor: `${getCardTypeColor(card.type)}DD`
                      }
                    }}
                  >
                    Share Card
                  </Button>
                  
                  {isOwner && (
                    <Button
                      fullWidth
                      variant="outlined"
                      size="large"
                      startIcon={<DownloadIcon />}
                      onClick={handleDownload}
                      disabled={!getPrimaryImageUrl()}
                      sx={{ 
                        borderColor: getCardTypeColor(card.type),
                        color: getCardTypeColor(card.type),
                        '&:hover': {
                          borderColor: getCardTypeColor(card.type),
                          backgroundColor: `${getCardTypeColor(card.type)}10`
                        }
                      }}
                    >
                      Download Image
                    </Button>
                  )}

                  {isOwner ? (
                    listing ? (
                      <Button
                        fullWidth
                        color="warning"
                        variant="contained"
                        size="large"
                        onClick={cancelListing}
                        disabled={busy}
                      >
                        Cancel Listing (Price: {listing.priceCredits} cr)
                      </Button>
                    ) : (
                      <Stack direction="row" spacing={1}>
                        <input
                          type="number"
                          min={1}
                          placeholder="List price (credits)"
                          value={listPrice}
                          onChange={(e) => setListPrice(e.target.value)}
                          style={{ flex: 1, padding: 10, borderRadius: 8, border: '1px solid #ccc' }}
                        />
                        <Button variant="contained" onClick={createListing} disabled={busy}>
                          List
                        </Button>
                      </Stack>
                    )
                  ) : listing ? (
                    <Button fullWidth variant="contained" color="success" size="large" onClick={buyListing} disabled={busy}>
                      Buy for {listing.priceCredits} credits
                    </Button>
                  ) : null}
                </Stack>
              </Paper>

              {/* Card Statistics */}
              <Fade in={showDetails}>
                <Paper sx={{ p: 3, borderRadius: 3 }}>
                  <Typography variant="h6" gutterBottom sx={{ mb: 2, fontWeight: 700 }}>
                    Card Information
                  </Typography>
                  
                  <List dense>
                    <ListItem>
                      <ListItemIcon>
                        <InfoIcon color="primary" />
                      </ListItemIcon>
                      <ListItemText
                        primary="Type"
                        secondary={
                          <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                            <Box 
                              component="span"
                              sx={{ 
                                display: 'inline-block',
                                width: 12, 
                                height: 12, 
                                borderRadius: '50%', 
                                backgroundColor: getCardTypeColor(card.type) 
                              }} 
                            />
                            <Box component="span">{card.type}</Box>
                          </Box>
                        }
                      />
                    </ListItem>
                    
                    {card.hitpoints && (
                      <ListItem>
                        <ListItemIcon>
                          <FavoriteIcon color="error" />
                        </ListItemIcon>
                        <ListItemText
                          primary="Hit Points"
                          secondary={`${card.hitpoints} HP`}
                        />
                      </ListItem>
                    )}
                    
                    <ListItem>
                      <ListItemIcon>
                        <ScheduleIcon color="action" />
                      </ListItemIcon>
                      <ListItemText
                        primary="Created"
                        secondary={new Date(card.createdAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      />
                    </ListItem>
                    
                    {card.illustrator && (
                      <ListItem>
                        <ListItemIcon>
                          <PersonIcon color="action" />
                        </ListItemIcon>
                        <ListItemText
                          primary="Illustrator"
                          secondary={card.illustrator}
                        />
                      </ListItem>
                    )}
                  </List>
                </Paper>
              </Fade>

              {/* Pokedex Info */}
              {(card.dexEntry || card.dexStats) && (
                <Fade in={showDetails}>
                  <Paper sx={{ p: 3, borderRadius: 3 }}>
                    <Typography variant="h6" gutterBottom sx={{ mb: 2, fontWeight: 700 }}>
                      Pokédex Information
                    </Typography>
                    
                    {card.dexStats && (
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2, fontFamily: 'monospace' }}>
                        {card.dexStats}
                      </Typography>
                    )}
                    
                    {card.dexEntry && (
                      <Typography variant="body1" sx={{ 
                        fontStyle: 'italic', 
                        lineHeight: 1.6,
                        p: 2,
                        backgroundColor: 'rgba(0,0,0,0.04)',
                        borderRadius: 2,
                        borderLeft: `4px solid ${getCardTypeColor(card.type)}`
                      }}>
                        "{card.dexEntry}"
                      </Typography>
                    )}
                  </Paper>
                </Fade>
              )}
            </Stack>
          </Grid>
        </Grid>
      </Container>

      {/* Fullscreen Dialog */}
      <Dialog
        fullScreen
        open={fullscreenOpen}
        onClose={handleFullscreenClose}
        TransitionComponent={Transition}
        sx={{
          '& .MuiDialog-paper': {
            backgroundColor: 'rgba(0, 0, 0, 0.95)',
          }
        }}
      >
        <AppBar sx={{ position: 'relative', backgroundColor: 'rgba(0, 0, 0, 0.8)', backdropFilter: 'blur(10px)' }}>
          <Toolbar>
            <IconButton edge="start" color="inherit" onClick={handleFullscreenClose}>
              <CloseIcon />
            </IconButton>
            <Typography sx={{ ml: 2, flex: 1 }} variant="h6" component="div">
              {card.name} - Fullscreen View
            </Typography>
            <Stack direction="row" spacing={1}>
              <IconButton color="inherit" onClick={handleZoomOut} disabled={zoomLevel <= 0.5}>
                <ZoomOutIcon />
              </IconButton>
              <Typography variant="body2" sx={{ display: 'flex', alignItems: 'center', px: 1 }}>
                {Math.round(zoomLevel * 100)}%
              </Typography>
              <IconButton color="inherit" onClick={handleZoomIn} disabled={zoomLevel >= 3}>
                <ZoomInIcon />
              </IconButton>
              {isOwner && (
                <IconButton color="inherit" onClick={handleDownload} disabled={!getPrimaryImageUrl()}>
                  <DownloadIcon />
                </IconButton>
              )}
            </Stack>
          </Toolbar>
        </AppBar>
        
        <DialogContent 
          sx={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            p: 0,
            overflow: 'hidden'
          }}
        >
          <Box
            sx={{
              transform: `scale(${zoomLevel})`,
              transition: 'transform 0.2s ease',
              cursor: zoomLevel > 1 ? 'grab' : 'default',
              maxWidth: '100%',
              maxHeight: '100%'
            }}
          >
            {cardState ? (
              <div style={{ transform: 'scale(1.5)' }}>
                <CardOptionsProvider initialState={cardState}>
                  <CardStylesProvider>
                    <CardDisplay showFrame={true} disableParallax={true} />
                  </CardStylesProvider>
                </CardOptionsProvider>
              </div>
            ) : getPrimaryImageUrl() ? (
              <picture>
                <source
                  type="image/webp"
                  srcSet={`${getThumbImageUrl() || getPrimaryImageUrl()} 600w, ${getPrimaryImageUrl()} 1200w`}
                  sizes="(max-width: 900px) 90vw, 1200px"
                />
                <img
                  src={getPrimaryImageUrl()!}
                  alt={card.name}
                  decoding="async"
                  style={{
                    maxWidth: '90vw',
                    maxHeight: '90vh',
                    objectFit: 'contain',
                    borderRadius: '8px'
                  }}
                />
              </picture>
            ) : null}
          </Box>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default CardDetailPage;
