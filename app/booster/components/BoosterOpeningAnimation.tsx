'use client';

import { FC } from 'react';
import { Box, Typography, Stack, LinearProgress, keyframes } from '@mui/material';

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

const glowPulse = keyframes`
  0%, 100% { 
    box-shadow: 0 0 20px rgba(25, 118, 210, 0.3);
    transform: scale(1);
  }
  50% { 
    box-shadow: 0 0 40px rgba(25, 118, 210, 0.6);
    transform: scale(1.05);
  }
`;

const rotateAnimation = keyframes`
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
`;

const waveAnimation = keyframes`
  0%, 100% { transform: translateX(0px); }
  50% { transform: translateX(10px); }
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
          icon: '⏳',
          title: 'In Queue',
          color: '#1976d2',
          progress: 25,
          sparkles: 3,
          particles: ['⏱️', '📋', '🎯']
        };
      case 'generating':
        return {
          icon: '🧠',
          title: 'Generating Card',
          color: '#9c27b0',
          progress: 75,
          sparkles: 6,
          particles: ['✨', '🎨', '🎭', '🌟']
        };
      case 'ready':
        return {
          icon: '✅',
          title: 'Card Ready!',
          color: '#2e7d32',
          progress: 100,
          sparkles: 8,
          particles: ['🎉', '🎊', '🏆', '💎', '👑']
        };
      default:
        return {
          icon: '✨',
          title: 'Preparing',
          color: '#1976d2',
          progress: 10,
          sparkles: 2,
          particles: ['⚡', '💫']
        };
    }
  };

  const config = getPhaseConfig();

  return (
    <Box sx={{ textAlign: 'center', py: 6 }}>
      {/* Main animation container */}
      <Box sx={{ position: 'relative', mb: 4 }}>
        {/* Background glow effect */}
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '200px',
            height: '200px',
            borderRadius: '50%',
            background: `radial-gradient(circle, ${config.color}20, transparent 70%)`,
            filter: 'blur(20px)',
            animation: `${glowPulse} 3s ease-in-out infinite`,
            zIndex: 0,
          }}
        />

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

        {/* Central icon with enhanced styling */}
        <Box
          sx={{
            position: 'relative',
            display: 'inline-block',
            animation: `${pulseAnimation} 2s ease-in-out infinite`,
            zIndex: 2,
          }}
        >
          <Box
            sx={{
              width: 80,
              height: 80,
              borderRadius: '50%',
              background: `linear-gradient(135deg, ${config.color}, ${config.color}dd)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '3rem',
              boxShadow: `0 8px 32px ${config.color}40`,
              border: `3px solid ${config.color}30`,
              animation: loadingPhase === 'generating' ? `${rotateAnimation} 3s linear infinite` : 'none',
            }}
          >
            {config.icon}
          </Box>
        </Box>

        {/* Floating particles */}
        {config.particles.map((particle, i) => (
          <Box
            key={`particle-${i}`}
            sx={{
              position: 'absolute',
              left: `${15 + (i * 20)}%`,
              top: `${20 + (i * 15)}%`,
              fontSize: '1.5rem',
              animation: `${floatAnimation} ${3 + (i * 0.5)}s ease-in-out infinite`,
              animationDelay: `${i * 0.3}s`,
              zIndex: 1,
              filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))',
            }}
          >
            {particle}
          </Box>
        ))}

        {/* Wave effects for generating phase */}
        {loadingPhase === 'generating' && (
          <>
            <Box
              sx={{
                position: 'absolute',
                top: '50%',
                left: '20%',
                fontSize: '1.2rem',
                animation: `${waveAnimation} 2s ease-in-out infinite`,
                zIndex: 1,
              }}
            >
              🌊
            </Box>
            <Box
              sx={{
                position: 'absolute',
                top: '50%',
                right: '20%',
                fontSize: '1.2rem',
                animation: `${waveAnimation} 2s ease-in-out infinite reverse`,
                zIndex: 1,
              }}
            >
              🌊
            </Box>
          </>
        )}
      </Box>

      {/* Progress indicator */}
      <Stack spacing={3} alignItems="center" sx={{ maxWidth: 500, mx: 'auto' }}>
        <Typography 
          variant="h4" 
          sx={{ 
            fontWeight: 700, 
            color: config.color,
            textShadow: `0 2px 4px ${config.color}30`,
            mb: 1,
          }}
        >
          {config.title}
        </Typography>

        <Typography 
          variant="h6" 
          color="text.secondary" 
          sx={{ 
            mb: 2,
            lineHeight: 1.5,
            fontWeight: 400,
          }}
        >
          {message}
        </Typography>

        {/* Enhanced progress bar */}
        <Box sx={{ width: '100%', mb: 2 }}>
          <Box
            sx={{
              width: '100%',
              height: 12,
              borderRadius: 6,
              background: 'rgba(0,0,0,0.1)',
              overflow: 'hidden',
              position: 'relative',
              boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.1)',
            }}
          >
            <Box
              sx={{
                width: `${config.progress}%`,
                height: '100%',
                background: `linear-gradient(90deg, ${config.color}, ${config.color}dd)`,
                borderRadius: 6,
                transition: 'width 0.5s ease-in-out',
                position: 'relative',
                '&::after': {
                  content: '""',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)',
                  animation: `${sparkleAnimation} 2s ease-in-out infinite`,
                }
              }}
            />
          </Box>
        </Box>

        {/* Queue information with enhanced styling */}
        {loadingPhase === 'queued' && queuePosition && (
          <Stack spacing={2} alignItems="center">
            <Box
              sx={{
                background: 'linear-gradient(135deg, rgba(25, 118, 210, 0.1), rgba(25, 118, 210, 0.05))',
                border: '2px solid rgba(25, 118, 210, 0.2)',
                borderRadius: 3,
                px: 3,
                py: 1.5,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 1,
                fontWeight: 600,
                color: 'primary.main',
                boxShadow: '0 4px 12px rgba(25, 118, 210, 0.15)',
              }}
            >
              <Box
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #ffd700, #ffed4e)',
                  animation: `${glowPulse} 2s ease-in-out infinite`,
                }}
              />
              Queue Position: ~{queuePosition}
            </Box>
            {estimatedWaitTime && (
              <Box
                sx={{
                  background: 'linear-gradient(135deg, rgba(156, 39, 176, 0.1), rgba(156, 39, 176, 0.05))',
                  border: '2px solid rgba(156, 39, 176, 0.2)',
                  borderRadius: 3,
                  px: 3,
                  py: 1.5,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 1,
                  fontWeight: 600,
                  color: 'secondary.main',
                  boxShadow: '0 4px 12px rgba(156, 39, 176, 0.15)',
                }}
              >
                <Box
                  sx={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #9c27b0, #ba68c8)',
                    animation: `${glowPulse} 2s ease-in-out infinite 1s`,
                  }}
                />
                Estimated Wait: ~{Math.ceil(estimatedWaitTime / 60)} minutes
              </Box>
            )}
          </Stack>
        )}

        {/* Enhanced status message */}
        <Typography 
          variant="body2" 
          color="text.secondary" 
          sx={{ 
            opacity: 0.8,
            fontStyle: 'italic',
            animation: `${floatAnimation} 4s ease-in-out infinite`,
          }}
        >
          {loadingPhase === 'queued' && 'Your request is in the generation queue...'}
          {loadingPhase === 'generating' && 'AI is crafting your unique Pokémon card...'}
          {loadingPhase === 'ready' && 'Your card is ready to reveal!'}
        </Typography>

        {/* Celebration effects for ready state */}
        {loadingPhase === 'ready' && (
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              zIndex: 10,
            }}
          >
            {[...Array(12)].map((_, i) => (
              <Box
                key={`celebration-${i}`}
                sx={{
                  position: 'absolute',
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 100}%`,
                  fontSize: '1.5rem',
                  animation: `${sparkleAnimation} ${1.5 + Math.random() * 1}s ease-in-out infinite`,
                  animationDelay: `${Math.random() * 2}s`,
                }}
              >
                {['🎉', '🎊', '🏆', '💎', '👑', '⭐'][i % 6]}
              </Box>
            ))}
          </Box>
        )}
      </Stack>
    </Box>
  );
};

export default BoosterOpeningAnimation;
