import React from 'react';
import { Avatar, Box, Grid, Paper, Stack, Typography } from '@mui/material';
import { PhotoCamera } from '@mui/icons-material';
import { ImageCard } from './ImageCard';
import { EmptyGallery } from './EmptyGallery';
import type { GeneratedImage } from '../../types';

interface ImageGalleryProps {
  images: GeneratedImage[];
  onImageClick: (image: GeneratedImage) => void;
  onDownload: (imageUrl: string, prompt: string) => void;
  onEdit?: (imageUrl: string, editPrompt: string) => void;
}

export const ImageGallery: React.FC<ImageGalleryProps> = ({
  images,
  onImageClick,
  onDownload,
  onEdit,
}) => {
  return (
    <Paper
      elevation={0}
      sx={{
        width: { xs: '100%', md: '50%' },
        display: { xs: 'none', md: 'flex' },
        flexDirection: 'column',
        overflow: 'hidden',
        background: 'rgba(255, 255, 255, 0.9)',
        backdropFilter: 'blur(20px)',
        borderRadius: 0,
      }}
    >
      <Box
        sx={{
          p: 3,
          borderBottom: '1px solid rgba(255,255,255,0.2)',
          background: 'rgba(255, 255, 255, 0.8)',
        }}
      >
        <Stack direction="row" alignItems="center" spacing={2}>
          <Avatar
            sx={{
              bgcolor: 'secondary.main',
              background: 'linear-gradient(45deg, #f50057, #ff4081)',
              width: 32,
              height: 32,
            }}
          >
            <PhotoCamera />
          </Avatar>
          <Box>
            <Typography variant="h6" fontWeight={600}>
              Gallery
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {images.length} images created
            </Typography>
          </Box>
        </Stack>
      </Box>

      <Box
        sx={{
          flex: 1,
          overflow: 'auto',
          p: 3,
          background:
            'linear-gradient(180deg, rgba(240,240,255,0.3) 0%, rgba(255,240,245,0.3) 100%)',
        }}
      >
        {images.length === 0 ? (
          <EmptyGallery />
        ) : (
          <Grid container spacing={3}>
            {images.map((image, index) => (
              <Grid item xs={12} sm={6} key={image.id}>
                <ImageCard
                  image={image}
                  index={index}
                  onImageClick={onImageClick}
                  onDownload={onDownload}
                  onEdit={onEdit}
                />
              </Grid>
            ))}
          </Grid>
        )}
      </Box>
    </Paper>
  );
};
