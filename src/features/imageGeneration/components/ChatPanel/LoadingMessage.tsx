import React, { useEffect, useState } from 'react';
import {
  Avatar,
  Box,
  Chip,
  Fade,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { AutoAwesome, Brush, Palette, SmartToy } from '@mui/icons-material';

const LOADING_MESSAGES = [
  'Conjuring your vision...',
  'Painting with pixels...',
  'Weaving digital dreams...',
  'Crafting your masterpiece...',
  'Summoning creative energy...',
  'Breathing life into imagination...',
];

const LOADING_ICONS = [AutoAwesome, Brush, Palette];

interface LoadingMessageProps {
  prompt?: string;
}

export const LoadingMessage: React.FC<LoadingMessageProps> = ({ prompt }) => {
  const [currentMessageIndex, setCurrentMessageIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [currentIconIndex, setCurrentIconIndex] = useState(0);

  useEffect(() => {
    // Rotate loading messages
    const messageInterval = setInterval(() => {
      setCurrentMessageIndex(prev => (prev + 1) % LOADING_MESSAGES.length);
    }, 2000);

    // Rotate icons
    const iconInterval = setInterval(() => {
      setCurrentIconIndex(prev => (prev + 1) % LOADING_ICONS.length);
    }, 1500);

    // Animate progress bar
    const progressInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 95) return 20; // Reset to give continuous feel
        return prev + Math.random() * 15;
      });
    }, 800);

    return () => {
      clearInterval(messageInterval);
      clearInterval(iconInterval);
      clearInterval(progressInterval);
    };
  }, []);

  const CurrentIcon = LOADING_ICONS[currentIconIndex];

  return (
    <Box
      sx={{
        display: 'flex',
        gap: 1.5,
        alignItems: 'flex-end',
        mb: 2,
        animation: 'slideIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
        '@keyframes slideIn': {
          from: {
            opacity: 0,
            transform: 'translateX(-30px) scale(0.8)',
          },
          to: {
            opacity: 1,
            transform: 'translateX(0) scale(1)',
          },
        },
      }}
    >
      {/* Avatar with enhanced animations */}
      <Box
        sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
      >
        <Avatar
          sx={{
            width: 38,
            height: 38,
            background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
            boxShadow: '0 0 25px rgba(240, 147, 251, 0.5)',
            animation: 'breathe 3s ease-in-out infinite',
            border: '2px solid rgba(255, 255, 255, 0.3)',
            position: 'relative',
            overflow: 'visible',
            '@keyframes breathe': {
              '0%, 100%': {
                transform: 'scale(1)',
                boxShadow: '0 0 25px rgba(240, 147, 251, 0.5)',
              },
              '50%': {
                transform: 'scale(1.05)',
                boxShadow: '0 0 35px rgba(240, 147, 251, 0.8)',
              },
            },
            '&::before': {
              content: '""',
              position: 'absolute',
              top: -2,
              left: -2,
              right: -2,
              bottom: -2,
              background:
                'conic-gradient(from 0deg, #f093fb, #f5576c, #667eea, #f093fb)',
              borderRadius: '50%',
              animation: 'rotate 3s linear infinite',
              zIndex: -1,
              '@keyframes rotate': {
                from: { transform: 'rotate(0deg)' },
                to: { transform: 'rotate(360deg)' },
              },
            },
          }}
        >
          <SmartToy sx={{ fontSize: 20, zIndex: 1 }} />
        </Avatar>

        {/* Pulsing indicator */}
        <Box
          sx={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: 'linear-gradient(45deg, #4caf50, #66bb6a)',
            mt: 0.5,
            animation: 'pulse 1.5s ease-in-out infinite',
            '@keyframes pulse': {
              '0%, 100%': { opacity: 0.6, transform: 'scale(1)' },
              '50%': { opacity: 1, transform: 'scale(1.3)' },
            },
          }}
        />
      </Box>

      {/* Enhanced message container */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          maxWidth: '75%',
          minWidth: 200,
        }}
      >
        <Paper
          elevation={0}
          sx={{
            p: 3,
            position: 'relative',
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(0,0,0,0.05)',
            borderRadius: '20px 20px 20px 6px',
            boxShadow: '0 8px 30px rgba(0,0,0,0.1)',
            overflow: 'hidden',
            '&::before': {
              content: '""',
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: 2,
              background: 'linear-gradient(90deg, #f093fb, #f5576c, #667eea)',
              animation: 'shimmer 2s ease-in-out infinite',
              '@keyframes shimmer': {
                '0%': { transform: 'translateX(-100%)' },
                '100%': { transform: 'translateX(100%)' },
              },
            },
          }}
        >
          {/* Main loading content */}
          <Stack spacing={2}>
            {/* Dynamic loading message with icon */}
            <Stack direction="row" spacing={1} alignItems="center">
              <CurrentIcon
                sx={{
                  fontSize: 18,
                  color: 'primary.main',
                  animation: 'bounce 1s ease-in-out infinite',
                  '@keyframes bounce': {
                    '0%, 100%': { transform: 'translateY(0)' },
                    '50%': { transform: 'translateY(-3px)' },
                  },
                }}
              />
              <Typography
                variant="body2"
                sx={{
                  fontSize: '0.95rem',
                  fontWeight: 500,
                  background: 'linear-gradient(45deg, #667eea, #764ba2)',
                  backgroundClip: 'text',
                  textFillColor: 'transparent',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                <Fade key={currentMessageIndex}>
                  <span>{LOADING_MESSAGES[currentMessageIndex]}</span>
                </Fade>
              </Typography>
            </Stack>

            {/* Progress indicator */}
            <Box>
              <LinearProgress
                variant="determinate"
                value={progress}
                sx={{
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: 'rgba(0,0,0,0.1)',
                  '& .MuiLinearProgress-bar': {
                    borderRadius: 3,
                    background: 'linear-gradient(90deg, #667eea, #764ba2)',
                    transition: 'transform 0.8s ease',
                  },
                }}
              />
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ fontSize: '0.7rem', mt: 0.5, display: 'block' }}
              >
                Processing your request...
              </Typography>
            </Box>

            {/* Prompt preview if available */}
            {prompt && (
              <Fade in={true}>
                <Box>
                  <Typography
                    variant="caption"
                    color="text.disabled"
                    sx={{ fontSize: '0.7rem', mb: 0.5, display: 'block' }}
                  >
                    Your prompt:
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{
                      fontSize: '0.8rem',
                      fontStyle: 'italic',
                      color: 'text.secondary',
                      background: 'rgba(0,0,0,0.02)',
                      p: 1,
                      borderRadius: 1,
                      border: '1px solid rgba(0,0,0,0.05)',
                    }}
                  >
                    &quot;
                    {prompt.length > 80
                      ? prompt.substring(0, 80) + '...'
                      : prompt}
                    &quot;
                  </Typography>
                </Box>
              </Fade>
            )}
          </Stack>

          {/* Animated dots background */}
          <Box
            sx={{
              position: 'absolute',
              top: 0,
              right: 10,
              bottom: 0,
              display: 'flex',
              alignItems: 'center',
              opacity: 0.3,
            }}
          >
            {[...Array(3)].map((_, i) => (
              <Box
                key={i}
                sx={{
                  width: 4,
                  height: 4,
                  borderRadius: '50%',
                  backgroundColor: 'primary.main',
                  mx: 0.25,
                  animation: `dot-pulse 1.5s ease-in-out infinite ${i * 0.2}s`,
                  '@keyframes dot-pulse': {
                    '0%, 100%': { opacity: 0.3, transform: 'scale(1)' },
                    '50%': { opacity: 1, transform: 'scale(1.2)' },
                  },
                }}
              />
            ))}
          </Box>
        </Paper>

        {/* Status indicators */}
        <Stack direction="row" spacing={1} mt={1} alignItems="center">
          <Chip
            label="AI Processing"
            size="small"
            sx={{
              height: 20,
              fontSize: '0.6rem',
              background: 'linear-gradient(45deg, #f093fb, #f5576c)',
              color: 'white',
              animation: 'pulse 2s ease-in-out infinite',
            }}
          />
          <Typography
            variant="caption"
            sx={{
              fontSize: '0.7rem',
              color: 'text.secondary',
              opacity: 0.8,
            }}
          >
            {new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Typography>
        </Stack>
      </Box>
    </Box>
  );
};
