'use client';

import { FC, useEffect, useState, useCallback, useRef } from 'react';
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
  Skeleton,
  ToggleButtonGroup,
  ToggleButton,
  Chip,
  Tooltip
} from '@mui/material';
import { 
  FavoriteBorder as FavoriteBorderIcon, 
  Favorite as FavoriteIcon, 
  Share as ShareIcon,
  MoreVert as MoreVertIcon,
  ChatBubbleOutline as CommentIcon,
  Bookmark as BookmarkIcon,
  BookmarkBorder as BookmarkBorderIcon,
  Send as SendIcon,
  TrendingUp as TrendingUpIcon,
  Schedule as ScheduleIcon,
  People as PeopleIcon,
  AutoAwesome as AutoAwesomeIcon,
  Analytics as AnalyticsIcon
} from '@mui/icons-material';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { 
  CardDisplayWrapper, 
  normalizeCardData,
  CardData 
} from '@components/CardDisplayWrapper';
import { trackCardView, trackCardLike, trackCardShare, getEngagementInsights } from '../utils/engagement-tracker';

interface AnimatedCard extends CardData {
  animationUrl?: string;
  animationPrompt?: string;
  animatedAt?: string;
  createdAt: string;
  username?: string;
  userAvatar?: string;
  userId?: string;
  isPublic: boolean;
  likesCount: number;
  isLiked: boolean;
  isFollowedUser: boolean;
  rankingScore?: number;
  engagementVelocity?: number;
  contentFreshness?: number;
  creatorAuthority?: number;
}

// Enhanced post component with engagement tracking
const SimplePostComponent = ({ card, onUpdate, position }: { 
  card: AnimatedCard, 
  onUpdate: (cardId: number, updates: Partial<AnimatedCard>) => void,
  position: number
}) => {
  const router = useRouter();
  const { data: session } = useSession();
  const user = session?.user;
  const [likesCount, setLikesCount] = useState<number>(card.likesCount || 0);
  const [isLiked, setIsLiked] = useState<boolean>(card.isLiked || false);
  const [isFollowing, setIsFollowing] = useState<boolean>(card.isFollowedUser || false);
  const [isLikeLoading, setIsLikeLoading] = useState<boolean>(false);
  const [isFollowLoading, setIsFollowLoading] = useState<boolean>(false);
  const viewTracked = useRef(false);

  // Track card view when component mounts
  useEffect(() => {
    if (!viewTracked.current) {
      trackCardView(card.id, user?.id, {
        source: 'feed',
        position,
        deviceType: 'desktop'
      });
      viewTracked.current = true;
    }
  }, [card.id, user?.id, position]);

  const handleCardClick = () => {
    trackCardView(card.id, user?.id, {
      source: 'feed-click',
      position,
      deviceType: 'desktop'
    });
    router.push(`/gallery/${card.id}`);
  };

  const handleLike = async () => {
    if (!user?.id || isLikeLoading) return;
    
    setIsLikeLoading(true);
    const previousLiked = isLiked;
    const previousCount = likesCount;
    
    // Optimistic update
    setIsLiked(!isLiked);
    setLikesCount(isLiked ? likesCount - 1 : likesCount + 1);
    
    // Track engagement
    trackCardLike(card.id, user.id, {
      source: 'feed',
      position,
      deviceType: 'desktop'
    });
    
    try {
      const method = isLiked ? 'DELETE' : 'POST';
      const response = await fetch(`/api/cards/${card.id}/like`, {
        method,
        headers: { 'Content-Type': 'application/json' }
      });
      
      if (!response.ok) {
        throw new Error('Failed to update like');
      }
      
      const result = await response.json();
      setIsLiked(result.isLiked);
      setLikesCount(result.likesCount);
      
      // Notify parent component
      onUpdate(card.id, { 
        isLiked: result.isLiked, 
        likesCount: result.likesCount 
      });
      
    } catch (error) {
      console.error('Error updating like:', error);
      // Revert optimistic update on error
      setIsLiked(previousLiked);
      setLikesCount(previousCount);
    } finally {
      setIsLikeLoading(false);
    }
  };

  const handleShare = () => {
    trackCardShare(card.id, user?.id, {
      source: 'feed',
      position,
      deviceType: 'desktop'
    });
    
    // Implement share functionality
    if (navigator.share) {
      navigator.share({
        title: `${card.name} - Animated Card`,
        text: `Check out this amazing animated ${card.name} card!`,
        url: `${window.location.origin}/gallery/${card.id}`
      });
    } else {
      // Fallback to copying URL
      navigator.clipboard.writeText(`${window.location.origin}/gallery/${card.id}`);
    }
  };

  const handleFollow = async () => {
    if (!user?.id || !card.userId || isFollowLoading || card.userId === user.id) return;
    
    setIsFollowLoading(true);
    const previousFollowing = isFollowing;
    
    // Optimistic update
    setIsFollowing(!isFollowing);
    
    try {
      const method = isFollowing ? 'DELETE' : 'POST';
      const response = await fetch(`/api/users/${card.userId}/follow`, {
        method,
        headers: { 'Content-Type': 'application/json' }
      });
      
      if (!response.ok) {
        throw new Error('Failed to update follow');
      }
      
      const result = await response.json();
      setIsFollowing(result.isFollowing);
      
      // Notify parent component
      onUpdate(card.id, { isFollowedUser: result.isFollowing });
      
    } catch (error) {
      console.error('Error updating follow:', error);
      // Revert optimistic update on error
      setIsFollowing(previousFollowing);
    } finally {
      setIsFollowLoading(false);
    }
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
        mb: { xs: 3, md: 4 },
        border: '1px solid',
        borderColor: 'grey.200',
        borderRadius: 4,
        overflow: 'hidden',
        bgcolor: 'background.paper',
        transition: 'all 0.2s ease-in-out',
        '&:hover': {
          borderColor: 'grey.300',
          boxShadow: '0 4px 24px rgba(0,0,0,0.06)'
        }
      }}
    >
      {/* Enhanced Post Header with Analytics */}
      <Box sx={{ px: 3, py: 2.5, borderBottom: '1px solid', borderColor: 'grey.100' }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Stack direction="row" alignItems="center" spacing={2.5}>
            <Avatar 
              sx={{ 
                width: 44, 
                height: 44,
                border: '2px solid',
                borderColor: 'grey.200',
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
              }}
              src={card.userAvatar}
            >
              <Typography sx={{ fontWeight: 600, fontSize: '1.1rem' }}>
                {(card.username || 'U')[0].toUpperCase()}
              </Typography>
            </Avatar>
            <Box sx={{ flex: 1 }}>
              <Stack direction="row" alignItems="center" spacing={1.5}>
                <Typography 
                  variant="body2" 
                  sx={{ 
                    fontWeight: 600,
                    fontSize: '0.95rem',
                    color: 'text.primary'
                  }}
                >
                  {card.username || 'Anonymous'}
                </Typography>
                {card.creatorAuthority && card.creatorAuthority > 10 && (
                  <Tooltip title="High Authority Creator">
                    <Chip 
                      label="⭐" 
                      size="small" 
                      sx={{ 
                        bgcolor: 'warning.main', 
                        color: 'white',
                        fontSize: '0.7rem'
                      }} 
                    />
                  </Tooltip>
                )}
                {user?.id && user.id !== card.userId && (
                  <Box 
                    component="button"
                    onClick={handleFollow}
                    disabled={isFollowLoading}
                    sx={{
                      border: '1px solid',
                      borderColor: isFollowing ? 'grey.300' : 'primary.main',
                      borderRadius: 2,
                      px: 1.5,
                      py: 0.5,
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      bgcolor: isFollowing ? 'grey.50' : 'primary.main',
                      color: isFollowing ? 'grey.700' : 'white',
                      cursor: isFollowLoading ? 'not-allowed' : 'pointer',
                      opacity: isFollowLoading ? 0.6 : 1,
                      '&:hover': {
                        bgcolor: isFollowing ? 'grey.100' : 'primary.dark'
                      }
                    }}
                  >
                    {isFollowing ? 'Following' : 'Follow'}
                  </Box>
                )}
              </Stack>
              <Stack direction="row" alignItems="center" spacing={1} sx={{ mt: 0.25 }}>
                <Typography 
                  variant="caption" 
                  color="text.secondary"
                  sx={{ fontSize: '0.8rem' }}
                >
                  {timeAgo(card.animatedAt || card.createdAt)}
                </Typography>
                {card.animationUrl && (
                  <>
                    <Box sx={{ width: 2, height: 2, borderRadius: '50%', bgcolor: 'grey.400' }} />
                    <Typography 
                      variant="caption" 
                      sx={{ 
                        color: 'primary.main',
                        fontWeight: 500,
                        fontSize: '0.75rem'
                      }}
                    >
                      Animated
                    </Typography>
                  </>
                )}
                {card.engagementVelocity && card.engagementVelocity > 2 && (
                  <>
                    <Box sx={{ width: 2, height: 2, borderRadius: '50%', bgcolor: 'grey.400' }} />
                    <Typography 
                      variant="caption" 
                      sx={{ 
                        color: 'success.main',
                        fontWeight: 500,
                        fontSize: '0.75rem'
                      }}
                    >
                      Trending
                    </Typography>
                  </>
                )}
              </Stack>
            </Box>
          </Stack>
          <IconButton 
            size="small"
            sx={{
              color: 'grey.500',
              '&:hover': {
                bgcolor: 'grey.100',
                color: 'grey.700'
              }
            }}
          >
            <MoreVertIcon fontSize="small" />
          </IconButton>
        </Stack>
      </Box>

      {/* Enhanced Card Display Area */}
      <Box 
        sx={{ 
          position: 'relative',
          backgroundColor: 'grey.50',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          py: { xs: 3, md: 4 },
          cursor: 'pointer',
          transition: 'all 0.3s ease',
          '&:hover': {
            backgroundColor: 'grey.75',
            '& .card-wrapper': {
              transform: 'translateY(-2px)',
              boxShadow: '0 12px 40px rgba(0,0,0,0.15)'
            }
          }
        }}
        onClick={handleCardClick}
      >
        <Box
          className="card-wrapper"
          sx={{
            width: { xs: '85%', sm: '350px' },
            maxWidth: 400,
            aspectRatio: '747/1038',
            position: 'relative',
            mx: 'auto',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            borderRadius: 3,
            overflow: 'hidden',
            boxShadow: '0 8px 24px rgba(0,0,0,0.12)'
          }}
        >
          <CardDisplayWrapper 
            card={card} 
            showFrame={true} 
            disableParallax={false}
            width="responsive"
          />
        </Box>
      </Box>

      {/* Enhanced Action Bar with Share */}
      <Box sx={{ px: 3, py: 2 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
          <Stack direction="row" alignItems="center" spacing={1}>
            <IconButton 
              onClick={handleLike}
              disabled={!user?.id || isLikeLoading}
              sx={{ 
                p: 1.5,
                color: isLiked ? '#ed4956' : 'grey.600',
                opacity: isLikeLoading ? 0.6 : 1,
                '&:hover': {
                  bgcolor: isLiked ? 'rgba(237, 73, 86, 0.1)' : 'grey.100',
                  transform: !isLikeLoading ? 'scale(1.05)' : 'none'
                },
                transition: 'all 0.2s ease'
              }}
            >
              {isLiked ? (
                <FavoriteIcon sx={{ fontSize: 24 }} />
              ) : (
                <FavoriteBorderIcon sx={{ fontSize: 24 }} />
              )}
            </IconButton>
            
            <IconButton 
              sx={{ 
                p: 1.5,
                color: 'grey.600',
                '&:hover': {
                  bgcolor: 'grey.100',
                  transform: 'scale(1.05)'
                },
                transition: 'all 0.2s ease'
              }}
            >
              <CommentIcon sx={{ fontSize: 24 }} />
            </IconButton>
            
            <IconButton 
              onClick={handleShare}
              sx={{ 
                p: 1.5,
                color: 'grey.600',
                '&:hover': {
                  bgcolor: 'grey.100',
                  transform: 'scale(1.05)'
                },
                transition: 'all 0.2s ease'
              }}
            >
              <SendIcon sx={{ fontSize: 22, transform: 'rotate(-45deg)' }} />
            </IconButton>
          </Stack>
          
          <IconButton 
            sx={{ 
              p: 1.5,
              color: 'grey.600',
              '&:hover': {
                bgcolor: 'grey.100',
                transform: 'scale(1.05)'
              },
              transition: 'all 0.2s ease'
            }}
          >
            <BookmarkBorderIcon sx={{ fontSize: 24 }} />
          </IconButton>
        </Stack>

        {/* Enhanced Likes Section */}
        {likesCount > 0 && (
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
            <Stack direction="row" spacing={-0.5}>
              {/* Avatar indicators for likers */}
              {[1,2,3].slice(0, Math.min(3, likesCount)).map((i) => (
                <Avatar
                  key={i}
                  sx={{
                    width: 20,
                    height: 20,
                    border: '2px solid white',
                    fontSize: '0.7rem',
                    bgcolor: 'primary.main'
                  }}
                >
                  {String.fromCharCode(65 + i)}
                </Avatar>
              ))}
            </Stack>
            <Typography variant="body2" sx={{ fontWeight: 500, color: 'text.primary' }}>
              {likesCount === 1 ? (
                <span><strong>1</strong> like</span>
              ) : (
                <span><strong>{likesCount}</strong> likes</span>
              )}
              {isFollowing && (
                <Typography component="span" color="text.secondary" sx={{ ml: 1, fontSize: '0.85rem' }}>
                  • Following
                </Typography>
              )}
            </Typography>
          </Stack>
        )}

        {/* Enhanced Post Content */}
        <Box>
          <Typography variant="body2" sx={{ mb: 1.5, lineHeight: 1.5 }}>
            <Typography component="span" sx={{ fontWeight: 600, mr: 1 }}>
              {card.username || 'Anonymous'}
            </Typography>
            Just animated this amazing <strong>{card.name}</strong> {card.type} card! The details are incredible ✨
          </Typography>

          {/* Compact Card Stats */}
          <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mb: 2 }}>
            <Box sx={{ 
              bgcolor: 'primary.main', 
              color: 'white', 
              px: 1.5, 
              py: 0.5, 
              borderRadius: 2,
              fontSize: '0.75rem',
              fontWeight: 600
            }}>
              {card.type}
            </Box>
            {card.rarity && (
              <Box sx={{ 
                bgcolor: 'warning.main', 
                color: 'white', 
                px: 1.5, 
                py: 0.5, 
                borderRadius: 2,
                fontSize: '0.75rem',
                fontWeight: 600
              }}>
                {card.rarity}
              </Box>
            )}
            {card.hitpoints && (
              <Box sx={{ 
                bgcolor: 'error.main', 
                color: 'white', 
                px: 1.5, 
                py: 0.5, 
                borderRadius: 2,
                fontSize: '0.75rem',
                fontWeight: 600
              }}>
                {card.hitpoints} HP
              </Box>
            )}
          </Stack>

          {/* Moves Preview */}
          {card.moves && Object.values(card.moves).filter(Boolean).length > 0 && (
            <Box sx={{ mb: 2 }}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1, fontSize: '0.85rem' }}>
                Signature moves:
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap">
                {Object.values(card.moves).filter(Boolean).slice(0, 2).map((move: any, index) => (
                  <Box
                    key={index}
                    sx={{
                      bgcolor: 'grey.100',
                      px: 2,
                      py: 1,
                      borderRadius: 2,
                      border: '1px solid',
                      borderColor: 'grey.200'
                    }}
                  >
                    <Typography variant="caption" sx={{ fontWeight: 600, fontSize: '0.8rem' }}>
                      {move.name}
                    </Typography>
                    {move.damageAmount && (
                      <Typography variant="caption" color="text.secondary" sx={{ ml: 1, fontSize: '0.75rem' }}>
                        {move.damageAmount} dmg
                      </Typography>
                    )}
                  </Box>
                ))}
              </Stack>
            </Box>
          )}
          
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

// Enhanced Loading skeleton 
const PostSkeleton = () => (
  <Card 
    elevation={0} 
    sx={{ 
      mb: { xs: 3, md: 4 }, 
      border: '1px solid', 
      borderColor: 'grey.200', 
      borderRadius: 4,
      overflow: 'hidden'
    }}
  >
    {/* Header skeleton */}
    <Box sx={{ px: 3, py: 2.5, borderBottom: '1px solid', borderColor: 'grey.100' }}>
      <Stack direction="row" alignItems="center" spacing={2.5}>
        <Skeleton variant="circular" width={44} height={44} />
        <Box sx={{ flex: 1 }}>
          <Skeleton variant="text" width="40%" height={20} sx={{ mb: 0.5 }} />
          <Skeleton variant="text" width="60%" height={16} />
        </Box>
      </Stack>
    </Box>
    
    {/* Card skeleton */}
    <Box sx={{ backgroundColor: 'grey.50', py: 4 }}>
      <Skeleton 
        variant="rectangular" 
        width="85%" 
        height={400} 
        sx={{ 
          mx: 'auto', 
          borderRadius: 3,
          aspectRatio: '747/1038'
        }} 
      />
    </Box>
    
    {/* Actions and content skeleton */}
    <Box sx={{ px: 3, py: 2 }}>
      <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
        <Skeleton variant="circular" width={36} height={36} />
        <Skeleton variant="circular" width={36} height={36} />
        <Skeleton variant="circular" width={36} height={36} />
      </Stack>
      <Skeleton variant="text" width="80%" height={18} sx={{ mb: 1 }} />
      <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
        <Skeleton variant="rounded" width={60} height={24} />
        <Skeleton variant="rounded" width={80} height={24} />
        <Skeleton variant="rounded" width={70} height={24} />
      </Stack>
      <Stack direction="row" spacing={1}>
        <Skeleton variant="rounded" width={100} height={32} />
        <Skeleton variant="rounded" width={120} height={32} />
      </Stack>
    </Box>
  </Card>
);

interface SimpleFeedProps {
  limit?: number;
}

type SortOption = 'ranked' | 'latest' | 'trending' | 'following';

const SimpleFeed: FC<SimpleFeedProps> = ({ limit = 10 }) => {
  const [cards, setCards] = useState<AnimatedCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('ranked');
  const [engagementStats, setEngagementStats] = useState<any>(null);
  const { data: session } = useSession();

  const fetchAnimatedCards = useCallback(async (cursor: string | null = null, append = false, sortOption: SortOption = sortBy) => {
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    setError(null);
    
    try {
      const url = cursor 
        ? `/api/cards/feed/animated?limit=${limit}&cursor=${cursor}&sort=${sortOption}`
        : `/api/cards/feed/animated?limit=${limit}&sort=${sortOption}`;
        
      const response = await fetch(url);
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
              isPublic: card.isPublic,
              // Social fields
              likesCount: card.likesCount || 0,
              isLiked: card.isLiked || false,
              isFollowedUser: card.isFollowedUser || false,
              rankingScore: card.rankingScore || 0,
              engagementVelocity: card.engagementVelocity || 0,
              contentFreshness: card.contentFreshness || 0,
              creatorAuthority: card.creatorAuthority || 0
            };
          })
        : [];
      
      if (append) {
        setCards(prev => [...prev, ...normalizedCards]);
      } else {
        setCards(normalizedCards);
      }
      
      setNextCursor(data.nextCursor);
      setHasMore(data.hasMore || false);
      
    } catch (err) {
      console.error('Error fetching cards:', err);
      setError(err instanceof Error ? err.message : 'Failed to load animated cards');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [limit, sortBy]);

  const loadMore = useCallback(() => {
    if (!loadingMore && hasMore && nextCursor) {
      fetchAnimatedCards(nextCursor, true);
    }
  }, [loadingMore, hasMore, nextCursor, fetchAnimatedCards]);

  const handleCardUpdate = useCallback((cardId: number, updates: Partial<AnimatedCard>) => {
    setCards(prev => prev.map(card => 
      card.id === cardId ? { ...card, ...updates } : card
    ));
  }, []);

  const handleSortChange = useCallback((newSort: SortOption) => {
    setSortBy(newSort);
    setNextCursor(null);
    setHasMore(true);
    fetchAnimatedCards(null, false, newSort);
  }, [fetchAnimatedCards]);

  // Load engagement insights
  useEffect(() => {
    const insights = getEngagementInsights(session?.user?.id);
    setEngagementStats(insights);
  }, [session?.user?.id]);

  useEffect(() => {
    fetchAnimatedCards();
  }, [fetchAnimatedCards]);

  // Infinite scroll effect
  useEffect(() => {
    const handleScroll = () => {
      if (
        window.innerHeight + document.documentElement.scrollTop
        >= document.documentElement.offsetHeight - 1000
      ) {
        loadMore();
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [loadMore]);

  if (error) {
    return (
      <Alert severity="error" sx={{ mb: 4 }}>
        {error}
      </Alert>
    );
  }

  return (
    <Box>
      {/* Modern Feed Header */}
      <Box sx={{ mb: { xs: 3, md: 4 } }}>
        <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 3 }}>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: 3,
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 32px rgba(102, 126, 234, 0.3)'
            }}
          >
            <Typography sx={{ fontSize: '1.5rem' }}>✨</Typography>
          </Box>
          <Box>
            <Typography 
              variant="h4" 
              component="h1"
              sx={{ 
                fontWeight: 800,
                fontSize: { xs: '1.75rem', md: '2.125rem' },
                letterSpacing: '-0.02em',
                mb: 0.5
              }}
            >
              Social Feed
            </Typography>
            <Typography 
              variant="body1" 
              color="text.secondary"
              sx={{ 
                fontSize: '1rem',
                fontWeight: 400,
                opacity: 0.8
              }}
            >
              Latest animated cards from the community
            </Typography>
          </Box>
        </Stack>

        {/* Enhanced Sorting Controls */}
        <Box sx={{ mb: 3 }}>
          <ToggleButtonGroup
            value={sortBy}
            exclusive
            onChange={(_, newSort) => newSort && handleSortChange(newSort)}
            aria-label="feed sorting"
            sx={{
              '& .MuiToggleButton-root': {
                textTransform: 'none',
                fontWeight: 600,
                px: 3,
                py: 1.5,
                borderRadius: 2,
                border: '1px solid',
                borderColor: 'grey.300',
                '&.Mui-selected': {
                  bgcolor: 'primary.main',
                  color: 'white',
                  borderColor: 'primary.main',
                  '&:hover': {
                    bgcolor: 'primary.dark',
                  }
                },
                '&:hover': {
                  bgcolor: 'grey.100',
                }
              }
            }}
          >
            <ToggleButton value="ranked" aria-label="ranked">
              <AutoAwesomeIcon sx={{ mr: 1, fontSize: 18 }} />
              For You
            </ToggleButton>
            <ToggleButton value="latest" aria-label="latest">
              <ScheduleIcon sx={{ mr: 1, fontSize: 18 }} />
              Latest
            </ToggleButton>
            <ToggleButton value="trending" aria-label="trending">
              <TrendingUpIcon sx={{ mr: 1, fontSize: 18 }} />
              Trending
            </ToggleButton>
            {session?.user && (
              <ToggleButton value="following" aria-label="following">
                <PeopleIcon sx={{ mr: 1, fontSize: 18 }} />
                Following
              </ToggleButton>
            )}
          </ToggleButtonGroup>
        </Box>
        
        {/* Enhanced Stats Bar with Analytics */}
        <Box
          sx={{
            p: 2.5,
            borderRadius: 2,
            bgcolor: 'grey.50',
            border: '1px solid',
            borderColor: 'grey.200',
            mb: 4
          }}
        >
          <Stack 
            direction={{ xs: 'column', sm: 'row' }} 
            spacing={3}
            alignItems={{ xs: 'stretch', sm: 'center' }}
            justifyContent="space-between"
          >
            <Stack direction="row" alignItems="center" spacing={2}>
              <Typography 
                variant="body2" 
                color="text.secondary"
                sx={{ fontWeight: 500 }}
              >
                {cards.length > 0 ? `${cards.length} animated cards` : 'Loading feed...'}
              </Typography>
              
              {sortBy === 'ranked' && (
                <Chip 
                  label="AI Ranked" 
                  size="small" 
                  color="primary" 
                  variant="outlined"
                  icon={<AutoAwesomeIcon />}
                />
              )}
              
              {engagementStats?.stats && (
                <Tooltip title="Engagement Analytics">
                  <Chip 
                    label={<AnalyticsIcon sx={{ fontSize: 16 }} />}
                    size="small" 
                    color="secondary" 
                    variant="outlined"
                  />
                </Tooltip>
              )}
            </Stack>
            
            <Stack direction="row" spacing={2}>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '1rem', mb: -0.5 }}>
                  {cards.filter(card => card.animationUrl).length}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Animated
                </Typography>
              </Box>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '1rem', mb: -0.5 }}>
                  {new Set(cards.map(card => card.username)).size}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Creators
                </Typography>
              </Box>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '1rem', mb: -0.5 }}>
                  {cards.reduce((sum, card) => sum + card.likesCount, 0)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Total Likes
                </Typography>
              </Box>
              {engagementStats?.stats && (
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '1rem', mb: -0.5 }}>
                    {engagementStats.stats.hitRate}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Cache Hit Rate
                  </Typography>
                </Box>
              )}
            </Stack>
          </Stack>
        </Box>
      </Box>

      {/* Loading State */}
      {loading && (
        <Box>
          {Array.from(new Array(3)).map((_, index) => (
            <PostSkeleton key={index} />
          ))}
        </Box>
      )}

      {/* Enhanced Empty State */}
      {!loading && cards.length === 0 && (
        <Box
          sx={{
            textAlign: 'center',
            py: 8,
            px: 3,
            borderRadius: 4,
            border: '2px dashed',
            borderColor: 'grey.300',
            bgcolor: 'grey.50'
          }}
        >
          <Box
            sx={{
              width: 80,
              height: 80,
              borderRadius: '50%',
              bgcolor: 'primary.main',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mx: 'auto',
              mb: 3,
              opacity: 0.1
            }}
          >
            <Typography sx={{ fontSize: '2rem' }}>✨</Typography>
          </Box>
          <Typography 
            variant="h5" 
            gutterBottom 
            sx={{ 
              fontWeight: 700,
              mb: 1,
              color: 'text.primary'
            }}
          >
            {sortBy === 'following' ? 'No content from followed creators' : 'No animated cards yet'}
          </Typography>
          <Typography 
            variant="body1" 
            color="text.secondary"
            sx={{ 
              fontSize: '1.1rem',
              maxWidth: 400,
              mx: 'auto',
              lineHeight: 1.6
            }}
          >
            {sortBy === 'following' 
              ? 'Follow some creators to see their latest animated cards here!'
              : 'Be the first to animate a card and see it featured in the community feed!'
            }
          </Typography>
        </Box>
      )}

      {/* Feed Content */}
      {cards.length > 0 && (
        <Box>
          {cards.map((card, index) => (
            <SimplePostComponent 
              key={card.id} 
              card={card} 
              onUpdate={handleCardUpdate}
              position={index + 1}
            />
          ))}
          
          {/* Load More Indicator */}
          {loadingMore && hasMore && (
            <Box sx={{ py: 4, textAlign: 'center' }}>
              {Array.from(new Array(2)).map((_, index) => (
                <PostSkeleton key={`loading-${index}`} />
              ))}
            </Box>
          )}
          
          {!hasMore && cards.length > 0 && (
            <Box sx={{ py: 4, textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                🎉 You've seen all the animated cards! Check back later for more.
              </Typography>
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
};

export default SimpleFeed;