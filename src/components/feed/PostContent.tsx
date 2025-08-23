'use client';

import { FC } from 'react';
import { 
  Box, 
  Typography, 
  Stack
} from '@mui/material';
import { 
  CardDisplayWrapper, 
  normalizeCardData,
  CardData 
} from '@components/CardDisplayWrapper';

interface AnimatedCard extends CardData {
  animationUrl?: string;
  animationPrompt?: string;
  animatedAt?: string;
  createdAt: string;
  username?: string;
  userAvatar?: string;
  userId?: string;
  isPublic: boolean;
  likesCount: number;
  isLiked: boolean;
  isFollowedUser: boolean;
  rankingScore?: number;
  engagementVelocity?: number;
  contentFreshness?: number;
  creatorAuthority?: number;
}

interface PostContentProps {
  card: AnimatedCard;
  onCardClick: () => void;
}

const PostContent: FC<PostContentProps> = ({ card, onCardClick }) => {
  return (
    <>
      {/* Card Display Area */}
      <Box 
        sx={{ 
          position: 'relative',
          backgroundColor: 'grey.50',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          py: { xs: 3, md: 4 },
          cursor: 'pointer',
          transition: 'all 0.3s ease',
          '&:hover': {
            backgroundColor: 'grey.75',
            '& .card-wrapper': {
              transform: 'translateY(-2px)',
              boxShadow: '0 12px 40px rgba(0,0,0,0.15)'
            }
          }
        }}
        onClick={onCardClick}
      >
        <Box
          className="card-wrapper"
          sx={{
            width: { xs: '85%', sm: '350px' },
            maxWidth: 400,
            aspectRatio: '747/1038',
            position: 'relative',
            mx: 'auto',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            borderRadius: 3,
            overflow: 'hidden',
            boxShadow: '0 8px 24px rgba(0,0,0,0.12)'
          }}
        >
          <CardDisplayWrapper 
            card={card} 
            showFrame={true} 
            disableParallax={false}
            width="responsive"
          />
        </Box>
      </Box>

      {/* Post Content */}
      <Box sx={{ px: 3, py: 2 }}>
        <Typography variant="body2" sx={{ mb: 1.5, lineHeight: 1.5 }}>
          <Typography component="span" sx={{ fontWeight: 600, mr: 1 }}>
            {card.username || 'Anonymous'}
          </Typography>
          Just animated this amazing <strong>{card.name}</strong> {card.type} card! The details are incredible ✨
        </Typography>

        {/* Compact Card Stats */}
        <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mb: 2 }}>
          <Box sx={{ 
            bgcolor: 'primary.main', 
            color: 'white', 
            px: 1.5, 
            py: 0.5, 
            borderRadius: 2,
            fontSize: '0.75rem',
            fontWeight: 600
          }}>
            {card.type}
          </Box>
          {card.rarity && (
            <Box sx={{ 
              bgcolor: 'warning.main', 
              color: 'white', 
              px: 1.5, 
              py: 0.5, 
              borderRadius: 2,
              fontSize: '0.75rem',
              fontWeight: 600
            }}>
              {card.rarity}
            </Box>
          )}
          {card.hitpoints && (
            <Box sx={{ 
              bgcolor: 'error.main', 
              color: 'white', 
              px: 1.5, 
              py: 0.5, 
              borderRadius: 2,
              fontSize: '0.75rem',
              fontWeight: 600
            }}>
              {card.hitpoints} HP
            </Box>
          )}
        </Stack>

        {/* Moves Preview */}
        {card.moves && Object.values(card.moves).filter(Boolean).length > 0 && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1, fontSize: '0.85rem' }}>
              Signature moves:
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap">
              {Object.values(card.moves).filter(Boolean).slice(0, 2).map((move: any, index) => (
                <Box
                  key={index}
                  sx={{
                    bgcolor: 'grey.100',
                    px: 2,
                    py: 1,
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: 'grey.200'
                  }}
                >
                  <Typography variant="caption" sx={{ fontWeight: 600, fontSize: '0.8rem' }}>
                    {move.name}
                  </Typography>
                  {move.damageAmount && (
                    <Typography variant="caption" color="text.secondary" sx={{ ml: 1, fontSize: '0.75rem' }}>
                      {move.damageAmount} dmg
                    </Typography>
                  )}
                </Box>
              ))}
            </Stack>
          </Box>
        )}
        
        {card.animationPrompt && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1, fontSize: '0.8rem', fontStyle: 'italic' }}>
            Animation: "{card.animationPrompt.slice(0, 100)}{card.animationPrompt.length > 100 ? '...' : ''}"
          </Typography>
        )}
      </Box>
    </>
  );
};

export default PostContent;
