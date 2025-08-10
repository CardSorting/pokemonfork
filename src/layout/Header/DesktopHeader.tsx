import { Button } from '@mui/material';
import Routes from '@routes';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';
import { FC } from 'react';
import { useUser } from '@stackframe/stack';
import { NavItems } from './styles';

// TODO: Style this
const DesktopHeaderInner: FC = () => {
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
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
              },
            }}
          >
            Open Boosters
          </Button>
        )}
      </NavItems>
    </>
  );
};

const DesktopHeader: FC = () => {
  const isConfigured =
    typeof window !== 'undefined' &&
    Boolean(
      process.env.NEXT_PUBLIC_STACK_PROJECT_ID &&
        process.env.NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY,
    );

  if (!isConfigured) {
    // If Stack is not configured, render no auth-dependent nav to avoid client fetches
    return null;
  }

  return <DesktopHeaderInner />;
};

export default DesktopHeader;
