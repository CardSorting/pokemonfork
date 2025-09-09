import React from 'react';
import {
  Box,
  Card,
  CardContent,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import { Download, Fullscreen } from '@mui/icons-material';
import type { GeneratedImage } from '../../types';

interface ImageCardProps {
  image: GeneratedImage;
  index: number;
  onImageClick: (image: GeneratedImage) => void;
  onDownload: (imageUrl: string, prompt: string) => void;
}

export const ImageCard: React.FC<ImageCardProps> = ({
  image,
  index,
  onImageClick,
  onDownload,
}) => {
  return (
    <Card
      elevation={0}
      sx={{
        cursor: 'pointer',
        transition: 'all 0.3s ease',
        transform: 'scale(1)',
        background: 'rgba(255, 255, 255, 0.9)',
        backdropFilter: 'blur(10px)',
        border: '1px solid rgba(255,255,255,0.3)',
        borderRadius: '16px',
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
          transform: 'translateY(-8px) scale(1.02)',
          boxShadow: '0 20px 40px rgba(0,0,0,0.15)',
          '& .image-overlay': {
            opacity: 1,
          },
        },
      }}
      onClick={() => onImageClick(image)}
    >
      <Box sx={{ position: 'relative', overflow: 'hidden' }}>
        <Box
          component="img"
          src={image.url}
          alt={image.prompt}
          sx={{
            width: '100%',
            height: 180,
            objectFit: 'cover',
            transition: 'transform 0.3s ease',
          }}
        />
        <Box
          className="image-overlay"
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background:
              'linear-gradient(45deg, rgba(25, 118, 210, 0.8), rgba(156, 39, 176, 0.8))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: 0,
            transition: 'opacity 0.3s ease',
          }}
        >
          <Fullscreen sx={{ color: 'white', fontSize: 32 }} />
        </Box>
      </Box>
      <CardContent sx={{ p: 2 }}>
        <Typography
          variant="body2"
          color="text.primary"
          fontWeight={500}
          sx={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            lineHeight: 1.4,
            mb: 1,
          }}
        >
          {image.prompt}
        </Typography>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
        >
          <Typography
            variant="caption"
            color="text.disabled"
            sx={{ fontSize: '0.7rem' }}
          >
            {image.timestamp.toLocaleTimeString()}
          </Typography>
          <IconButton
            size="small"
            onClick={e => {
              e.stopPropagation();
              onDownload(image.url, image.prompt);
            }}
            sx={{
              background: 'linear-gradient(45deg, #1976d2, #42a5f5)',
              color: 'white',
              width: 28,
              height: 28,
              '&:hover': {
                background: 'linear-gradient(45deg, #1565c0, #1976d2)',
                transform: 'scale(1.1)',
              },
            }}
          >
            <Download sx={{ fontSize: 16 }} />
          </IconButton>
        </Stack>
      </CardContent>
    </Card>
  );
};
