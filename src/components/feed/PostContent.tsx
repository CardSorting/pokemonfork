'use client';

import { FC } from 'react';
import { 
  Box, 
  Typography, 
  Stack,
  useTheme,
  useMediaQuery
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
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.down('md'));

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
          py: { xs: 2, sm: 3, md: 4 },
          cursor: 'pointer',
          transition: 'all 0.3s ease',
          '&:hover': {
            backgroundColor: 'grey.75',
            '& .card-wrapper': {
              transform: 'translateY(-2px)',
              boxShadow: '0 12px 40px rgba(0,0,0,0.15)'
            }
          },
          '&:active': {
            backgroundColor: 'grey.100',
            '& .card-wrapper': {
              transform: 'translateY(0px)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
            }
          }
        }}
        onClick={onCardClick}
      >
        <Box
          className="card-wrapper"
          sx={{
            width: { 
              xs: '90%', 
              sm: '85%', 
              md: '350px' 
            },
            maxWidth: { xs: 320, sm: 350, md: 400 },
            aspectRatio: '747/1038',
            position: 'relative',
            mx: 'auto',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            borderRadius: { xs: 2, sm: 3 },
            overflow: 'hidden',
            boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
            touchAction: 'manipulation' // Better touch performance
          }}
        >
          <CardDisplayWrapper 
            card={card} 
            showFrame={true} 
            disableParallax={isMobile} // Disable parallax on mobile for better performance
            width="responsive"
          />
        </Box>
      </Box>

      {/* Post Content */}
      <Box sx={{ px: { xs: 2, sm: 3 }, py: { xs: 1.5, sm: 2 } }}>
        <Typography 
          variant="body2" 
          sx={{ 
            mb: { xs: 1, sm: 1.5 }, 
            lineHeight: { xs: 1.4, sm: 1.5 },
            fontSize: { xs: '0.875rem', sm: '1rem' }
          }}
        >
          <Typography 
            component="span" 
            sx={{ 
              fontWeight: 600, 
              mr: { xs: 0.5, sm: 1 },
              fontSize: { xs: '0.875rem', sm: '1rem' }
            }}
          >
            {card.username || 'Anonymous'}
          </Typography>
          Just animated this amazing <strong>{card.name}</strong> {card.type} card! The details are incredible ✨
        </Typography>

        {/* Compact Card Stats */}
        <Stack 
          direction="row" 
          spacing={{ xs: 0.5, sm: 1 }} 
          flexWrap="wrap" 
          sx={{ 
            mb: { xs: 1.5, sm: 2 },
            gap: { xs: 0.5, sm: 1 }
          }}
        >
          <Box sx={{ 
            bgcolor: 'primary.main', 
            color: 'white', 
            px: { xs: 1, sm: 1.5 }, 
            py: { xs: 0.25, sm: 0.5 }, 
            borderRadius: { xs: 1.5, sm: 2 },
            fontSize: { xs: '0.7rem', sm: '0.75rem' },
            fontWeight: 600,
            lineHeight: 1.2
          }}>
            {card.type}
          </Box>
          {card.rarity && (
            <Box sx={{ 
              bgcolor: 'warning.main', 
              color: 'white', 
              px: { xs: 1, sm: 1.5 }, 
              py: { xs: 0.25, sm: 0.5 }, 
              borderRadius: { xs: 1.5, sm: 2 },
              fontSize: { xs: '0.7rem', sm: '0.75rem' },
              fontWeight: 600,
              lineHeight: 1.2
            }}>
              {card.rarity}
            </Box>
          )}
          {card.hitpoints && (
            <Box sx={{ 
              bgcolor: 'error.main', 
              color: 'white', 
              px: { xs: 1, sm: 1.5 }, 
              py: { xs: 0.25, sm: 0.5 }, 
              borderRadius: { xs: 1.5, sm: 2 },
              fontSize: { xs: '0.7rem', sm: '0.75rem' },
              fontWeight: 600,
              lineHeight: 1.2
            }}>
              {card.hitpoints} HP
            </Box>
          )}
        </Stack>

        {/* Moves Preview */}
        {card.moves && Object.values(card.moves).filter(Boolean).length > 0 && (
          <Box sx={{ mb: { xs: 1.5, sm: 2 } }}>
            <Typography 
              variant="body2" 
              color="text.secondary" 
              sx={{ 
                mb: { xs: 0.5, sm: 1 }, 
                fontSize: { xs: '0.8rem', sm: '0.85rem' },
                fontWeight: 500
              }}
            >
              Signature moves:
            </Typography>
            <Stack 
              direction="row" 
              spacing={{ xs: 0.5, sm: 1 }} 
              flexWrap="wrap"
              sx={{ gap: { xs: 0.5, sm: 1 } }}
            >
              {Object.values(card.moves).filter(Boolean).slice(0, 2).map((move: any, index) => (
                <Box
                  key={index}
                  sx={{
                    bgcolor: 'grey.100',
                    px: { xs: 1.5, sm: 2 },
                    py: { xs: 0.5, sm: 1 },
                    borderRadius: { xs: 1.5, sm: 2 },
                    border: '1px solid',
                    borderColor: 'grey.200',
                    minWidth: { xs: 'auto', sm: 'fit-content' }
                  }}
                >
                  <Typography 
                    variant="caption" 
                    sx={{ 
                      fontWeight: 600, 
                      fontSize: { xs: '0.75rem', sm: '0.8rem' },
                      lineHeight: 1.2
                    }}
                  >
                    {move.name}
                  </Typography>
                  {move.damageAmount && (
                    <Typography 
                      variant="caption" 
                      color="text.secondary" 
                      sx={{ 
                        ml: { xs: 0.5, sm: 1 }, 
                        fontSize: { xs: '0.7rem', sm: '0.75rem' } 
                      }}
                    >
                      {move.damageAmount} dmg
                    </Typography>
                  )}
                </Box>
              ))}
            </Stack>
          </Box>
        )}
        
        {card.animationPrompt && (
          <Typography 
            variant="body2" 
            color="text.secondary" 
            sx={{ 
              mt: { xs: 0.5, sm: 1 }, 
              fontSize: { xs: '0.75rem', sm: '0.8rem' }, 
              fontStyle: 'italic',
              lineHeight: 1.4
            }}
          >
            Animation: "{card.animationPrompt.slice(0, isMobile ? 80 : 100)}{card.animationPrompt.length > (isMobile ? 80 : 100) ? '...' : ''}"
          </Typography>
        )}
      </Box>
    </>
  );
};

export default PostContent;
