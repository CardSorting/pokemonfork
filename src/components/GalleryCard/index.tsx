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
    thumbs?: string[];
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
    if (card.cardEditorState) {
      setCardState(card.cardEditorState);
    } else {
      // Fallback for older cards
      setCardState({
        name: card.name,
        hitpoints: card.hitpoints || 100,
        supertypeId: 1,
        typeId: 11,
        subtypeId: 1,
        baseSetId: 1,
        illustrator: 'PlayMore TCG',
        ...(card.imageData?.generated?.[0] && {
          backgroundImg: { src: card.imageData.generated[0] },
        }),
      });
    }
  }, [card]);

  const getPrimaryImageUrl = (): string | undefined => {
    // Prefer explicit primaryImage if provided by summary API, otherwise fall back to imageData
    const anyCard: any = card as any;
    const thumb = anyCard.primaryThumb as string | undefined;
    if (thumb) return thumb;
    const primary = anyCard.primaryImage as string | undefined;
    if (primary) return primary;
    return (
      card.imageData?.dataUrl ||
      (Array.isArray(card.imageData?.generated) && card.imageData!.generated![0]) ||
      undefined
    );
  };

  const getThumbUrl = (): string | undefined => {
    const anyCard: any = card as any;
    const thumb = anyCard.primaryThumb as string | undefined;
    if (thumb) return thumb;
    if (Array.isArray(card.imageData?.thumbs) && card.imageData!.thumbs!.length > 0) {
      return card.imageData!.thumbs![0];
    }
    return undefined;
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
            aspectRatio: '747/1038',
            position: 'relative',
          }}
        >
          {getPrimaryImageUrl() ? (
            <picture>
              <source
                type="image/webp"
                srcSet={`${getThumbUrl() || getPrimaryImageUrl()} 200w, ${getPrimaryImageUrl()} 400w`}
                sizes="200px"
              />
              <img
                src={getPrimaryImageUrl()}
                alt={card.name}
                loading="lazy"
                decoding="async"
                fetchPriority="low"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  borderRadius: '10px',
                }}
              />
            </picture>
          ) : cardState ? (
            <CardOptionsProvider initialState={cardState}>
              <CardDisplay showFrame={true} disableParallax={true} />
            </CardOptionsProvider>
          ) : (
            <Box
              sx={{
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#f5f5f5',
                borderRadius: 2,
              }}
            >
              <Typography variant="body2" color="text.secondary">
                Loading...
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
