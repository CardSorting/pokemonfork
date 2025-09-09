import React from 'react';
import {
  Avatar,
  Box,
  Card,
  CardContent,
  Grid,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { PhotoCamera } from '@mui/icons-material';
import type { GeneratedImage } from '../../types';

interface MobileGalleryProps {
  images: GeneratedImage[];
  onImageClick: (image: GeneratedImage) => void;
}

export const MobileGallery: React.FC<MobileGalleryProps> = ({
  images,
  onImageClick,
}) => {
  if (images.length === 0) return null;

  return (
    <Paper
      elevation={0}
      sx={{
        display: { xs: 'block', md: 'none' },
        borderTop: '1px solid rgba(255,255,255,0.2)',
        maxHeight: '40vh',
        overflow: 'auto',
        background: 'rgba(255, 255, 255, 0.95)',
        backdropFilter: 'blur(20px)',
        position: 'relative',
        zIndex: 1,
      }}
    >
      <Box sx={{ p: 3 }}>
        <Stack direction="row" alignItems="center" spacing={2} mb={2}>
          <Avatar
            sx={{
              bgcolor: 'secondary.main',
              background: 'linear-gradient(45deg, #f50057, #ff4081)',
              width: 24,
              height: 24,
            }}
          >
            <PhotoCamera sx={{ fontSize: 16 }} />
          </Avatar>
          <Typography variant="h6" fontWeight={600}>
            Gallery ({images.length})
          </Typography>
        </Stack>
        <Grid container spacing={2}>
          {images.map((image, index) => (
            <Grid item xs={6} key={image.id}>
              <Card
                elevation={0}
                sx={{
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  background: 'rgba(255, 255, 255, 0.9)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255,255,255,0.3)',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  animation: `slideUp 0.4s ease-out ${index * 0.1}s both`,
                  '@keyframes slideUp': {
                    from: {
                      opacity: 0,
                      transform: 'translateY(30px) scale(0.95)',
                    },
                    to: {
                      opacity: 1,
                      transform: 'translateY(0) scale(1)',
                    },
                  },
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: '0 10px 20px rgba(0,0,0,0.15)',
                  },
                }}
                onClick={() => onImageClick(image)}
              >
                <Box
                  component="img"
                  src={image.url}
                  alt={image.prompt}
                  sx={{
                    width: '100%',
                    height: 120,
                    objectFit: 'cover',
                  }}
                />
                <CardContent sx={{ p: 1.5 }}>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      lineHeight: 1.2,
                      fontSize: '0.7rem',
                    }}
                  >
                    {image.prompt}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Box>
    </Paper>
  );
};
