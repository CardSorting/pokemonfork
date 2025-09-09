import React, { useState, useRef } from 'react';
import { 
  Box, 
  TextField, 
  IconButton, 
  Stack, 
  Typography, 
  CircularProgress 
} from '@mui/material';
import { Send } from '@mui/icons-material';

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  isGenerating: boolean;
  disabled?: boolean;
}

export const ChatInput: React.FC<ChatInputProps> = ({ 
  onSendMessage, 
  isGenerating, 
  disabled = false 
}) => {
  const [prompt, setPrompt] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSend = () => {
    if (!prompt.trim() || isGenerating || disabled) return;
    
    onSendMessage(prompt.trim());
    setPrompt('');
    inputRef.current?.focus();
  };

  const handleKeyPress = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  return (
    <Box sx={{ 
      p: 3, 
      borderTop: '1px solid rgba(255,255,255,0.2)',
      background: 'rgba(255, 255, 255, 0.8)',
      backdropFilter: 'blur(20px)'
    }}>
      <Stack direction="row" spacing={2} alignItems="flex-end">
        <TextField
          ref={inputRef}
          fullWidth
          multiline
          maxRows={4}
          placeholder="Describe your vision in detail..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyPress={handleKeyPress}
          disabled={isGenerating || disabled}
          variant="outlined"
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: '20px',
              background: 'rgba(255, 255, 255, 0.9)',
              backdropFilter: 'blur(10px)',
              border: '2px solid rgba(255,255,255,0.3)',
              '&:hover': {
                border: '2px solid rgba(25, 118, 210, 0.3)',
              },
              '&.Mui-focused': {
                border: '2px solid rgba(25, 118, 210, 0.5)',
                boxShadow: '0 0 20px rgba(25, 118, 210, 0.2)'
              }
            },
            '& .MuiOutlinedInput-notchedOutline': {
              border: 'none'
            }
          }}
        />
        <IconButton
          onClick={handleSend}
          disabled={isGenerating || !prompt.trim() || disabled}
          sx={{ 
            p: 2,
            background: prompt.trim() && !isGenerating && !disabled
              ? 'linear-gradient(45deg, #1976d2, #42a5f5)'
              : 'linear-gradient(45deg, #e0e0e0, #bdbdbd)',
            color: 'white',
            borderRadius: '16px',
            boxShadow: '0 4px 15px rgba(0,0,0,0.2)',
            transition: 'all 0.3s ease',
            '&:hover': { 
              transform: 'translateY(-2px)',
              boxShadow: '0 8px 25px rgba(0,0,0,0.3)',
              background: prompt.trim() && !isGenerating && !disabled
                ? 'linear-gradient(45deg, #1565c0, #1976d2)'
                : 'linear-gradient(45deg, #e0e0e0, #bdbdbd)'
            },
            '&:active': {
              transform: 'scale(0.95)'
            }
          }}
        >
          {isGenerating ? (
            <CircularProgress size={24} color="inherit" />
          ) : (
            <Send sx={{ 
              fontSize: 24,
              transition: 'transform 0.2s',
              transform: prompt.trim() ? 'translateX(2px)' : 'none'
            }} />
          )}
        </IconButton>
      </Stack>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mt={2}>
        <Typography variant="caption" color="text.secondary">
          Press Enter to send • Shift+Enter for new line
        </Typography>
        <Typography 
          variant="caption" 
          color={prompt.length > 450 ? 'error.main' : 'text.disabled'}
        >
          {prompt.length}/500
        </Typography>
      </Stack>
    </Box>
  );
};