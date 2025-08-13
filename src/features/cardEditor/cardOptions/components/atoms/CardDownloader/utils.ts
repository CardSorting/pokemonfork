import { toCanvas } from 'html-to-image';
import { baseFontSize, cardImgHeight, cardImgWidth } from 'src/constants';

// Transparent 1x1 PNG placeholder for any image that fails to resolve
const TRANSPARENT_PNG_DATA_URI =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO0O2XYAAAAASUVORK5CYII=';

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
          if (!res.ok) throw new Error(`fetch ${res.status}`);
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

    // Rewrite <img> to object URLs. If any image fails to map, replace with placeholder to avoid errors.
    images.forEach((img) => {
      const src = img.getAttribute('src') || '';
      const absolute = (() => { try { return new URL(src, sameOrigin).toString(); } catch { return src; } })();
      const objUrl = urlToObjectUrl.get(absolute);
      if (objUrl) {
        img.setAttribute('src', objUrl);
        if (img.hasAttribute('srcset')) img.removeAttribute('srcset');
        if (img.hasAttribute('sizes')) img.removeAttribute('sizes');
        img.setAttribute('data-snap-object-url', objUrl);
      } else {
        // Fallback within blob strategy: use proxy/cache-busted URL so image still renders
        const fallback = isExternal(absolute)
          ? `/api/image-proxy?url=${encodeURIComponent(absolute)}&_cb=${cacheBuster}&_snap=${snapId}`
          : withCb(absolute);
        img.setAttribute('src', fallback || TRANSPARENT_PNG_DATA_URI);
        if (img.hasAttribute('srcset')) img.removeAttribute('srcset');
        if (img.hasAttribute('sizes')) img.removeAttribute('sizes');
        img.setAttribute('data-snap-proxy-url', '1');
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
            } else {
              const proxied = isExternal(absolute)
                ? `/api/image-proxy?url=${encodeURIComponent(absolute)}&_cb=${cacheBuster}&_snap=${snapId}`
                : withCb(absolute);
              if (proxied) {
                const wrapped = `url(${proxied})`;
                replaced = replaced.replace(m[0], wrapped);
              }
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
  async function waitForResources(root: HTMLElement, timeoutMs = 2500): Promise<void> {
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

  // Light-touch normalization: only fix extreme negative stacking that could hide layers entirely.
  const applyMinimalSafety = (root: HTMLElement) => {
    try {
      const all = Array.from(root.querySelectorAll('*')) as HTMLElement[];
      all.forEach((el) => {
        const cs = window.getComputedStyle(el);
        const z = Number.parseInt(cs.zIndex);
        if (!Number.isNaN(z) && z < -50) el.style.zIndex = '-50';
      });
      // Ensure background wrapper isn't hidden behind root due to negative z-index or 3D transforms
      const bgWrappers = Array.from(root.querySelectorAll('[data-bg-src]')) as HTMLElement[];
      bgWrappers.forEach((el) => {
        el.style.zIndex = '0';
        el.style.transform = 'none';
      });
      // Normalize Next.js-like img sizing (width/height 0 with min constraints)
      const imgs = Array.from(root.querySelectorAll('img')) as HTMLImageElement[];
      imgs.forEach((img) => {
        const cs = window.getComputedStyle(img);
        const w = parseFloat(cs.width);
        const h = parseFloat(cs.height);
        if ((Number.isNaN(w) || w === 0) || (Number.isNaN(h) || h === 0)) {
          img.style.width = '100%';
          img.style.height = '100%';
          img.style.objectFit = img.style.objectFit || 'contain';
        }
      });
    } catch {}
  };

  applyMinimalSafety(div);

  console.log('Canvas generation settings:', {
    cardImgWidth,
    cardImgHeight,
    baseFontSize,
    divClientWidth: div.clientWidth,
    divClientHeight: div.clientHeight
  });

  const attemptCleanup = () => {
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
    try { container.remove(); } catch {}
  };

  const tryRender = async (node: HTMLElement) => {
    const width = node.clientWidth || cardImgWidth;
    const height = node.clientHeight || cardImgHeight;
    return await toCanvas(node, {
      backgroundColor: 'transparent',
      height,
      width,
      cacheBust: true,
      imagePlaceholder: TRANSPARENT_PNG_DATA_URI,
      fetchRequestInit: { mode: 'cors', credentials: 'omit', cache: 'no-store' },
    });
  };

  try {
    const canvas = await tryRender(div);
    attemptCleanup();
    console.log('Canvas generated successfully (blob strategy):', { w: canvas.width, h: canvas.height });
    return canvas;
  } catch (errorA) {
    try {
      console.error('Canvas generation failed (blob strategy):', errorA instanceof Error ? { name: errorA.name, message: errorA.message } : errorA);
    } catch {}
    // Fallback: simple rewrite strategy without blob/object URLs
    attemptCleanup();

    const container2 = document.createElement('div');
    container2.style.position = 'fixed';
    container2.style.left = '-10000px';
    container2.style.top = '0px';
    container2.style.opacity = '0';
    container2.style.pointerEvents = 'none';
    container2.style.zIndex = '-1';
    document.body.appendChild(container2);
    const div2 = originalDiv.cloneNode(true) as HTMLDivElement;
    container2.appendChild(div2);
    div2.style.width = `${cardImgWidth}px`;
    div2.style.height = `${cardImgHeight}px`;
    div2.style.fontSize = `${baseFontSize}px`;

    try {
      const sameOrigin = window.location.origin;
      const snapId2 = `${Date.now()}${Math.random().toString(36).slice(2)}`;
      const withCb2 = (u: string) => {
        try { const x = new URL(u, sameOrigin); x.searchParams.set('_cb', snapId2); x.searchParams.set('_snap', snapId2); return x.toString(); } catch { return u; }
      };
      const isExternal2 = (u: string) => { try { if (!u || u.startsWith('data:')) return false; const x = new URL(u, sameOrigin); return x.origin !== sameOrigin; } catch { return false; } };

      const imgs2 = Array.from(div2.querySelectorAll('img')) as HTMLImageElement[];
      imgs2.forEach((img) => {
        let s = img.getAttribute('src') || '';
        if (options?.overrideBackgroundSrc && /\/generated\//.test(s)) s = options.overrideBackgroundSrc;
        const abs = (() => { try { return new URL(s, sameOrigin).toString(); } catch { return s; } })();
        const final = isExternal2(abs) ? `/api/image-proxy?url=${encodeURIComponent(abs)}&_cb=${snapId2}&_snap=${snapId2}` : withCb2(abs);
        img.setAttribute('src', final);
        if (img.hasAttribute('srcset')) img.removeAttribute('srcset');
        if (img.hasAttribute('sizes')) img.removeAttribute('sizes');
      });
      // Remove <source>
      Array.from(div2.querySelectorAll('picture source')).forEach((el) => el.remove());
      // data-bg-src
      const bg2 = Array.from(div2.querySelectorAll('[data-bg-src]')) as HTMLElement[];
      bg2.forEach((el) => {
        const raw = options?.overrideBackgroundSrc || el.getAttribute('data-bg-src') || '';
        if (!raw) return;
        const abs = (() => { try { return new URL(raw, sameOrigin).toString(); } catch { return raw; } })();
        const final = isExternal2(abs) ? `/api/image-proxy?url=${encodeURIComponent(abs)}&_cb=${snapId2}&_snap=${snapId2}` : withCb2(abs);
        const inner = el.querySelector('img') as HTMLImageElement | null;
        if (inner) {
          inner.setAttribute('src', final);
          if (inner.hasAttribute('srcset')) inner.removeAttribute('srcset');
          if (inner.hasAttribute('sizes')) inner.removeAttribute('sizes');
        } else {
          el.style.backgroundImage = `url(${final})`;
          el.style.backgroundSize = '100% 100%';
          el.style.backgroundPosition = 'center';
          el.style.backgroundRepeat = 'no-repeat';
        }
      });
    } catch {}

    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    applyMinimalSafety(div2);
    try {
      const canvas2 = await tryRender(div2);
      try { container2.remove(); } catch {}
      console.log('Canvas generated successfully (simple strategy):', { w: canvas2.width, h: canvas2.height });
      return canvas2;
    } catch (errorB) {
      try { console.error('Canvas generation failed (simple strategy):', errorB instanceof Error ? { name: errorB.name, message: errorB.message } : errorB); } catch {}
      try { container2.remove(); } catch {}
      return undefined;
    }
  }
};
