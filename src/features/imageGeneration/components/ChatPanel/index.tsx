import React from 'react';
import { Alert, Box, Paper } from '@mui/material';
import { ChatMessage } from './ChatMessage';
import { LoadingMessage } from './LoadingMessage';
import { ChatInput } from './ChatInput';
import { useChatScroll } from '../../hooks/useChatScroll';
import type { ChatMessage as ChatMessageType } from '../../types';

interface ChatPanelProps {
  messages: ChatMessageType[];
  onSendMessage: (message: string) => void;
  isGenerating: boolean;
  error: string | null;
  onClearError: () => void;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  messages,
  onSendMessage,
  isGenerating,
  error,
  onClearError,
}) => {
  const chatEndRef = useChatScroll(messages);

  return (
    <Paper
      elevation={0}
      sx={{
        width: { xs: '100%', md: '50%' },
        display: 'flex',
        flexDirection: 'column',
        borderRight: { md: '1px solid rgba(255, 255, 255, 0.2)' },
        background: 'rgba(255, 255, 255, 0.95)',
        backdropFilter: 'blur(20px)',
        borderRadius: 0,
      }}
    >
      {/* Chat Messages */}
      <Box
        sx={{
          flex: 1,
          overflow: 'auto',
          p: 2,
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        {messages.map((message, index) => (
          <ChatMessage
            key={message.id}
            message={message}
            index={index}
            isLatest={index === messages.length - 1}
          />
        ))}

        {isGenerating && (
          <LoadingMessage
            prompt={
              messages[messages.length - 1]?.type === 'user'
                ? messages[messages.length - 1]?.content
                : undefined
            }
          />
        )}

        <div ref={chatEndRef} />
      </Box>

      {/* Error Display */}
      {error && (
        <Box sx={{ p: 2 }}>
          <Alert severity="error" onClose={onClearError}>
            {error}
          </Alert>
        </Box>
      )}

      {/* Input Area */}
      <ChatInput onSendMessage={onSendMessage} isGenerating={isGenerating} />
    </Paper>
  );
};
