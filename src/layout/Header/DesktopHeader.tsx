import { Button } from '@mui/material';
import Routes from '@routes';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';
import { FC } from 'react';
import { useUser } from '@stackframe/stack';
import { NavItems } from './styles';

// TODO: Style this
const DesktopHeader: FC = () => {
  const pathname = usePathname();
  const user = useUser();

  return (
    <>
      <NavItems>
        {!!user ? (
          <>
            <Button component={NextLink} href={Routes.Booster} color="inherit">
              Open Boosters
            </Button>
            <Button component={NextLink} href={Routes.Gallery} color="inherit">
              My Collection
            </Button>
          </>
        ) : (
          <>
            <Button component={NextLink} href={Routes.Login} color="inherit" variant="outlined"
              sx={{ 
                borderColor: 'white',
                '&:hover': { borderColor: 'white', backgroundColor: 'rgba(255, 255, 255, 0.1)' }
              }}
            >
              Sign in
            </Button>
          </>
        )}
        {pathname === Routes.Home && !!user && (
          <Button
            component={NextLink}
            href={Routes.Booster}
            color="inherit"
            variant="outlined"
            sx={{ 
              borderColor: 'white',
              '&:hover': {
                borderColor: 'white',
                backgroundColor: 'rgba(255, 255, 255, 0.1)'
              }
            }}
          >
            Open Boosters
          </Button>
        )}
      </NavItems>
    </>
  );
};

export default DesktopHeader;
