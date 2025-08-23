'use client';

import { FC } from 'react';
import { 
  Box, 
  Card, 
  Stack,
  Skeleton
} from '@mui/material';

const FeedSkeleton: FC = () => (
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

export default FeedSkeleton;
