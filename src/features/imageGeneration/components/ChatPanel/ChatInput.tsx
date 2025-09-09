import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  Chip,
  CircularProgress,
  Fade,
  IconButton,
  LinearProgress,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  AttachFile,
  AutoAwesome,
  EmojiEmotions,
  Lightbulb,
  Mic,
  Send,
} from '@mui/icons-material';

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  isGenerating: boolean;
  disabled?: boolean;
}

const SUGGESTION_PROMPTS = [
  'A photorealistic portrait of...',
  'A fantasy landscape with...',
  'Digital art style showing...',
  'Watercolor painting of...',
  'Cyberpunk scene featuring...',
];

export const ChatInput: React.FC<ChatInputProps> = ({
  onSendMessage,
  isGenerating,
  disabled = false,
}) => {
  const [prompt, setPrompt] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();

  const canSend = prompt.trim().length > 0 && !isGenerating && !disabled;
  const isNearLimit = prompt.length > 400;
  const isOverLimit = prompt.length > 500;

  useEffect(() => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    if (prompt.length > 0) {
      setIsTyping(true);
      typingTimeoutRef.current = setTimeout(() => {
        setIsTyping(false);
      }, 1000);
    } else {
      setIsTyping(false);
    }

    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [prompt]);

  const handleSend = () => {
    if (!canSend || isOverLimit) return;

    onSendMessage(prompt.trim());
    setPrompt('');
    setShowSuggestions(false);
    inputRef.current?.focus();
  };

  const handleKeyPress = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  const handleFocus = () => {
    setIsFocused(true);
    if (prompt.trim().length === 0) {
      setShowSuggestions(true);
    }
  };

  const handleBlur = () => {
    setIsFocused(false);
    // Delay hiding suggestions to allow clicking
    setTimeout(() => setShowSuggestions(false), 150);
  };

  const handleSuggestionClick = (suggestion: string) => {
    setPrompt(suggestion);
    setShowSuggestions(false);
    inputRef.current?.focus();
  };

  const getCharacterCountColor = () => {
    if (isOverLimit) return 'error.main';
    if (isNearLimit) return 'warning.main';
    return 'text.disabled';
  };

  return (
    <Box
      sx={{
        position: 'relative',
        p: 3,
        borderTop: '1px solid rgba(255,255,255,0.2)',
        background: 'rgba(255, 255, 255, 0.9)',
        backdropFilter: 'blur(25px)',
        transition: 'all 0.3s ease',
      }}
    >
      {/* Suggestions dropdown */}
      <Fade in={showSuggestions}>
        <Paper
          sx={{
            position: 'absolute',
            bottom: '100%',
            left: 24,
            right: 24,
            mb: 1,
            p: 2,
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(20px)',
            borderRadius: '16px',
            boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
            border: '1px solid rgba(0,0,0,0.05)',
            zIndex: 10,
          }}
        >
          <Stack spacing={1}>
            <Typography
              variant="subtitle2"
              color="text.secondary"
              sx={{ fontSize: '0.75rem', mb: 1 }}
            >
              <Lightbulb
                sx={{ fontSize: 14, mr: 0.5, verticalAlign: 'middle' }}
              />
              Try these prompts:
            </Typography>
            {SUGGESTION_PROMPTS.map((suggestion, index) => (
              <Chip
                key={index}
                label={suggestion}
                variant="outlined"
                size="small"
                clickable
                onClick={() => handleSuggestionClick(suggestion)}
                sx={{
                  justifyContent: 'flex-start',
                  '&:hover': {
                    backgroundColor: 'primary.light',
                    color: 'white',
                  },
                }}
              />
            ))}
          </Stack>
        </Paper>
      </Fade>

      {/* Progress bar for character limit */}
      {prompt.length > 300 && (
        <Box sx={{ mb: 2 }}>
          <LinearProgress
            variant="determinate"
            value={(prompt.length / 500) * 100}
            sx={{
              height: 3,
              borderRadius: 2,
              backgroundColor: 'rgba(0,0,0,0.1)',
              '& .MuiLinearProgress-bar': {
                backgroundColor: isOverLimit
                  ? 'error.main'
                  : isNearLimit
                  ? 'warning.main'
                  : 'primary.main',
                borderRadius: 2,
              },
            }}
          />
        </Box>
      )}

      <Stack direction="row" spacing={1.5} alignItems="flex-end">
        {/* Additional action buttons */}
        <Stack direction="column" spacing={0.5}>
          <Tooltip title="Voice input">
            <IconButton
              size="small"
              disabled={isGenerating}
              sx={{
                width: 36,
                height: 36,
                backgroundColor: 'rgba(255, 255, 255, 0.8)',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(0,0,0,0.05)',
                '&:hover': {
                  backgroundColor: 'rgba(255, 255, 255, 1)',
                  transform: 'scale(1.05)',
                },
              }}
            >
              <Mic sx={{ fontSize: 18, color: 'text.secondary' }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Attach file">
            <IconButton
              size="small"
              disabled={isGenerating}
              sx={{
                width: 36,
                height: 36,
                backgroundColor: 'rgba(255, 255, 255, 0.8)',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(0,0,0,0.05)',
                '&:hover': {
                  backgroundColor: 'rgba(255, 255, 255, 1)',
                  transform: 'scale(1.05)',
                },
              }}
            >
              <AttachFile sx={{ fontSize: 18, color: 'text.secondary' }} />
            </IconButton>
          </Tooltip>
        </Stack>

        {/* Main input field */}
        <TextField
          inputRef={inputRef}
          fullWidth
          multiline
          maxRows={6}
          minRows={1}
          placeholder="Describe your creative vision in vivid detail..."
          value={prompt}
          onChange={e => setPrompt(e.target.value)}
          onKeyDown={handleKeyPress}
          onFocus={handleFocus}
          onBlur={handleBlur}
          disabled={isGenerating || disabled}
          error={isOverLimit}
          variant="outlined"
          InputProps={{
            endAdornment: (
              <Stack direction="row" spacing={0.5} alignItems="center">
                {isTyping && (
                  <Box
                    sx={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      backgroundColor: 'success.main',
                      animation: 'pulse 1.5s ease-in-out infinite',
                      '@keyframes pulse': {
                        '0%, 100%': { opacity: 0.4, transform: 'scale(1)' },
                        '50%': { opacity: 1, transform: 'scale(1.2)' },
                      },
                    }}
                  />
                )}
                <Tooltip title="Add emoji">
                  <IconButton size="small" disabled={isGenerating}>
                    <EmojiEmotions
                      sx={{ fontSize: 20, color: 'text.secondary' }}
                    />
                  </IconButton>
                </Tooltip>
              </Stack>
            ),
          }}
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: '24px',
              background: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(15px)',
              border: isFocused
                ? '2px solid rgba(25, 118, 210, 0.6)'
                : '2px solid rgba(255,255,255,0.4)',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              '&:hover': {
                border: '2px solid rgba(25, 118, 210, 0.4)',
                transform: 'translateY(-1px)',
                boxShadow: '0 8px 25px rgba(0,0,0,0.08)',
              },
              '&.Mui-focused': {
                border: '2px solid rgba(25, 118, 210, 0.8)',
                boxShadow: '0 0 25px rgba(25, 118, 210, 0.15)',
                transform: 'translateY(-2px)',
              },
              '&.Mui-error': {
                border: '2px solid rgba(211, 47, 47, 0.6)',
                boxShadow: '0 0 25px rgba(211, 47, 47, 0.15)',
              },
              minHeight: 56,
              alignItems: 'flex-end',
              pb: 1,
            },
            '& .MuiOutlinedInput-notchedOutline': {
              border: 'none',
            },
            '& .MuiInputBase-input': {
              fontSize: '1rem',
              lineHeight: 1.5,
              py: 2,
              '&::placeholder': {
                color: 'text.secondary',
                opacity: 0.7,
              },
            },
          }}
        />

        {/* Send button */}
        <Tooltip
          title={
            canSend
              ? 'Send message'
              : isOverLimit
              ? 'Message too long'
              : 'Type a message'
          }
        >
          <Box>
            <IconButton
              onClick={handleSend}
              disabled={!canSend || isOverLimit}
              sx={{
                p: 2,
                width: 56,
                height: 56,
                background: canSend
                  ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                  : 'linear-gradient(135deg, #e0e0e0 0%, #bdbdbd 100%)',
                color: 'white',
                borderRadius: '20px',
                boxShadow: canSend
                  ? '0 6px 20px rgba(102, 126, 234, 0.4)'
                  : '0 4px 15px rgba(0,0,0,0.1)',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                position: 'relative',
                overflow: 'hidden',
                '&:hover': canSend
                  ? {
                      transform: 'translateY(-3px)',
                      boxShadow: '0 10px 30px rgba(102, 126, 234, 0.5)',
                      background:
                        'linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%)',
                    }
                  : {},
                '&:active': {
                  transform: canSend ? 'scale(0.95)' : 'none',
                },
                '&:before': canSend
                  ? {
                      content: '""',
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      background:
                        'linear-gradient(45deg, rgba(255,255,255,0.1) 0%, transparent 50%)',
                      transform: 'translateX(-100%)',
                      transition: 'transform 0.6s ease',
                    }
                  : {},
                '&:hover:before': canSend
                  ? {
                      transform: 'translateX(100%)',
                    }
                  : {},
              }}
            >
              {isGenerating ? (
                <CircularProgress
                  size={28}
                  sx={{
                    color: 'rgba(255,255,255,0.8)',
                    animation: 'spin 1s linear infinite',
                  }}
                />
              ) : (
                <Send
                  sx={{
                    fontSize: 28,
                    transition: 'all 0.2s ease',
                    transform: canSend ? 'translateX(2px)' : 'none',
                    filter: canSend
                      ? 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))'
                      : 'none',
                  }}
                />
              )}
              {canSend && (
                <AutoAwesome
                  sx={{
                    position: 'absolute',
                    top: 4,
                    right: 4,
                    fontSize: 12,
                    opacity: 0.7,
                    animation: 'sparkle 2s ease-in-out infinite',
                    '@keyframes sparkle': {
                      '0%, 100%': {
                        opacity: 0.7,
                        transform: 'rotate(0deg) scale(1)',
                      },
                      '50%': {
                        opacity: 1,
                        transform: 'rotate(180deg) scale(1.1)',
                      },
                    },
                  }}
                />
              )}
            </IconButton>
          </Box>
        </Tooltip>
      </Stack>

      {/* Status and info row */}
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        mt={2}
        sx={{
          opacity: isFocused ? 1 : 0.7,
          transition: 'opacity 0.2s ease',
        }}
      >
        <Stack direction="row" spacing={2} alignItems="center">
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ fontSize: '0.75rem' }}
          >
            <span style={{ fontWeight: 500 }}>⏎</span> Send •{' '}
            <span style={{ fontWeight: 500 }}>⇧⏎</span> New line
          </Typography>
          {isGenerating && (
            <Chip
              label="Generating..."
              size="small"
              sx={{
                height: 20,
                fontSize: '0.65rem',
                backgroundColor: 'info.light',
                color: 'info.contrastText',
                animation: 'pulse 2s ease-in-out infinite',
              }}
            />
          )}
        </Stack>

        <Typography
          variant="caption"
          color={getCharacterCountColor()}
          sx={{
            fontSize: '0.75rem',
            fontWeight: isNearLimit ? 600 : 400,
            transition: 'color 0.2s ease',
          }}
        >
          {prompt.length}/500
          {isOverLimit && <span style={{ marginLeft: 4 }}>• Too long</span>}
        </Typography>
      </Stack>
    </Box>
  );
};
