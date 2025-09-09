import React from 'react';
import { Box } from '@mui/material';
import {
  AnimatedBackground,
  AppHeader,
  ChatPanel,
  ImageGallery,
  ImageModal,
  MobileGallery,
} from './components';
import { useImageGeneration } from './hooks';

export const ImageGenerationStudio: React.FC = () => {
  const {
    chatMessages,
    generatedImages,
    isGenerating,
    error,
    selectedImage,
    generateImage,
    setError,
    setSelectedImage,
    downloadImage,
    editImage,
  } = useImageGeneration();

  const handleSendMessage = async (message: string) => {
    await generateImage(message);
  };

  const handleClearError = () => {
    setError(null);
  };

  const handleImageClick = (image: typeof generatedImages[0]) => {
    setSelectedImage(image);
  };

  const handleCloseModal = () => {
    setSelectedImage(null);
  };

  return (
    <Box
      sx={{
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Animated Background */}
      <AnimatedBackground />

      {/* Header */}
      <AppHeader />

      {/* Main Content */}
      <Box
        sx={{
          display: 'flex',
          flex: 1,
          overflow: 'hidden',
          position: 'relative',
          zIndex: 1,
        }}
      >
        {/* Chat Panel - Left Side */}
        <ChatPanel
          messages={chatMessages}
          onSendMessage={handleSendMessage}
          isGenerating={isGenerating}
          error={error}
          onClearError={handleClearError}
        />

        {/* Image Gallery - Right Side (Desktop) */}
        <ImageGallery
          images={generatedImages}
          onImageClick={handleImageClick}
          onDownload={downloadImage}
          onEdit={editImage}
        />
      </Box>

      {/* Mobile Image Gallery */}
      <MobileGallery 
        images={generatedImages} 
        onImageClick={handleImageClick} 
        onEdit={editImage}
      />

      {/* Image Modal */}
      <ImageModal
        image={selectedImage}
        onClose={handleCloseModal}
        onDownload={downloadImage}
      />
    </Box>
  );
};
