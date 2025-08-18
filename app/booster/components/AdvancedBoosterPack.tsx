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

const intensePulse = keyframes`
  0%, 100% { 
    box-shadow: 0 0 30px rgba(255,255,255,0.4), 0 0 60px rgba(255,255,255,0.2);
    transform: scale(1) rotateY(0deg);
  }
  25% { 
    box-shadow: 0 0 50px rgba(255,255,255,0.7), 0 0 100px rgba(255,255,255,0.4);
    transform: scale(1.05) rotateY(2deg);
  }
  50% { 
    box-shadow: 0 0 40px rgba(255,255,255,0.6), 0 0 80px rgba(255,255,255,0.3);
    transform: scale(1.02) rotateY(0deg);
  }
  75% { 
    box-shadow: 0 0 50px rgba(255,255,255,0.7), 0 0 100px rgba(255,255,255,0.4);
    transform: scale(1.05) rotateY(-2deg);
  }
`;

const anticipationGlow = keyframes`
  0%, 100% { 
    filter: brightness(1) saturate(1);
    border-color: rgba(255,255,255,0.3);
  }
  50% { 
    filter: brightness(1.2) saturate(1.3);
    border-color: rgba(255,255,255,0.8);
  }
`;

const readyState = keyframes`
  0%, 100% { 
    transform: scale(1) rotate(0deg);
    box-shadow: 0 0 40px rgba(0,255,0,0.4);
  }
  50% { 
    transform: scale(1.08) rotate(1deg);
    box-shadow: 0 0 60px rgba(0,255,0,0.6);
  }
`;

const rippleEffect = keyframes`
  0% {
    transform: scale(0);
    opacity: 1;
  }
  100% {
    transform: scale(4);
    opacity: 0;
  }
`;

const energyBurst = keyframes`
  0% {
    opacity: 0;
    transform: scale(0.5) rotate(0deg);
  }
  50% {
    opacity: 1;
    transform: scale(1.2) rotate(180deg);
  }
  100% {
    opacity: 0;
    transform: scale(2) rotate(360deg);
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
  const [clickRipples, setClickRipples] = useState<Array<{ id: number; x: number; y: number }>>([]);
  const [energyLevel, setEnergyLevel] = useState(0);
  const [interactionCount, setInteractionCount] = useState(0);

  useEffect(() => {
    if (isCharging || hovered || touched) {
      setShowParticles(true);
    } else {
      setShowParticles(false);
    }
  }, [isCharging, hovered, touched]);

  useEffect(() => {
    // Energy level builds up with interaction
    if (hovered || touched) {
      setEnergyLevel(prev => Math.min(prev + 1, 10));
    } else {
      const decay = setTimeout(() => {
        setEnergyLevel(prev => Math.max(prev - 1, 0));
      }, 500);
      return () => clearTimeout(decay);
    }
  }, [hovered, touched]);

  const handleTouchStart = () => {
    if (!disabled) {
      setTouched(true);
      setInteractionCount(prev => prev + 1);
    }
  };

  const handleTouchEnd = () => {
    setTouched(false);
    if (!disabled && onClick) {
      onClick();
    }
  };

  const handleClick = (event: React.MouseEvent) => {
    if (!disabled && onClick) {
      // Create ripple effect at click position
      const rect = event.currentTarget.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      
      const newRipple = { id: Date.now(), x, y };
      setClickRipples(prev => [...prev, newRipple]);
      
      // Remove ripple after animation
      setTimeout(() => {
        setClickRipples(prev => prev.filter(ripple => ripple.id !== newRipple.id));
      }, 600);
      
      setInteractionCount(prev => prev + 1);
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
      onClick={handleClick}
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
      {/* Click Ripple Effects */}
      {clickRipples.map(ripple => (
        <Box
          key={ripple.id}
          sx={{
            position: 'absolute',
            left: `${ripple.x}%`,
            top: `${ripple.y}%`,
            width: 20,
            height: 20,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(255,255,255,0.8), transparent)',
            transform: 'translate(-50%, -50%)',
            animation: `${rippleEffect} 0.6s ease-out`,
            pointerEvents: 'none',
            zIndex: 10,
          }}
        />
      ))}
      {/* Enhanced Background Glow Effect */}
      <Box
        sx={{
          position: 'absolute',
          inset: -30,
          background: pack.gradient,
          borderRadius: 4,
          opacity: hovered || isCharging || touched ? 0.4 + (energyLevel * 0.05) : 0,
          filter: `blur(${20 + (energyLevel * 2)}px)`,
          transition: 'opacity 0.3s ease, filter 0.3s ease',
          animation: energyLevel > 5 ? `${energyBurst} 2s ease-in-out infinite` : 'none',
          zIndex: 0,
        }}
      />

      {/* Energy Ring */}
      {energyLevel > 3 && (
        <Box
          sx={{
            position: 'absolute',
            inset: -40,
            borderRadius: '50%',
            border: `2px solid rgba(255,255,255,${0.3 + (energyLevel * 0.05)})`,
            animation: `${rippleEffect} 2s ease-out infinite`,
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />
      )}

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
            : isOpening
              ? `${readyState} 1s ease-in-out infinite`
              : isCharging
                ? energyLevel > 7 
                  ? `${intensePulse} 1s ease-in-out infinite`
                  : `${chargePulse} 1.5s ease-in-out infinite`
                : (hovered || touched)
                  ? energyLevel > 5
                    ? `${anticipationGlow} 2s ease-in-out infinite, ${floatAnimation} 3s ease-in-out infinite`
                    : `${floatAnimation} 3s ease-in-out infinite`
                  : `${breatheAnimation} 4s ease-in-out infinite`,
          transform: (hovered || touched) ? 'translateY(-5px) rotateX(5deg)' : 'translateY(0) rotateX(0)',
          transition: 'transform 0.3s ease, box-shadow 0.3s ease',
          transformStyle: 'preserve-3d',
          zIndex: 1,
        }}
      >
        {/* Enhanced Holographic Foil Effect */}
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            background: energyLevel > 5 
              ? 'linear-gradient(45deg, transparent 20%, rgba(255,255,255,0.7) 40%, rgba(255,215,0,0.5) 50%, rgba(255,255,255,0.7) 60%, transparent 80%)'
              : 'linear-gradient(45deg, transparent 30%, rgba(255,255,255,0.5) 50%, transparent 70%)',
            backgroundSize: '200% 200%',
            animation: (hovered || touched || isCharging) 
              ? `${holographicSheen} ${energyLevel > 5 ? 1 : 2}s ease-in-out infinite` 
              : 'none',
            zIndex: 2,
          }}
        />

        {/* Intensity Overlay */}
        {energyLevel > 7 && (
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              background: `radial-gradient(circle at 50% 50%, rgba(255,255,255,0.2), transparent 70%)`,
              animation: `${energyBurst} 1.5s ease-in-out infinite`,
              zIndex: 2,
            }}
          />
        )}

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

        {/* Enhanced Central Logo Area */}
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: { xs: 160, md: 200 },
            height: { xs: 160, md: 200 },
            borderRadius: '50%',
            background: energyLevel > 5 
              ? 'radial-gradient(circle at 30% 30%, rgba(255,255,255,1), rgba(255,255,255,0.6) 45%, rgba(255,255,255,0.2) 60%, rgba(0,0,0,0.4) 100%)'
              : 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.95), rgba(255,255,255,0.4) 45%, rgba(255,255,255,0.1) 60%, rgba(0,0,0,0.3) 100%)',
            boxShadow: energyLevel > 5 
              ? '0 12px 32px rgba(0,0,0,0.4), inset 0 4px 12px rgba(255,255,255,0.8), 0 0 20px rgba(255,255,255,0.5)'
              : '0 12px 32px rgba(0,0,0,0.3), inset 0 4px 12px rgba(255,255,255,0.5)',
            border: `3px solid rgba(255,255,255,${0.6 + (energyLevel * 0.04)})`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: `${3 + (energyLevel * 0.1)}rem`,
            animation: isCharging 
              ? `${floatAnimation} 1s ease-in-out infinite` 
              : energyLevel > 5 
                ? `${anticipationGlow} 1.5s ease-in-out infinite`
                : 'none',
            transition: 'all 0.3s ease',
            zIndex: 4,
          }}
        >
          {pack.emoji || '🎴'}
        </Box>

        {/* Energy Indicators */}
        {energyLevel > 0 && (
          <Box
            sx={{
              position: 'absolute',
              top: 10,
              right: 10,
              display: 'flex',
              gap: 1,
              zIndex: 5,
            }}
          >
            {[...Array(Math.min(energyLevel, 10))].map((_, i) => (
              <Box
                key={i}
                sx={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: energyLevel > 7 
                    ? 'linear-gradient(45deg, #ffd700, #ffed4e)'
                    : energyLevel > 5 
                      ? 'linear-gradient(45deg, #00ff00, #90ee90)'
                      : 'linear-gradient(45deg, #ffffff, #cccccc)',
                  animation: `${sparkleGlow} ${1 + (i * 0.1)}s ease-in-out infinite`,
                  animationDelay: `${i * 0.1}s`,
                }}
              />
            ))}
          </Box>
        )}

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

      {/* Enhanced Particle Effects */}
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
                fontSize: `${1.5 + (energyLevel * 0.1)}rem`,
                animation: `${particleFloat} ${Math.max(2, 4 - (energyLevel * 0.2)) + (i * 0.5)}s ease-out infinite`,
                animationDelay: `${i * 0.3}s`,
                filter: energyLevel > 5 ? 'brightness(1.5) saturate(1.3)' : 'none',
              }}
            >
              {particle}
            </Box>
          ))}
          
          {/* Extra intense particles for high energy */}
          {energyLevel > 7 && getPackThemeParticles().map((particle, i) => (
            <Box
              key={`intense-${particle}-${i}`}
              sx={{
                position: 'absolute',
                left: `${10 + (i * 15)}%`,
                top: `${10 + (i * 10)}%`,
                fontSize: '2rem',
                animation: `${particleFloat} ${2 + (i * 0.3)}s ease-out infinite`,
                animationDelay: `${i * 0.2}s`,
                filter: 'brightness(2) saturate(2)',
              }}
            >
              {particle}
            </Box>
          ))}
        </Box>
      )}

      {/* Interaction Feedback Text */}
      {interactionCount > 0 && !isCharging && !isOpening && (
        <Box
          sx={{
            position: 'absolute',
            bottom: -40,
            left: '50%',
            transform: 'translateX(-50%)',
            fontSize: '0.875rem',
            fontWeight: 600,
            color: 'text.secondary',
            textAlign: 'center',
            animation: energyLevel > 5 ? `${anticipationGlow} 2s ease-in-out infinite` : 'none',
            zIndex: 6,
          }}
        >
          {energyLevel > 8 ? '✨ Pack is charged! ✨' : 
           energyLevel > 5 ? '⚡ Energy building... ⚡' : 
           energyLevel > 2 ? '💫 Keep interacting... 💫' : 
           '👆 Interact to build energy'}
        </Box>
      )}
    </Box>
  );
};

export default AdvancedBoosterPack;
