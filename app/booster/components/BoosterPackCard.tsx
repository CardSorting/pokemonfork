'use client';

import { FC, useState } from 'react';
import { Box, Card, CardActionArea, CardContent, Typography, Button, Chip } from '@mui/material';
import Link from 'next/link';
import { BoosterPack } from '../../../src/features/booster/packs';
import { getCardTypeLabel, getCardTypeColor } from '../utils/cardTypeUtils';
import { cardStyles } from '../styles/cardStyles';

interface BoosterPackCardProps {
  pack: BoosterPack;
  onClick?: () => void;
  index?: number;
}

const BoosterPackCard: FC<BoosterPackCardProps> = ({ pack, onClick, index = 0 }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isEmojiHovered, setIsEmojiHovered] = useState(false);

  const cardTypeColor = getCardTypeColor(pack.cardType);

  return (
    <Card
      sx={cardStyles.container}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <CardActionArea onClick={onClick} sx={cardStyles.actionArea}>
        {/* Hero Image Section */}
        <Box sx={{ ...cardStyles.heroSection(isHovered), background: pack.gradient }}>
          {/* Rarity Indicator */}
          <Box sx={cardStyles.rarityIndicator} />
          
          {/* Pack Number */}
          <Typography sx={cardStyles.packNumber}>
            #{String(index + 1).padStart(2, '0')}
          </Typography>

          <Box
            sx={cardStyles.emoji(isEmojiHovered)}
            onMouseEnter={() => setIsEmojiHovered(true)}
            onMouseLeave={() => setIsEmojiHovered(false)}
          >
            {pack.emoji || '🎴'}
          </Box>

          {/* Card Type Badge */}
          <Box sx={cardStyles.badgeContainer(isHovered)}>
            <Chip
              label={getCardTypeLabel(pack.cardType)}
              size="small"
              sx={cardStyles.badge(cardTypeColor)}
            />
          </Box>
        </Box>
      </CardActionArea>

      {/* Content Section */}
      <CardContent sx={cardStyles.content}>
        <Typography variant="h6" sx={cardStyles.title(cardTypeColor)}>
          {pack.name}
        </Typography>

        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
          {pack.description && (
            <Typography variant="body2" sx={cardStyles.description}>
              {pack.description}
            </Typography>
          )}

          <Typography variant="body2" sx={cardStyles.cardTypeLabel(isHovered, cardTypeColor)}>
            Reveals Art Inspired by {getCardTypeLabel(pack.cardType)}
          </Typography>
        </Box>

        {/* Action Button */}
        <Box sx={{ mt: 'auto', pt: 2 }}>
          <Button
            component={Link}
            href={`/booster/${pack.slug}`}
            variant="contained"
            fullWidth
            sx={cardStyles.button(cardTypeColor)}
          >
            Browse Packs
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
};

export default BoosterPackCard;
