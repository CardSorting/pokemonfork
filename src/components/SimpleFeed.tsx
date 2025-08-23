'use client';

import { FC, useEffect, useState, useCallback } from 'react';
import { 
  Box, 
  Container, 
  Typography, 
  Alert,
  Stack,
  Avatar,
  Card,
  CardContent,
  IconButton,
  Skeleton
} from '@mui/material';
import { 
  FavoriteBorder as FavoriteBorderIcon, 
  Favorite as FavoriteIcon, 
  Share as ShareIcon,
  MoreVert as MoreVertIcon
} from '@mui/icons-material';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { 
  CardDisplayWrapper, 
  normalizeCardData,
  CardData 
} from '@components/CardDisplayWrapper';

interface AnimatedCard extends CardData {
  animationUrl?: string;
  animationPrompt?: string;
  animatedAt?: string;
  createdAt: string;
  username?: string;
  userAvatar?: string;
  isPublic: boolean;
}

// Simple post component without CardDisplayWrapper
const SimplePostComponent = ({ card }: { card: AnimatedCard }) => {
  const router = useRouter();
  const { data: session } = useSession();
  const user = session?.user;
  const [likesCount, setLikesCount] = useState<number>(0);
  const [isLiked, setIsLiked] = useState<boolean>(false);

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
      {/* Post Header */}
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

      {/* Card Image Placeholder */}
      <Box 
        sx={{ 
          position: 'relative',
          backgroundColor: '#f8f9fa',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          py: 4,
          cursor: 'pointer',
          minHeight: 300
        }}
        onClick={handleCardClick}
      >
        {/* Use CardDisplayWrapper like the gallery does */}
        <Box
          sx={{
            width: { xs: '100%', sm: '350px' },
            maxWidth: 400,
            aspectRatio: '747/1038',
            position: 'relative',
            mx: 'auto'
          }}
        >
          <CardDisplayWrapper 
            card={card} 
            showFrame={true} 
            disableParallax={false}
            width="responsive"
          />
          {card.animationUrl && (
            <Box
              sx={{
                position: 'absolute',
                top: 8,
                right: 8,
                bgcolor: 'rgba(0,0,0,0.8)',
                color: 'white',
                px: 1.5,
                py: 0.5,
                borderRadius: 2,
                fontSize: '0.75rem',
                fontWeight: 600,
                zIndex: 10,
                backdropFilter: 'blur(4px)'
              }}
            >
              ✨ ANIMATED
            </Box>
          )}
        </Box>
      </Box>

      {/* Action Bar */}
      <Box sx={{ px: 2, py: 1.5 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Stack direction="row" alignItems="center" spacing={2}>
            <IconButton 
              color={isLiked ? "error" : "default"}
              disabled={!user?.id}
              sx={{ p: 0.5 }}
            >
              {isLiked ? (
                <FavoriteIcon sx={{ fontSize: 28, color: '#ed4956' }} />
              ) : (
                <FavoriteBorderIcon sx={{ fontSize: 28 }} />
              )}
            </IconButton>
            <IconButton sx={{ p: 0.5 }}>
              <ShareIcon sx={{ fontSize: 28 }} />
            </IconButton>
          </Stack>
        </Stack>

        {/* Card Info */}
        <Box sx={{ mt: 1 }}>
          <Typography variant="body2" sx={{ mb: 0.5 }}>
            <Typography component="span" sx={{ fontWeight: 600, mr: 1 }}>
              {card.username || 'Anonymous'}
            </Typography>
            Just animated this {card.name} {card.type} card! ✨
          </Typography>

          {/* Basic Card Details */}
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
              </Stack>

              {/* Moves */}
              {card.moves && (
                <Box>
                  <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                    MOVES:
                  </Typography>
                  <Stack spacing={0.5} sx={{ mt: 0.5 }}>
                    {Object.values(card.moves).filter(Boolean).map((move: any, index) => (
                      <Typography key={index} variant="caption" sx={{ fontSize: '0.75rem' }}>
                        <strong>{move.name}</strong> {move.damageAmount && `- ${move.damageAmount} damage`}
                      </Typography>
                    ))}
                  </Stack>
                </Box>
              )}
            </Stack>
          </Box>
          
          {card.animationPrompt && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1, fontSize: '0.8rem', fontStyle: 'italic' }}>
              Animation: "{card.animationPrompt.slice(0, 100)}{card.animationPrompt.length > 100 ? '...' : ''}"
            </Typography>
          )}
        </Box>
      </Box>
    </Card>
  );
};

// Loading skeleton 
const PostSkeleton = () => (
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
    <Skeleton variant="rectangular" width="100%" height={300} />
    <Box sx={{ p: 2 }}>
      <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
        <Skeleton variant="circular" width={28} height={28} />
        <Skeleton variant="circular" width={28} height={28} />
      </Stack>
      <Skeleton variant="text" width="60%" height={20} />
      <Skeleton variant="text" width="100%" height={16} />
    </Box>
  </Card>
);

interface SimpleFeedProps {
  limit?: number;
}

const SimpleFeed: FC<SimpleFeedProps> = ({ limit = 10 }) => {
  const [cards, setCards] = useState<AnimatedCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnimatedCards = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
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
              // Ensure all important fields are preserved
              cardNumber: card.cardNumber,
              totalInSet: card.totalInSet,
              weakness: card.weakness,
              resistance: card.resistance,
              retreatCost: card.retreatCost,
              userId: card.userId,
              // Animation and user fields
              animationUrl: card.animationUrl,
              animationPrompt: card.animationPrompt,
              animatedAt: card.animatedAt,
              createdAt: card.createdAt,
              username: card.user?.name || card.username || 'Anonymous',
              userAvatar: card.user?.image || card.userAvatar,
              isPublic: card.isPublic
            };
          })
        : [];
      
      setCards(normalizedCards);
      
    } catch (err) {
      console.error('Error fetching cards:', err);
      setError(err instanceof Error ? err.message : 'Failed to load animated cards');
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    fetchAnimatedCards();
  }, [fetchAnimatedCards]);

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
            <PostSkeleton key={index} />
          ))}
        </Box>
      )}

      {/* Empty State */}
      {!loading && cards.length === 0 && (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <Typography variant="h6" gutterBottom color="text.secondary">
            No animated cards yet
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Be the first to animate a card and see it featured here!
          </Typography>
        </Box>
      )}

      {/* Feed Content */}
      {cards.length > 0 && (
        <Box>
          {cards.map((card) => (
            <SimplePostComponent key={card.id} card={card} />
          ))}
        </Box>
      )}
    </Box>
  );
};

export default SimpleFeed;