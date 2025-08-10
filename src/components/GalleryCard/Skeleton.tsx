import { FC } from 'react';
import { 
  Box, 
  Card, 
  Skeleton
} from '@mui/material';

const GalleryCardSkeleton: FC = () => {
  return (
    <Card 
      sx={{ 
        height: '100%', 
        display: 'flex', 
        flexDirection: 'column',
      }}
    >
      <Skeleton variant="rectangular" sx={{ minHeight: 300, height: '100%' }} />
      <Box sx={{ p: 2 }}>
        <Skeleton variant="text" width="80%" />
        <Skeleton variant="text" width="40%" />
      </Box>
    </Card>
  );
};

export default GalleryCardSkeleton;
