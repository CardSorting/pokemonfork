import { FC, useState } from 'react';
import HamburgerIcon from '@mui/icons-material/Menu';
import { Collections as GalleryIcon, Create as CreateIcon } from '@mui/icons-material';
import {
  AppBar,
  Box,
  List,
  ListItemButton,
  ListItemText,
  ListItemIcon,
  SwipeableDrawer,
  Typography,
} from '@mui/material';
import Link from 'next/link';
import { useUser } from '@stackframe/stack';
import Routes from '@routes';
import { HamburgerFab } from './styles';

const MobileHeader: FC = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const user = useUser();

  return (
    <>
      <HamburgerFab color="primary" onClick={() => setMenuOpen(true)}>
        <HamburgerIcon />
      </HamburgerFab>
      <SwipeableDrawer
        anchor="top"
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onOpen={() => setMenuOpen(true)}
      >
        <Box
          component="nav"
          sx={{ width: 'auto' }}
          role="presentation"
          onClick={() => setMenuOpen(false)}
          onKeyDown={() => setMenuOpen(false)}
        >
          <Box component={Link} textTransform="uppercase" href="/">
            <AppBar position="relative" color="primary" enableColorOnDark>
              <Box px={2}>
                <Typography variant="h4" fontWeight="bold">
                  PlayMoreTCG.com
                </Typography>
              </Box>
            </AppBar>
          </Box>
          <List sx={{ py: 0 }}>
            <ListItemButton component={Link} href="/">
              <ListItemText primary="Homepage" />
            </ListItemButton>
            <ListItemButton component={Link} href={Routes.Creator}>
              <ListItemIcon>
                <CreateIcon />
              </ListItemIcon>
              <ListItemText primary="Create Card" />
            </ListItemButton>
            {user && (
              <ListItemButton component={Link} href={Routes.Gallery}>
                <ListItemIcon>
                  <GalleryIcon />
                </ListItemIcon>
                <ListItemText primary="My Gallery" />
              </ListItemButton>
            )}
          </List>
        </Box>
      </SwipeableDrawer>
    </>
  );
};

export default MobileHeader;
