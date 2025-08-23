'use client';

import { FC, useEffect, useState, useCallback, useMemo } from 'react';
import { 
  Box, 
  Container, 
  Typography, 
  Grid, 
  CircularProgress,
  Alert,
  Stack,
  Avatar,
  Paper,
  IconButton,
  Divider,
  Fade,
  Card,
  CardContent,
  Skeleton
} from '@mui/material';
import { 
  FavoriteBorder as FavoriteBorderIcon, 
  Favorite as FavoriteIcon, 
  ChatBubbleOutline as CommentIcon,
  Share as ShareIcon,
  MoreVert as MoreVertIcon
} from '@mui/icons-material';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  CardDisplayWrapper, 
  LazyCardRenderer, 
  useCardLoadingState, 
  normalizeCardData,
  CardData 
} from '@components/CardDisplayWrapper';

interface AnimatedCard extends CardData {
  isPublic: boolean;
  createdAt: string;
  animatedAt?: string;
  likes?: number;
  username?: string;
  userAvatar?: string;
}

// Instagram-style post component
const FeedPostComponent = ({ card, onShare }: { card: AnimatedCard; onShare: (card: AnimatedCard) => void }) => {
  const router = useRouter();
  const { data: session } = useSession();
  const user = session?.user;
  const [likesCount, setLikesCount] = useState<number>(0);
  const [isLiked, setIsLiked] = useState<boolean>(false);

  // Load initial likes state
  useEffect(() => {
    if (user?.id && card.id) {
      fetch(`/api/cards/${card.id}/likes`)
        .then(res => res.json())
        .then(data => {
          setLikesCount(data.count || 0);
          setIsLiked(data.isLiked || false);
        })
        .catch(err => console.error('Failed to load likes:', err));
    }
  }, [card.id, user?.id]);

  const handleLike = async () => {
    if (!user?.id) return;
    
    try {
      const res = await fetch(`/api/cards/${card.id}/likes`, {
        method: isLiked ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      
      if (res.ok) {
        setIsLiked(!isLiked);
        setLikesCount(prev => isLiked ? prev - 1 : prev + 1);
      }
    } catch (err) {
      console.error('Failed to update like:', err);
    }
  };

  const handleCardClick = () => {
    router.push(`/gallery/${card.id}`);
  };

  const timeAgo = (date: string) => {
    const now = new Date();
    const cardDate = new Date(date);
    const diffInHours = Math.floor((now.getTime() - cardDate.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays}d ago`;
    const diffInWeeks = Math.floor(diffInDays / 7);
    return `${diffInWeeks}w ago`;
  };

  return (
    <Card 
      elevation={0} 
      sx={{ 
        mb: 4,
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 3,
        overflow: 'hidden',
        bgcolor: 'background.paper'
      }}
    >
      {/* Post Header - Instagram style */}
      <Box sx={{ p: 2 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Stack direction="row" alignItems="center" spacing={2}>
            <Avatar 
              sx={{ width: 40, height: 40 }}
              src={card.userAvatar}
            >
              {(card.username || 'U')[0].toUpperCase()}
            </Avatar>
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {card.username || 'Anonymous'}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {timeAgo(card.animatedAt || card.createdAt)}
              </Typography>
            </Box>
          </Stack>
          <IconButton size="small">
            <MoreVertIcon />
          </IconButton>
        </Stack>
      </Box>

      {/* Card Image - Main content */}
      <Box 
        sx={{ 
          position: 'relative',
          backgroundColor: '#f8f9fa',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          py: 3,
          cursor: 'pointer'
        }}
        onClick={handleCardClick}
      >
        <CardDisplayWrapper 
          card={card} 
          width="responsive"
          showFrame={true}
          disableParallax={false}
          style={{ maxWidth: '400px', width: '100%' }}
        />
      </Box>

      {/* Action Bar - Instagram style */}
      <Box sx={{ px: 2, py: 1.5 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Stack direction="row" alignItems="center" spacing={2}>
            <IconButton 
              onClick={handleLike}
              color={isLiked ? "error" : "default"}
              disabled={!user?.id}
              sx={{ 
                p: 0.5,
                '&:hover': { backgroundColor: 'transparent' }
              }}
            >
              {isLiked ? (
                <FavoriteIcon sx={{ fontSize: 28, color: '#ed4956' }} />
              ) : (
                <FavoriteBorderIcon sx={{ fontSize: 28 }} />
              )}
            </IconButton>
            <IconButton sx={{ p: 0.5 }}>
              <CommentIcon sx={{ fontSize: 28 }} />
            </IconButton>
            <IconButton 
              onClick={() => onShare(card)}
              sx={{ p: 0.5 }}
            >
              <ShareIcon sx={{ fontSize: 28 }} />
            </IconButton>
          </Stack>
        </Stack>

        {/* Likes Count */}
        {likesCount > 0 && (
          <Typography variant="body2" sx={{ fontWeight: 600, mt: 1 }}>
            {likesCount} like{likesCount !== 1 ? 's' : ''}
          </Typography>
        )}

        {/* Card Info */}
        <Box sx={{ mt: 1 }}>
          <Typography variant="body2" sx={{ mb: 0.5 }}>
            <Typography component="span" sx={{ fontWeight: 600, mr: 1 }}>
              {card.username || 'Anonymous'}
            </Typography>
            Just animated this {card.name} {card.type} card! ✨
          </Typography>

          {/* Card Details */}
          <Box sx={{ mt: 1, p: 1.5, bgcolor: 'grey.50', borderRadius: 2 }}>
            <Stack spacing={1}>
              <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {card.name}
                </Typography>
                {card.hitpoints && (
                  <Typography variant="body2" color="error.main" sx={{ fontWeight: 600 }}>
                    {card.hitpoints} HP
                  </Typography>
                )}
              </Stack>
              
              <Stack direction="row" spacing={1} flexWrap="wrap">
                <Typography variant="caption" sx={{ 
                  bgcolor: 'primary.main', 
                  color: 'white', 
                  px: 1, 
                  py: 0.5, 
                  borderRadius: 1,
                  fontWeight: 600
                }}>
                  {card.type}
                </Typography>
                {card.rarity && (
                  <Typography variant="caption" sx={{ 
                    bgcolor: 'secondary.main', 
                    color: 'white', 
                    px: 1, 
                    py: 0.5, 
                    borderRadius: 1,
                    fontWeight: 600
                  }}>
                    {card.rarity}
                  </Typography>
                )}
                {card.subtype && (
                  <Typography variant="caption" sx={{ 
                    bgcolor: 'info.main', 
                    color: 'white', 
                    px: 1, 
                    py: 0.5, 
                    borderRadius: 1,
                    fontWeight: 600
                  }}>
                    {card.subtype}
                  </Typography>
                )}
              </Stack>

              {/* Moves */}
              {card.moves && (
                <Box>
                  <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                    MOVES:
                  </Typography>
                  <Stack spacing={0.5} sx={{ mt: 0.5 }}>
                    {Object.values(card.moves as any).filter(Boolean).map((move: any, index) => (
                      <Typography key={index} variant="caption" sx={{ fontSize: '0.75rem' }}>
                        <strong>{move.name}</strong> {move.damageAmount && `- ${move.damageAmount} damage`}
                      </Typography>
                    ))}
                  </Stack>
                </Box>
              )}

              {/* Ability */}
              {card.ability && (
                <Box>
                  <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                    ABILITY: <strong>{(card.ability as any)?.name}</strong>
                  </Typography>
                </Box>
              )}

              {/* Stats */}
              <Stack direction="row" spacing={2} flexWrap="wrap">
                {card.weakness && (
                  <Typography variant="caption" color="error.main">
                    Weak: {(card.weakness as any)?.typeId || 'Unknown'}
                  </Typography>
                )}
                {card.resistance && (
                  <Typography variant="caption" color="success.main">
                    Resist: {(card.resistance as any)?.typeId || 'Unknown'}
                  </Typography>
                )}
                {card.retreatCost && (
                  <Typography variant="caption" color="text.secondary">
                    Retreat: {card.retreatCost}
                  </Typography>
                )}
              </Stack>
            </Stack>
          </Box>
          
          {card.animationPrompt && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1, fontSize: '0.8rem', fontStyle: 'italic' }}>
              Animation: "{card.animationPrompt.slice(0, 100)}{card.animationPrompt.length > 100 ? '...' : ''}"
            </Typography>
          )}

          <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap', gap: 0.5 }}>
            <Typography variant="caption" color="primary" sx={{ fontWeight: 600 }}>
              #{card.type?.toLowerCase()}
            </Typography>
            {card.rarity && (
              <Typography variant="caption" color="secondary" sx={{ fontWeight: 600 }}>
                #{card.rarity.toLowerCase().replace(/\s+/g, '')}
              </Typography>
            )}
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
              #animated
            </Typography>
          </Stack>
        </Box>
      </Box>
    </Card>
  );
};

// Loading skeleton for feed posts
const FeedPostSkeleton = () => (
  <Card elevation={0} sx={{ mb: 4, border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
    <Box sx={{ p: 2 }}>
      <Stack direction="row" alignItems="center" spacing={2}>
        <Skeleton variant="circular" width={40} height={40} />
        <Box>
          <Skeleton variant="text" width={120} height={20} />
          <Skeleton variant="text" width={80} height={16} />
        </Box>
      </Stack>
    </Box>
    <Skeleton variant="rectangular" width="100%" height={400} />
    <Box sx={{ p: 2 }}>
      <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
        <Skeleton variant="circular" width={28} height={28} />
        <Skeleton variant="circular" width={28} height={28} />
        <Skeleton variant="circular" width={28} height={28} />
      </Stack>
      <Skeleton variant="text" width="60%" height={20} />
      <Skeleton variant="text" width="100%" height={16} />
      <Skeleton variant="text" width="40%" height={16} />
    </Box>
  </Card>
);

interface SocialFeedProps {
  limit?: number;
}

const SocialFeed: FC<SocialFeedProps> = ({ limit = 10 }) => {
  const { data: session } = useSession();
  const [cards, setCards] = useState<AnimatedCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const { handleCardLoad, isCardLoaded } = useCardLoadingState();

  const fetchAnimatedCards = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Fetch recently animated cards
      const response = await fetch(`/api/cards/feed/animated?limit=${limit}`);
      if (!response.ok) {
        throw new Error('Failed to fetch animated cards');
      }
      const data = await response.json();
      
      // Normalize card data
      const normalizedCards = Array.isArray(data.data) 
        ? data.data.map((card: any) => {
            const normalized = normalizeCardData(card);
            return {
              ...normalized,
              // Preserve additional fields from API
              isPublic: card.isPublic,
              createdAt: card.createdAt,
              animatedAt: card.animatedAt,
              likes: card.likes || 0,
              username: card.user?.name || card.username || 'Anonymous',
              userAvatar: card.user?.image || card.userAvatar,
              // Ensure we don't lose any card data fields
              cardNumber: card.cardNumber,
              totalInSet: card.totalInSet,
              weakness: card.weakness,
              resistance: card.resistance,
              retreatCost: card.retreatCost,
              userId: card.userId
            };
          })
        : [];
      
      setCards(normalizedCards);
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load animated cards');
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    fetchAnimatedCards();
  }, [fetchAnimatedCards]);

  const handleShareCard = (card: AnimatedCard) => {
    const url = `${window.location.origin}/gallery/${card.id}`;
    
    if (navigator.share) {
      navigator.share({
        title: `Check out this animated ${card.name} card!`,
        text: `I found this amazing animated ${card.name} trading card on PlayMore TCG`,
        url: url
      }).catch(err => console.error('Sharing failed:', err));
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
      // Could add toast notification here
    }
  };

  if (error) {
    return (
      <Alert severity="error" sx={{ mb: 4 }}>
        {error}
      </Alert>
    );
  }

  return (
    <Box>
      {/* Feed Header */}
      <Box sx={{ mb: 3, textAlign: 'center' }}>
        <Typography 
          variant="h4" 
          component="h2" 
          sx={{ 
            mb: 1,
            fontWeight: 700,
            background: 'linear-gradient(45deg, #FF6B6B, #4ECDC4)',
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            color: 'transparent'
          }}
        >
          ✨ Recently Animated
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Discover the latest animated cards from our community
        </Typography>
      </Box>

      {/* Loading State */}
      {loading && (
        <Box>
          {Array.from(new Array(3)).map((_, index) => (
            <FeedPostSkeleton key={index} />
          ))}
        </Box>
      )}

      {/* Empty State */}
      {!loading && cards.length === 0 && (
        <Fade in={true}>
          <Paper
            variant="outlined"
            sx={{
              p: 6,
              textAlign: 'center',
              borderStyle: 'dashed',
              borderColor: 'divider',
              bgcolor: 'grey.50',
            }}
          >
            <Typography variant="h6" gutterBottom color="text.secondary">
              No animated cards yet
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Be the first to animate a card and see it featured here!
            </Typography>
          </Paper>
        </Fade>
      )}

      {/* Feed Content */}
      {cards.length > 0 && (
        <Box>
          {cards.map((card) => (
            <LazyCardRenderer
              key={card.id}
              card={card}
              isLoaded={isCardLoaded(card.id)}
              onLoad={() => handleCardLoad(card.id)}
              threshold={0.01}
              rootMargin="300px"
              skeletonHeight={500}
            >
              <FeedPostComponent card={card} onShare={handleShareCard} />
            </LazyCardRenderer>
          ))}
        </Box>
      )}
    </Box>
  );
};

export default SocialFeed;