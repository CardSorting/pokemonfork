'use client';

import { FC } from 'react';
import { 
  Box, 
  Typography, 
  Stack,
  IconButton,
  Avatar
} from '@mui/material';
import { 
  FavoriteBorder as FavoriteBorderIcon, 
  Favorite as FavoriteIcon, 
  ChatBubbleOutline as CommentIcon,
  Bookmark as BookmarkIcon,
  BookmarkBorder as BookmarkBorderIcon,
  Send as SendIcon
} from '@mui/icons-material';

interface PostActionsProps {
  likesCount: number;
  isLiked: boolean;
  isLikeLoading: boolean;
  onLike: () => void;
  onShare: () => void;
  onComment?: () => void;
  onBookmark?: () => void;
  isBookmarked?: boolean;
  isFollowing?: boolean;
}

const PostActions: FC<PostActionsProps> = ({
  likesCount,
  isLiked,
  isLikeLoading,
  onLike,
  onShare,
  onComment,
  onBookmark,
  isBookmarked = false,
  isFollowing = false
}) => {
  return (
    <Box sx={{ px: 3, py: 2 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <IconButton 
            onClick={onLike}
            disabled={isLikeLoading}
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
          
          {onComment && (
            <IconButton 
              onClick={onComment}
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
          )}
          
          <IconButton 
            onClick={onShare}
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
        
        {onBookmark && (
          <IconButton 
            onClick={onBookmark}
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
            {isBookmarked ? (
              <BookmarkIcon sx={{ fontSize: 24 }} />
            ) : (
              <BookmarkBorderIcon sx={{ fontSize: 24 }} />
            )}
          </IconButton>
        )}
      </Stack>

      {/* Likes Section */}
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
    </Box>
  );
};

export default PostActions;
