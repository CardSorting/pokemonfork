import React from 'react';
import { Box, Typography } from '@mui/material';
import { ImageOutlined } from '@mui/icons-material';

export const EmptyGallery: React.FC = () => {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        textAlign: 'center',
        gap: 3,
        animation: 'fadeIn 0.5s ease-out',
        '@keyframes fadeIn': {
          from: { opacity: 0, transform: 'translateY(20px)' },
          to: { opacity: 1, transform: 'translateY(0)' },
        },
      }}
    >
      <Box
        sx={{
          p: 4,
          borderRadius: '50%',
          background: 'linear-gradient(45deg, #e3f2fd, #fce4ec)',
          animation: 'float 3s ease-in-out infinite',
          '@keyframes float': {
            '0%, 100%': { transform: 'translateY(0px)' },
            '50%': { transform: 'translateY(-10px)' },
          },
        }}
      >
        <ImageOutlined sx={{ fontSize: 48, color: 'primary.main' }} />
      </Box>
      <Typography variant="h6" color="text.secondary" fontWeight={500}>
        Your Gallery Awaits
      </Typography>
      <Typography variant="body2" color="text.disabled" maxWidth="200px">
        Start creating with AI to see your masterpieces appear here
      </Typography>
    </Box>
  );
};
