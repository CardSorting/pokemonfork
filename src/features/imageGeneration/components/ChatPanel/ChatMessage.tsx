import React, { useState } from 'react';
import {
  Avatar,
  Box,
  Chip,
  Fade,
  IconButton,
  Paper,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import {
  CheckCircle,
  ContentCopy,
  MoreVert,
  Person,
  SmartToy,
} from '@mui/icons-material';
import type { ChatMessage as ChatMessageType } from '../../types';

interface ChatMessageProps {
  message: ChatMessageType;
  index: number;
  isLatest?: boolean;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({
  message,
  index,
  isLatest = false,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [copied, setCopied] = useState(false);
  const theme = useTheme();

  const handleCopyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const getStatusIcon = () => {
    if (message.type === 'assistant') return null;
    return (
      <Tooltip title="Delivered">
        <CheckCircle
          sx={{
            fontSize: 12,
            color: 'rgba(255,255,255,0.7)',
            ml: 0.5,
          }}
        />
      </Tooltip>
    );
  };

  return (
    <Box
      sx={{
        display: 'flex',
        gap: 1.5,
        alignItems: 'flex-end',
        flexDirection: message.type === 'user' ? 'row-reverse' : 'row',
        animation: `slideIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) ${
          index * 0.1
        }s both`,
        '@keyframes slideIn': {
          from: {
            opacity: 0,
            transform:
              message.type === 'user'
                ? 'translateX(30px) scale(0.8)'
                : 'translateX(-30px) scale(0.8)',
          },
          to: {
            opacity: 1,
            transform: 'translateX(0) scale(1)',
          },
        },
        mb: 2,
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Avatar with enhanced styling */}
      <Box
        sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
      >
        <Avatar
          sx={{
            width: 38,
            height: 38,
            background:
              message.type === 'user'
                ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                : 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
            boxShadow: isLatest
              ? '0 0 20px rgba(102, 126, 234, 0.4)'
              : '0 4px 15px rgba(0,0,0,0.2)',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            border: '2px solid rgba(255, 255, 255, 0.3)',
            '&:hover': {
              transform: 'scale(1.1)',
              boxShadow: '0 8px 25px rgba(0,0,0,0.25)',
            },
          }}
        >
          {message.type === 'user' ? (
            <Person sx={{ fontSize: 20 }} />
          ) : (
            <SmartToy sx={{ fontSize: 20 }} />
          )}
        </Avatar>

        {/* Status indicator dot */}
        {message.type === 'assistant' && (
          <Box
            sx={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: 'linear-gradient(45deg, #4caf50, #66bb6a)',
              mt: 0.5,
              animation: isLatest ? 'pulse 2s ease-in-out infinite' : 'none',
              '@keyframes pulse': {
                '0%, 100%': { opacity: 0.6, transform: 'scale(1)' },
                '50%': { opacity: 1, transform: 'scale(1.2)' },
              },
            }}
          />
        )}
      </Box>

      {/* Message container */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: message.type === 'user' ? 'flex-end' : 'flex-start',
          maxWidth: '75%',
          minWidth: 100,
        }}
      >
        {/* Message bubble */}
        <Paper
          elevation={0}
          sx={{
            p: 3,
            position: 'relative',
            background:
              message.type === 'user'
                ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                : 'rgba(255, 255, 255, 0.95)',
            color: message.type === 'user' ? 'white' : 'text.primary',
            borderRadius:
              message.type === 'user'
                ? '20px 20px 6px 20px'
                : '20px 20px 20px 6px',
            boxShadow: isHovered
              ? '0 12px 40px rgba(0,0,0,0.15)'
              : '0 6px 25px rgba(0,0,0,0.08)',
            backdropFilter: 'blur(20px)',
            border:
              message.type === 'user' ? 'none' : '1px solid rgba(0,0,0,0.05)',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            transform: isHovered ? 'translateY(-2px)' : 'translateY(0)',
            '&:before': {
              content: '""',
              position: 'absolute',
              bottom: -1,
              [message.type === 'user' ? 'right' : 'left']: 15,
              width: 0,
              height: 0,
              border:
                message.type === 'user'
                  ? '8px solid transparent'
                  : '8px solid transparent',
              borderTopColor:
                message.type === 'user'
                  ? theme.palette.primary.main
                  : 'rgba(255, 255, 255, 0.95)',
              borderBottomWidth: 0,
              marginLeft: message.type === 'user' ? 0 : -8,
              marginRight: message.type === 'user' ? -8 : 0,
            },
          }}
        >
          {/* Message content */}
          <Typography
            variant="body2"
            sx={{
              lineHeight: 1.6,
              fontSize: '0.95rem',
              fontWeight: 400,
              letterSpacing: '0.01em',
              wordBreak: 'break-word',
            }}
          >
            {message.content}
          </Typography>

          {/* Action buttons overlay */}
          <Fade in={isHovered}>
            <Box
              sx={{
                position: 'absolute',
                top: -12,
                right: message.type === 'user' ? 8 : 'auto',
                left: message.type === 'assistant' ? 8 : 'auto',
                display: 'flex',
                gap: 0.5,
              }}
            >
              <Tooltip title={copied ? 'Copied!' : 'Copy message'}>
                <IconButton
                  size="small"
                  onClick={handleCopyToClipboard}
                  sx={{
                    bgcolor: 'rgba(255, 255, 255, 0.9)',
                    backdropFilter: 'blur(10px)',
                    width: 24,
                    height: 24,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                    '&:hover': {
                      bgcolor: 'rgba(255, 255, 255, 1)',
                      transform: 'scale(1.1)',
                    },
                  }}
                >
                  <ContentCopy sx={{ fontSize: 14, color: 'grey.700' }} />
                </IconButton>
              </Tooltip>
              <Tooltip title="More options">
                <IconButton
                  size="small"
                  sx={{
                    bgcolor: 'rgba(255, 255, 255, 0.9)',
                    backdropFilter: 'blur(10px)',
                    width: 24,
                    height: 24,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                    '&:hover': {
                      bgcolor: 'rgba(255, 255, 255, 1)',
                      transform: 'scale(1.1)',
                    },
                  }}
                >
                  <MoreVert sx={{ fontSize: 14, color: 'grey.700' }} />
                </IconButton>
              </Tooltip>
            </Box>
          </Fade>
        </Paper>

        {/* Timestamp and status */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            mt: 0.5,
            opacity: isHovered ? 1 : 0.6,
            transition: 'opacity 0.2s ease',
          }}
        >
          <Typography
            variant="caption"
            sx={{
              fontSize: '0.7rem',
              color: 'text.secondary',
              fontWeight: 500,
            }}
          >
            {message.timestamp.toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Typography>
          {getStatusIcon()}
        </Box>

        {/* Message type indicator */}
        {message.type === 'assistant' && isHovered && (
          <Fade in={isHovered}>
            <Chip
              label="AI Response"
              size="small"
              sx={{
                height: 20,
                mt: 0.5,
                fontSize: '0.6rem',
                background: 'linear-gradient(45deg, #f093fb, #f5576c)',
                color: 'white',
                '& .MuiChip-label': {
                  px: 1.5,
                },
              }}
            />
          </Fade>
        )}
      </Box>
    </Box>
  );
};
