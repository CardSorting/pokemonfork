import React, { useState, useEffect } from 'react';
import { 
  IconButton, 
  Badge, 
  styled 
} from '@mui/material';
import {
  Notifications as NotificationsIcon,
  NotificationsNone as NotificationsNoneIcon
} from '@mui/icons-material';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Routes from '@routes';

const NotificationButton = styled(IconButton)(({ theme }) => ({
  color: theme.palette.secondary.main,
  '&:hover': {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
}));

const NotificationBadge = styled(Badge)(({ theme }) => ({
  '& .MuiBadge-badge': {
    backgroundColor: theme.palette.error.main,
    color: theme.palette.error.contrastText,
    fontWeight: 600,
    fontSize: '0.75rem',
  },
}));

export const MobileNotificationBell: React.FC = () => {
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const router = useRouter();
  const { data: session } = useSession();
  const user = session?.user;

  // Fetch unread count
  const fetchUnreadCount = async (retryCount = 0) => {
    if (!user) return;
    
    try {
      setLoading(true);
      setHasError(false);
      
      const response = await fetch('/api/notifications/count', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        // Ensure we always get a valid number
        const count = data?.data?.unreadCount;
        const safeCount = typeof count === 'number' && !isNaN(count) ? Math.max(0, Math.floor(count)) : 0;
        setUnreadCount(safeCount);
        setHasError(false);
      } else {
        console.error('Failed to fetch notification count: HTTP', response.status);
        setHasError(true);
      }
    } catch (error) {
      console.error('Failed to fetch notification count:', error);
      setHasError(true);
      
      // Retry once after a delay if it's the first attempt
      if (retryCount === 0) {
        setTimeout(() => fetchUnreadCount(1), 2000);
      }
    } finally {
      setLoading(false);
    }
  };

  // Fetch count on mount and when user changes
  useEffect(() => {
    fetchUnreadCount();
  }, [user?.id]);

  // Refresh count periodically (every 30 seconds)
  useEffect(() => {
    if (!user) return;

    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, [user?.id]);

  const handleClick = () => {
    router.push(Routes.Notifications);
  };

  // Don't render if user is not authenticated
  if (!user) {
    return null;
  }

  return (
    <NotificationButton
      onClick={handleClick}
      disabled={loading}
      aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
    >
      <NotificationBadge
        badgeContent={unreadCount > 99 ? '99+' : unreadCount}
        invisible={unreadCount === 0}
        max={99}
      >
        {unreadCount > 0 ? (
          <NotificationsIcon />
        ) : (
          <NotificationsNoneIcon />
        )}
      </NotificationBadge>
    </NotificationButton>
  );
};

export default MobileNotificationBell;
