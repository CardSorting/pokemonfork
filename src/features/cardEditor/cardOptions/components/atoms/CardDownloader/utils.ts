import { toCanvas } from 'html-to-image';
import { baseFontSize, cardImgHeight, cardImgWidth } from 'src/constants';

// TODO: upon return, setLoading false;
export const makeCanvas = async (
  cardId: string,
): Promise<HTMLCanvasElement | undefined> => {
  console.log('makeCanvas called with cardId:', cardId);

  const originalDiv = document.querySelector(`#${cardId}`) as HTMLElement | null;

  console.log('makeCanvas element check:', {
    originalDiv: !!originalDiv,
    originalDivContent: originalDiv ? 'found' : 'missing'
  });

  if (!originalDiv) {
    console.error('makeCanvas failed: missing #card element');
    return undefined;
  }

  // Create an offscreen container so layout can compute real dimensions
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-10000px';
  container.style.top = '0px';
  container.style.opacity = '0';
  container.style.pointerEvents = 'none';
  container.style.zIndex = '-1';
  document.body.appendChild(container);

  const div = originalDiv.cloneNode(true) as HTMLDivElement;
  container.appendChild(div);

  // Set desired css attributes on the clone
  div.style.width = `${cardImgWidth}px`;
  div.style.height = `${cardImgHeight}px`;
  div.style.fontSize = `${baseFontSize}px`;

  // Rewrite external resources to same-origin proxy to avoid CORS taint
  try {
    const sameOrigin = window.location.origin;
    const snapId = `${Date.now()}${Math.random().toString(36).slice(2)}`;
    const cacheBuster = snapId;

    // Helper to decide if url is external http(s)
    const isExternal = (url: string) => {
      try {
        if (!url || url.startsWith('data:')) return false;
        const u = new URL(url, sameOrigin);
        return u.origin !== sameOrigin;
      } catch {
        return false;
      }
    };

    // Helper to append cache-busting param
    const withCb = (u: string): string => {
      try {
        const urlObj = new URL(u, sameOrigin);
        urlObj.searchParams.set('_cb', cacheBuster);
        urlObj.searchParams.set('_snap', snapId);
        return urlObj.toString();
      } catch {
        return u;
      }
    };

    // Rewrite <img>
    const images = Array.from(div.querySelectorAll('img')) as HTMLImageElement[];
    images.forEach((img) => {
      const src = img.getAttribute('src') || '';
      const absolute = (() => { try { return new URL(src, sameOrigin).toString(); } catch { return src; } })();
      const finalUrl = isExternal(absolute)
        ? `/api/image-proxy?url=${encodeURIComponent(absolute)}&_cb=${cacheBuster}`
        : withCb(absolute);
      // Force unique URL per capture to defeat any per-instance caching
      const uniqueUrl = `${finalUrl}${finalUrl.includes('?') ? '&' : '?'}_snap=${snapId}`;
      img.setAttribute('src', uniqueUrl);
      // Ensure responsive image attributes do not point to stale resources
      if (img.hasAttribute('srcset')) img.removeAttribute('srcset');
      if (img.hasAttribute('sizes')) img.removeAttribute('sizes');
    });

    // Remove <picture> <source> elements to avoid browser picking stale srcset
    const pictureSources = Array.from(div.querySelectorAll('picture source')) as HTMLSourceElement[];
    pictureSources.forEach((source) => {
      source.removeAttribute('srcset');
      source.remove();
    });

    // If an element exposes a background source, only set background when no <img> child is present
    // to avoid duplicating the same image (wrapper bg + inner <img>) during capture.
    const bgEls = Array.from(div.querySelectorAll('[data-bg-src]')) as HTMLElement[];
    bgEls.forEach((el) => {
      const rawUrl = el.getAttribute('data-bg-src') || '';
      if (!rawUrl) return;
      const absolute = (() => { try { return new URL(rawUrl, sameOrigin).toString(); } catch { return rawUrl; } })();
      const finalUrl = isExternal(absolute)
        ? `/api/image-proxy?url=${encodeURIComponent(absolute)}&_cb=${cacheBuster}&_snap=${snapId}`
        : withCb(absolute);

      const innerImg = el.querySelector('img') as HTMLImageElement | null;
      if (innerImg) {
        // Force the inner image to use the latest background source to avoid stale captures
        const uniqueUrl = `${finalUrl}${finalUrl.includes('?') ? '&' : '?'}_snap=${snapId}`;
        innerImg.setAttribute('src', uniqueUrl);
        if (innerImg.hasAttribute('srcset')) innerImg.removeAttribute('srcset');
        if (innerImg.hasAttribute('sizes')) innerImg.removeAttribute('sizes');
        return;
      }

      // Fallback when no inner image exists: use background-image
      const uniqueBg = `${finalUrl}${finalUrl.includes('?') ? '&' : '?'}_snap=${snapId}`;
      el.style.backgroundImage = `url(${uniqueBg})`;
      el.style.backgroundSize = '100% 100%';
      el.style.backgroundPosition = 'center';
      el.style.backgroundRepeat = 'no-repeat';
    });

    // Rewrite background-image urls via inline style override
    const allElements = Array.from(div.querySelectorAll('*')) as HTMLElement[];
    allElements.forEach((el) => {
      const style = window.getComputedStyle(el);
      const bg = style.backgroundImage;
      if (bg && bg.includes('url(')) {
        const urlMatches = Array.from(bg.matchAll(/url\(("|')?(.*?)("|')?\)/g));
        if (urlMatches.length > 0) {
          let replaced = bg;
          urlMatches.forEach((m) => {
            const rawUrl = m[2];
            if (isExternal(rawUrl)) {
              const absolute = (() => { try { return new URL(rawUrl, sameOrigin).toString(); } catch { return rawUrl; } })();
              const proxied = `url(/api/image-proxy?url=${encodeURIComponent(absolute)}&_cb=${cacheBuster}&_snap=${snapId})`;
              replaced = replaced.replace(m[0], proxied);
            } else {
              const absolute = (() => { try { return new URL(rawUrl, sameOrigin).toString(); } catch { return rawUrl; } })();
              const withCache = `url(${withCb(absolute)})`;
              replaced = replaced.replace(m[0], withCache);
            }
          });
          if (replaced !== bg) {
            el.style.backgroundImage = replaced;
          }
        }
      }
    });
  } catch (e) {
    console.warn('Resource rewrite skipped:', e);
  }

  // Allow the browser to layout the offscreen element
  await new Promise(requestAnimationFrame);
  await new Promise(requestAnimationFrame);

  // Best-effort: wait briefly for images and background images to load to avoid
  // capturing stale or previous resources.
  async function waitForResources(root: HTMLElement, timeoutMs = 2000): Promise<void> {
    const imgElements = Array.from(root.querySelectorAll('img')) as HTMLImageElement[];
    const allElements = Array.from(root.querySelectorAll('*')) as HTMLElement[];

    // Extract background-image URLs from computed styles
    const bgUrls = new Set<string>();
    allElements.forEach((el) => {
      const bg = window.getComputedStyle(el).backgroundImage;
      if (!bg || !bg.includes('url(')) return;
      const matches = Array.from(bg.matchAll(/url\(("|')?(.*?)("|')?\)/g));
      matches.forEach((m) => {
        const url = m[2];
        if (url) bgUrls.add(url);
      });
    });

    const waiters: Promise<any>[] = [];

    // Wait for <img> elements
    imgElements.forEach((img) => {
      if (img.complete && img.naturalWidth > 0) return;
      waiters.push(
        new Promise<void>((resolve) => {
          const onDone = () => {
            img.removeEventListener('load', onDone);
            img.removeEventListener('error', onDone);
            resolve();
          };
          img.addEventListener('load', onDone);
          img.addEventListener('error', onDone);
        })
      );
    });

    // Preload background-image URLs
    bgUrls.forEach((src) => {
      waiters.push(
        new Promise<void>((resolve) => {
          const im = new Image();
          im.onload = () => resolve();
          im.onerror = () => resolve();
          im.src = src;
        })
      );
    });

    if (waiters.length === 0) return;

    await Promise.race([
      Promise.allSettled(waiters).then(() => undefined),
      new Promise((resolve) => setTimeout(resolve, timeoutMs)),
    ]);
  }

  try {
    await waitForResources(div, 2000);
  } catch {}

  console.log('Canvas generation settings:', {
    cardImgWidth,
    cardImgHeight,
    baseFontSize,
    divClientWidth: div.clientWidth,
    divClientHeight: div.clientHeight
  });

  try {
    const width = div.clientWidth || cardImgWidth;
    const height = div.clientHeight || cardImgHeight;
    const canvas = await toCanvas(div, {
      backgroundColor: 'transparent',
      height,
      width,
      cacheBust: true,
      fetchRequestInit: { mode: 'cors', credentials: 'omit', cache: 'no-store' },
    });
    
    console.log('Canvas generated successfully:', {
      canvasWidth: canvas.width,
      canvasHeight: canvas.height
    });

    // Cleanup offscreen container
    container.remove();
    console.log('Cleanup: offscreen container removed');
    
    return canvas;
  } catch (error) {
    try {
      console.error('Error during canvas generation:', error instanceof Error ? { message: error.message, stack: error.stack } : error);
    } catch {
      console.error('Error during canvas generation (stringified):', String(error));
    }
    // Ensure cleanup
    container.remove();
    return undefined;
  }
};
