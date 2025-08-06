import { Forward as ForwardIcon, Collections as GalleryIcon, Create as CreateIcon } from '@mui/icons-material';
import { Button, Box } from '@mui/material';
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
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', marginLeft: 'auto' }}>
          {pathname !== Routes.Creator && (
            <Button
              component={NextLink}
              href={Routes.Creator}
              color="inherit"
              startIcon={<CreateIcon />}
            >
              Create Card
            </Button>
          )}
          
          {user && (
            <Button
              component={NextLink}
              href={Routes.Gallery}
              color="inherit"
              startIcon={<GalleryIcon />}
            >
              My Gallery
            </Button>
          )}
          
          {pathname === Routes.Home && (
            <Button
              component={NextLink}
              href={Routes.Creator}
              color="inherit"
              endIcon={<ForwardIcon />}
              variant="outlined"
              sx={{ 
                borderColor: 'white',
                '&:hover': {
                  borderColor: 'white',
                  backgroundColor: 'rgba(255, 255, 255, 0.1)'
                }
              }}
            >
              Get started now
            </Button>
          )}
        </Box>
      </NavItems>
    </>
  );
};

export default DesktopHeader;
