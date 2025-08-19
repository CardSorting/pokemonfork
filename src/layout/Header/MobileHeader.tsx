import { FC, useEffect, useMemo, useState } from 'react';
import HamburgerIcon from '@mui/icons-material/Menu';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import CollectionsIcon from '@mui/icons-material/Collections';
import StorefrontIcon from '@mui/icons-material/Storefront';
import PaymentIcon from '@mui/icons-material/Payment';
import EditIcon from '@mui/icons-material/Edit';
import {
  AppBar,
  Box,
  List,
  ListItemButton,
  ListItemText,
  ListItemIcon,
  SwipeableDrawer,
  Typography,
  Avatar,
  Divider,
  IconButton,
  Stack,
} from '@mui/material';
import Link from 'next/link';
import { useSession, signOut } from 'next-auth/react';
import Routes from '@routes';
import { MobileNotificationBell } from '@components/NotificationBell/MobileNotificationBell';

const AuthenticatedMobileHeader: FC = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const { data: session } = useSession();
  const user = session?.user;
  const [username, setUsername] = useState<string | null>(null);

  const handleSignOut = async () => {
    setMenuOpen(false);
    await signOut();
  };

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        if (!user?.id) return;
        const res = await fetch(`/api/users/profile/${encodeURIComponent(user.id)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;
        setUsername(data?.data?.username ?? null);
      } catch {
        if (active) setUsername(null);
      }
    }
    load();
    return () => { active = false; };
  }, [user?.id]);

  return (
    <>
      <Stack direction="row" spacing={1} alignItems="center" sx={{ marginLeft: 'auto' }}>
        <MobileNotificationBell />
        <IconButton 
          color="inherit" 
          onClick={() => setMenuOpen(true)}
          sx={{ 
            color: 'white',
            '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.1)' }
          }}
        >
          <HamburgerIcon />
        </IconButton>
      </Stack>
      <SwipeableDrawer
        anchor="top"
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onOpen={() => setMenuOpen(true)}
        PaperProps={{
          sx: {
            maxHeight: '90vh',
            borderBottomLeftRadius: 16,
            borderBottomRightRadius: 16,
            overflow: 'hidden',
          }
        }}
      >
        <Box
          component="nav"
          sx={{ 
            width: 'auto',
            minHeight: 'fit-content',
            paddingBottom: 'env(safe-area-inset-bottom, 16px)'
          }}
          role="presentation"
        >
          <Box component={Link} textTransform="uppercase" href="/" onClick={() => setMenuOpen(false)}>
            <AppBar position="relative" color="primary" enableColorOnDark>
              <Box px={{ xs: 2, sm: 3 }} py={{ xs: 2, sm: 2.5 }}>
                <Typography 
                  variant="h4" 
                  fontWeight="bold"
                  sx={{
                    fontSize: { xs: '1.5rem', sm: '1.75rem', md: '2rem' },
                    lineHeight: 1.2
                  }}
                >
                  PlayMoreTCG
                </Typography>
              </Box>
            </AppBar>
          </Box>
          <List sx={{ py: { xs: 1, sm: 2 }, px: { xs: 1, sm: 2 } }}>
            {user ? (
              <>
                <ListItemButton
                  sx={{
                    py: { xs: 2, sm: 2.5 },
                    px: { xs: 2, sm: 3 },
                    borderRadius: 2,
                    mb: 1
                  }}
                >
                  <ListItemIcon sx={{ minWidth: { xs: 48, sm: 56 } }}>
                    <Avatar
                      src={user.image || undefined}
                      alt={user.name || 'User'}
                      sx={{ width: { xs: 36, sm: 40 }, height: { xs: 36, sm: 40 } }}
                    >
                      {user.name?.charAt(0) || user.email?.charAt(0) || 'U'}
                    </Avatar>
                  </ListItemIcon>
                  <ListItemText 
                    primary={
                      <Typography 
                        variant="body1" 
                        fontWeight={500}
                        sx={{ fontSize: { xs: '1rem', sm: '1.1rem' } }}
                      >
                        {user.name || user.email}
                      </Typography>
                    }
                    secondary={
                      <Typography 
                        variant="body2" 
                        color="text.secondary"
                        sx={{ fontSize: { xs: '0.875rem', sm: '0.9375rem' } }}
                      >
                        Signed in
                      </Typography>
                    }
                  />
                </ListItemButton>
                <Divider sx={{ my: { xs: 1, sm: 1.5 } }} />
                <ListItemButton 
                  component={Link} 
                  href={Routes.BoosterPacks} 
                  onClick={() => setMenuOpen(false)} 
                  sx={{ 
                    my: { xs: 1, sm: 1.5 }, 
                    py: { xs: 2, sm: 2.5 },
                    px: { xs: 2, sm: 3 },
                    borderRadius: 2, 
                    backgroundColor: 'primary.main',
                    '&:hover': { backgroundColor: 'primary.dark' }
                  }}
                >
                  <ListItemText 
                    primary={
                      <Typography 
                        fontWeight={700} 
                        color="white"
                        sx={{ fontSize: { xs: '1rem', sm: '1.1rem' } }}
                      >
                        Browse Packs
                      </Typography>
                    } 
                  />
                </ListItemButton>
                <ListItemButton 
                  component={Link} 
                  href={Routes.Creator} 
                  onClick={() => setMenuOpen(false)}
                  sx={{
                    py: { xs: 1.5, sm: 2 },
                    px: { xs: 2, sm: 3 },
                    borderRadius: 2,
                    mb: 0.5,
                    '&:hover': { backgroundColor: 'rgba(0, 0, 0, 0.04)' }
                  }}
                >
                  <ListItemIcon sx={{ minWidth: { xs: 48, sm: 56 } }}>
                    <EditIcon sx={{ fontSize: { xs: '1.25rem', sm: '1.5rem' } }} />
                  </ListItemIcon>
                  <ListItemText 
                    primary={
                      <Typography sx={{ fontSize: { xs: '1rem', sm: '1.1rem' } }}>
                        Card Editor
                      </Typography>
                    } 
                  />
                </ListItemButton>
                <ListItemButton 
                  component={Link} 
                  href={Routes.Gallery} 
                  onClick={() => setMenuOpen(false)}
                  sx={{
                    py: { xs: 1.5, sm: 2 },
                    px: { xs: 2, sm: 3 },
                    borderRadius: 2,
                    mb: 0.5,
                    '&:hover': { backgroundColor: 'rgba(0, 0, 0, 0.04)' }
                  }}
                >
                  <ListItemIcon sx={{ minWidth: { xs: 48, sm: 56 } }}>
                    <CollectionsIcon sx={{ fontSize: { xs: '1.25rem', sm: '1.5rem' } }} />
                  </ListItemIcon>
                  <ListItemText 
                    primary={
                      <Typography sx={{ fontSize: { xs: '1rem', sm: '1.1rem' } }}>
                        My Collection
                      </Typography>
                    } 
                  />
                </ListItemButton>
                <ListItemButton 
                  component={Link} 
                  href={'/marketplace'} 
                  onClick={() => setMenuOpen(false)}
                  sx={{
                    py: { xs: 1.5, sm: 2 },
                    px: { xs: 2, sm: 3 },
                    borderRadius: 2,
                    mb: 0.5,
                    '&:hover': { backgroundColor: 'rgba(0, 0, 0, 0.04)' }
                  }}
                >
                  <ListItemIcon sx={{ minWidth: { xs: 48, sm: 56 } }}>
                    <StorefrontIcon sx={{ fontSize: { xs: '1.25rem', sm: '1.5rem' } }} />
                  </ListItemIcon>
                  <ListItemText 
                    primary={
                      <Typography sx={{ fontSize: { xs: '1rem', sm: '1.1rem' } }}>
                        Marketplace
                      </Typography>
                    } 
                  />
                </ListItemButton>
                <ListItemButton 
                  component={Link} 
                  href={'/credits'} 
                  onClick={() => setMenuOpen(false)}
                  sx={{
                    py: { xs: 1.5, sm: 2 },
                    px: { xs: 2, sm: 3 },
                    borderRadius: 2,
                    mb: 0.5,
                    '&:hover': { backgroundColor: 'rgba(0, 0, 0, 0.04)' }
                  }}
                >
                  <ListItemIcon sx={{ minWidth: { xs: 48, sm: 56 } }}>
                    <PaymentIcon sx={{ fontSize: { xs: '1.25rem', sm: '1.5rem' } }} />
                  </ListItemIcon>
                  <ListItemText 
                    primary={
                      <Typography sx={{ fontSize: { xs: '1rem', sm: '1.1rem' } }}>
                        Buy Credits
                      </Typography>
                    } 
                  />
                </ListItemButton>
                <ListItemButton 
                  onClick={handleSignOut}
                  sx={{
                    py: { xs: 1.5, sm: 2 },
                    px: { xs: 2, sm: 3 },
                    borderRadius: 2,
                    '&:hover': { backgroundColor: 'rgba(244, 67, 54, 0.08)' }
                  }}
                >
                  <ListItemIcon sx={{ minWidth: { xs: 48, sm: 56 } }}>
                    <ExitToAppIcon 
                      sx={{ 
                        fontSize: { xs: '1.25rem', sm: '1.5rem' },
                        color: 'error.main'
                      }} 
                    />
                  </ListItemIcon>
                  <ListItemText 
                    primary={
                      <Typography 
                        sx={{ 
                          fontSize: { xs: '1rem', sm: '1.1rem' },
                          color: 'error.main'
                        }}
                      >
                        Sign Out
                      </Typography>
                    } 
                  />
                </ListItemButton>
              </>
            ) : (
              <>
                <ListItemButton 
                  component={Link} 
                  href={Routes.BoosterPacks} 
                  onClick={() => setMenuOpen(false)} 
                  sx={{ 
                    my: { xs: 1, sm: 1.5 }, 
                    py: { xs: 2, sm: 2.5 },
                    px: { xs: 2, sm: 3 },
                    borderRadius: 2, 
                    backgroundColor: 'primary.main',
                    '&:hover': { backgroundColor: 'primary.dark' }
                  }}
                >
                  <ListItemText 
                    primary={
                      <Typography 
                        fontWeight={700} 
                        color="white"
                        sx={{ fontSize: { xs: '1rem', sm: '1.1rem' } }}
                      >
                        Browse Packs
                      </Typography>
                    } 
                  />
                </ListItemButton>
                <ListItemButton 
                  component={Link} 
                  href={Routes.Login} 
                  onClick={() => setMenuOpen(false)}
                  sx={{
                    py: { xs: 1.5, sm: 2 },
                    px: { xs: 2, sm: 3 },
                    borderRadius: 2,
                    '&:hover': { backgroundColor: 'rgba(0, 0, 0, 0.04)' }
                  }}
                >
                  <ListItemIcon sx={{ minWidth: { xs: 48, sm: 56 } }}>
                    <AccountCircleIcon sx={{ fontSize: { xs: '1.25rem', sm: '1.5rem' } }} />
                  </ListItemIcon>
                  <ListItemText 
                    primary={
                      <Typography sx={{ fontSize: { xs: '1rem', sm: '1.1rem' } }}>
                        Sign in
                      </Typography>
                    } 
                  />
                </ListItemButton>
              </>
            )}
          </List>
        </Box>
      </SwipeableDrawer>
    </>
  );
};

const SimpleMobileHeader: FC = () => {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <IconButton 
        color="inherit" 
        onClick={() => setMenuOpen(true)}
        sx={{ 
          marginLeft: 'auto',
          color: 'white',
          '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.1)' }
        }}
      >
        <HamburgerIcon />
      </IconButton>
      <SwipeableDrawer
        anchor="top"
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onOpen={() => setMenuOpen(true)}
        PaperProps={{
          sx: {
            maxHeight: '90vh',
            borderBottomLeftRadius: 16,
            borderBottomRightRadius: 16,
            overflow: 'hidden',
          }
        }}
      >
        <Box
          component="nav"
          sx={{ 
            width: 'auto',
            minHeight: 'fit-content',
            paddingBottom: 'env(safe-area-inset-bottom, 16px)'
          }}
          role="presentation"
          onClick={() => setMenuOpen(false)}
          onKeyDown={() => setMenuOpen(false)}
        >
          <Box component={Link} textTransform="uppercase" href="/">
            <AppBar position="relative" color="primary" enableColorOnDark>
              <Box px={{ xs: 2, sm: 3 }} py={{ xs: 2, sm: 2.5 }}>
                <Typography 
                  variant="h4" 
                  fontWeight="bold"
                  sx={{
                    fontSize: { xs: '1.5rem', sm: '1.75rem', md: '2rem' },
                    lineHeight: 1.2
                  }}
                >
                  PlayMoreTCG
                </Typography>
              </Box>
            </AppBar>
          </Box>
          <List sx={{ py: { xs: 1, sm: 2 }, px: { xs: 1, sm: 2 } }}>
            <ListItemButton 
              component={Link} 
              href={Routes.BoosterPacks} 
              onClick={() => setMenuOpen(false)} 
              sx={{ 
                my: { xs: 1, sm: 1.5 }, 
                py: { xs: 2, sm: 2.5 },
                px: { xs: 2, sm: 3 },
                borderRadius: 2, 
                backgroundColor: 'primary.main',
                '&:hover': { backgroundColor: 'primary.dark' }
              }}
            >
              <ListItemText 
                primary={
                  <Typography 
                    fontWeight={700} 
                    color="white"
                    sx={{ fontSize: { xs: '1rem', sm: '1.1rem' } }}
                  >
                    Browse Packs
                  </Typography>
                } 
              />
            </ListItemButton>
            <ListItemButton 
              component={Link} 
              href={'/credits'} 
              onClick={() => setMenuOpen(false)}
              sx={{
                py: { xs: 1.5, sm: 2 },
                px: { xs: 2, sm: 3 },
                borderRadius: 2,
                mb: 0.5,
                '&:hover': { backgroundColor: 'rgba(0, 0, 0, 0.04)' }
              }}
            >
              <ListItemIcon sx={{ minWidth: { xs: 48, sm: 56 } }}>
                <PaymentIcon sx={{ fontSize: { xs: '1.25rem', sm: '1.5rem' } }} />
              </ListItemIcon>
              <ListItemText 
                primary={
                  <Typography sx={{ fontSize: { xs: '1rem', sm: '1.1rem' } }}>
                    Buy Credits
                  </Typography>
                } 
              />
            </ListItemButton>
            <ListItemButton 
              component={Link} 
              href={Routes.Login}
              sx={{
                py: { xs: 1.5, sm: 2 },
                px: { xs: 2, sm: 3 },
                borderRadius: 2,
                '&:hover': { backgroundColor: 'rgba(0, 0, 0, 0.04)' }
              }}
            >
              <ListItemIcon sx={{ minWidth: { xs: 48, sm: 56 } }}>
                <AccountCircleIcon sx={{ fontSize: { xs: '1.25rem', sm: '1.5rem' } }} />
              </ListItemIcon>
              <ListItemText 
                primary={
                  <Typography sx={{ fontSize: { xs: '1rem', sm: '1.1rem' } }}>
                    Sign in
                  </Typography>
                } 
              />
            </ListItemButton>
          </List>
        </Box>
      </SwipeableDrawer>
    </>
  );
};

const MobileHeader: FC = () => {
  return <AuthenticatedMobileHeader />;
};

export default MobileHeader;
