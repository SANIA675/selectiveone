/**
 * Neutralize spreadsheet formula prefixes and escape CSV double quotes
 * so exported order CSVs are safe to open in Excel / Google Sheets.
 */
export function csvSafeCell(value: unknown): string {
  const raw = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

/**
 * Only permit safe root-relative asset paths, HTTPS URLs, or raster base64 data URLs.
 * Blocks javascript:, vbscript:, and data:image/svg+xml schemes.
 */
export function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/assets/')) return true;
  if (trimmed.startsWith('https://')) return true;
  if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return trimmed.length <= 450_000;
  }
  return false;
}

/**
 * Normalize a phone number into a safe wa.me chat URL (prepends 91 for 10-digit Indian numbers).
 */
export function buildWhatsAppUrl(phone?: string, message?: string): string {
  const digits = String(phone ?? '').replace(/\D/g, '');
  if (!digits || digits.length < 10 || digits.length > 15) return '';
  const full = digits.length === 10 ? `91${digits}` : digits;
  const base = `https://wa.me/${full}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/**
 * Normalize an Instagram handle (@brand / brand) or full https://instagram.com/... URL.
 * Rejects non-HTTPS or non-Instagram origins so admin edits cannot inject javascript: links.
 */
export function normalizeInstagramUrl(input?: string): string {
  const raw = String(input ?? '').trim();
  if (!raw) return '';
  if (raw.startsWith('@')) {
    const handle = raw.slice(1).replace(/[^a-zA-Z0-9._]/g, '');
    return handle ? `https://www.instagram.com/${handle}/` : '';
  }
  if (/^[a-zA-Z0-9._]{1,40}$/.test(raw)) {
    return `https://www.instagram.com/${raw}/`;
  }
  try {
    const parsed = new URL(raw);
    if (
      parsed.protocol === 'https:' &&
      /(^|\.)instagram\.com$/i.test(parsed.hostname)
    ) {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

/**
 * Downscale a raster image File in the browser into a compact data URL
 * so uploads stay fast and comfortably under Firestore's 1 MB document cap.
 */
export function readAndResizeImageFile(
  file: File,
  maxDim = 960
): Promise<{ dataUrl: string; mimeType: string; hasTransparency: boolean }> {
  return new Promise((resolve, reject) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      reject(new Error('Please select a JPEG, PNG, or WebP photo.'));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      reject(new Error('Photo must be under 10 MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.onload = () => {
      const src = String(reader.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Image canvas is unavailable in this browser.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);

        // Detect real alpha transparency (sample corners & grid fast)
        let hasTransparency = false;
        if (file.type === 'image/png' || file.type === 'image/webp') {
          const data = ctx.getImageData(0, 0, w, h).data;
          const step = Math.max(4, Math.floor((w * h) / 4000)) * 4;
          for (let i = 3; i < data.length; i += step) {
            if (data[i] < 245) {
              hasTransparency = true;
              break;
            }
          }
        }

        // Keep transparency compact in WebP so cutouts fit cleanly inside Firestore limits
        const outMime = hasTransparency ? 'image/webp' : 'image/jpeg';
        const dataUrl = hasTransparency
          ? canvas.toDataURL('image/webp', 0.9)
          : canvas.toDataURL('image/jpeg', 0.86);
        resolve({ dataUrl, mimeType: outMime, hasTransparency });
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Trim empty transparent margins around a ready-made hanger cutout and align
 * the hook apex to y=0 inside a 464x608 frame (matching the 3D rail's 580:760 ratio).
 */
export function fitCutoutToRailFrame(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve(dataUrl);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(dataUrl);
      ctx.drawImage(img, 0, 0);
      const { width: w, height: h } = canvas;
      const d = ctx.getImageData(0, 0, w, h).data;

      let minX = w, minY = h, maxX = 0, maxY = 0;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (d[(y * w + x) * 4 + 3] > 20) {
            if (x < minX) minX = x;
            if (y < minY) minY = y;
            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX <= minX || maxY <= minY) return resolve(dataUrl);

      const tw = maxX - minX + 1;
      const th = maxY - minY + 1;
      const out = document.createElement('canvas');
      out.width = 464;
      out.height = 608;
      const octx = out.getContext('2d');
      if (!octx) return resolve(dataUrl);
      const scale = Math.min(448 / tw, 598 / th);
      const dw = Math.round(tw * scale);
      const dh = Math.round(th * scale);
      octx.drawImage(canvas, minX, minY, tw, th, Math.round((464 - dw) / 2), 0, dw, dh);
      resolve(out.toDataURL('image/webp', 0.9));
    };
    img.src = dataUrl;
  });
}

/**
 * Check whether an image has a relatively uniform studio background along its 4 corners.
 */
function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Math.round((sorted[mid - 1] + sorted[mid]) / 2)
    : sorted[mid];
}

/**
 * Sample ONLY the outer left & right margins (never top-center where a hanger hook
 * or model's torso sits) using median RGB so solid white/light studio backgrounds
 * are detected accurately even when subjects touch the top or bottom frame.
 */
function sampleCornerBackground(
  d: Uint8ClampedArray,
  w: number,
  h: number
): { r: number; g: number; b: number; uniform: boolean } {
  const coords: [number, number][] = [];
  for (const frac of [0.03, 0.15, 0.35, 0.55, 0.75, 0.94]) {
    const y = Math.max(1, Math.min(h - 2, Math.round(h * frac)));
    coords.push([1, y], [Math.min(w - 2, 4), y], [w - 2, y], [Math.max(1, w - 5), y]);
  }
  const samples = coords
    .filter(([x, y]) => x >= 0 && y >= 0 && x < w && y < h)
    .map(([x, y]) => {
      const i = (y * w + x) * 4;
      return { r: d[i], g: d[i + 1], b: d[i + 2] };
    });
  if (samples.length < 4) return { r: 255, g: 255, b: 255, uniform: false };
  const r = median(samples.map((c) => c.r));
  const g = median(samples.map((c) => c.g));
  const b = median(samples.map((c) => c.b));
  const matching = samples.filter(
    (c) => Math.hypot(c.r - r, c.g - g, c.b - b) <= 36
  ).length;
  return { r, g, b, uniform: matching / samples.length >= 0.6 };
}

/**
 * Free client-side solid-background floodfill & top-aligned 464x608 WebP crop.
 * Samples corner studio color so pure white, off-white, cream, or light-gray
 * hanger backgrounds strip cleanly directly in the browser.
 */
export function knockoutWhiteToHangerPng(
  dataUrl: string,
  isLightGarment: boolean,
  toleranceOverride?: number
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve(dataUrl);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(dataUrl);
      ctx.drawImage(img, 0, 0);
      const imgData = ctx.getImageData(0, 0, img.width, img.height);
      const d = imgData.data;
      const w = img.width;
      const h = img.height;
      const visited = new Uint8Array(w * h);
      const bg = sampleCornerBackground(d, w, h);
      const tol = toleranceOverride ?? (isLightGarment ? 18 : 34);
      const tolSq = tol * tol;

      const isBg = (idx: number) => {
        if (d[idx + 3] < 24) return true;
        const dr = d[idx] - bg.r;
        const dg = d[idx + 1] - bg.g;
        const db = d[idx + 2] - bg.b;
        return dr * dr + dg * dg + db * db <= tolSq;
      };

      const queue: number[] = [];
      const push = (x: number, y: number) => {
        if (x < 0 || y < 0 || x >= w || y >= h) return;
        const p = y * w + x;
        if (visited[p]) return;
        if (!isBg(p * 4)) return;
        visited[p] = 1;
        queue.push(p);
      };
      for (let x = 0; x < w; x++) {
        push(x, 0);
        push(x, h - 1);
      }
      for (let y = 0; y < h; y++) {
        push(0, y);
        push(w - 1, y);
      }
      let head = 0;
      while (head < queue.length) {
        const p = queue[head++];
        d[p * 4 + 3] = 0;
        const x = p % w;
        const y = (p - x) / w;
        push(x + 1, y);
        push(x - 1, y);
        push(x, y + 1);
        push(x, y - 1);
      }

      // Soften 1px outer fringe slightly to avoid jagged white halos on dark garments
      if (!isLightGarment) {
        const edgeCopy = new Uint8Array(w * h);
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const p = y * w + x;
            if (d[p * 4 + 3] === 0) continue;
            if (
              d[(p - 1) * 4 + 3] === 0 ||
              d[(p + 1) * 4 + 3] === 0 ||
              d[(p - w) * 4 + 3] === 0 ||
              d[(p + w) * 4 + 3] === 0
            ) {
              edgeCopy[p] = 1;
            }
          }
        }
        for (let p = 0; p < edgeCopy.length; p++) {
          if (edgeCopy[p]) {
            const i = p * 4;
            const dist = Math.hypot(d[i] - bg.r, d[i + 1] - bg.g, d[i + 2] - bg.b);
            if (dist < tol * 1.45) {
              d[i + 3] = Math.round(d[i + 3] * 0.45);
            }
          }
        }
      }

      ctx.putImageData(imgData, 0, 0);

      // Trim bounding box
      let minX = w, minY = h, maxX = 0, maxY = 0;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (d[(y * w + x) * 4 + 3] > 20) {
            if (x < minX) minX = x;
            if (y < minY) minY = y;
            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX <= minX || maxY <= minY) return resolve(dataUrl);

      const tw = maxX - minX + 1;
      const th = maxY - minY + 1;
      const out = document.createElement('canvas');
      out.width = 464;
      out.height = 608;
      const octx = out.getContext('2d');
      if (!octx) return resolve(dataUrl);
      const scale = Math.min(448 / tw, 598 / th);
      const dw = Math.round(tw * scale);
      const dh = Math.round(th * scale);
      octx.drawImage(canvas, minX, minY, tw, th, Math.round((464 - dw) / 2), 0, dw, dh);
      resolve(out.toDataURL('image/webp', 0.88));
    };
    img.src = dataUrl;
  });
}

/**
 * Automatically prepare any uploaded hanger photo for the 3D rail:
 * - Already transparent PNG/WebP -> keep pixels untouched, trim & hook-align
 * - Solid studio background (white/cream/light grey) -> strip background & hook-align
 */
export async function prepareHangerCutout(
  resized: { dataUrl: string; hasTransparency: boolean },
  isLightGarment: boolean
): Promise<{ dataUrl: string; mode: 'transparent' | 'bg-removed' | 'original' }> {
  if (resized.hasTransparency) {
    const aligned = await fitCutoutToRailFrame(resized.dataUrl);
    return { dataUrl: aligned, mode: 'transparent' };
  }
  const probe = await new Promise<boolean>((resolve) => {
    const img = new Image();
    img.onerror = () => resolve(false);
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext('2d');
      if (!ctx) return resolve(false);
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, c.width, c.height).data;
      const bg = sampleCornerBackground(data, c.width, c.height);
      const brightness = (bg.r + bg.g + bg.b) / 3;
      resolve(bg.uniform && brightness >= 180);
    };
    img.src = resized.dataUrl;
  });
  if (probe) {
    const cutout = await knockoutWhiteToHangerPng(resized.dataUrl, isLightGarment);
    return { dataUrl: cutout, mode: 'bg-removed' };
  }
  return { dataUrl: resized.dataUrl, mode: 'original' };
}
