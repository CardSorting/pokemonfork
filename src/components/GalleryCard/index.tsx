'use client';

import { FC, useEffect, useState } from 'react';
import { 
  Box, 
  Card, 
  CardContent, 
  CardActions,
  Button,
  Typography,
  Chip,
  useTheme,
  IconButton,
  Tooltip
} from '@mui/material';
import { Share as ShareIcon, Visibility as VisibilityIcon } from '@mui/icons-material';
import { useRouter } from 'next/navigation';
import { CardOptionsProvider } from '@cardEditor/cardOptions';
import { CardOptionsContext } from '@cardEditor/cardOptions/Context';
import CardDisplay from '@cardEditor/cardStyles/components/CardDisplay';

interface UserCard {
  id: number;
  name: string;
  type: string;
  subtype?: string;
  supertype: string;
  rarity?: string;
  hitpoints?: number;
  isPublic: boolean;
  imageData?: {
    dataUrl?: string;
    width?: number;
    height?: number;
    generated?: string[];
  };
  cardEditorState?: any;
  createdAt: string;
}

interface GalleryCardProps {
  card: UserCard;
  onShare?: (card: UserCard) => void;
}

const GalleryCard: FC<GalleryCardProps> = ({ card, onShare }) => {
  const theme = useTheme();
  const router = useRouter();
  const [cardState, setCardState] = useState<any>(null);

  useEffect(() => {
    // Restore card editor state from database
    if (card.cardEditorState) {
      console.log('Loading card editor state for card:', card.name, card.cardEditorState);
      // Ensure backgroundImg is properly set from generated images if available
      const stateWithImage = {
        ...card.cardEditorState,
        ...(card.imageData?.generated?.[0] && !card.cardEditorState.backgroundImg?.src && {
          backgroundImg: {
            src: card.imageData.generated[0]
          }
        })
      };
      console.log('Final state with image:', stateWithImage);
      setCardState(stateWithImage);
    } else {
      console.log('No cardEditorState found, using fallback for card:', card.name);
      // Fallback: create basic state from available card data
      setCardState({
        name: card.name,
        hitpoints: card.hitpoints || 100,
        supertypeId: 1, // Pokemon
        typeId: 11, // Colorless
        subtypeId: 1, // Basic
        hasAbility: false,
        hasMove2: false,
        baseSetId: 1,
        illustrator: 'PlayMore TCG',
        cardNumber: '001',
        totalInSet: '150',
        ...(card.imageData?.generated?.[0] && {
          backgroundImg: {
            src: card.imageData.generated[0]
          }
        })
      });
    }
  }, [card]);

  const getPrimaryImageUrl = (): string | undefined => {
    return (
      card.imageData?.dataUrl ||
      (Array.isArray(card.imageData?.generated) && card.imageData!.generated![0]) ||
      undefined
    );
  };

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent card click navigation
    if (onShare) {
      onShare(card);
    }
  };

  const handleCardClick = () => {
    router.push(`/gallery/${card.id}`);
  };

  const handleViewDetails = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent card click navigation
    router.push(`/gallery/${card.id}`);
  };

  if (!cardState) {
    return (
      <Card 
        sx={{ 
          height: '100%', 
          display: 'flex', 
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: 400
        }}
      >
        <Typography variant="body2" color="text.secondary">
          Loading card...
        </Typography>
      </Card>
    );
  }

  return (
    <Card 
      onClick={handleCardClick}
      sx={{ 
        height: '100%', 
        display: 'flex', 
        flexDirection: 'column',
        cursor: 'pointer',
        transition: 'transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: theme.shadows[12],
        },
        overflow: 'visible'
      }}
    >
      {/* Card Display Container */}
      <Box 
        sx={{ 
          p: 2,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: 300,
          backgroundColor: '#f8f9fa'
        }}
      >
        <Box
          sx={{
            width: 200,
            maxWidth: 200,
            aspectRatio: `747/1038`, // Card aspect ratio
          }}
        >
          {(() => {
            console.log('Card imageData for', card.name, ':', card.imageData);
            console.log('Has dataUrl:', !!card.imageData?.dataUrl);
            console.log('Has generated images:', card.imageData?.generated?.length);
            
            if (card.imageData?.dataUrl) {
              console.log('Rendering with dataUrl');
              return (
                // Show the final rendered card if available (preferred)
                <Box
                  component="img"
                  src={card.imageData.dataUrl}
                  alt={card.name}
                  sx={{
                    width: '100%',
                    height: 'auto',
                    borderRadius: 2,
                    boxShadow: theme.shadows[4],
                    objectFit: 'contain'
                  }}
                />
              );
            } else {
              console.log('Rendering with CardDisplay and state:', cardState);
              return (
                // Render live card using CardDisplay with proper frame and state
                <CardOptionsProvider initialState={cardState}>
                  <CardDisplay showFrame={true} disableParallax={true} />
                </CardOptionsProvider>
              );
            }
          })()}
        </Box>
      </Box>

      {/* Card Info */}
      <CardContent sx={{ flexGrow: 1, pt: 1 }}>
        <Typography variant="h6" component="h2" gutterBottom>
          {card.name}
        </Typography>
        
        <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
          <Chip 
            label={card.supertype} 
            size="small" 
            color="primary" 
            variant="outlined" 
          />
          <Chip 
            label={card.type} 
            size="small" 
            color="secondary" 
            variant="outlined" 
          />
          {card.subtype && (
            <Chip 
              label={card.subtype} 
              size="small" 
              variant="outlined" 
            />
          )}
          <Chip 
            label={card.isPublic ? "Public" : "Private"} 
            size="small" 
            color={card.isPublic ? "success" : "default"}
            variant={card.isPublic ? "filled" : "outlined"}
          />
        </Box>

        {card.hitpoints && (
          <Typography variant="body2" color="text.secondary">
            HP: {card.hitpoints}
          </Typography>
        )}
        
        {card.rarity && (
          <Typography variant="body2" color="text.secondary">
            Rarity: {card.rarity}
          </Typography>
        )}

        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
          Created: {new Date(card.createdAt).toLocaleDateString()}
        </Typography>
      </CardContent>
      
      {/* Actions */}
      <CardActions sx={{ pt: 1 }}>
        <Button 
          size="small" 
          onClick={handleViewDetails}
          startIcon={<VisibilityIcon />}
          variant="contained"
          fullWidth
          sx={{ mr: 1 }}
        >
          View Details
        </Button>
        <Tooltip title="Share Card">
          <IconButton 
            onClick={handleShare}
            disabled={!getPrimaryImageUrl()}
            color="primary"
            size="small"
          >
            <ShareIcon />
          </IconButton>
        </Tooltip>
      </CardActions>
    </Card>
  );
};

export default GalleryCard;