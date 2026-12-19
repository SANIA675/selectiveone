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
 * Free client-side white-background floodfill & top-aligned 464x608 WebP crop
 * for ready-made hanger photos on a solid white background.
 */
export function knockoutWhiteToHangerPng(
  dataUrl: string,
  isLightGarment: boolean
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
      const threshold = isLightGarment ? 246 : 228;
      const isBg = (idx: number) =>
        d[idx] >= threshold && d[idx + 1] >= threshold && d[idx + 2] >= threshold;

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
      resolve(out.toDataURL('image/webp', 0.9));
    };
    img.src = dataUrl;
  });
}
