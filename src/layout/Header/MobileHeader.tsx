'use client';

import { FC, useEffect, useMemo, useState } from 'react';
import HamburgerIcon from '@mui/icons-material/Menu';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import CollectionsIcon from '@mui/icons-material/Collections';
import StorefrontIcon from '@mui/icons-material/Storefront';
import PaymentIcon from '@mui/icons-material/Payment';
import HomeIcon from '@mui/icons-material/Home';
import ExploreIcon from '@mui/icons-material/Explore';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import {
  Avatar,
  Box,
  Chip,
  Divider,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Slide,
  Stack,
  SwipeableDrawer,
  Typography,
  alpha,
  styled,
  useTheme,
} from '@mui/material';
import Link from 'next/link';
import { signOut, useSession } from 'next-auth/react';
import Routes from '@routes';
import { MobileNotificationBell } from '@components/NotificationBell/MobileNotificationBell';

// Styled components for enhanced UI
const StyledSwipeableDrawer = styled(SwipeableDrawer)(({ theme }) => ({
  '& .MuiDrawer-paper': {
    maxHeight: '95vh',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    overflow: 'hidden',
    background: `linear-gradient(135deg, ${alpha(
      theme.palette.background.paper,
      0.95,
    )}, ${alpha(theme.palette.background.paper, 0.85)})`,
    backdropFilter: 'blur(20px)',
    border: `1px solid ${alpha(theme.palette.divider, 0.1)}`,
    boxShadow:
      theme.custom?.apple?.shadows?.hard || '0 8px 32px rgba(0, 0, 0, 0.12)',
  },
}));

const MenuHeader = styled(Box)(({ theme }) => ({
  background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.primary.dark})`,
  position: 'relative',
  overflow: 'hidden',
  '&::before': {
    content: '""',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: `
      radial-gradient(circle at 20% 80%, rgba(255, 255, 255, 0.1) 0%, transparent 50%),
      radial-gradient(circle at 80% 20%, rgba(255, 255, 255, 0.05) 0%, transparent 50%)
    `,
  },
}));

const EnhancedListItemButton = styled(ListItemButton)<{
  component?: any;
  href?: string;
}>(({ theme }) => ({
  margin: theme.spacing(0.5, 1),
  borderRadius: 16,
  minHeight: 56,
  transition: `all 0.3s ${
    theme.custom?.apple?.motion?.smooth || 'cubic-bezier(0.4, 0, 0.2, 1)'
  }`,
  '&:hover': {
    backgroundColor: alpha(theme.palette.primary.main, 0.08),
    transform: 'translateY(-1px)',
    boxShadow:
      theme.custom?.apple?.shadows?.soft || '0 2px 8px rgba(0, 0, 0, 0.04)',
  },
  '&:active': {
    transform: 'translateY(0px)',
    transition: `all 0.1s ${
      theme.custom?.apple?.motion?.quick ||
      'cubic-bezier(0.25, 0.46, 0.45, 0.94)'
    }`,
  },
}));

const PrimaryActionButton = styled(ListItemButton)<{
  component?: any;
  href?: string;
}>(({ theme }) => ({
  margin: theme.spacing(1),
  borderRadius: 16,
  minHeight: 56,
  background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.primary.dark})`,
  boxShadow: `0 4px 16px ${alpha(theme.palette.primary.main, 0.3)}`,
  transition: `all 0.3s ${
    theme.custom?.apple?.motion?.smooth || 'cubic-bezier(0.4, 0, 0.2, 1)'
  }`,
  '&:hover': {
    background: `linear-gradient(135deg, ${theme.palette.primary.dark}, ${theme.palette.primary.main})`,
    transform: 'translateY(-2px)',
    boxShadow: `0 6px 20px ${alpha(theme.palette.primary.main, 0.4)}`,
  },
  '&:active': {
    transform: 'translateY(-1px)',
    transition: `all 0.1s ${
      theme.custom?.apple?.motion?.quick ||
      'cubic-bezier(0.25, 0.46, 0.45, 0.94)'
    }`,
  },
}));

const UserProfileCard = styled(Box)(({ theme }) => ({
  background: `linear-gradient(135deg, ${alpha(
    theme.palette.primary.main,
    0.1,
  )}, ${alpha(theme.palette.primary.light, 0.05)})`,
  borderRadius: 16,
  padding: theme.spacing(2),
  margin: theme.spacing(1),
  border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
  backdropFilter: 'blur(10px)',
}));

const HamburgerButton = styled(IconButton)(({ theme }) => ({
  color: 'white',
  padding: theme.spacing(1),
  borderRadius: 12,
  transition: `all 0.2s ${
    theme.custom?.apple?.motion?.smooth || 'cubic-bezier(0.4, 0, 0.2, 1)'
  }`,
  '&:hover': {
    backgroundColor: alpha(theme.palette.common.white, 0.15),
    transform: 'scale(1.05)',
  },
  '&:active': {
    transform: 'scale(0.95)',
    transition: `all 0.1s ${
      theme.custom?.apple?.motion?.quick ||
      'cubic-bezier(0.25, 0.46, 0.45, 0.94)'
    }`,
  },
}));

const AuthenticatedMobileHeader: FC = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const { data: session } = useSession();
  const user = session?.user;
  const [username, setUsername] = useState<string | null>(null);
  const theme = useTheme();

  const handleSignOut = async () => {
    setMenuOpen(false);
    await signOut();
  };

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        if (!user?.id) return;
        const res = await fetch(
          `/api/users/profile/${encodeURIComponent(user.id)}`,
        );
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;
        setUsername(data?.data?.username ?? null);
      } catch {
        if (active) setUsername(null);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const menuItems = useMemo(
    () => [
      {
        icon: <HomeIcon />,
        text: 'Home',
        href: Routes.Home,
        primary: false,
      },
      {
        icon: <ExploreIcon />,
        text: 'Browse Packs',
        href: Routes.BoosterPacks,
        primary: true,
      },
      {
        icon: <CollectionsIcon />,
        text: 'My Collection',
        href: Routes.Gallery,
        primary: false,
      },
      {
        icon: <AutoAwesomeIcon />,
        text: '✨ Social',
        href: Routes.Feed,
        primary: false,
      },
      {
        icon: <StorefrontIcon />,
        text: 'Marketplace',
        href: '/marketplace',
        primary: false,
      },
      {
        icon: <PaymentIcon />,
        text: 'Buy Credits',
        href: '/credits',
        primary: false,
      },
    ],
    [],
  );

  return (
    <>
      <Stack
        direction="row"
        spacing={1}
        alignItems="center"
        sx={{ marginLeft: 'auto' }}
      >
        <MobileNotificationBell />
        <HamburgerButton
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
        >
          <HamburgerIcon />
        </HamburgerButton>
      </Stack>

      <StyledSwipeableDrawer
        anchor="top"
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onOpen={() => setMenuOpen(true)}
        disableSwipeToOpen={false}
        swipeAreaWidth={20}
        ModalProps={{
          keepMounted: true,
        }}
      >
        <Box
          component="nav"
          sx={{
            width: 'auto',
            minHeight: 'fit-content',
            paddingBottom: 'env(safe-area-inset-bottom, 16px)',
          }}
          role="presentation"
        >
          {/* Header with Logo */}
          <MenuHeader>
            <Box component={Link} href="/" onClick={() => setMenuOpen(false)}>
              <Box px={3} py={3} sx={{ position: 'relative', zIndex: 1 }}>
                <Typography
                  variant="h4"
                  fontWeight="bold"
                  color="white"
                  sx={{
                    fontSize: { xs: '1.75rem', sm: '2rem' },
                    lineHeight: 1.2,
                    textShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                  }}
                >
                  PlayMoreTCG
                </Typography>
                <Typography
                  variant="body2"
                  color="rgba(255, 255, 255, 0.8)"
                  sx={{ mt: 0.5, fontSize: '0.875rem' }}
                >
                  AI-Powered Pokémon Cards
                </Typography>
              </Box>
            </Box>
          </MenuHeader>

          <List sx={{ py: 1, px: 1 }}>
            {user ? (
              <>
                {/* User Profile Section */}
                <Slide direction="down" in={menuOpen} timeout={300}>
                  <UserProfileCard>
                    <Stack direction="row" spacing={2} alignItems="center">
                      <Avatar
                        src={user.image || undefined}
                        alt={user.name || 'User'}
                        sx={{
                          width: 48,
                          height: 48,
                          boxShadow: theme.custom?.apple?.shadows?.soft,
                          border: `2px solid ${alpha(
                            theme.palette.primary.main,
                            0.2,
                          )}`,
                        }}
                      >
                        {user.name?.charAt(0) || user.email?.charAt(0) || 'U'}
                      </Avatar>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                          variant="body1"
                          fontWeight={600}
                          sx={{
                            fontSize: '1rem',
                            color: theme.palette.text.primary,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {user.name || user.email}
                        </Typography>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{ fontSize: '0.875rem' }}
                        >
                          {username ? `@${username}` : 'Signed in'}
                        </Typography>
                      </Box>
                      <Chip
                        label="Active"
                        size="small"
                        color="success"
                        variant="outlined"
                        sx={{
                          fontSize: '0.75rem',
                          height: 20,
                          '& .MuiChip-label': { px: 1 },
                        }}
                      />
                    </Stack>
                  </UserProfileCard>
                </Slide>

                <Divider sx={{ my: 2, mx: 1 }} />

                {/* Menu Items */}
                {menuItems.map((item, index) => (
                  <Slide
                    key={item.text}
                    direction="right"
                    in={menuOpen}
                    timeout={300 + index * 100}
                  >
                    <Box>
                      {item.primary ? (
                        <PrimaryActionButton
                          component={Link}
                          href={item.href}
                          onClick={() => setMenuOpen(false)}
                        >
                          <ListItemIcon sx={{ minWidth: 48, color: 'white' }}>
                            {item.icon}
                          </ListItemIcon>
                          <ListItemText
                            primary={
                              <Typography
                                fontWeight={700}
                                color="white"
                                sx={{ fontSize: '1rem' }}
                              >
                                {item.text}
                              </Typography>
                            }
                          />
                        </PrimaryActionButton>
                      ) : (
                        <EnhancedListItemButton
                          component={Link}
                          href={item.href}
                          onClick={() => setMenuOpen(false)}
                        >
                          <ListItemIcon sx={{ minWidth: 48 }}>
                            {item.icon}
                          </ListItemIcon>
                          <ListItemText
                            primary={
                              <Typography
                                sx={{ fontSize: '1rem', fontWeight: 500 }}
                              >
                                {item.text}
                              </Typography>
                            }
                          />
                        </EnhancedListItemButton>
                      )}
                    </Box>
                  </Slide>
                ))}

                <Divider sx={{ my: 2, mx: 1 }} />

                {/* Sign Out Button */}
                <Slide
                  direction="right"
                  in={menuOpen}
                  timeout={300 + menuItems.length * 100}
                >
                  <EnhancedListItemButton
                    onClick={handleSignOut}
                    sx={{
                      '&:hover': {
                        backgroundColor: alpha(theme.palette.error.main, 0.08),
                      },
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 48 }}>
                      <ExitToAppIcon
                        sx={{
                          fontSize: '1.25rem',
                          color: theme.palette.error.main,
                        }}
                      />
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <Typography
                          sx={{
                            fontSize: '1rem',
                            color: theme.palette.error.main,
                            fontWeight: 500,
                          }}
                        >
                          Sign Out
                        </Typography>
                      }
                    />
                  </EnhancedListItemButton>
                </Slide>
              </>
            ) : (
              <>
                {/* Guest User Menu */}
                <Slide direction="down" in={menuOpen} timeout={300}>
                  <Box sx={{ textAlign: 'center', py: 2 }}>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ mb: 2 }}
                    >
                      Welcome to PlayMoreTCG
                    </Typography>
                  </Box>
                </Slide>

                {menuItems
                  .filter(item => item.primary || item.text === 'Buy Credits')
                  .map((item, index) => (
                    <Slide
                      key={item.text}
                      direction="right"
                      in={menuOpen}
                      timeout={300 + index * 100}
                    >
                      <Box>
                        {item.primary ? (
                          <PrimaryActionButton
                            component={Link}
                            href={item.href}
                            onClick={() => setMenuOpen(false)}
                          >
                            <ListItemIcon sx={{ minWidth: 48, color: 'white' }}>
                              {item.icon}
                            </ListItemIcon>
                            <ListItemText
                              primary={
                                <Typography
                                  fontWeight={700}
                                  color="white"
                                  sx={{ fontSize: '1rem' }}
                                >
                                  {item.text}
                                </Typography>
                              }
                            />
                          </PrimaryActionButton>
                        ) : (
                          <EnhancedListItemButton
                            component={Link}
                            href={item.href}
                            onClick={() => setMenuOpen(false)}
                          >
                            <ListItemIcon sx={{ minWidth: 48 }}>
                              {item.icon}
                            </ListItemIcon>
                            <ListItemText
                              primary={
                                <Typography
                                  sx={{ fontSize: '1rem', fontWeight: 500 }}
                                >
                                  {item.text}
                                </Typography>
                              }
                            />
                          </EnhancedListItemButton>
                        )}
                      </Box>
                    </Slide>
                  ))}

                <Divider sx={{ my: 2, mx: 1 }} />

                <Slide direction="right" in={menuOpen} timeout={300 + 200}>
                  <EnhancedListItemButton
                    component={Link}
                    href={Routes.Login}
                    onClick={() => setMenuOpen(false)}
                  >
                    <ListItemIcon sx={{ minWidth: 48 }}>
                      <AccountCircleIcon sx={{ fontSize: '1.25rem' }} />
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <Typography sx={{ fontSize: '1rem', fontWeight: 500 }}>
                          Sign in
                        </Typography>
                      }
                    />
                  </EnhancedListItemButton>
                </Slide>
              </>
            )}
          </List>
        </Box>
      </StyledSwipeableDrawer>
    </>
  );
};

const _SimpleMobileHeader: FC = () => {
  const [menuOpen, setMenuOpen] = useState(false);

  const menuItems = [
    {
      icon: <HomeIcon />,
      text: 'Home',
      href: Routes.Home,
      primary: false,
    },
    {
      icon: <ExploreIcon />,
      text: 'Browse Packs',
      href: Routes.BoosterPacks,
      primary: true,
    },
    {
      icon: <PaymentIcon />,
      text: 'Buy Credits',
      href: '/credits',
      primary: false,
    },
  ];

  return (
    <>
      <HamburgerButton
        onClick={() => setMenuOpen(true)}
        aria-label="Open menu"
        sx={{ marginLeft: 'auto' }}
      >
        <HamburgerIcon />
      </HamburgerButton>

      <StyledSwipeableDrawer
        anchor="top"
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onOpen={() => setMenuOpen(true)}
        disableSwipeToOpen={false}
        swipeAreaWidth={20}
        ModalProps={{
          keepMounted: true,
        }}
      >
        <Box
          component="nav"
          sx={{
            width: 'auto',
            minHeight: 'fit-content',
            paddingBottom: 'env(safe-area-inset-bottom, 16px)',
          }}
          role="presentation"
          onClick={() => setMenuOpen(false)}
          onKeyDown={() => setMenuOpen(false)}
        >
          {/* Header with Logo */}
          <MenuHeader>
            <Box component={Link} href="/">
              <Box px={3} py={3} sx={{ position: 'relative', zIndex: 1 }}>
                <Typography
                  variant="h4"
                  fontWeight="bold"
                  color="white"
                  sx={{
                    fontSize: { xs: '1.75rem', sm: '2rem' },
                    lineHeight: 1.2,
                    textShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                  }}
                >
                  PlayMoreTCG
                </Typography>
                <Typography
                  variant="body2"
                  color="rgba(255, 255, 255, 0.8)"
                  sx={{ mt: 0.5, fontSize: '0.875rem' }}
                >
                  AI-Powered Pokémon Cards
                </Typography>
              </Box>
            </Box>
          </MenuHeader>

          <List sx={{ py: 1, px: 1 }}>
            {menuItems.map((item, index) => (
              <Slide
                key={item.text}
                direction="right"
                in={menuOpen}
                timeout={300 + index * 100}
              >
                <Box>
                  {item.primary ? (
                    <PrimaryActionButton
                      component={Link}
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                    >
                      <ListItemIcon sx={{ minWidth: 48, color: 'white' }}>
                        {item.icon}
                      </ListItemIcon>
                      <ListItemText
                        primary={
                          <Typography
                            fontWeight={700}
                            color="white"
                            sx={{ fontSize: '1rem' }}
                          >
                            {item.text}
                          </Typography>
                        }
                      />
                    </PrimaryActionButton>
                  ) : (
                    <EnhancedListItemButton
                      component={Link}
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                    >
                      <ListItemIcon sx={{ minWidth: 48 }}>
                        {item.icon}
                      </ListItemIcon>
                      <ListItemText
                        primary={
                          <Typography
                            sx={{ fontSize: '1rem', fontWeight: 500 }}
                          >
                            {item.text}
                          </Typography>
                        }
                      />
                    </EnhancedListItemButton>
                  )}
                </Box>
              </Slide>
            ))}

            <Divider sx={{ my: 2, mx: 1 }} />

            <Slide direction="right" in={menuOpen} timeout={300 + 300}>
              <EnhancedListItemButton
                component={Link}
                href={Routes.Login}
                onClick={() => setMenuOpen(false)}
              >
                <ListItemIcon sx={{ minWidth: 48 }}>
                  <AccountCircleIcon sx={{ fontSize: '1.25rem' }} />
                </ListItemIcon>
                <ListItemText
                  primary={
                    <Typography sx={{ fontSize: '1rem', fontWeight: 500 }}>
                      Sign in
                    </Typography>
                  }
                />
              </EnhancedListItemButton>
            </Slide>
          </List>
        </Box>
      </StyledSwipeableDrawer>
    </>
  );
};

const MobileHeader: FC = () => {
  return <AuthenticatedMobileHeader />;
};

export default MobileHeader;
