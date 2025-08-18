'use client';

import { FC, useState, useEffect } from 'react';
import { Box, Typography, Fade, Stack, LinearProgress, Chip, keyframes } from '@mui/material';
import BoosterCardBackSkeleton from '@components/BoosterCardBack/Skeleton';
import { UseBoosterOpeningResult } from '../hooks/useBoosterOpening';

// Enhanced animations for the loading state
const pulseGlow = keyframes`
  0%, 100% { 
    box-shadow: 0 0 20px rgba(255,255,255,0.3);
    transform: scale(1);
  }
  50% { 
    box-shadow: 0 0 40px rgba(255,255,255,0.6);
    transform: scale(1.05);
  }
`;

const floatAnimation = keyframes`
  0%, 100% { transform: translateY(0px) rotate(0deg); }
  25% { transform: translateY(-10px) rotate(5deg); }
  50% { transform: translateY(-5px) rotate(0deg); }
  75% { transform: translateY(-15px) rotate(-5deg); }
`;

const sparkleAnimation = keyframes`
  0%, 100% { 
    opacity: 0;
    transform: scale(0.5) rotate(0deg);
  }
  50% { 
    opacity: 1;
    transform: scale(1.2) rotate(180deg);
  }
`;

const progressGlow = keyframes`
  0%, 100% { 
    box-shadow: 0 0 10px rgba(66, 165, 245, 0.5);
  }
  50% { 
    box-shadow: 0 0 20px rgba(66, 165, 245, 0.8), 0 0 30px rgba(66, 165, 245, 0.4);
  }
`;

const textGlow = keyframes`
  0%, 100% { 
    text-shadow: 0 0 10px rgba(255,255,255,0.3);
  }
  50% { 
    text-shadow: 0 0 20px rgba(255,255,255,0.6), 0 0 30px rgba(255,255,255,0.3);
  }
`;

type BoosterOpeningProps = {
  state: UseBoosterOpeningResult;
};

const BoosterOpening: FC<BoosterOpeningProps> = ({ state }) => {
  const { drawing, loadingPhase, dynamicMessage, drop, queuePosition, estimatedWaitTime } = state;
  const [elapsedTime, setElapsedTime] = useState(0);
  const [estimatedTime, setEstimatedTime] = useState(180); // 3 minutes in seconds

  // Track elapsed time
  useEffect(() => {
    if (!drawing) {
      setElapsedTime(0);
      return;
    }

    const interval = setInterval(() => {
      setElapsedTime(prev => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [drawing]);

  const getProgressValue = () => {
    switch (loadingPhase) {
      case 'queued':
        return Math.min(25, (elapsedTime / 30) * 25); // First 30 seconds for queuing
      case 'generating':
        return Math.min(95, 25 + (elapsedTime / 150) * 70); // Next 2.5 minutes for generation
      case 'ready':
        return 100;
      default:
        return 0;
    }
  };

  const getTimeRemaining = () => {
    const remaining = Math.max(0, estimatedTime - elapsedTime);
    const minutes = Math.floor(remaining / 60);
    const seconds = remaining % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const getPhaseDetails = () => {
    switch (loadingPhase) {
      case 'queued':
        return {
          title: '🎯 Joining the Queue',
          description: 'Your request is being processed and queued for generation',
          tips: [
            'Cards are generated in order of submission',
            'Queue position updates automatically',
            'You can safely navigate away and return'
          ],
          emoji: '⏳'
        };
      case 'generating':
        const generationProgress = elapsedTime > 120 
          ? 'Finalizing your card design...'
          : elapsedTime > 60 
            ? 'Generating unique moves and abilities...'
            : 'Analyzing Pokémon characteristics...';
            
        const generationTips = elapsedTime > 120 
          ? [
              'Adding final artistic touches',
              'Optimizing card layout and design',
              'Preparing for display'
            ]
          : elapsedTime > 60 
            ? [
                'Creating unique move combinations',
                'Balancing card power and abilities',
                'Generating special effects'
              ]
            : [
                'AI is analyzing Pokémon characteristics',
                'Determining card type and rarity',
                'Setting up generation pipeline'
              ];
        
        return {
          title: '🎨 AI Creating Your Card',
          description: generationProgress,
          tips: generationTips,
          emoji: elapsedTime > 120 ? '🎨' : elapsedTime > 60 ? '⚡' : '✨'
        };
      case 'ready':
        const readyCountdown = Math.max(0, 3 - Math.floor(elapsedTime / 10)); // 3 second countdown
        return {
          title: '🎉 Card Ready!',
          description: readyCountdown > 0 
            ? `Revealing your card in ${readyCountdown}...`
            : 'Your unique Pokémon card has been created successfully',
          tips: [
            'Card will appear momentarily',
            'Check your collection to see it',
            'Share with friends!'
          ],
          emoji: readyCountdown > 0 ? '🎯' : '🎴'
        };
      default:
        return {
          title: '🚀 Starting Generation',
          description: 'Preparing to create your unique card',
          tips: ['Initializing AI models', 'Loading card templates', 'Setting up generation pipeline'],
          emoji: '⚡'
        };
    }
  };

  const phaseDetails = getPhaseDetails();

  if (!drawing) return null;

  return (
    <Fade in={drawing}>
      <Box sx={{ mb: 4, textAlign: 'center' }}>
        {/* Enhanced Progress Bar */}
        <Box sx={{ mb: 3 }}>
          <Stack spacing={2} alignItems="center">
            <Box sx={{ width: '100%', position: 'relative' }}>
              <LinearProgress 
                variant="determinate" 
                value={getProgressValue()} 
                sx={{ 
                  width: '100%', 
                  height: '12px', 
                  borderRadius: '6px',
                  backgroundColor: 'rgba(255,255,255,0.1)',
                  '& .MuiLinearProgress-bar': {
                    background: 'linear-gradient(90deg, #42a5f5, #1e88e5, #1565c0)',
                    borderRadius: '6px',
                    animation: `${progressGlow} 2s ease-in-out infinite`,
                  }
                }} 
              />
              <Typography 
                variant="caption" 
                sx={{ 
                  position: 'absolute', 
                  top: '50%', 
                  left: '50%', 
                  transform: 'translate(-50%, -50%)',
                  color: 'white',
                  fontWeight: 600,
                  textShadow: '0 1px 2px rgba(0,0,0,0.5)',
                  zIndex: 1
                }}
              >
                {Math.round(getProgressValue())}%
              </Typography>
            </Box>
            
            {/* Time and Status Info */}
            <Stack direction="row" spacing={2} alignItems="center">
              <Chip
                label={`⏱️ ${Math.floor(elapsedTime / 60)}:${(elapsedTime % 60).toString().padStart(2, '0')}`}
                sx={{
                  bgcolor: 'rgba(255,255,255,0.15)',
                  color: 'white',
                  border: '1px solid rgba(255,255,255,0.3)',
                  fontWeight: 600
                }}
              />
              <Chip
                label={`⏳ ~${getTimeRemaining()} remaining`}
                sx={{
                  bgcolor: 'rgba(66, 165, 245, 0.2)',
                  color: 'white',
                  border: '1px solid rgba(66, 165, 245, 0.4)',
                  fontWeight: 600
                }}
              />
            </Stack>
          </Stack>
        </Box>

        {/* Enhanced Phase Information */}
        <Box sx={{ mb: 4 }}>
          <Stack spacing={3} alignItems="center">
            {/* Phase Title with Animation */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Typography 
                variant="h4" 
                sx={{ 
                  fontSize: '2.5rem',
                  animation: `${floatAnimation} 3s ease-in-out infinite`,
                  filter: 'drop-shadow(0 0 10px rgba(255,255,255,0.3))'
                }}
              >
                {phaseDetails.emoji}
              </Typography>
              <Typography 
                variant="h5" 
                sx={{ 
                  fontWeight: 700,
                  color: 'white',
                  animation: `${textGlow} 2s ease-in-out infinite`,
                  textShadow: '0 2px 4px rgba(0,0,0,0.3)'
                }}
              >
                {phaseDetails.title}
              </Typography>
            </Box>

            {/* Phase Description */}
            <Typography 
              variant="body1" 
              sx={{ 
                color: 'rgba(255,255,255,0.9)',
                fontWeight: 500,
                maxWidth: 600,
                lineHeight: 1.6
              }}
            >
              {phaseDetails.description}
            </Typography>

            {/* Tips Section */}
            <Box sx={{ 
              bgcolor: 'rgba(255,255,255,0.1)', 
              borderRadius: 2, 
              p: 3, 
              border: '1px solid rgba(255,255,255,0.2)',
              backdropFilter: 'blur(10px)',
              maxWidth: 500
            }}>
              <Typography variant="h6" sx={{ mb: 2, color: 'white', fontWeight: 600 }}>
                💡 What's happening now:
              </Typography>
              <Stack spacing={1}>
                {phaseDetails.tips.map((tip, index) => (
                  <Box key={index} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box sx={{ 
                      width: 6, 
                      height: 6, 
                      borderRadius: '50%', 
                      bgcolor: '#42a5f5',
                      animation: `${sparkleAnimation} ${1.5 + index * 0.2}s ease-in-out infinite`,
                      animationDelay: `${index * 0.3}s`
                    }} />
                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                      {tip}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            </Box>
          </Stack>
        </Box>

        {/* Enhanced Card Skeleton with Animation */}
        <Fade in={true}>
          <Box sx={{ 
            display: 'flex', 
            justifyContent: 'center', 
            mb: 3, 
            mt: 3,
            animation: `${pulseGlow} 2s ease-in-out infinite`
          }}>
            <BoosterCardBackSkeleton />
          </Box>
        </Fade>

        {/* Queue Information */}
        {drop && (
          <Box sx={{ 
            mt: 3, 
            p: 2, 
            bgcolor: 'rgba(255,255,255,0.05)', 
            borderRadius: 2,
            border: '1px solid rgba(255,255,255,0.1)'
          }}>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
              📊 Drop Stats: {drop.opensLastHour ?? 0} opened in last hour • {drop.opensLast24h ?? 0} in 24h
            </Typography>
          </Box>
        )}

        {/* Encouraging Message for Long Waits */}
        {elapsedTime > 120 && loadingPhase === 'generating' && (
          <Box sx={{ 
            mt: 3, 
            p: 3, 
            bgcolor: 'rgba(255, 193, 7, 0.1)', 
            borderRadius: 2,
            border: '1px solid rgba(255, 193, 7, 0.3)',
            textAlign: 'center'
          }}>
            <Typography variant="h6" sx={{ color: '#ffd700', fontWeight: 600, mb: 1 }}>
              🌟 Almost There!
            </Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>
              Your card is in the final stages of creation. The AI is putting the finishing touches on your unique Pokémon!
            </Typography>
          </Box>
        )}

        {/* Fun Facts Section */}
        {elapsedTime > 60 && elapsedTime <= 120 && (
          <Box sx={{ 
            mt: 3, 
            p: 3, 
            bgcolor: 'rgba(66, 165, 245, 0.1)', 
            borderRadius: 2,
            border: '1px solid rgba(66, 165, 245, 0.3)',
            textAlign: 'center'
          }}>
            <Typography variant="h6" sx={{ color: '#42a5f5', fontWeight: 600, mb: 1 }}>
              💡 Did You Know?
            </Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>
              Each card is uniquely generated using advanced AI models, ensuring no two cards are exactly alike!
            </Typography>
          </Box>
        )}
      </Box>
    </Fade>
  );
};

export default BoosterOpening;
