import { alpha } from '@mui/material/styles';

export const cardStyles = {
  container: {
    overflow: 'hidden',
    borderRadius: 4,
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    background: 'rgba(255, 255, 255, 0.95)',
    backdropFilter: 'blur(10px)',
    border: '1px solid rgba(0, 0, 0, 0.08)',
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
    transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
    cursor: 'pointer',
    '&:hover': {
      transform: 'translateY(-6px) scale(1.02)',
      boxShadow: '0 16px 40px rgba(0, 0, 0, 0.15)',
      border: '1px solid rgba(0, 0, 0, 0.12)',
    },
  },

  actionArea: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
    p: 0,
  },

  heroSection: (isHovered: boolean) => ({
    position: 'relative',
    height: 180,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    transition: 'all 0.3s ease',
    '&::before': {
      content: '""',
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'linear-gradient(45deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0) 100%)',
      zIndex: 1,
      transition: 'opacity 0.3s ease',
      opacity: isHovered ? 0.8 : 0.4,
    },
  }),

  emoji: (isEmojiHovered: boolean) => ({
    fontSize: 56,
    zIndex: 2,
    filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))',
    transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
    transform: isEmojiHovered ? 'scale(1.15) rotate(8deg)' : 'scale(1) rotate(0deg)',
  }),

  badgeContainer: (isHovered: boolean) => ({
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 3,
    transition: 'all 0.3s ease',
    transform: isHovered ? 'scale(1.05)' : 'scale(1)',
  }),

  badge: (cardTypeColor: string) => ({
    background: alpha(cardTypeColor, 0.9),
    color: 'white',
    fontWeight: 700,
    fontSize: '0.75rem',
    backdropFilter: 'blur(8px)',
    border: '1px solid rgba(255,255,255,0.2)',
    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
    transition: 'all 0.3s ease',
    '&:hover': {
      background: alpha(cardTypeColor, 1),
      transform: 'scale(1.05)',
    },
  }),

  content: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    p: 3,
    '&:last-child': { pb: 3 },
    transition: 'all 0.3s ease',
  },

  title: (cardTypeColor: string) => ({
    fontWeight: 800,
    mb: 2,
    minHeight: '2.5rem',
    display: 'flex',
    alignItems: 'center',
    color: 'text.primary',
    transition: 'color 0.3s ease',
    '&:hover': {
      color: cardTypeColor,
    },
  }),

  description: {
    mb: 1,
    minHeight: '2.5rem',
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    lineHeight: '1.4rem',
    color: 'text.secondary',
    fontWeight: 400,
    transition: 'color 0.3s ease',
  },

  cardTypeLabel: (isHovered: boolean, cardTypeColor: string) => ({
    display: 'block',
    mb: 2,
    minHeight: '1.5rem',
    fontWeight: 600,
    color: cardTypeColor,
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    fontSize: '0.875rem',
    transition: 'all 0.3s ease',
    transform: isHovered ? 'translateX(4px)' : 'translateX(0)',
  }),

  button: (cardTypeColor: string) => ({
    textTransform: 'none',
    fontWeight: 700,
    justifyContent: 'center',
    background: `linear-gradient(135deg, ${cardTypeColor}, ${alpha(cardTypeColor, 0.8)})`,
    height: 44,
    borderRadius: 2.5,
    fontSize: '0.95rem',
    boxShadow: `0 4px 16px ${alpha(cardTypeColor, 0.3)}`,
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    position: 'relative',
    overflow: 'hidden',
    '&::before': {
      content: '""',
      position: 'absolute',
      top: 0,
      left: '-100%',
      width: '100%',
      height: '100%',
      background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent)',
      transition: 'left 0.5s ease',
    },
    '&:hover': {
      background: `linear-gradient(135deg, ${alpha(cardTypeColor, 0.9)}, ${cardTypeColor})`,
      transform: 'translateY(-2px)',
      boxShadow: `0 8px 24px ${alpha(cardTypeColor, 0.5)}`,
      '&::before': {
        left: '100%',
      },
    },
    '&:active': {
      transform: 'translateY(0px)',
      transition: 'transform 0.1s ease',
    },
  }),
};
