'use client';

import { FC, useEffect, useState, useContext } from 'react';
import { 
  Box, 
  Card, 
  CardContent, 
  CardActions,
  Button,
  Typography,
  Chip,
  useTheme,
  IconButton,
  Tooltip,
  Stack,
  TextField,
  Collapse,
  Divider
} from '@mui/material';
import { Share as ShareIcon, Visibility as VisibilityIcon, FavoriteBorder as FavoriteBorderIcon, Favorite as FavoriteIcon, ChatBubbleOutline as CommentIcon } from '@mui/icons-material';
import { useRouter } from 'next/navigation';
import { CardOptionsProvider, useCardOptions, useCardRelations } from '@cardEditor/cardOptions';
import { CardOptionsContext } from '@cardEditor/cardOptions/Context';
import { CardStylesProvider } from '@cardEditor/cardStyles/Context';
import { useUser } from '@stackframe/stack';
import CardDisplay from '@cardEditor/cardStyles/components/CardDisplay';



interface UserCard {
  id: number;
  name: string;
  type: string;
  subtype?: string;
  supertype: string;
  rarity?: string;
  hitpoints?: number;
  isPublic: boolean;
  imageData?: {
    dataUrl?: string;
    width?: number;
    height?: number;
    generated?: string[];
    thumbs?: string[];
  };
  cardEditorState?: any;
  createdAt: string;
  // Additional optional properties that may exist in database
  illustrator?: string;
  description?: string;
  dexStats?: string;
  dexEntry?: string;
  ability?: any;
  moves?: any;
}

interface GalleryCardProps {
  card: UserCard;
  onShare?: (card: UserCard) => void;
  socialMode?: boolean;
  onCardClick?: (card: UserCard) => void;
  detailsHrefOverride?: string;
}

const GalleryCard: FC<GalleryCardProps> = ({ card, onShare, socialMode = false, onCardClick, detailsHrefOverride }) => {
  const theme = useTheme();
  const router = useRouter();
  const user = useUser();
  const [cardState, setCardState] = useState<any>(null);
  const [likesCount, setLikesCount] = useState<number>(0);
  const [isLiked, setIsLiked] = useState<boolean>(false);
  const [commentsOpen, setCommentsOpen] = useState<boolean>(false);
  const [loadingComments, setLoadingComments] = useState<boolean>(false);
  const [comments, setComments] = useState<Array<{ id: number; userId: string; content: string; createdAt: string }>>([]);
  const [newComment, setNewComment] = useState<string>('');

  useEffect(() => {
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
        
        setCardState(correctedState);
      } else {
        setCardState(card.cardEditorState);
      }
    } else {
      console.log('Using fallback state for:', card.name, 'rarity:', card.rarity);
      // Fallback for older cards - map type strings to IDs
      const getTypeIdFromName = (typeName: string): number => {
        const typeMap: Record<string, number> = {
          'Grass': 1, 'Fire': 2, 'Water': 3, 'Lightning': 4, 'Psychic': 5,
          'Fighting': 6, 'Dark': 7, 'Metal': 8, 'Dragon': 9, 'Fairy': 10, 'Colorless': 11
        };
        return typeMap[typeName] || 11; // Default to Colorless
      };

      const getSupertypeIdFromName = (supertypeName: string): number => {
        return supertypeName === 'Trainer' ? 2 : supertypeName === 'Energy' ? 3 : 1; // Default to Pokemon
      };

      const getSubtypeIdFromName = (subtypeName?: string): number => {
        if (!subtypeName) return 1; // Basic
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
          'Promo': 1,
          'Full Art': 2,
          'Golden Full Art': 3,
          'Rainbow': 4,
          'Supporter Full Art': 5,
          'Gold Star': 6,
          'Gilded': 7,
          'Character Rare': 8,
          // Legacy mappings for older card data
          'Common': 1, 'Uncommon': 1, 'Rare': 1, 'Rare Holo': 2, 
          'Rare Holo EX': 2, 'Rare Holo GX': 2, 'Rare Holo V': 2,
          'Rare Holo VMAX': 2, 'Rare Secret': 3
        };
        return rarityMap[rarityName] || 1;
      };

      const mappedState = {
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
      
      setCardState(mappedState);
    }
  }, [card]);

  // Load likes when social mode
  useEffect(() => {
    let active = true;
    async function loadLikes() {
      if (!socialMode) return;
      try {
        const res = await fetch(`/api/cards/${card.id}/likes`);
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;
        setLikesCount(data?.data?.count || 0);
        setIsLiked(Boolean(data?.data?.isLiked));
      } catch {}
    }
    loadLikes();
    return () => { active = false; };
  }, [card.id, socialMode]);



  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent card click navigation
    if (onShare) {
      onShare(card);
    }
  };

  const handleCardClick = () => {
    if (onCardClick) return onCardClick(card);
    if (detailsHrefOverride) return router.push(detailsHrefOverride);
    router.push(`/gallery/${card.id}`);
  };

  const handleViewDetails = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent card click navigation
    if (detailsHrefOverride) return router.push(detailsHrefOverride);
    router.push(`/gallery/${card.id}`);
  };

  const toggleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const action = isLiked ? 'unlike' : 'like';
      const res = await fetch(`/api/cards/${card.id}/likes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setLikesCount(data?.data?.count || 0);
      setIsLiked(Boolean(data?.data?.isLiked));
    } catch {}
  };

  const loadComments = async () => {
    try {
      setLoadingComments(true);
      const res = await fetch(`/api/cards/${card.id}/comments?limit=20`);
      if (!res.ok) return;
      const data = await res.json();
      setComments(Array.isArray(data?.data) ? data.data : []);
    } catch {} finally {
      setLoadingComments(false);
    }
  };

  const toggleComments = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const next = !commentsOpen;
    setCommentsOpen(next);
    if (next && comments.length === 0) {
      await loadComments();
    }
  };

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      const res = await fetch(`/api/cards/${card.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newComment.trim() }),
      });
      if (!res.ok) return;
      setNewComment('');
      await loadComments();
    } catch {}
  };

  if (!cardState) {
    return (
      <Card 
        sx={{ 
          height: '100%', 
          display: 'flex', 
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: 400
        }}
      >
        <Typography variant="body2" color="text.secondary">
          Loading card...
        </Typography>
      </Card>
    );
  }

  return (
    <Card 
      onClick={handleCardClick}
      sx={{ 
        height: '100%', 
        display: 'flex', 
        flexDirection: 'column',
        cursor: 'pointer',
        transition: 'transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: theme.shadows[12],
        },
        overflow: 'visible'
      }}
    >
      {/* Card Display Container */}
      <Box 
        sx={{ 
          p: 2,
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
          {cardState ? (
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
          )}
        </Box>
      </Box>

      {/* Card Info */}
      <CardContent sx={{ flexGrow: 1, pt: 1 }}>
        <Typography variant="h6" component="h2" gutterBottom>
          {card.name}
        </Typography>
        
        <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
          <Chip 
            label={card.supertype} 
            size="small" 
            color="primary" 
            variant="outlined" 
          />
          <Chip 
            label={card.type} 
            size="small" 
            color="secondary" 
            variant="outlined" 
          />
          {card.subtype && (
            <Chip 
              label={card.subtype} 
              size="small" 
              variant="outlined" 
            />
          )}
          <Chip 
            label={card.isPublic ? "Public" : "Private"} 
            size="small" 
            color={card.isPublic ? "success" : "default"}
            variant={card.isPublic ? "filled" : "outlined"}
          />
          {card.rarity && (
            <Chip 
              label={`Rarity: ${card.rarity}`} 
              size="small" 
              color={card.rarity === 'Character Rare' ? "error" : "default"}
              variant="outlined"
            />
          )}
        </Box>

        {card.hitpoints && (
          <Typography variant="body2" color="text.secondary">
            HP: {card.hitpoints}
          </Typography>
        )}
        
        {card.rarity && (
          <Typography variant="body2" color="text.secondary">
            Rarity: {card.rarity}
          </Typography>
        )}

        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
          Created: {new Date(card.createdAt).toLocaleDateString()}
        </Typography>
      </CardContent>
      
      {/* Actions */}
      <CardActions sx={{ pt: 1, display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ width: '100%' }}>
          <Button 
            size="small" 
            onClick={handleViewDetails}
            startIcon={<VisibilityIcon />}
            variant="contained"
            fullWidth
            sx={{ mr: 1 }}
          >
            View Details
          </Button>
          {socialMode ? (
            <Stack direction="row" spacing={0.5} alignItems="center">
              <IconButton onClick={toggleLike} color={isLiked ? 'error' : 'default'} size="small">
                {isLiked ? <FavoriteIcon /> : <FavoriteBorderIcon />}
              </IconButton>
              <Typography variant="body2" color="text.secondary">{likesCount}</Typography>
              <IconButton onClick={toggleComments} size="small" color={commentsOpen ? 'primary' : 'default'}>
                <CommentIcon />
              </IconButton>
            </Stack>
          ) : (
            <Tooltip title="Share Card">
              <IconButton 
                onClick={handleShare}
                color="primary"
                size="small"
              >
                <ShareIcon />
              </IconButton>
            </Tooltip>
          )}
        </Stack>

        {socialMode && (
          <Collapse in={commentsOpen} timeout="auto" unmountOnExit>
            <Divider sx={{ my: 1 }} />
            <Stack spacing={1} sx={{ width: '100%' }}>
              {loadingComments ? (
                <Typography variant="body2" color="text.secondary">Loading comments…</Typography>
              ) : comments.length === 0 ? (
                <Typography variant="body2" color="text.secondary">No comments yet</Typography>
              ) : (
                comments.map((c) => (
                  <Box key={c.id} sx={{ p: 1, backgroundColor: '#f8f9fa', borderRadius: 1 }}>
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{c.content}</Typography>
                    <Typography variant="caption" color="text.secondary">{new Date(c.createdAt).toLocaleString()}</Typography>
                  </Box>
                ))
              )}
              <Box component="form" onSubmit={submitComment} sx={{ display: 'flex', gap: 1 }}>
                <TextField 
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  size="small" 
                  placeholder={user ? 'Add a comment...' : 'Sign in to comment'}
                  fullWidth
                  disabled={!user}
                />
                <Button type="submit" variant="contained" size="small" disabled={!user || !newComment.trim()}>Post</Button>
              </Box>
            </Stack>
          </Collapse>
        )}
      </CardActions>
    </Card>
  );
};

export default GalleryCard;
