import {
  baseFontSize,
  cardId,
  cardImgAspect,
  cardImgWidth,
} from '@cardEditor/cardStyles/constants';
import { FC, useMemo, useState, useCallback } from 'react';
import { useDebounce, useElementSize } from 'usehooks-ts';
import { useRarityIcon } from '@cardEditor/cardOptions/rarityIcon';
import CardInfo from '../blocks/CardInfo';
import Debug from '../blocks/Debug';
import Moves from '../blocks/Moves';
import NameBar from '../blocks/NameBar';
import Hitpoints from '../blocks/NameBar/fields/Hitpoints';
import TypeBar from '../blocks/TypeBar';
import BackgroundImg from '../fields/BackgroundImg';
import CardImage from '../fields/CardImage';
import Description from '../fields/Description';
import DexStats from '../fields/DexStats';
import ImgLayer1 from '../fields/ImgLayer1';
import ImgLayer2 from '../fields/ImgLayer2';
import PrevolveImg from '../fields/PrevolveImg';
import PrevolveName from '../fields/PrevolveName';
import SvgHelpers from '../fields/SvgHelpers';
import TypeImg from '../fields/TypeImg';
import { CardContainer, CardContent, ShadowboxFrame, TransparentGlass, ShadowboxBackground, HolographicShine } from './styles';

const CardDisplay: FC = () => {
  const [cardElement, setCardElement] = useState<HTMLDivElement | null>(null);
  const [squareRef, { width }] = useElementSize();
  const debouncedWidth = useDebounce<number>(width, 250);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [isHovering, setIsHovering] = useState(false);
  const { rarityIcon } = useRarityIcon();

  const fontSize = useMemo<number>(
    () =>
      debouncedWidth
        ? debouncedWidth / (cardImgWidth / baseFontSize)
        : baseFontSize,
    [debouncedWidth],
  );

  const height = useMemo<number>(
    () => debouncedWidth * cardImgAspect,
    [debouncedWidth],
  );

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardElement) return;
    
    const rect = cardElement.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    
    const deltaX = e.clientX - centerX;
    const deltaY = e.clientY - centerY;
    
    // Enhanced tilt calculation with exponential curve for organic feel
    const normalizedX = deltaX / (rect.width / 2);
    const normalizedY = deltaY / (rect.height / 2);
    
    // Apply organic easing curve with slight asymmetry for natural feel
    const easedX = Math.sign(normalizedX) * Math.pow(Math.abs(normalizedX), 0.75);
    const easedY = Math.sign(normalizedY) * Math.pow(Math.abs(normalizedY), 0.8);
    
    // Add subtle card flex - more tilt at edges for organic bend effect
    const flexMultiplierX = 1 + Math.abs(normalizedX) * 0.2;
    const flexMultiplierY = 1 + Math.abs(normalizedY) * 0.15;
    
    const rotateX = easedY * -28 * flexMultiplierY; // Organic flex
    const rotateY = easedX * 28 * flexMultiplierX;
    
    setTilt({ x: rotateX, y: rotateY });
  }, [cardElement]);

  const handleMouseEnter = useCallback(() => {
    setIsHovering(true);
  }, []);

  const handleMouseLeave = useCallback(() => {
    setIsHovering(false);
    setTilt({ x: 0, y: 0 });
  }, []);

  const combinedRef = useCallback((node: HTMLDivElement | null) => {
    setCardElement(node);
    squareRef(node);
  }, [squareRef]);

  return (
    <CardContainer
      id={cardId}
      $fontSize={fontSize}
      $height={height}
      $tiltX={tilt.x}
      $tiltY={tilt.y}
      $isHovering={isHovering}
      ref={combinedRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Shadowbox background - deepest layer */}
      <ShadowboxBackground $isHovering={isHovering} />
      
      {/* Shadowbox frame - front layer */}
      <ShadowboxFrame
        $tiltX={tilt.x}
        $tiltY={tilt.y}
        $isHovering={isHovering}
      />
      
      {/* Transparent protective glass */}
      <TransparentGlass
        $tiltX={tilt.x}
        $tiltY={tilt.y}
        $isHovering={isHovering}
      />
      
      {/* Holographic shine for rare cards */}
      {rarityIcon && (
        <HolographicShine
          $isVisible={!!rarityIcon}
          $tiltX={tilt.x}
          $tiltY={tilt.y}
          $isHovering={isHovering}
        />
      )}
      
      <Debug />
      <SvgHelpers />
      <CardContent
        $tiltX={tilt.x}
        $tiltY={tilt.y}
        $isHovering={isHovering}
      >
        <NameBar />
        <Hitpoints />
        <PrevolveName />
        <PrevolveImg />
        <TypeImg />
        <DexStats />
        <Moves />
        <Description />
        <TypeBar />
        <CardInfo />
      </CardContent>
      <BackgroundImg />
      <ImgLayer1 />
      <CardImage />
      <ImgLayer2 />
    </CardContainer>
  );
};

export default CardDisplay;
