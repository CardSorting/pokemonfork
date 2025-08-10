import { Button, Avatar, Menu, MenuItem, Typography } from '@mui/material';
import Routes from '@routes';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';
import { FC, useState, useMemo } from 'react';
import { useUser } from '@stackframe/stack';
import { NavItems } from './styles';

const AuthenticatedDesktopHeader: FC = () => {
  const pathname = usePathname();
  const user = useUser();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  const handleAvatarClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleSignOut = async () => {
    handleClose();
    await user?.signOut();
  };

  return (
    <>
      <NavItems>
        <Button
          component={NextLink}
          href={Routes.Booster}
          variant="contained"
          color="secondary"
          sx={{
            textTransform: 'none',
            borderRadius: 999,
            px: 2,
            fontWeight: 600,
            boxShadow: 3,
            '&:hover': { boxShadow: 6 },
          }}
        >
          Open a Pack
        </Button>
        <Button
          component={NextLink}
          href={Routes.Gallery}
          color="inherit"
          sx={{
            textTransform: 'none',
            '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.1)' },
          }}
        >
          My Collection
        </Button>
        {user ? (
          <>
            <Button
              onClick={handleAvatarClick}
              color="inherit"
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                textTransform: 'none',
                '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.1)' },
              }}
            >
              <Avatar
                src={user.profileImageUrl || undefined}
                alt={user.displayName || 'User'}
                sx={{ width: 32, height: 32 }}
              >
                {user.displayName?.charAt(0) || user.primaryEmail?.charAt(0) || 'U'}
              </Avatar>
              <Typography variant="body2" color="inherit">
                {user.displayName || user.primaryEmail}
              </Typography>
            </Button>
            <Menu
              anchorEl={anchorEl}
              open={open}
              onClose={handleClose}
              anchorOrigin={{
                vertical: 'bottom',
                horizontal: 'right',
              }}
              transformOrigin={{
                vertical: 'top',
                horizontal: 'right',
              }}
            >
              <MenuItem onClick={handleClose}>
                <Typography variant="body2">Profile</Typography>
              </MenuItem>
              <MenuItem onClick={handleSignOut}>
                <Typography variant="body2">Sign Out</Typography>
              </MenuItem>
            </Menu>
          </>
        ) : (
          <Button
            component={NextLink}
            href={Routes.Login}
            color="inherit"
            variant="outlined"
            sx={{
              borderColor: 'white',
              '&:hover': { borderColor: 'white', backgroundColor: 'rgba(255, 255, 255, 0.1)' },
            }}
          >
            Sign in
          </Button>
        )}
      </NavItems>
    </>
  );
};

const SimpleDesktopHeader: FC = () => {
  const pathname = usePathname();

  return (
    <>
      <NavItems>
        <Button
          component={NextLink}
          href={Routes.Booster}
          variant="contained"
          color="secondary"
          sx={{
            textTransform: 'none',
            borderRadius: 999,
            px: 2,
            fontWeight: 600,
            boxShadow: 3,
            '&:hover': { boxShadow: 6 },
          }}
        >
          Open a Pack
        </Button>
        <Button
          component={NextLink}
          href={Routes.Login}
          color="inherit"
          variant="outlined"
          sx={{
            borderColor: 'white',
            '&:hover': { borderColor: 'white', backgroundColor: 'rgba(255, 255, 255, 0.1)' },
          }}
        >
          Sign in
        </Button>
      </NavItems>
    </>
  );
};

const DesktopHeader: FC = () => {
  const isStackConfigured = useMemo(() => 
    Boolean(
      typeof window !== 'undefined' &&
      (window as any).__STACK_CLIENT_APP__ &&
      process.env.NEXT_PUBLIC_STACK_PROJECT_ID &&
      process.env.NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY,
    ),
    [],
  );

  return isStackConfigured ? <AuthenticatedDesktopHeader /> : <SimpleDesktopHeader />;
};

export default DesktopHeader;
