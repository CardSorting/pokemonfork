'use client';

import { Button, ButtonProps } from '@mui/material';
import Link from 'next/link';
import Routes from '@routes';
import { useUser } from '@stackframe/stack';

type Props = Omit<ButtonProps<typeof Link>, 'href'> & {
  label: string;
};

export default function OpenPackButton({ label, ...props }: Props) {
  const user = useUser();
  return (
    <Button component={Link} href={user ? Routes.Booster : Routes.Login} {...props}>
      {label}
    </Button>
  );
}


