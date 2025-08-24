'use client';

import { FC, useState } from 'react';
import { Box, keyframes } from '@mui/material';
import { BoosterPack } from '../../../src/features/booster/packs';

const floatAnimation = keyframes`
  0%, 100% { transform: translateY(0px) scale(1); }
  50% { transform: translateY(-8px) scale(1.02); }
`;

const pulseAnimation = keyframes`
  0%, 100% { 
    box-shadow: 0 0 20px rgba(255,255,255,0.3);
    transform: scale(1);
  }
  50% { 
    box-shadow: 0 0 40px rgba(255,255,255,0.6);
    transform: scale(1.05);
  }
`;

const clickRipple = keyframes`
  0% {
    transform: scale(0);
    opacity: 1;
  }
  100% {
    transform: scale(4);
    opacity: 0;
  }
`;

interface BoosterPackVisualProps {
  pack: BoosterPack;
  isInteractive?: boolean;
  isDisabled?: boolean;
  onClick?: () => void;
  size?: 'small' | 'medium' | 'large';
}

const BoosterPackVisual: FC<BoosterPackVisualProps> = ({
  pack,
  isInteractive = false,
  isDisabled = false,
  onClick,
  size = 'medium'
}) => {
  const [hovered, setHovered] = useState(false);
  const [clicked, setClicked] = useState(false);

  const sizeMap = {
    small: { width: 200, height: 300 },
    medium: { width: 260, height: 400 },
    large: { width: 320, height: 480 }
  };

  const dimensions = sizeMap[size];

  const handleClick = () => {
    if (!isDisabled && onClick) {
      setClicked(true);
      setTimeout(() => setClicked(false), 300);
      onClick();
    }
  };

  return (
    <Box
      onClick={handleClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      sx={{
        position: 'relative',
        cursor: isDisabled ? 'not-allowed' : (isInteractive ? 'pointer' : 'default'),
        filter: isDisabled ? 'grayscale(50%) opacity(0.7)' : 'none',
        transition: 'filter 0.3s ease',
        userSelect: 'none',
        WebkitTouchCallout: 'none',
        WebkitUserSelect: 'none',
        touchAction: 'manipulation',
      }}
    >
      {/* Click ripple effect */}
      {clicked && (
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            width: 20,
            height: 20,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(255,255,255,0.8), transparent)',
            transform: 'translate(-50%, -50%)',
            animation: `${clickRipple} 0.3s ease-out`,
            pointerEvents: 'none',
            zIndex: 10,
          }}
        />
      )}

      {/* Background glow */}
      <Box
        sx={{
          position: 'absolute',
          inset: -20,
          background: pack.gradient,
          borderRadius: 4,
          opacity: (hovered || clicked) && isInteractive ? 0.4 : 0,
          filter: 'blur(20px)',
          transition: 'opacity 0.3s ease',
          zIndex: 0,
        }}
      />

      {/* Main pack container */}
      <Box
        sx={{
          position: 'relative',
          width: dimensions.width,
          height: dimensions.height,
          borderRadius: 3,
          overflow: 'hidden',
          background: pack.gradient,
          border: '4px solid rgba(255,255,255,0.3)',
          boxShadow: (hovered || clicked) && isInteractive
            ? '0 25px 50px rgba(0,0,0,0.4), 0 10px 25px rgba(0,0,0,0.3)'
            : '0 20px 40px rgba(0,0,0,0.3), 0 8px 20px rgba(0,0,0,0.2)',
          animation: isInteractive && !isDisabled
            ? (hovered || clicked)
              ? `${floatAnimation} 2s ease-in-out infinite, ${pulseAnimation} 1.5s ease-in-out infinite`
              : `${floatAnimation} 4s ease-in-out infinite`
            : 'none',
          transform: (hovered || clicked) && isInteractive ? 'translateY(-5px)' : 'translateY(0)',
          transition: 'transform 0.3s ease, box-shadow 0.3s ease',
          zIndex: 1,
        }}
      >
        {/* Holographic foil effect */}
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(45deg, transparent 30%, rgba(255,255,255,0.5) 50%, transparent 70%)',
            backgroundSize: '200% 200%',
            animation: (hovered || clicked) && isInteractive
              ? 'holographicSheen 2s ease-in-out infinite'
              : 'none',
            zIndex: 2,
          }}
        />

        {/* Pack surface details */}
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

        {/* Central logo area */}
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: dimensions.width * 0.6,
            height: dimensions.width * 0.6,
            borderRadius: '50%',
            background: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.95), rgba(255,255,255,0.4) 45%, rgba(255,255,255,0.1) 60%, rgba(0,0,0,0.3) 100%)',
            boxShadow: '0 12px 32px rgba(0,0,0,0.3), inset 0 4px 12px rgba(255,255,255,0.5)',
            border: '3px solid rgba(255,255,255,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: `${dimensions.width * 0.15}px`,
            zIndex: 4,
          }}
        >
          {pack.emoji || '🎴'}
        </Box>

        {/* Decorative elements */}
        {[...Array(6)].map((_, i) => (
          <Box
            key={i}
            sx={{
              position: 'absolute',
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.7)',
              top: `${15 + (i % 3) * 20}%`,
              left: `${10 + (i % 2) * 80}%`,
              animation: `${floatAnimation} ${3 + (i * 0.3)}s ease-in-out infinite`,
              animationDelay: `${i * 0.2}s`,
              zIndex: 3,
            }}
          />
        ))}
      </Box>

      {/* Holographic sheen animation */}
      <style jsx>{`
        @keyframes holographicSheen {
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
        }
      `}</style>
    </Box>
  );
};

export default BoosterPackVisual;
