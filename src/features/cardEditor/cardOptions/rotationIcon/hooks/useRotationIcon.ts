import { CardInterface, RelationsInterface } from '@cardEditor';
import findById from '@utils/findById';
import { useMemo } from 'react';
import { useCardOptions } from '@cardEditor/cardOptions';
import { d, rotationIcons } from '../data';

const useRotationIcon = () => {
  const { rotationIconId, stateSetter } = useCardOptions();

  const rotationIcon = useMemo<RelationsInterface['rotationIcon']>(
    () => findById(rotationIcons, rotationIconId, d),
    [rotationIconId],
  );

  const setRotationIcon = useMemo(
    () => stateSetter<CardInterface['rotationIconId']>('rotationIconId'),
    [stateSetter],
  );

  return {
    rotationIcons,
    rotationIcon,
    setRotationIcon,
  };
};

export default useRotationIcon;
