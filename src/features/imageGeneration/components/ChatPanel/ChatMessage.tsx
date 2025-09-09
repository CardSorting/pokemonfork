import React from 'react';
import { Box, Typography, Paper, Avatar } from '@mui/material';
import { Person, SmartToy } from '@mui/icons-material';
import type { ChatMessage as ChatMessageType } from '../../types';

interface ChatMessageProps {
  message: ChatMessageType;
  index: number;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ message, index }) => {
  return (
    <Box 
      sx={{ 
        display: 'flex', 
        gap: 2,
        alignItems: 'flex-start',
        flexDirection: message.type === 'user' ? 'row-reverse' : 'row',
        animation: `slideIn 0.3s ease-out ${index * 0.1}s both`,
        '@keyframes slideIn': {
          from: {
            opacity: 0,
            transform: message.type === 'user' ? 'translateX(20px)' : 'translateX(-20px)'
          },
          to: {
            opacity: 1,
            transform: 'translateX(0)'
          }
        }
      }}
    >
      <Avatar sx={{ 
        width: 36, 
        height: 36,
        background: message.type === 'user' 
          ? 'linear-gradient(45deg, #1976d2, #42a5f5)'
          : 'linear-gradient(45deg, #9c27b0, #ba68c8)',
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        transition: 'transform 0.2s',
        '&:hover': {
          transform: 'scale(1.1)'
        }
      }}>
        {message.type === 'user' ? <Person /> : <SmartToy />}
      </Avatar>
      <Paper 
        elevation={0}
        sx={{ 
          p: 2.5, 
          maxWidth: '75%',
          background: message.type === 'user' 
            ? 'linear-gradient(45deg, #1976d2, #42a5f5)'
            : 'rgba(255, 255, 255, 0.9)',
          color: message.type === 'user' ? 'white' : 'text.primary',
          borderRadius: message.type === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(255,255,255,0.2)',
          transition: 'transform 0.2s, box-shadow 0.2s',
          '&:hover': {
            transform: 'translateY(-2px)',
            boxShadow: '0 8px 25px rgba(0,0,0,0.15)'
          }
        }}
      >
        <Typography 
          variant="body2" 
          sx={{ 
            lineHeight: 1.5,
            fontSize: '0.95rem'
          }}
        >
          {message.content}
        </Typography>
        <Typography variant="caption" sx={{ 
          opacity: 0.8, 
          display: 'block',
          mt: 1,
          fontSize: '0.75rem'
        }}>
          {message.timestamp.toLocaleTimeString()}
        </Typography>
      </Paper>
    </Box>
  );
};