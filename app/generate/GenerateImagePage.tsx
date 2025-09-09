'use client';

import React, { useState, useRef, useEffect } from 'react';
import { 
  Box, 
  Typography, 
  TextField, 
  Button, 
  Card, 
  CardContent, 
  CircularProgress, 
  Alert,
  Stack,
  Grid,
  Paper,
  IconButton,
  Divider,
  Avatar
} from '@mui/material';
import { 
  AutoAwesome, 
  Download, 
  Send, 
  Person, 
  SmartToy,
  FullscreenExit,
  Fullscreen
} from '@mui/icons-material';

interface ChatMessage {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
  timestamp: Date;
}

export default function GenerateImagePage() {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      type: 'assistant',
      content: 'Hello! I\'m your AI image generator. Describe the image you\'d like me to create, and I\'ll generate it for you using Google\'s Gemini 2.5 Flash.',
      timestamp: new Date(),
    }
  ]);
  const [error, setError] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<GeneratedImage | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const addChatMessage = (type: 'user' | 'assistant', content: string) => {
    const newMessage: ChatMessage = {
      id: Date.now().toString(),
      type,
      content,
      timestamp: new Date(),
    };
    setChatMessages(prev => [...prev, newMessage]);
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError('Please enter a prompt to generate an image');
      return;
    }

    const userPrompt = prompt.trim();
    setPrompt('');
    setIsGenerating(true);
    setError(null);

    // Add user message
    addChatMessage('user', userPrompt);

    try {
      const response = await fetch('/api/generate-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt: userPrompt }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate image');
      }

      const newImage: GeneratedImage = {
        id: Date.now().toString(),
        url: data.imageUrl,
        prompt: userPrompt,
        timestamp: new Date(),
      };

      setGeneratedImages(prev => [newImage, ...prev]);
      
      // Add assistant response
      addChatMessage('assistant', `I've generated your image: "${userPrompt}". You can find it in the gallery on the right!`);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred while generating the image';
      setError(errorMessage);
      addChatMessage('assistant', `Sorry, I encountered an error: ${errorMessage}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleKeyPress = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleGenerate();
    }
  };

  const handleDownload = async (imageUrl: string, prompt: string) => {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `generated-image-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to download image:', err);
    }
  };

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Typography 
          variant="h4" 
          component="h1"
          sx={{ 
            fontWeight: 700,
            background: 'linear-gradient(45deg, #1976d2, #9c27b0)',
            backgroundClip: 'text',
            textFillColor: 'transparent',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            textAlign: 'center'
          }}
        >
          AI Image Generator
        </Typography>
        <Typography variant="body2" color="text.secondary" textAlign="center">
          Powered by Google&apos;s Gemini 2.5 Flash
        </Typography>
      </Box>

      {/* Main Content */}
      <Box sx={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Chat Panel - Left Side */}
        <Box sx={{ 
          width: { xs: '100%', md: '50%' }, 
          display: 'flex', 
          flexDirection: 'column',
          borderRight: { md: '1px solid' },
          borderColor: { md: 'divider' }
        }}>
          {/* Chat Messages */}
          <Box sx={{ 
            flex: 1, 
            overflow: 'auto', 
            p: 2,
            display: 'flex',
            flexDirection: 'column',
            gap: 2
          }}>
            {chatMessages.map((message) => (
              <Box key={message.id} sx={{ 
                display: 'flex', 
                gap: 2,
                alignItems: 'flex-start',
                flexDirection: message.type === 'user' ? 'row-reverse' : 'row'
              }}>
                <Avatar sx={{ 
                  width: 32, 
                  height: 32,
                  bgcolor: message.type === 'user' ? 'primary.main' : 'secondary.main'
                }}>
                  {message.type === 'user' ? <Person /> : <SmartToy />}
                </Avatar>
                <Paper sx={{ 
                  p: 2, 
                  maxWidth: '80%',
                  bgcolor: message.type === 'user' ? 'primary.light' : 'grey.100',
                  color: message.type === 'user' ? 'primary.contrastText' : 'text.primary'
                }}>
                  <Typography variant="body2">
                    {message.content}
                  </Typography>
                  <Typography variant="caption" sx={{ 
                    opacity: 0.7, 
                    display: 'block',
                    mt: 0.5
                  }}>
                    {message.timestamp.toLocaleTimeString()}
                  </Typography>
                </Paper>
              </Box>
            ))}
            
            {isGenerating && (
              <Box sx={{ 
                display: 'flex', 
                gap: 2,
                alignItems: 'flex-start'
              }}>
                <Avatar sx={{ 
                  width: 32, 
                  height: 32,
                  bgcolor: 'secondary.main'
                }}>
                  <SmartToy />
                </Avatar>
                <Paper sx={{ 
                  p: 2, 
                  bgcolor: 'grey.100',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1
                }}>
                  <CircularProgress size={16} />
                  <Typography variant="body2">
                    Generating your image...
                  </Typography>
                </Paper>
              </Box>
            )}
            
            <div ref={chatEndRef} />
          </Box>

          {/* Error Display */}
          {error && (
            <Box sx={{ p: 2 }}>
              <Alert severity="error" onClose={() => setError(null)}>
                {error}
              </Alert>
            </Box>
          )}

          {/* Input Area */}
          <Box sx={{ 
            p: 2, 
            borderTop: '1px solid', 
            borderColor: 'divider',
            bgcolor: 'background.paper'
          }}>
            <Stack direction="row" spacing={1} alignItems="flex-end">
              <TextField
                ref={inputRef}
                fullWidth
                multiline
                maxRows={4}
                placeholder="Describe the image you want me to generate..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyPress={handleKeyPress}
                disabled={isGenerating}
                variant="outlined"
                size="small"
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 3,
                  }
                }}
              />
              <IconButton
                onClick={handleGenerate}
                disabled={isGenerating || !prompt.trim()}
                color="primary"
                sx={{ 
                  p: 1.5,
                  bgcolor: 'primary.main',
                  color: 'white',
                  '&:hover': { bgcolor: 'primary.dark' },
                  '&:disabled': { 
                    bgcolor: 'grey.300',
                    color: 'grey.500'
                  }
                }}
              >
                {isGenerating ? <CircularProgress size={20} color="inherit" /> : <Send />}
              </IconButton>
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
              Press Enter to send • Shift+Enter for new line
            </Typography>
          </Box>
        </Box>

        {/* Image Gallery - Right Side */}
        <Box sx={{ 
          width: { xs: '100%', md: '50%' }, 
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          overflow: 'hidden'
        }}>
          <Box sx={{ 
            p: 2, 
            borderBottom: '1px solid', 
            borderColor: 'divider',
            bgcolor: 'background.paper'
          }}>
            <Typography variant="h6" fontWeight={600}>
              Generated Images ({generatedImages.length})
            </Typography>
          </Box>

          <Box sx={{ 
            flex: 1, 
            overflow: 'auto', 
            p: 2,
            bgcolor: 'grey.50'
          }}>
            {generatedImages.length === 0 ? (
              <Box sx={{ 
                display: 'flex', 
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                height: '100%',
                textAlign: 'center',
                gap: 2
              }}>
                <AutoAwesome sx={{ fontSize: 64, color: 'grey.400' }} />
                <Typography variant="h6" color="text.secondary">
                  No images yet
                </Typography>
                <Typography variant="body2" color="text.disabled">
                  Start a conversation to generate your first image
                </Typography>
              </Box>
            ) : (
              <Grid container spacing={2}>
                {generatedImages.map((image) => (
                  <Grid item xs={12} sm={6} key={image.id}>
                    <Card 
                      sx={{ 
                        cursor: 'pointer',
                        transition: 'transform 0.2s',
                        '&:hover': { transform: 'scale(1.02)' }
                      }}
                      onClick={() => setSelectedImage(image)}
                    >
                      <Box
                        component="img"
                        src={image.url}
                        alt={image.prompt}
                        sx={{
                          width: '100%',
                          height: 200,
                          objectFit: 'cover',
                        }}
                      />
                      <CardContent sx={{ p: 1.5 }}>
                        <Typography 
                          variant="body2" 
                          color="text.secondary" 
                          sx={{
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            lineHeight: 1.2,
                          }}
                        >
                          {image.prompt}
                        </Typography>
                        <Stack direction="row" spacing={1} mt={1} justifyContent="space-between" alignItems="center">
                          <Typography variant="caption" color="text.disabled">
                            {image.timestamp.toLocaleTimeString()}
                          </Typography>
                          <IconButton
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDownload(image.url, image.prompt);
                            }}
                          >
                            <Download fontSize="small" />
                          </IconButton>
                        </Stack>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}
          </Box>
        </Box>
      </Box>

      {/* Mobile Image Gallery (Hidden on Desktop) */}
      <Box sx={{ 
        display: { xs: generatedImages.length > 0 ? 'block' : 'none', md: 'none' },
        borderTop: '1px solid',
        borderColor: 'divider',
        maxHeight: '40vh',
        overflow: 'auto'
      }}>
        <Box sx={{ p: 2 }}>
          <Typography variant="h6" gutterBottom>
            Generated Images ({generatedImages.length})
          </Typography>
          <Grid container spacing={2}>
            {generatedImages.map((image) => (
              <Grid item xs={6} key={image.id}>
                <Card>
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
                  <CardContent sx={{ p: 1 }}>
                    <Typography variant="caption" color="text.secondary" noWrap>
                      {image.prompt}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>
      </Box>

      {/* Image Modal for Full View */}
      {selectedImage && (
        <Box
          sx={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            bgcolor: 'rgba(0, 0, 0, 0.9)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1300,
            p: 2,
          }}
          onClick={() => setSelectedImage(null)}
        >
          <Box sx={{ position: 'relative', maxWidth: '90%', maxHeight: '90%' }}>
            <img
              src={selectedImage.url}
              alt={selectedImage.prompt}
              style={{
                maxWidth: '100%',
                maxHeight: '100%',
                objectFit: 'contain',
              }}
            />
            <IconButton
              sx={{
                position: 'absolute',
                top: -50,
                right: -50,
                color: 'white',
                bgcolor: 'rgba(0, 0, 0, 0.5)',
                '&:hover': { bgcolor: 'rgba(0, 0, 0, 0.7)' }
              }}
              onClick={() => setSelectedImage(null)}
            >
              <FullscreenExit />
            </IconButton>
          </Box>
        </Box>
      )}
    </Box>
  );
}