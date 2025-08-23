'use client';

import { FC, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  Collapse,
  Divider,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import {
  ChatBubbleOutline as CommentIcon,
  FavoriteBorder as FavoriteBorderIcon,
  Favorite as FavoriteIcon,
  Share as ShareIcon,
  Visibility as VisibilityIcon,
} from '@mui/icons-material';
import { useRouter } from 'next/navigation';
import { CardOptionsProvider } from '@cardEditor/cardOptions';
import { CardStylesProvider } from '@cardEditor/cardStyles/Context';
import { useSession } from 'next-auth/react';
import CardDisplay from '@cardEditor/cardStyles/components/CardDisplay';
import { CardAbility, CardMove } from '@components/CardDisplayWrapper/types';
import { CardInterface } from '@features/cardEditor/types';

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
  cardEditorState?: CardInterface;
  createdAt: string;
  // Additional optional properties that may exist in database
  illustrator?: string;
  description?: string;
  dexStats?: string;
  dexEntry?: string;
  ability?: CardAbility;
  moves?: CardMove[] | { move1?: CardMove; move2?: CardMove };
}

interface GalleryCardProps {
  card: UserCard;
  onShare?: (card: UserCard) => void;
  socialMode?: boolean;
  onCardClick?: (card: UserCard) => void;
  detailsHrefOverride?: string;
}

const GalleryCard: FC<GalleryCardProps> = ({
  card,
  onShare,
  socialMode = false,
  onCardClick,
  detailsHrefOverride,
}) => {
  const theme = useTheme();
  const router = useRouter();
  const { data: session } = useSession();
  const user = session?.user;
  const [cardState, setCardState] = useState<CardInterface | null>(null);
  const [likesCount, setLikesCount] = useState<number>(0);
  const [isLiked, setIsLiked] = useState<boolean>(false);
  const [commentsOpen, setCommentsOpen] = useState<boolean>(false);
  const [loadingComments, setLoadingComments] = useState<boolean>(false);
  const [comments, setComments] = useState<
    Array<{ id: number; userId: string; content: string; createdAt: string }>
  >([]);
  const [newComment, setNewComment] = useState<string>('');

  // Card state generation logic
  useEffect(() => {
    if (card.cardEditorState) {
      console.log(
        `[${card.name}] Using cardEditorState - Rarity: ${card.rarity} (ID: ${card.cardEditorState.rarityId}), Type: ${card.type} (ID: ${card.cardEditorState.typeId})`,
      );

      // Check if the cardEditorState has incorrect rarity or type data
      const isCharacterRare = card.rarity === 'Character Rare';
      const hasWrongRarity =
        isCharacterRare && card.cardEditorState.rarityId !== 8;
      const hasWrongType =
        card.cardEditorState.typeId === 11 && card.type !== 'Colorless'; // typeId 11 is Colorless

      if (hasWrongRarity || hasWrongType) {
        console.log('Fixing incorrect cardEditorState for:', card.name);

        // Map type string to ID
        const getTypeIdFromName = (typeName: string): number => {
          const typeMap: Record<string, number> = {
            Grass: 1,
            Fire: 2,
            Water: 3,
            Lightning: 4,
            Psychic: 5,
            Fighting: 6,
            Dark: 7,
            Metal: 8,
            Dragon: 9,
            Fairy: 10,
            Colorless: 11,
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

        console.log(
          `[${card.name}] CORRECTED: Rarity ${card.cardEditorState.rarityId} → ${correctedState.rarityId}, Type ${card.cardEditorState.typeId} → ${correctedState.typeId}, Subtype: ${correctedState.subtypeId}`,
        );

        setCardState(correctedState);
      } else {
        setCardState(card.cardEditorState);
      }
    } else {
      console.log(
        'Using fallback state for:',
        card.name,
        'rarity:',
        card.rarity,
      );
      // Fallback for older cards - map type strings to IDs
      const getTypeIdFromName = (typeName: string): number => {
        const typeMap: Record<string, number> = {
          Grass: 1,
          Fire: 2,
          Water: 3,
          Lightning: 4,
          Psychic: 5,
          Fighting: 6,
          Dark: 7,
          Metal: 8,
          Dragon: 9,
          Fairy: 10,
          Colorless: 11,
        };
        return typeMap[typeName] || 11; // Default to Colorless
      };

      const getSupertypeIdFromName = (supertypeName: string): number => {
        return supertypeName === 'Trainer'
          ? 2
          : supertypeName === 'Energy'
          ? 3
          : 1; // Default to Pokemon
      };

      const mappedState = {
        name: card.name || '',
        subname: '',
        backgroundImg: card.imageData?.generated?.[0]
          ? { src: card.imageData.generated[0] }
          : undefined,
        imgLayer1: undefined,
        imgLayer2: undefined,
        customSetIconSrc: undefined,
        prevolveImgSrc: undefined,
        customTypeImgSrc: undefined,
        typeImgAmount: 1,
        cardNumber: '001',
        totalInSet: '150',
        hitpoints: card.hitpoints || 100,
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
          name: (card.moves as { move1?: CardMove })?.move1?.name || '',
          description:
            (card.moves as { move1?: CardMove })?.move1?.description || '',
          damageAmount: (() => {
            const damage =
              (card.moves as { move1?: CardMove })?.move1?.damageAmount ||
              (card.moves as { move1?: CardMove })?.move1?.damage;
            return typeof damage === 'number' ? damage : '';
          })() as number | '',
          damageModifier:
            ((card.moves as { move1?: CardMove })?.move1?.damageModifier as
              | '×'
              | '+'
              | undefined) || undefined,
          energyCost:
            (card.moves as { move1?: CardMove })?.move1?.energyCost || [],
        },
        hasMove2: !!(card.moves as { move2?: CardMove })?.move2,
        move2: {
          name: (card.moves as { move2?: CardMove })?.move2?.name || '',
          description:
            (card.moves as { move2?: CardMove })?.move2?.description || '',
          damageAmount: (() => {
            const damage =
              (card.moves as { move2?: CardMove })?.move2?.damageAmount ||
              (card.moves as { move2?: CardMove })?.move2?.damage;
            return typeof damage === 'number' ? damage : '';
          })() as number | '',
          damageModifier:
            ((card.moves as { move2?: CardMove })?.move2?.damageModifier as
              | '×'
              | '+'
              | undefined) || undefined,
          energyCost:
            (card.moves as { move2?: CardMove })?.move2?.energyCost || [],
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
      } catch (error) {
        console.error('Failed to load likes:', error);
      }
    }
    loadLikes();
    return () => {
      active = false;
    };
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
    } catch (error) {
      console.error('Failed to toggle like:', error);
    }
  };

  const loadComments = async () => {
    try {
      setLoadingComments(true);
      const res = await fetch(`/api/cards/${card.id}/comments?limit=20`);
      if (!res.ok) return;
      const data = await res.json();
      setComments(Array.isArray(data?.data) ? data.data : []);
    } catch (error) {
      console.error('Failed to load comments:', error);
    } finally {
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
    } catch (error) {
      console.error('Failed to submit comment:', error);
    }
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
          minHeight: 500,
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
        overflow: 'visible',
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
          backgroundColor: '#f8f9fa',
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
          <CardOptionsProvider
            key={`${card.id}-${cardState.rarityId}-${cardState.typeId}`}
            initialState={cardState}
          >
            <CardStylesProvider>
              <CardDisplay showFrame={true} disableParallax={true} />
            </CardStylesProvider>
          </CardOptionsProvider>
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
            <Chip label={card.subtype} size="small" variant="outlined" />
          )}
          <Chip
            label={card.isPublic ? 'Public' : 'Private'}
            size="small"
            color={card.isPublic ? 'success' : 'default'}
            variant={card.isPublic ? 'filled' : 'outlined'}
          />
          {card.rarity && (
            <Chip
              label={`Rarity: ${card.rarity}`}
              size="small"
              color={card.rarity === 'Character Rare' ? 'error' : 'default'}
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

        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: 'block', mt: 1 }}
        >
          Created: {new Date(card.createdAt).toLocaleDateString()}
        </Typography>
      </CardContent>

      {/* Actions */}
      <CardActions
        sx={{
          pt: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'stretch',
        }}
      >
        <Stack
          direction="row"
          spacing={1}
          alignItems="center"
          sx={{ width: '100%' }}
        >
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
              <IconButton
                onClick={toggleLike}
                color={isLiked ? 'error' : 'default'}
                size="small"
              >
                {isLiked ? <FavoriteIcon /> : <FavoriteBorderIcon />}
              </IconButton>
              <Typography variant="body2" color="text.secondary">
                {likesCount}
              </Typography>
              <IconButton
                onClick={toggleComments}
                size="small"
                color={commentsOpen ? 'primary' : 'default'}
              >
                <CommentIcon />
              </IconButton>
            </Stack>
          ) : (
            <Tooltip title="Share Card">
              <IconButton onClick={handleShare} color="primary" size="small">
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
                <Typography variant="body2" color="text.secondary">
                  Loading comments…
                </Typography>
              ) : comments.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No comments yet
                </Typography>
              ) : (
                comments.map(c => (
                  <Box
                    key={c.id}
                    sx={{ p: 1, backgroundColor: '#f8f9fa', borderRadius: 1 }}
                  >
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                      {c.content}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {new Date(c.createdAt).toLocaleString()}
                    </Typography>
                  </Box>
                ))
              )}
              <Box
                component="form"
                onSubmit={submitComment}
                sx={{ display: 'flex', gap: 1 }}
              >
                <TextField
                  value={newComment}
                  onChange={e => setNewComment(e.target.value)}
                  size="small"
                  placeholder={user ? 'Add a comment...' : 'Sign in to comment'}
                  fullWidth
                  disabled={!user}
                />
                <Button
                  type="submit"
                  variant="contained"
                  size="small"
                  disabled={!user || !newComment.trim()}
                >
                  Post
                </Button>
              </Box>
            </Stack>
          </Collapse>
        )}
      </CardActions>
    </Card>
  );
};

export default GalleryCard;
