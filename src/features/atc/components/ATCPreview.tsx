'use client';

import { FC } from 'react';
import { Box, Typography, styled } from '@mui/material';
import ImageIcon from '@mui/icons-material/Image';

interface ATCPreviewProps {
  imageUrl: string | null;
}

// ATC standard size is 2.5" x 3.5"
// Using a scale where 1 inch = 96px for web display
const ATC_WIDTH = 240; // 2.5 * 96
const ATC_HEIGHT = 336; // 3.5 * 96

const CardContainer = styled(Box)(({ theme }) => ({
  width: ATC_WIDTH,
  height: ATC_HEIGHT,
  borderRadius: theme.spacing(1.5),
  overflow: 'hidden',
  backgroundColor: '#ffffff',
  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.12), 0 2px 6px rgba(0, 0, 0, 0.08)',
  border: 'none',
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
}));

const PreviewImage = styled('img')({
  width: '100%',
  height: '100%',
  objectFit: 'cover',
  display: 'block',
});

const PlaceholderContainer = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  height: '100%',
  color: theme.palette.grey[400],
  backgroundColor: theme.palette.grey[50],
}));

const PlaceholderIcon = styled(ImageIcon)(({ theme }) => ({
  fontSize: 48,
  marginBottom: theme.spacing(1),
  color: theme.palette.grey[300],
}));

const ATCPreview: FC<ATCPreviewProps> = ({ imageUrl }) => {
  return (
    <Box display="flex" flexDirection="column" alignItems="center" gap={2}>
      <CardContainer>
        {imageUrl ? (
          <PreviewImage src={imageUrl} alt="ATC Preview" />
        ) : (
          <PlaceholderContainer>
            <PlaceholderIcon />
            <Typography
              variant="caption"
              color="text.secondary"
              textAlign="center"
            >
              Upload an image to preview your Artist Trading Card
            </Typography>
          </PlaceholderContainer>
        )}
      </CardContainer>

      <Typography variant="caption" color="text.secondary" textAlign="center">
        Standard ATC Size: 2.5&quot; × 3.5&quot;
      </Typography>
    </Box>
  );
};

export default ATCPreview;
