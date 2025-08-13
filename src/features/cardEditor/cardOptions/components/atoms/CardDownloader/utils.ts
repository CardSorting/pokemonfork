import { toCanvas } from 'html-to-image';
import { baseFontSize, cardImgHeight, cardImgWidth } from 'src/constants';

// TODO: upon return, setLoading false;
export const makeCanvas = async (
  cardId: string,
  options?: { overrideBackgroundSrc?: string },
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

    const isExternal = (url: string) => {
      try {
        if (!url || url.startsWith('data:')) return false;
        const u = new URL(url, sameOrigin);
        return u.origin !== sameOrigin;
      } catch {
        return false;
      }
    };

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

    // If caller provided an override background, force the clone to use it
    if (options?.overrideBackgroundSrc) {
      const override = options.overrideBackgroundSrc;
      // Apply to data-bg-src wrappers
      const bgElsOverride = Array.from(div.querySelectorAll('[data-bg-src]')) as HTMLElement[];
      bgElsOverride.forEach((el) => {
        el.setAttribute('data-bg-src', override);
        const innerImg = el.querySelector('img') as HTMLImageElement | null;
        if (innerImg) innerImg.setAttribute('src', override);
      });
      // Also apply to any standalone <img> whose src looks like a generated image
      const allImgs = Array.from(div.querySelectorAll('img')) as HTMLImageElement[];
      allImgs.forEach((img) => {
        const s = img.getAttribute('src') || '';
        if (/\/generated\//.test(s)) {
          img.setAttribute('src', override);
        }
      });
    }

    // Gather all resource URLs we will need to render and convert them to object URLs
    const resourceUrls = new Set<string>();

    const images = Array.from(div.querySelectorAll('img')) as HTMLImageElement[];
    images.forEach((img) => {
      const src = img.getAttribute('src') || '';
      const absolute = (() => { try { return new URL(src, sameOrigin).toString(); } catch { return src; } })();
      if (absolute) resourceUrls.add(absolute);
    });

    const bgEls = Array.from(div.querySelectorAll('[data-bg-src]')) as HTMLElement[];
    bgEls.forEach((el) => {
      const rawUrl = el.getAttribute('data-bg-src') || '';
      if (!rawUrl) return;
      const absolute = (() => { try { return new URL(rawUrl, sameOrigin).toString(); } catch { return rawUrl; } })();
      if (absolute) resourceUrls.add(absolute);
    });

    const allElements = Array.from(div.querySelectorAll('*')) as HTMLElement[];
    allElements.forEach((el) => {
      const bg = window.getComputedStyle(el).backgroundImage;
      if (!bg || !bg.includes('url(')) return;
      const matches = Array.from(bg.matchAll(/url\(("|')?(.*?)("|')?\)/g));
      matches.forEach((m) => {
        const rawUrl = m[2];
        if (!rawUrl) return;
        const absolute = (() => { try { return new URL(rawUrl, sameOrigin).toString(); } catch { return rawUrl; } })();
        if (absolute) resourceUrls.add(absolute);
      });
    });

    // Fetch resources with no-store and create object URLs
    const urlToObjectUrl = new Map<string, string>();
    await Promise.all(
      Array.from(resourceUrls).map(async (original) => {
        try {
          const target = isExternal(original)
            ? `/api/image-proxy?url=${encodeURIComponent(original)}&_cb=${cacheBuster}&_snap=${snapId}`
            : withCb(original);
          const res = await fetch(target, { cache: 'no-store', credentials: 'omit', mode: 'cors' });
          const blob = await res.blob();
          const objUrl = URL.createObjectURL(blob);
          urlToObjectUrl.set(original, objUrl);
        } catch {}
      })
    );

    // Remove <picture> <source> elements to avoid browser picking stale srcset
    const pictureSources = Array.from(div.querySelectorAll('picture source')) as HTMLSourceElement[];
    pictureSources.forEach((source) => {
      source.removeAttribute('srcset');
      source.remove();
    });

    // Rewrite <img> to object URLs
    images.forEach((img) => {
      const src = img.getAttribute('src') || '';
      const absolute = (() => { try { return new URL(src, sameOrigin).toString(); } catch { return src; } })();
      const objUrl = urlToObjectUrl.get(absolute);
      if (objUrl) {
        img.setAttribute('src', objUrl);
        if (img.hasAttribute('srcset')) img.removeAttribute('srcset');
        if (img.hasAttribute('sizes')) img.removeAttribute('sizes');
        img.setAttribute('data-snap-object-url', objUrl);
      }
    });

    // data-bg-src wrappers: prefer inner <img>, otherwise set inline background
    bgEls.forEach((el) => {
      const rawUrl = el.getAttribute('data-bg-src') || '';
      if (!rawUrl) return;
      const absolute = (() => { try { return new URL(rawUrl, sameOrigin).toString(); } catch { return rawUrl; } })();
      const objUrl = urlToObjectUrl.get(absolute);
      if (!objUrl) return;
      const innerImg = el.querySelector('img') as HTMLImageElement | null;
      if (innerImg) {
        innerImg.setAttribute('src', objUrl);
        if (innerImg.hasAttribute('srcset')) innerImg.removeAttribute('srcset');
        if (innerImg.hasAttribute('sizes')) innerImg.removeAttribute('sizes');
        innerImg.setAttribute('data-snap-object-url', objUrl);
      } else {
        el.style.backgroundImage = `url(${objUrl})`;
        el.setAttribute('data-snap-object-url', objUrl);
        el.style.backgroundSize = '100% 100%';
        el.style.backgroundPosition = 'center';
        el.style.backgroundRepeat = 'no-repeat';
      }
    });

    // Rewrite computed background-image urls to object URLs
    allElements.forEach((el) => {
      const style = window.getComputedStyle(el);
      const bg = style.backgroundImage;
      if (bg && bg.includes('url(')) {
        const urlMatches = Array.from(bg.matchAll(/url\(("|')?(.*?)("|')?\)/g));
        if (urlMatches.length > 0) {
          let replaced = bg;
          urlMatches.forEach((m) => {
            const rawUrl = m[2];
            const absolute = (() => { try { return new URL(rawUrl, sameOrigin).toString(); } catch { return rawUrl; } })();
            const objUrl = urlToObjectUrl.get(absolute);
            if (objUrl) {
              const wrapped = `url(${objUrl})`;
              replaced = replaced.replace(m[0], wrapped);
            }
          });
          if (replaced !== bg) {
            el.style.backgroundImage = replaced;
            el.setAttribute('data-snap-object-url', '1');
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

    // Cleanup offscreen container and revoke object URLs
    try {
      const objectUrlEls = Array.from(div.querySelectorAll('[data-snap-object-url]')) as HTMLElement[];
      const urls = new Set<string>();
      objectUrlEls.forEach((el) => {
        if (el instanceof HTMLImageElement) {
          const src = el.getAttribute('src');
          if (src && src.startsWith('blob:')) urls.add(src);
        }
        const bg = el.style?.backgroundImage || '';
        const matches = Array.from(bg.matchAll(/url\(("|')?(.*?)("|')?\)/g));
        matches.forEach((m) => {
          const u = m[2];
          if (u && u.startsWith('blob:')) urls.add(u);
        });
      });
      urls.forEach((u) => {
        try { URL.revokeObjectURL(u); } catch {}
      });
    } catch {}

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
