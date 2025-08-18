'use client';

import { FC, useState, useEffect } from 'react';
import { Box, keyframes } from '@mui/material';
import { CardDisplayWrapper } from '@components/CardDisplayWrapper/CardDisplayWrapper';
import { CardData } from '@components/CardDisplayWrapper/types';
import { BoosterPack } from '../../../src/features/booster/packs';

const cardEmergence = keyframes`
  0% {
    transform: translateY(50px) scale(0.8) rotateY(45deg);
    opacity: 0;
    filter: blur(10px);
  }
  50% {
    transform: translateY(0px) scale(1.1) rotateY(0deg);
    opacity: 0.8;
    filter: blur(2px);
  }
  100% {
    transform: translateY(0px) scale(1) rotateY(0deg);
    opacity: 1;
    filter: blur(0px);
  }
`;

const rarePulse = keyframes`
  0%, 100% {
    box-shadow: 0 0 30px rgba(255, 215, 0, 0.6);
  }
  50% {
    box-shadow: 0 0 60px rgba(255, 215, 0, 0.9);
  }
`;

const environmentPulse = keyframes`
  0%, 100% {
    opacity: 0.3;
    transform: scale(1);
  }
  50% {
    opacity: 0.6;
    transform: scale(1.05);
  }
`;

const confettiDrop = keyframes`
  0% {
    transform: translateY(-100px) rotate(0deg);
    opacity: 1;
  }
  100% {
    transform: translateY(200px) rotate(360deg);
    opacity: 0;
  }
`;

const sparkleGlow = keyframes`
  0%, 100% {
    opacity: 0;
    transform: scale(0.5);
  }
  50% {
    opacity: 1;
    transform: scale(1.2);
  }
`;

type CardPresentationStageProps = {
  card: CardData;
  pack: BoosterPack;
  rarity: 'common' | 'uncommon' | 'rare';
  isNewCard?: boolean;
  width?: number;
  aspectRatio?: string;
};

const CardPresentationStage: FC<CardPresentationStageProps> = ({
  card,
  pack,
  rarity,
  isNewCard = false,
  width = 400,
  aspectRatio = '3/4',
}) => {
  const [showCelebration, setShowCelebration] = useState(false);
  const [animationPhase, setAnimationPhase] = useState<'emerging' | 'celebrating' | 'idle'>('idle');

  useEffect(() => {
    if (isNewCard) {
      setAnimationPhase('emerging');
      
      // After emergence, show celebration for rare cards
      const timer = setTimeout(() => {
        if (rarity === 'rare') {
          setAnimationPhase('celebrating');
          setShowCelebration(true);
          
          // Auto-hide celebration after 4 seconds
          setTimeout(() => {
            setShowCelebration(false);
            setAnimationPhase('idle');
          }, 4000);
        } else {
          setAnimationPhase('idle');
        }
      }, 1000);

      return () => clearTimeout(timer);
    }
  }, [isNewCard, rarity]);

  const getEnvironmentalBackdrop = () => {
    const baseOpacity = showCelebration ? 0.6 : 0.3;
    
    switch (pack.slug) {
      case 'emberforged':
        return {
          background: `radial-gradient(circle at 50% 50%, 
            rgba(255, 99, 71, ${baseOpacity}) 0%, 
            rgba(255, 69, 0, ${baseOpacity * 0.7}) 30%, 
            rgba(139, 69, 19, ${baseOpacity * 0.4}) 60%, 
            transparent 100%)`,
          animation: showCelebration ? `${environmentPulse} 2s ease-in-out infinite` : 'none',
        };
      case 'tidebound':
        return {
          background: `radial-gradient(circle at 50% 50%, 
            rgba(0, 191, 255, ${baseOpacity}) 0%, 
            rgba(30, 144, 255, ${baseOpacity * 0.7}) 30%, 
            rgba(0, 100, 200, ${baseOpacity * 0.4}) 60%, 
            transparent 100%)`,
          animation: showCelebration ? `${environmentPulse} 2s ease-in-out infinite` : 'none',
        };
      case 'verdantwild':
        return {
          background: `radial-gradient(circle at 50% 50%, 
            rgba(34, 139, 34, ${baseOpacity}) 0%, 
            rgba(0, 128, 0, ${baseOpacity * 0.7}) 30%, 
            rgba(0, 100, 0, ${baseOpacity * 0.4}) 60%, 
            transparent 100%)`,
          animation: showCelebration ? `${environmentPulse} 2s ease-in-out infinite` : 'none',
        };
      case 'stormcall':
        return {
          background: `radial-gradient(circle at 50% 50%, 
            rgba(255, 215, 0, ${baseOpacity}) 0%, 
            rgba(255, 165, 0, ${baseOpacity * 0.7}) 30%, 
            rgba(255, 140, 0, ${baseOpacity * 0.4}) 60%, 
            transparent 100%)`,
          animation: showCelebration ? `${environmentPulse} 2s ease-in-out infinite` : 'none',
        };
      case 'nightfall':
        return {
          background: `radial-gradient(circle at 50% 50%, 
            rgba(138, 43, 226, ${baseOpacity}) 0%, 
            rgba(75, 0, 130, ${baseOpacity * 0.7}) 30%, 
            rgba(25, 25, 112, ${baseOpacity * 0.4}) 60%, 
            transparent 100%)`,
          animation: showCelebration ? `${environmentPulse} 2s ease-in-out infinite` : 'none',
        };
      case 'astralbound':
        return {
          background: `radial-gradient(circle at 50% 50%, 
            rgba(72, 61, 139, ${baseOpacity}) 0%, 
            rgba(106, 90, 205, ${baseOpacity * 0.7}) 30%, 
            rgba(147, 112, 219, ${baseOpacity * 0.4}) 60%, 
            transparent 100%)`,
          animation: showCelebration ? `${environmentPulse} 2s ease-in-out infinite` : 'none',
        };
      default:
        return {
          background: `radial-gradient(circle at 50% 50%, 
            rgba(102, 126, 234, ${baseOpacity}) 0%, 
            rgba(118, 75, 162, ${baseOpacity * 0.7}) 30%, 
            rgba(90, 50, 130, ${baseOpacity * 0.4}) 60%, 
            transparent 100%)`,
          animation: showCelebration ? `${environmentPulse} 2s ease-in-out infinite` : 'none',
        };
    }
  };

  const getCelebrationParticles = () => {
    if (rarity === 'rare') {
      return ['⭐', '✨', '💫', '🌟', '💎', '👑'];
    }
    return ['✨', '⭐', '💫'];
  };

  return (
    <Box
      sx={{
        position: 'relative',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: 600,
        padding: 4,
        overflow: 'hidden',
      }}
    >
      {/* Environmental Backdrop */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          ...getEnvironmentalBackdrop(),
          zIndex: 1,
        }}
      />

      {/* Ambient Lighting Ring */}
      <Box
        sx={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '120%',
          height: '120%',
          borderRadius: '50%',
          background: `conic-gradient(from 0deg, ${pack.gradient}, transparent, ${pack.gradient})`,
          opacity: showCelebration ? 0.4 : 0.2,
          filter: 'blur(30px)',
          animation: showCelebration ? `${environmentPulse} 3s ease-in-out infinite` : 'none',
          zIndex: 2,
        }}
      />

      {/* Card Container with Presentation Effects */}
      <Box
        sx={{
          position: 'relative',
          width: { xs: 280, sm: 350, md: width },
          maxWidth: '100%',
          aspectRatio,
          zIndex: 10,
          animation: animationPhase === 'emerging' ? `${cardEmergence} 1s ease-out` : 'none',
          filter: rarity === 'rare' && showCelebration ? 'drop-shadow(0 0 20px rgba(255,215,0,0.8))' : 'none',
        }}
      >
        {/* Rare Card Glow */}
        {rarity === 'rare' && showCelebration && (
          <Box
            sx={{
              position: 'absolute',
              inset: -10,
              borderRadius: 3,
              background: 'linear-gradient(45deg, rgba(255,215,0,0.4), rgba(255,193,7,0.6), rgba(255,215,0,0.4))',
              filter: 'blur(15px)',
              animation: `${rarePulse} 2s ease-in-out infinite`,
              zIndex: -1,
            }}
          />
        )}

        {/* The actual card */}
        <CardDisplayWrapper
          card={card}
          showFrame={true}
          width={{ xs: 280, sm: 320, md: width }}
          aspectRatio={aspectRatio}
        />

        {/* Rare Highlight Badge */}
        {rarity === 'rare' && (
          <Box
            sx={{
              position: 'absolute',
              top: 12,
              left: 12,
              background: 'linear-gradient(135deg, rgba(255,215,0,0.95), rgba(255,193,7,0.95))',
              border: '2px solid #ffd700',
              px: 2,
              py: 1,
              borderRadius: 2,
              boxShadow: '0 4px 16px rgba(255,215,0,0.4)',
              animation: showCelebration ? `${rarePulse} 2s ease-in-out infinite` : 'none',
              zIndex: 15,
              fontSize: '0.875rem',
              fontWeight: 800,
              color: '#1a1a1a',
              display: 'flex',
              alignItems: 'center',
              gap: 0.5,
            }}
          >
            ⭐ Rare Hit!
          </Box>
        )}
      </Box>

      {/* Celebration Effects */}
      {showCelebration && (
        <>
          {/* Confetti */}
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              zIndex: 20,
            }}
          >
            {getCelebrationParticles().map((particle, i) => (
              <Box
                key={`confetti-${i}`}
                sx={{
                  position: 'absolute',
                  left: `${10 + (i * 15)}%`,
                  top: '-10%',
                  fontSize: '2rem',
                  animation: `${confettiDrop} ${3 + (i * 0.2)}s linear infinite`,
                  animationDelay: `${i * 0.1}s`,
                }}
              >
                {particle}
              </Box>
            ))}
          </Box>

          {/* Sparkle Effects */}
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              zIndex: 15,
            }}
          >
            {[...Array(12)].map((_, i) => (
              <Box
                key={`sparkle-${i}`}
                sx={{
                  position: 'absolute',
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 100}%`,
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: 'radial-gradient(circle, #fff, #ffd700)',
                  animation: `${sparkleGlow} ${1.5 + (Math.random() * 1)}s ease-in-out infinite`,
                  animationDelay: `${Math.random() * 2}s`,
                }}
              />
            ))}
          </Box>
        </>
      )}
    </Box>
  );
};

export default CardPresentationStage;
