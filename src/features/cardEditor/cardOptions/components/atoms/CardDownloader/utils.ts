import { toCanvas } from 'html-to-image';
import { baseFontSize, cardImgHeight, cardImgWidth } from 'src/constants';

// TODO: upon return, setLoading false;
export const makeCanvas = async (
  cardId: string,
): Promise<HTMLCanvasElement | undefined> => {
  console.log('makeCanvas called with cardId:', cardId);
  
  const tempDiv = document.querySelector('#temp') as HTMLElement | null;
  const originalDiv = document.querySelector(
    `#${cardId}`,
  ) as HTMLElement | null;

  console.log('makeCanvas element check:', {
    tempDiv: !!tempDiv,
    originalDiv: !!originalDiv,
    tempDivContent: tempDiv ? 'found' : 'missing',
    originalDivContent: originalDiv ? 'found' : 'missing'
  });

  if (!tempDiv || !originalDiv) {
    console.error('makeCanvas failed: missing elements', { tempDiv: !!tempDiv, originalDiv: !!originalDiv });
    return undefined;
  }

  const div = originalDiv.cloneNode(true) as HTMLCanvasElement;
  console.log('Cloned div created');
  
  // Add the cloned div to the DOM in an invisible div
  tempDiv.append(div);
  console.log('Cloned div appended to temp container');

  // Set desired css attributes
  div.style.width = `${cardImgWidth}px`;
  div.style.height = `${cardImgHeight}px`;
  div.style.fontSize = `${baseFontSize}px`;
  
  console.log('Canvas generation settings:', {
    cardImgWidth,
    cardImgHeight,
    baseFontSize,
    divClientWidth: div.clientWidth,
    divClientHeight: div.clientHeight
  });

  try {
    const canvas = await toCanvas(div, {
      backgroundColor: 'transparent',
      height: div.clientHeight,
      width: div.clientWidth,
    });
    
    console.log('Canvas generated successfully:', {
      canvasWidth: canvas.width,
      canvasHeight: canvas.height
    });

    // Remove the cloned div from the dom
    div.remove();
    console.log('Cleanup: cloned div removed');
    
    return canvas;
  } catch (error) {
    console.error('Error during canvas generation:', error);
    div.remove(); // Cleanup on error
    return undefined;
  }
};
