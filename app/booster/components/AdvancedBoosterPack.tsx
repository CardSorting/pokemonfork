'use client';

import { FC, useState, useEffect } from 'react';
import { Box, keyframes } from '@mui/material';
import { BoosterPack } from '../../../src/features/booster/packs';

const floatAnimation = keyframes`
  0%, 100% { transform: translateY(0px) scale(1); }
  50% { transform: translateY(-8px) scale(1.02); }
`;

const breatheAnimation = keyframes`
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
`;

const shakeAnimation = keyframes`
  0%, 100% { transform: translateX(0) rotate(0deg); }
  25% { transform: translateX(-2px) rotate(-1deg); }
  75% { transform: translateX(2px) rotate(1deg); }
`;

const holographicSheen = keyframes`
  0% { 
    background-position: -200% center;
    opacity: 0;
  }
  50% {
    opacity: 1;
  }
  100% { 
    background-position: 200% center;
    opacity: 0;
  }
`;

const particleFloat = keyframes`
  0% { 
    transform: translateY(0px) translateX(0px) rotate(0deg);
    opacity: 0;
  }
  10% {
    opacity: 1;
  }
  90% {
    opacity: 1;
  }
  100% { 
    transform: translateY(-150px) translateX(20px) rotate(360deg);
    opacity: 0;
  }
`;

const chargePulse = keyframes`
  0%, 100% { 
    box-shadow: 0 0 20px rgba(255,255,255,0.3);
    transform: scale(1);
  }
  50% { 
    box-shadow: 0 0 40px rgba(255,255,255,0.6);
    transform: scale(1.03);
  }
`;

type AdvancedBoosterPackProps = {
  pack: BoosterPack;
  isShaking?: boolean;
  isCharging?: boolean;
  isOpening?: boolean;
  onClick?: () => void;
  disabled?: boolean;
};

const AdvancedBoosterPack: FC<AdvancedBoosterPackProps> = ({
  pack,
  isShaking = false,
  isCharging = false,
  isOpening = false,
  onClick,
  disabled = false,
}) => {
  const [showParticles, setShowParticles] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (isCharging || hovered || touched) {
      setShowParticles(true);
    } else {
      setShowParticles(false);
    }
  }, [isCharging, hovered, touched]);

  const handleTouchStart = () => {
    if (!disabled) {
      setTouched(true);
    }
  };

  const handleTouchEnd = () => {
    setTouched(false);
    if (!disabled && onClick) {
      onClick();
    }
  };

  const getPackThemeParticles = () => {
    switch (pack.slug) {
      case 'emberforged':
        return ['🔥', '✨', '💥'];
      case 'tidebound':
        return ['💧', '🌊', '💎'];
      case 'verdantwild':
        return ['🌿', '🍃', '🌱'];
      case 'stormcall':
        return ['⚡', '⭐', '💫'];
      case 'nightfall':
        return ['🌟', '🌙', '✨'];
      case 'astralbound':
        return ['🌌', '⭐', '🪐'];
      case 'aetherwave':
        return ['🌈', '✨', '💫'];
      default:
        return ['✨', '⭐', '💫'];
    }
  };

  return (
    <Box
      onClick={!disabled ? onClick : undefined}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      sx={{
        position: 'relative',
        cursor: disabled ? 'not-allowed' : 'pointer',
        filter: disabled ? 'grayscale(50%) opacity(0.7)' : 'none',
        transition: 'filter 0.3s ease',
        userSelect: 'none',
        WebkitTouchCallout: 'none',
        WebkitUserSelect: 'none',
        touchAction: 'manipulation',
      }}
    >
      {/* Background Glow Effect */}
      <Box
        sx={{
          position: 'absolute',
          inset: -20,
          background: pack.gradient,
          borderRadius: 4,
          opacity: hovered || isCharging ? 0.3 : 0,
          filter: 'blur(20px)',
          transition: 'opacity 0.3s ease',
          zIndex: 0,
        }}
      />

      {/* Main Pack Container */}
      <Box
        sx={{
          position: 'relative',
          width: { xs: 260, md: 340 },
          height: { xs: 400, md: 520 },
          borderRadius: 3,
          overflow: 'hidden',
          background: pack.gradient,
          border: '4px solid rgba(255,255,255,0.3)',
          boxShadow: (hovered || touched)
            ? '0 25px 50px rgba(0,0,0,0.4), 0 10px 25px rgba(0,0,0,0.3)'
            : '0 20px 40px rgba(0,0,0,0.3), 0 8px 20px rgba(0,0,0,0.2)',
          animation: isShaking 
            ? `${shakeAnimation} 0.5s ease-in-out`
            : isCharging
              ? `${chargePulse} 1.5s ease-in-out infinite`
              : (hovered || touched)
                ? `${floatAnimation} 3s ease-in-out infinite`
                : `${breatheAnimation} 4s ease-in-out infinite`,
          transform: (hovered || touched) ? 'translateY(-5px) rotateX(5deg)' : 'translateY(0) rotateX(0)',
          transition: 'transform 0.3s ease, box-shadow 0.3s ease',
          transformStyle: 'preserve-3d',
          zIndex: 1,
        }}
      >
        {/* Holographic Foil Effect */}
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(45deg, transparent 30%, rgba(255,255,255,0.5) 50%, transparent 70%)',
            backgroundSize: '200% 200%',
            animation: (hovered || touched) ? `${holographicSheen} 2s ease-in-out infinite` : 'none',
            zIndex: 2,
          }}
        />

        {/* Pack Surface Details */}
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 22,
            background: 'repeating-linear-gradient(90deg, rgba(0,0,0,0.18) 0px, rgba(0,0,0,0.18) 6px, rgba(255,255,255,0.32) 6px, rgba(255,255,255,0.32) 12px)',
            boxShadow: 'inset 0 -6px 10px rgba(0,0,0,0.2)',
            zIndex: 3,
          }}
        />

        <Box
          sx={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: 26,
            background: 'repeating-linear-gradient(90deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 6px, rgba(255,255,255,0.28) 6px, rgba(255,255,255,0.28) 12px)',
            boxShadow: 'inset 0 6px 12px rgba(0,0,0,0.28)',
            zIndex: 3,
          }}
        />

        {/* Central Logo Area */}
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: { xs: 160, md: 200 },
            height: { xs: 160, md: 200 },
            borderRadius: '50%',
            background: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.95), rgba(255,255,255,0.4) 45%, rgba(255,255,255,0.1) 60%, rgba(0,0,0,0.3) 100%)',
            boxShadow: '0 12px 32px rgba(0,0,0,0.3), inset 0 4px 12px rgba(255,255,255,0.5)',
            border: '3px solid rgba(255,255,255,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '3rem',
            animation: isCharging ? `${floatAnimation} 1s ease-in-out infinite` : 'none',
            zIndex: 4,
          }}
        >
          {pack.emoji || '🎴'}
        </Box>

        {/* Decorative Elements */}
        {[...Array(8)].map((_, i) => (
          <Box
            key={i}
            sx={{
              position: 'absolute',
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.7)',
              top: `${15 + (i % 4) * 20}%`,
              left: `${10 + (i % 2) * 80}%`,
              animation: `${floatAnimation} ${3 + (i * 0.3)}s ease-in-out infinite`,
              animationDelay: `${i * 0.2}s`,
              zIndex: 3,
            }}
          />
        ))}
      </Box>

      {/* Particle Effects */}
      {showParticles && (
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            overflow: 'hidden',
            zIndex: 5,
          }}
        >
          {getPackThemeParticles().map((particle, i) => (
            <Box
              key={`${particle}-${i}`}
              sx={{
                position: 'absolute',
                left: `${20 + (i * 20)}%`,
                bottom: '20%',
                fontSize: '1.5rem',
                animation: `${particleFloat} ${4 + (i * 0.5)}s ease-out infinite`,
                animationDelay: `${i * 0.3}s`,
              }}
            >
              {particle}
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
};

export default AdvancedBoosterPack;
