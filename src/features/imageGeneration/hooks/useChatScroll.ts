import { useEffect, useRef } from 'react';
import type { ChatMessage } from '../types';

export const useChatScroll = (messages: ChatMessage[]) => {
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return chatEndRef;
};
