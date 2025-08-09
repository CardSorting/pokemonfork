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
    console.log('=== GalleryCard Debug Info ===');
    console.log('Card ID:', card.id);
    console.log('Card Name:', card.name);
    console.log('Has cardEditorState:', !!card.cardEditorState);
    console.log('cardEditorState keys:', card.cardEditorState ? Object.keys(card.cardEditorState) : 'none');
    console.log('Has imageData:', !!card.imageData);
    console.log('imageData structure:', card.imageData ? {
      hasDataUrl: !!card.imageData.dataUrl,
      dataUrlLength: card.imageData.dataUrl ? card.imageData.dataUrl.length : 0,
      hasGenerated: !!card.imageData.generated,
      generatedCount: Array.isArray(card.imageData.generated) ? card.imageData.generated.length : 0,
      width: card.imageData.width,
      height: card.imageData.height
    } : 'none');
    console.log('Full card object:', JSON.stringify(card, null, 2));
    
    // Restore card editor state from database
    if (card.cardEditorState) {
      console.log('Using cardEditorState for card:', card.name);
      
      // Create a complete state by merging defaults with saved state
      const completeState = {
        // Start with all defaults
        name: '',
        subname: '',
        backgroundImg: undefined,
        imgLayer1: undefined,
        imgLayer2: undefined,
        customSetIconSrc: undefined,
        prevolveImgSrc: undefined,
        customTypeImgSrc: undefined,
        typeImgAmount: 1,
        cardNumber: '',
        totalInSet: '',
        hitpoints: '',
        illustrator: '',
        weaknessAmount: 2,
        resistanceAmount: 30,
        retreatCost: 1,
        prevolveName: undefined,
        dexStats: '',
        dexEntry: '',
        description: '',
        hasAbility: false,
        ability: {
          name: '',
          description: '',
        },
        move1: {
          name: '',
          description: '',
          damageAmount: '',
          damageModifier: undefined,
          energyCost: [],
        },
        hasMove2: true,
        move2: {
          name: '',
          description: '',
          damageAmount: '',
          damageModifier: undefined,
          energyCost: [],
        },
        // Relations
        baseSetId: 1,
        supertypeId: 1,
        typeId: 1,
        subtypeId: 1,
        rarityId: undefined,
        variationId: undefined,
        weaknessTypeId: 3,
        resistanceTypeId: undefined,
        setIconId: 1,
        rotationIconId: 1,
        rarityIconId: 1,
        typeImgId: 11,
        
        // Override with saved state
        ...card.cardEditorState,
        
        // Ensure background image is set from generated images
        ...(card.imageData?.generated?.[0] && {
          backgroundImg: {
            src: card.imageData.generated[0]
          }
        })
      };
      
      console.log('Complete reconstructed state:', completeState);
      setCardState(completeState);
    } else {
      console.log('No cardEditorState, using fallback for card:', card.name);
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
          {cardState ? (
            // TEMPORARILY: Always render live card using CardDisplay - ignore dataUrl for debugging
            <CardOptionsProvider initialState={cardState}>
              <CardDisplay showFrame={true} disableParallax={true} />
            </CardOptionsProvider>
          ) : (
            // Loading placeholder
            <Box
              sx={{
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#f5f5f5',
                borderRadius: 2,
                minHeight: 280
              }}
            >
              <Typography variant="body2" color="text.secondary">
                Loading card...
              </Typography>
            </Box>
          )}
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