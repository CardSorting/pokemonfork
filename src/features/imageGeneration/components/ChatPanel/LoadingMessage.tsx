import React from 'react';
import { Box, Typography, Paper, Avatar, CircularProgress } from '@mui/material';
import { SmartToy } from '@mui/icons-material';

export const LoadingMessage: React.FC = () => {
  return (
    <Box sx={{ 
      display: 'flex', 
      gap: 2,
      alignItems: 'flex-start',
      animation: 'slideIn 0.3s ease-out'
    }}>
      <Avatar sx={{ 
        width: 36, 
        height: 36,
        background: 'linear-gradient(45deg, #9c27b0, #ba68c8)',
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        animation: 'pulse 2s ease-in-out infinite',
        '@keyframes pulse': {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.05)' }
        }
      }}>
        <SmartToy />
      </Avatar>
      <Paper 
        elevation={0}
        sx={{ 
          p: 2.5, 
          background: 'rgba(255, 255, 255, 0.9)',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(255,255,255,0.2)',
          borderRadius: '18px 18px 18px 4px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
          display: 'flex',
          alignItems: 'center',
          gap: 1.5
        }}
      >
        <CircularProgress 
          size={20} 
          sx={{ 
            color: 'primary.main',
            animation: 'spin 1s linear infinite'
          }} 
        />
        <Typography variant="body2" sx={{ fontSize: '0.95rem' }}>
          Creating your masterpiece...
        </Typography>
      </Paper>
    </Box>
  );
};