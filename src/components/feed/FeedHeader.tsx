'use client';

import { FC } from 'react';
import { 
  Box, 
  Typography, 
  Stack,
  ToggleButtonGroup,
  ToggleButton,
  Chip,
  Tooltip
} from '@mui/material';
import { 
  AutoAwesome as AutoAwesomeIcon,
  Schedule as ScheduleIcon,
  TrendingUp as TrendingUpIcon,
  People as PeopleIcon,
  Analytics as AnalyticsIcon
} from '@mui/icons-material';
import { useSession } from 'next-auth/react';

type SortOption = 'ranked' | 'latest' | 'trending' | 'following';

interface FeedHeaderProps {
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  cardsCount: number;
  animatedCount: number;
  creatorsCount: number;
  totalLikes: number;
  cacheHitRate?: string;
}

const FeedHeader: FC<FeedHeaderProps> = ({
  sortBy,
  onSortChange,
  cardsCount,
  animatedCount,
  creatorsCount,
  totalLikes,
  cacheHitRate
}) => {
  const { data: session } = useSession();

  return (
    <Box sx={{ mb: { xs: 3, md: 4 } }}>
      {/* Feed Title */}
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

      {/* Sorting Controls */}
      <Box sx={{ mb: 3 }}>
        <ToggleButtonGroup
          value={sortBy}
          exclusive
          onChange={(_, newSort) => newSort && onSortChange(newSort)}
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
      
      {/* Stats Bar */}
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
              {cardsCount > 0 ? `${cardsCount} animated cards` : 'Loading feed...'}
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
            
            {cacheHitRate && (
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
                {animatedCount}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Animated
              </Typography>
            </Box>
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '1rem', mb: -0.5 }}>
                {creatorsCount}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Creators
              </Typography>
            </Box>
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '1rem', mb: -0.5 }}>
                {totalLikes}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Total Likes
              </Typography>
            </Box>
            {cacheHitRate && (
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '1rem', mb: -0.5 }}>
                  {cacheHitRate}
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
  );
};

export default FeedHeader;
