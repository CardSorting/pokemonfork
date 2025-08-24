'use client';

import { FC } from 'react';
import { Box, Typography, Stack, LinearProgress, keyframes } from '@mui/material';
import { 
  AutoAwesome as SparkleIcon,
  Psychology as BrainIcon,
  Queue as QueueIcon,
  CheckCircle as ReadyIcon
} from '@mui/icons-material';

const sparkleAnimation = keyframes`
  0%, 100% { 
    transform: scale(0.8) rotate(0deg);
    opacity: 0.6;
  }
  50% { 
    transform: scale(1.2) rotate(180deg);
    opacity: 1;
  }
`;

const pulseAnimation = keyframes`
  0%, 100% { 
    transform: scale(1);
    opacity: 0.7;
  }
  50% { 
    transform: scale(1.1);
    opacity: 1;
  }
`;

const floatAnimation = keyframes`
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-10px); }
`;

interface BoosterOpeningAnimationProps {
  loadingPhase: 'idle' | 'queued' | 'generating' | 'ready';
  message: string;
  queuePosition?: number;
  estimatedWaitTime?: number;
}

const BoosterOpeningAnimation: FC<BoosterOpeningAnimationProps> = ({
  loadingPhase,
  message,
  queuePosition,
  estimatedWaitTime
}) => {
  const getPhaseConfig = () => {
    switch (loadingPhase) {
      case 'queued':
        return {
          icon: <QueueIcon sx={{ fontSize: 60, color: 'primary.main' }} />,
          title: 'In Queue',
          color: 'primary.main',
          progress: 25,
          sparkles: 3
        };
      case 'generating':
        return {
          icon: <BrainIcon sx={{ fontSize: 60, color: 'secondary.main' }} />,
          title: 'Generating Card',
          color: 'secondary.main',
          progress: 75,
          sparkles: 6
        };
      case 'ready':
        return {
          icon: <ReadyIcon sx={{ fontSize: 60, color: 'success.main' }} />,
          title: 'Card Ready!',
          color: 'success.main',
          progress: 100,
          sparkles: 8
        };
      default:
        return {
          icon: <SparkleIcon sx={{ fontSize: 60, color: 'primary.main' }} />,
          title: 'Preparing',
          color: 'primary.main',
          progress: 10,
          sparkles: 2
        };
    }
  };

  const config = getPhaseConfig();

  return (
    <Box sx={{ textAlign: 'center', py: 6 }}>
      {/* Main animation container */}
      <Box sx={{ position: 'relative', mb: 4 }}>
        {/* Sparkle effects */}
        {[...Array(config.sparkles)].map((_, i) => (
          <Box
            key={i}
            sx={{
              position: 'absolute',
              left: `${20 + (i * 15)}%`,
              top: `${10 + (i * 10)}%`,
              fontSize: '2rem',
              animation: `${sparkleAnimation} ${2 + (i * 0.3)}s ease-in-out infinite`,
              animationDelay: `${i * 0.2}s`,
              zIndex: 1,
            }}
          >
            ✨
          </Box>
        ))}

        {/* Central icon */}
        <Box
          sx={{
            position: 'relative',
            display: 'inline-block',
            animation: `${pulseAnimation} 2s ease-in-out infinite`,
            zIndex: 2,
          }}
        >
          {config.icon}
        </Box>

        {/* Floating particles */}
        {[...Array(4)].map((_, i) => (
          <Box
            key={`particle-${i}`}
            sx={{
              position: 'absolute',
              left: `${15 + (i * 20)}%`,
              top: `${20 + (i * 15)}%`,
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: config.color,
              opacity: 0.6,
              animation: `${floatAnimation} ${3 + (i * 0.5)}s ease-in-out infinite`,
              animationDelay: `${i * 0.3}s`,
              zIndex: 1,
            }}
          />
        ))}
      </Box>

      {/* Progress indicator */}
      <Stack spacing={3} alignItems="center" sx={{ maxWidth: 500, mx: 'auto' }}>
        <Typography variant="h5" sx={{ fontWeight: 600, color: config.color }}>
          {config.title}
        </Typography>

        <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
          {message}
        </Typography>

        {/* Progress bar */}
        <Box sx={{ width: '100%', mb: 2 }}>
          <LinearProgress
            variant="determinate"
            value={config.progress}
            sx={{
              height: 8,
              borderRadius: 4,
              bgcolor: 'rgba(0,0,0,0.1)',
              '& .MuiLinearProgress-bar': {
                background: config.color,
                borderRadius: 4,
              }
            }}
          />
        </Box>

        {/* Queue information */}
        {loadingPhase === 'queued' && queuePosition && (
          <Stack spacing={1} alignItems="center">
            <Typography variant="body2" color="text.secondary">
              Queue Position: ~{queuePosition}
            </Typography>
            {estimatedWaitTime && (
              <Typography variant="body2" color="text.secondary">
                Estimated Wait: ~{Math.ceil(estimatedWaitTime / 60)} minutes
              </Typography>
            )}
          </Stack>
        )}

        {/* Status message */}
        <Typography variant="caption" color="text.secondary" sx={{ opacity: 0.8 }}>
          {loadingPhase === 'queued' && 'Your request is in the generation queue...'}
          {loadingPhase === 'generating' && 'AI is crafting your unique Pokémon card...'}
          {loadingPhase === 'ready' && 'Your card is ready to reveal!'}
        </Typography>
      </Stack>
    </Box>
  );
};

export default BoosterOpeningAnimation;
