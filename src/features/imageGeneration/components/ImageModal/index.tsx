import React from 'react';
import { Box, IconButton, Paper, Typography } from '@mui/material';
import { Close, Download } from '@mui/icons-material';
import type { GeneratedImage } from '../../types';

interface ImageModalProps {
  image: GeneratedImage | null;
  onClose: () => void;
  onDownload: (imageUrl: string, prompt: string) => void;
}

export const ImageModal: React.FC<ImageModalProps> = ({
  image,
  onClose,
  onDownload,
}) => {
  if (!image) return null;

  return (
    <Box
      sx={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.95)',
        backdropFilter: 'blur(20px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1300,
        p: 2,
        animation: 'modalFadeIn 0.3s ease-out',
        '@keyframes modalFadeIn': {
          from: { opacity: 0 },
          to: { opacity: 1 },
        },
      }}
      onClick={onClose}
    >
      <Box
        sx={{
          position: 'relative',
          maxWidth: '90%',
          maxHeight: '90%',
          animation: 'modalSlideIn 0.4s ease-out',
          '@keyframes modalSlideIn': {
            from: {
              opacity: 0,
              transform: 'scale(0.8) translateY(50px)',
            },
            to: {
              opacity: 1,
              transform: 'scale(1) translateY(0)',
            },
          },
        }}
      >
        <Paper
          elevation={0}
          sx={{
            borderRadius: '20px',
            overflow: 'hidden',
            background: 'rgba(255, 255, 255, 0.1)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
          }}
        >
          <img
            src={image.url}
            alt={image.prompt}
            style={{
              width: '100%',
              height: 'auto',
              maxWidth: '80vw',
              maxHeight: '70vh',
              objectFit: 'contain',
              display: 'block',
            }}
          />
          <Box sx={{ p: 3, color: 'white' }}>
            <Typography variant="body1" sx={{ mb: 1, fontWeight: 500 }}>
              {image.prompt}
            </Typography>
            <Typography variant="caption" sx={{ opacity: 0.8 }}>
              Generated on {image.timestamp.toLocaleString()}
            </Typography>
          </Box>
        </Paper>

        {/* Close Button */}
        <IconButton
          sx={{
            position: 'absolute',
            top: -20,
            right: -20,
            color: 'white',
            background: 'rgba(0, 0, 0, 0.6)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            width: 48,
            height: 48,
            transition: 'all 0.3s ease',
            '&:hover': {
              background: 'rgba(255, 255, 255, 0.1)',
              transform: 'scale(1.1)',
            },
          }}
          onClick={e => {
            e.stopPropagation();
            onClose();
          }}
        >
          <Close />
        </IconButton>

        {/* Download Button */}
        <IconButton
          sx={{
            position: 'absolute',
            bottom: -20,
            right: -20,
            color: 'white',
            background: 'linear-gradient(45deg, #1976d2, #42a5f5)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            width: 48,
            height: 48,
            transition: 'all 0.3s ease',
            '&:hover': {
              background: 'linear-gradient(45deg, #1565c0, #1976d2)',
              transform: 'scale(1.1)',
            },
          }}
          onClick={e => {
            e.stopPropagation();
            onDownload(image.url, image.prompt);
          }}
        >
          <Download />
        </IconButton>
      </Box>
    </Box>
  );
};
