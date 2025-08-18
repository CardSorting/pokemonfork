import { FC } from 'react';
import { Box, keyframes } from '@mui/material';

const shimmer = keyframes`
  0% {
    background-position: -200px 0;
  }
  100% {
    background-position: 200px 0;
  }
`;

const pulse = keyframes`
  0%, 100% {
    transform: scale(1);
    opacity: 0.7;
  }
  50% {
    transform: scale(1.1);
    opacity: 1;
  }
`;

const rotate = keyframes`
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
`;

const float = keyframes`
  0%, 100% {
    transform: translateY(0px);
  }
  50% {
    transform: translateY(-10px);
  }
`;

const sparkle = keyframes`
  0%, 100% {
    opacity: 0;
    transform: scale(0.5) rotate(0deg);
  }
  50% {
    opacity: 1;
    transform: scale(1.2) rotate(180deg);
  }
`;

const BoosterCardBackSkeleton: FC = () => {
  return (
    <Box
      sx={{
        width: { xs: 280, md: 350 },
        height: { xs: 390, md: 490 },
        borderRadius: 3,
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        border: '10px solid #fff',
        borderColor: 'primary.main',
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 10px 20px rgba(0,0,0,0.2)',
        animation: `${pulse} 3s ease-in-out infinite`,
      }}
    >
      {/* Enhanced shimmer effect */}
      <Box
        sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          background: `linear-gradient(to right, transparent 0%, rgba(255,255,255,0.2) 50%, transparent 100%)`,
          animation: `${shimmer} 2s infinite`,
        }}
      />

      {/* Rotating border effect */}
      <Box
        sx={{
          position: 'absolute',
          top: -2,
          left: -2,
          right: -2,
          bottom: -2,
          borderRadius: 3,
          background: 'conic-gradient(from 0deg, transparent, rgba(255,255,255,0.3), transparent)',
          animation: `${rotate} 4s linear infinite`,
          zIndex: 1,
        }}
      />

      {/* Main card icon with enhanced animations */}
      <Box
        sx={{
          width: '60%',
          height: '60%',
          borderRadius: '50%',
          border: '5px dashed',
          borderColor: 'primary.contrastText',
          opacity: 0.8,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '4rem',
          color: 'primary.contrastText',
          animation: `${float} 2s ease-in-out infinite`,
          position: 'relative',
          zIndex: 2,
        }}
      >
        🎴
      </Box>

      {/* Sparkle particles */}
      {[...Array(8)].map((_, i) => (
        <Box
          key={i}
          sx={{
            position: 'absolute',
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: 'radial-gradient(circle, #fff, #42a5f5)',
            top: `${20 + (i % 4) * 15}%`,
            left: `${10 + (i % 2) * 80}%`,
            animation: `${sparkle} ${2 + (i * 0.3)}s ease-in-out infinite`,
            animationDelay: `${i * 0.2}s`,
            zIndex: 3,
          }}
        />
      ))}

      {/* Additional sparkle particles */}
      {[...Array(6)].map((_, i) => (
        <Box
          key={`extra-${i}`}
          sx={{
            position: 'absolute',
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: 'radial-gradient(circle, #ffd700, #ffed4e)',
            top: `${30 + (i % 3) * 20}%`,
            left: `${20 + (i % 2) * 60}%`,
            animation: `${sparkle} ${1.5 + (i * 0.4)}s ease-in-out infinite`,
            animationDelay: `${i * 0.4}s`,
            zIndex: 3,
          }}
        />
      ))}

      {/* Glowing center effect */}
      <Box
        sx={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          width: '40%',
          height: '40%',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(255,255,255,0.3), transparent)',
          transform: 'translate(-50%, -50%)',
          animation: `${pulse} 2s ease-in-out infinite`,
          zIndex: 1,
        }}
      />

      {/* Processing indicator */}
      <Box
        sx={{
          position: 'absolute',
          bottom: 20,
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          gap: 1,
          zIndex: 3,
        }}
      >
        {[...Array(3)].map((_, i) => (
          <Box
            key={i}
            sx={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: '#42a5f5',
              animation: `${pulse} 1.5s ease-in-out infinite`,
              animationDelay: `${i * 0.3}s`,
            }}
          />
        ))}
      </Box>
    </Box>
  );
};

export default BoosterCardBackSkeleton;
