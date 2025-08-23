'use client';

import { FC } from 'react';
import { 
  Box, 
  Typography
} from '@mui/material';

interface EmptyStateProps {
  sortBy: string;
}

const EmptyState: FC<EmptyStateProps> = ({ sortBy }) => {
  return (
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
  );
};

export default EmptyState;
