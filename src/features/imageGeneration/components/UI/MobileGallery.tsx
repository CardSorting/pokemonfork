import React, { useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Edit, PhotoCamera } from '@mui/icons-material';
import type { GeneratedImage } from '../../types';

interface MobileGalleryProps {
  images: GeneratedImage[];
  onImageClick: (image: GeneratedImage) => void;
  onEdit?: (imageUrl: string, editPrompt: string) => void;
}

export const MobileGallery: React.FC<MobileGalleryProps> = ({
  images,
  onImageClick,
  onEdit,
}) => {
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editPrompt, setEditPrompt] = useState('');
  const [selectedImageForEdit, setSelectedImageForEdit] =
    useState<GeneratedImage | null>(null);

  const handleEditClick = (e: React.MouseEvent, image: GeneratedImage) => {
    e.stopPropagation();
    setSelectedImageForEdit(image);
    setEditDialogOpen(true);
  };

  const handleEditSubmit = () => {
    if (editPrompt.trim() && onEdit && selectedImageForEdit) {
      onEdit(selectedImageForEdit.url, editPrompt.trim());
      setEditDialogOpen(false);
      setEditPrompt('');
      setSelectedImageForEdit(null);
    }
  };

  const handleEditCancel = () => {
    setEditDialogOpen(false);
    setEditPrompt('');
    setSelectedImageForEdit(null);
  };

  if (images.length === 0) return null;

  return (
    <Paper
      elevation={0}
      sx={{
        display: { xs: 'block', md: 'none' },
        borderTop: '1px solid rgba(255,255,255,0.2)',
        maxHeight: '40vh',
        overflow: 'auto',
        background: 'rgba(255, 255, 255, 0.95)',
        backdropFilter: 'blur(20px)',
        position: 'relative',
        zIndex: 1,
      }}
    >
      <Box sx={{ p: 3 }}>
        <Stack direction="row" alignItems="center" spacing={2} mb={2}>
          <Avatar
            sx={{
              bgcolor: 'secondary.main',
              background: 'linear-gradient(45deg, #f50057, #ff4081)',
              width: 24,
              height: 24,
            }}
          >
            <PhotoCamera sx={{ fontSize: 16 }} />
          </Avatar>
          <Typography variant="h6" fontWeight={600}>
            Gallery ({images.length})
          </Typography>
        </Stack>
        <Grid container spacing={2}>
          {images.map((image, index) => (
            <Grid item xs={6} key={image.id}>
              <Card
                elevation={0}
                sx={{
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  background: 'rgba(255, 255, 255, 0.9)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255,255,255,0.3)',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  animation: `slideUp 0.4s ease-out ${index * 0.1}s both`,
                  position: 'relative',
                  '@keyframes slideUp': {
                    from: {
                      opacity: 0,
                      transform: 'translateY(30px) scale(0.95)',
                    },
                    to: {
                      opacity: 1,
                      transform: 'translateY(0) scale(1)',
                    },
                  },
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: '0 10px 20px rgba(0,0,0,0.15)',
                  },
                }}
                onClick={() => onImageClick(image)}
              >
                <Box sx={{ position: 'relative' }}>
                  <Box
                    component="img"
                    src={image.url}
                    alt={image.prompt}
                    sx={{
                      width: '100%',
                      height: 120,
                      objectFit: 'cover',
                    }}
                  />
                  {onEdit && (
                    <IconButton
                      onClick={e => handleEditClick(e, image)}
                      sx={{
                        position: 'absolute',
                        top: 4,
                        right: 4,
                        background: 'rgba(0, 0, 0, 0.6)',
                        color: 'white',
                        width: 24,
                        height: 24,
                        '&:hover': {
                          background: 'rgba(0, 0, 0, 0.8)',
                        },
                      }}
                    >
                      <Edit sx={{ fontSize: 14 }} />
                    </IconButton>
                  )}
                </Box>
                <CardContent sx={{ p: 1.5 }}>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      lineHeight: 1.2,
                      fontSize: '0.7rem',
                    }}
                  >
                    {image.prompt}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* Edit Dialog */}
      <Dialog
        open={editDialogOpen}
        onClose={handleEditCancel}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: '16px',
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(20px)',
          },
        }}
      >
        <DialogTitle
          sx={{
            background: 'linear-gradient(45deg, #1976d2, #9c27b0)',
            color: 'white',
            fontWeight: 600,
          }}
        >
          Edit Image
        </DialogTitle>
        <DialogContent sx={{ p: 3 }}>
          {selectedImageForEdit && (
            <Box sx={{ mb: 2 }}>
              <Box
                component="img"
                src={selectedImageForEdit.url}
                alt="Image to edit"
                sx={{
                  width: '100%',
                  maxHeight: 200,
                  objectFit: 'cover',
                  borderRadius: '8px',
                  mb: 2,
                }}
              />
            </Box>
          )}
          <TextField
            fullWidth
            multiline
            rows={3}
            label="Describe how you want to edit this image"
            placeholder="e.g., Add a sunset in the background, change the colors to blue, add a cat..."
            value={editPrompt}
            onChange={e => setEditPrompt(e.target.value)}
            variant="outlined"
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: '12px',
              },
            }}
          />
        </DialogContent>
        <DialogActions sx={{ p: 3, gap: 1 }}>
          <Button
            onClick={handleEditCancel}
            variant="outlined"
            sx={{
              borderRadius: '8px',
              textTransform: 'none',
              fontWeight: 500,
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleEditSubmit}
            variant="contained"
            disabled={!editPrompt.trim()}
            sx={{
              borderRadius: '8px',
              textTransform: 'none',
              fontWeight: 500,
              background: 'linear-gradient(45deg, #1976d2, #9c27b0)',
              '&:hover': {
                background: 'linear-gradient(45deg, #1565c0, #7b1fa2)',
              },
            }}
          >
            Edit Image
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
};
