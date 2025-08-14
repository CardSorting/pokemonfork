'use client';

import { FC, useEffect, useState } from 'react';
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
import { CardOptionsContext } from '@cardEditor/cardOptions/Context';
import { useUser } from '@stackframe/stack';
import { generateCardImage } from '@cardEditor/cardOptions/components/atoms/CardDownloader/utils';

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
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string>('');

  useEffect(() => {
    if (card.cardEditorState) {
      setCardState(card.cardEditorState);
    } else {
      // Fallback for older cards
      setCardState({
        name: card.name,
        hitpoints: card.hitpoints || 100,
        supertypeId: 1,
        typeId: 11,
        subtypeId: 1,
        baseSetId: 1,
        illustrator: 'PlayMore TCG',
        ...(card.imageData?.generated?.[0] && {
          backgroundImg: { src: card.imageData.generated[0] },
        }),
      });
    }
  }, [card]);

  // Generate card image when there's no primary image and we have card state
  useEffect(() => {
    const generateImage = async () => {
      if (!getPrimaryImageUrl() && cardState) {
        try {
          // Create card data from the card state
          const cardData = {
            name: cardState.name || card.name || 'Card Name',
            hitpoints: cardState.hitpoints || card.hitpoints || '100',
            type: cardState.typeId ? `Type ${cardState.typeId}` : 'Normal',
            description: cardState.description || '',
            backgroundImage: cardState.backgroundImg?.src || card.imageData?.generated?.[0] || '',
            supertype: cardState.supertypeId,
            subtype: cardState.subtypeId,
            rarity: cardState.rarityId,
            illustrator: cardState.illustrator || 'PlayMore TCG',
            cardNumber: cardState.cardNumber || '',
            totalInSet: cardState.totalInSet || '',
            dexStats: cardState.dexStats || '',
            dexEntry: cardState.dexEntry || '',
            ability: cardState.ability || null,
            move1: cardState.move1 || null,
            move2: cardState.move2 || null,
            weaknessTypeId: cardState.weaknessTypeId,
            weaknessAmount: cardState.weaknessAmount,
            resistanceTypeId: cardState.resistanceTypeId,
            resistanceAmount: cardState.resistanceAmount,
            retreatCost: cardState.retreatCost,
            prevolveName: cardState.prevolveName || '',
            prevolveImgSrc: cardState.prevolveImgSrc || '',
          };

          const canvas = await generateCardImage(cardData);
          if (canvas) {
            const dataUrl = canvas.toDataURL('image/png', 1);
            setGeneratedImageUrl(dataUrl);
          }
        } catch (error) {
          console.error('Failed to generate card image for gallery:', error);
        }
      }
    };

    generateImage();
  }, [cardState, card]);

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

  const getPrimaryImageUrl = (): string | undefined => {
    // Prefer explicit primaryImage if provided by summary API, otherwise fall back to imageData
    const anyCard: any = card as any;
    const thumb = anyCard.primaryThumb as string | undefined;
    if (thumb) return thumb;
    const primary = anyCard.primaryImage as string | undefined;
    if (primary) return primary;
    return (
      card.imageData?.dataUrl ||
      (Array.isArray(card.imageData?.generated) && card.imageData!.generated![0]) ||
      generatedImageUrl ||
      undefined
    );
  };

  const getThumbUrl = (): string | undefined => {
    const anyCard: any = card as any;
    const thumb = anyCard.primaryThumb as string | undefined;
    if (thumb) return thumb;
    if (Array.isArray(card.imageData?.thumbs) && card.imageData!.thumbs!.length > 0) {
      return card.imageData!.thumbs![0];
    }
    return undefined;
  };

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
          {getPrimaryImageUrl() ? (
            <picture>
              <source
                type="image/webp"
                srcSet={`${getThumbUrl() || getPrimaryImageUrl()} 200w, ${getPrimaryImageUrl()} 400w`}
                sizes="200px"
              />
              <img
                src={getPrimaryImageUrl()}
                alt={card.name}
                loading="lazy"
                decoding="async"
                fetchPriority="low"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  borderRadius: '10px',
                }}
              />
            </picture>
          ) : generatedImageUrl ? (
            <picture>
              <source
                type="image/webp"
                srcSet={`${generatedImageUrl} 200w, ${generatedImageUrl} 400w`}
                sizes="200px"
              />
              <img
                src={generatedImageUrl}
                alt={card.name}
                loading="lazy"
                decoding="async"
                fetchPriority="low"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  borderRadius: '10px',
                }}
              />
            </picture>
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
                disabled={!getPrimaryImageUrl()}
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
