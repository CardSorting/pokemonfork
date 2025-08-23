'use client';

import { FC, useState, useMemo } from 'react';
import { 
  Box, 
  Typography,
  Collapse,
  IconButton,
  useTheme,
  useMediaQuery
} from '@mui/material';
import {
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon
} from '@mui/icons-material';

interface Move {
  name: string;
  damage?: string;
  damageAmount?: string | number;
  description?: string;
  energyCost?: Array<{ amount: number; typeId: number }>;
}

interface CardMovesProps {
  moves?: any;
}

const CardMoves: FC<CardMovesProps> = ({ moves }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [isExpanded, setIsExpanded] = useState(false);

  // Normalize moves data to handle different structures
  const normalizedMoves = useMemo(() => {
    if (!moves) return [];
    
    // If moves is an array, use it directly
    if (Array.isArray(moves)) {
      return moves.filter(move => move && move.name);
    }
    
    // If moves is an object with move1/move2 structure
    if (typeof moves === 'object') {
      const moveArray: Move[] = [];
      
      // Check for move1
      if (moves.move1 && moves.move1.name) {
        moveArray.push({
          name: moves.move1.name,
          damage: moves.move1.damage,
          damageAmount: moves.move1.damageAmount,
          description: moves.move1.description,
          energyCost: moves.move1.energyCost
        });
      }
      
      // Check for move2
      if (moves.move2 && moves.move2.name) {
        moveArray.push({
          name: moves.move2.name,
          damage: moves.move2.damage,
          damageAmount: moves.move2.damageAmount,
          description: moves.move2.description,
          energyCost: moves.move2.energyCost
        });
      }
      
      return moveArray;
    }
    
    return [];
  }, [moves]);

  if (normalizedMoves.length === 0) return null;

  const handleToggle = () => {
    setIsExpanded(!isExpanded);
  };

  return (
    <Box sx={{ mb: { xs: 2, sm: 2.5 } }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: 'pointer',
          p: { xs: 1.5, sm: 2 },
          borderRadius: 1,
          bgcolor: theme.palette.grey[50],
          border: `1px solid ${theme.palette.grey[200]}`,
          transition: 'all 0.2s ease',
          '&:hover': {
            bgcolor: theme.palette.grey[100],
            borderColor: theme.palette.grey[300]
          }
        }}
        onClick={handleToggle}
        role="button"
        tabIndex={0}
        aria-expanded={isExpanded}
        aria-label={`${isExpanded ? 'Hide' : 'Show'} card moves`}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleToggle();
          }
        }}
      >
        <Typography
          variant="subtitle2"
          sx={{
            fontWeight: 600,
            fontSize: { xs: '0.85rem', sm: '0.9rem' },
            color: theme.palette.text.primary
          }}
        >
          Moves ({normalizedMoves.length})
        </Typography>
        <IconButton
          size="small"
          sx={{
            transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.2s ease',
            color: theme.palette.text.secondary
          }}
          aria-label={isExpanded ? 'Hide moves' : 'Show moves'}
        >
          <ExpandMoreIcon />
        </IconButton>
      </Box>

      <Collapse in={isExpanded} timeout="auto">
        <Box
          sx={{
            mt: 1,
            p: { xs: 1.5, sm: 2 },
            bgcolor: theme.palette.grey[50],
            borderRadius: 1,
            border: `1px solid ${theme.palette.grey[200]}`
          }}
        >
          {normalizedMoves.map((move, index) => (
            <Box
              key={index}
              sx={{
                mb: index < normalizedMoves.length - 1 ? 2 : 0,
                p: { xs: 1.5, sm: 2 },
                bgcolor: 'white',
                borderRadius: 1,
                border: `1px solid ${theme.palette.grey[200]}`,
                transition: 'all 0.2s ease',
                '&:hover': {
                  borderColor: theme.palette.primary.main,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                }
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  mb: 1
                }}
              >
                <Typography
                  variant="body2"
                  sx={{
                    fontWeight: 600,
                    fontSize: { xs: '0.8rem', sm: '0.85rem' },
                    color: theme.palette.text.primary
                  }}
                >
                  {move.name}
                </Typography>
                {(move.damage || move.damageAmount) && (
                  <Typography
                    variant="caption"
                    sx={{
                      bgcolor: theme.palette.error.main,
                      color: 'white',
                      px: 1,
                      py: 0.5,
                      borderRadius: 1,
                      fontSize: { xs: '0.7rem', sm: '0.75rem' },
                      fontWeight: 600
                    }}
                  >
                    {move.damage || move.damageAmount}
                  </Typography>
                )}
              </Box>
              {move.description && (
                <Typography
                  variant="body2"
                  sx={{
                    fontSize: { xs: '0.75rem', sm: '0.8rem' },
                    color: theme.palette.text.secondary,
                    lineHeight: 1.4
                  }}
                >
                  {move.description}
                </Typography>
              )}
            </Box>
          ))}
        </Box>
      </Collapse>
    </Box>
  );
};

export default CardMoves;
