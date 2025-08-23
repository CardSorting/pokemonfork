'use client';

import { FC } from 'react';
import { 
  Box, 
  Typography, 
  Stack,
  Avatar,
  IconButton,
  Chip,
  Tooltip
} from '@mui/material';
import { 
  MoreVert as MoreVertIcon
} from '@mui/icons-material';

interface PostHeaderProps {
  username: string;
  userAvatar?: string;
  userId?: string;
  currentUserId?: string;
  isFollowing: boolean;
  isFollowLoading: boolean;
  onFollow: () => void;
  animatedAt?: string;
  createdAt: string;
  hasAnimation: boolean;
  engagementVelocity?: number;
  creatorAuthority?: number;
}

const PostHeader: FC<PostHeaderProps> = ({
  username,
  userAvatar,
  userId,
  currentUserId,
  isFollowing,
  isFollowLoading,
  onFollow,
  animatedAt,
  createdAt,
  hasAnimation,
  engagementVelocity,
  creatorAuthority
}) => {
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

  const canFollow = currentUserId && userId && currentUserId !== userId;

  return (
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
            src={userAvatar}
          >
            <Typography sx={{ fontWeight: 600, fontSize: '1.1rem' }}>
              {(username || 'U')[0].toUpperCase()}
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
                {username || 'Anonymous'}
              </Typography>
              {creatorAuthority && creatorAuthority > 10 && (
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
              {canFollow && (
                <Box 
                  component="button"
                  onClick={onFollow}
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
                {timeAgo(animatedAt || createdAt)}
              </Typography>
              {hasAnimation && (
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
              {engagementVelocity && engagementVelocity > 2 && (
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
  );
};

export default PostHeader;
