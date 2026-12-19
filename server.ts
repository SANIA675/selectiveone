import 'dotenv/config';
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { GoogleGenAI } from '@google/genai';
import express, { type NextFunction, type Request, type Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import helmet from 'helmet';
import { createServer as createViteServer } from 'vite';

const execFileAsync = promisify(execFile);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const ADMIN_EMAIL = 'aimer.blr@gmail.com';
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB raw decoded image limit
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const RATE_LIMIT_MAX_REQUESTS = 12;

// Load public Firebase projectId strictly to verify Firebase ID tokens cryptographically (no IAM required).
async function readFirebaseProjectId(): Promise<string> {
  const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  const raw = await fs.readFile(cfgPath, 'utf8');
  const parsed = JSON.parse(raw) as { projectId?: string };
  if (!parsed.projectId || parsed.projectId === 'remixed-project-id') {
    throw new Error('Firebase projectId is missing or unconfigured.');
  }
  return parsed.projectId;
}

const projectId = await readFirebaseProjectId();
const adminApp = getApps().length ? getApp() : initializeApp({ projectId });
const adminAuth = getAuth(adminApp);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Simple sliding-window in-memory rate limiter for expensive admin AI endpoints
const rateBuckets = new Map<string, number[]>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (rateBuckets.get(key) ?? []).filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateBuckets.set(key, recent);
    return true;
  }
  recent.push(now);
  rateBuckets.set(key, recent);
  // Periodic pruning so memory stays bounded
  if (rateBuckets.size > 500) {
    for (const [k, list] of rateBuckets.entries()) {
      const alive = list.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
      if (alive.length === 0) rateBuckets.delete(k);
      else rateBuckets.set(k, alive);
    }
  }
  return false;
}

// Verify genuine binary image headers so renamed scripts/SVGs can never pass as photos
function matchesImageMagicBytes(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

function sanitizeLabel(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[\r\n\t<>`{}[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

interface AuthedRequest extends Request {
  adminUid?: string;
  adminEmail?: string;
}

async function requireVerifiedAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in as admin.' });
    return;
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 4096) {
    res.status(401).json({ error: 'Invalid authentication token.' });
    return;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    const email = (decoded.email || '').toLowerCase();
    if (decoded.email_verified !== true || email !== ADMIN_EMAIL) {
      res.status(403).json({ error: 'Forbidden: verified admin access only.' });
      return;
    }
    req.adminUid = decoded.uid;
    req.adminEmail = email;
    next();
  } catch {
    res.status(401).json({ error: 'Your session expired. Please sign in again.' });
  }
}

async function knockoutBackgroundWithImageMagick(
  inputBuffer: Buffer,
  isLightGarment: boolean
): Promise<Buffer | null> {
  const id = crypto.randomUUID();
  const tmpDir = os.tmpdir();
  const inPath = path.resolve(tmpDir, `so-in-${id}.png`);
  const outPath = path.resolve(tmpDir, `so-out-${id}.png`);
  if (!inPath.startsWith(tmpDir + path.sep) || !outPath.startsWith(tmpDir + path.sep)) {
    return null;
  }
  try {
    await fs.writeFile(inPath, inputBuffer);
    const fuzz = isLightGarment ? '2.2%' : '6.5%';
    await execFileAsync('convert', [
      inPath,
      '-alpha',
      'set',
      '-bordercolor',
      'white',
      '-border',
      '1x1',
      '-fill',
      'none',
      '-fuzz',
      fuzz,
      '-draw',
      'color 0,0 floodfill',
      '-draw',
      'color 2,2 floodfill',
      '-shave',
      '1x1',
      '-trim',
      '+repage',
      '-resize',
      '450x598>',
      '-background',
      'none',
      '-gravity',
      'North',
      '-extent',
      '464x608',
      '-strip',
      `PNG32:${outPath}`,
    ]);
    return await fs.readFile(outPath);
  } catch {
    return null;
  } finally {
    await Promise.allSettled([fs.unlink(inPath), fs.unlink(outPath)]);
  }
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Security headers tuned to protect the app while allowing AI Studio iframe preview & Google Sign-In popup
app.use(
  helmet({
    contentSecurityPolicy: false,
    frameguard: false,
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    hsts: IS_PROD ? { maxAge: 31536000, includeSubDomains: true } : false,
  })
);

app.use((_req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), payment=(), geolocation=(self)');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
});

app.use(express.json({ limit: '8mb' }));
app.use(express.urlencoded({ extended: false, limit: '64kb' }));

// Lightweight public health check (exposes no secrets or internal metadata)
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Admin-only endpoint: convert any uploaded shirt/polo photo into a clean 3D rail wooden-hanger cutout
app.post(
  '/api/admin/convert-garment',
  requireVerifiedAdmin,
  async (req: AuthedRequest, res: Response) => {
    const rateKey = `${req.adminUid || req.ip || 'anon'}`;
    if (isRateLimited(rateKey)) {
      res.status(429).json({
        error: 'Too many conversions in a short window. Please wait a couple of minutes.',
      });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error:
          'Image conversion key is not configured yet. Please select a paid Gemini API key in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const rawBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
    const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
    const brandName = sanitizeLabel(body.brandName, 60);
    const colorName = sanitizeLabel(body.colorName, 40);
    const garmentType = sanitizeLabel(body.garmentType, 40) || 'shirt';

    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      res.status(400).json({ error: 'Only JPEG, PNG, and WebP photos are allowed.' });
      return;
    }

    const cleanedBase64 = rawBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
    if (!cleanedBase64 || !/^[A-Za-z0-9+/=]+$/.test(cleanedBase64)) {
      res.status(400).json({ error: 'Invalid image payload.' });
      return;
    }

    const decoded = Buffer.from(cleanedBase64, 'base64');
    if (decoded.length === 0 || decoded.length > MAX_UPLOAD_BYTES) {
      res.status(400).json({ error: 'Image must be smaller than 5 MB.' });
      return;
    }

    if (!matchesImageMagicBytes(decoded, mimeType)) {
      res.status(400).json({ error: 'Uploaded file contents do not match a valid image.' });
      return;
    }

    const promptParts = [
      'Convert the exact garment shown in this photo into clean studio e-commerce product photography.',
      `Preserve the exact ${garmentType} design, fabric pattern, stripes/texture, collar style, buttons, trim colors, and embroidered chest logo accurately${brandName ? ` (${brandName})` : ''}${colorName ? ` in ${colorName}` : ''}.`,
      'Hang the garment neatly straight-on from a dark walnut wooden clothes hanger with a thin brushed silver metal hook centered at the very top edge.',
      'Front view, symmetrical sleeves hanging naturally, collar centered and crisp, completely isolated on a pure flat solid #FFFFFF white studio background.',
      'No mannequins, no people, no hands, no background props, no floor, no shadows cast onto the white background, ultra sharp lighting.',
    ].join(' ');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-3.1-flash-lite-image',
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: decoded.toString('base64'),
          },
          {
            type: 'text',
            text: promptParts,
          },
        ],
        response_format: {
          type: 'image',
          aspect_ratio: '3:4',
        },
        store: false,
      });

      const generated = interaction.output_image;
      if (!generated?.data) {
        res.status(502).json({
          error: 'Could not generate hanger image from that photo. Try a clearer front-facing shot.',
        });
        return;
      }

      const generatedBuf = Buffer.from(generated.data, 'base64');
      const lowerColor = colorName.toLowerCase();
      const isLightGarment =
        lowerColor.includes('white') ||
        lowerColor.includes('ivory') ||
        lowerColor.includes('cream') ||
        lowerColor.includes('chalk') ||
        lowerColor.includes('bone') ||
        lowerColor.includes('light');

      const transparentPng = await knockoutBackgroundWithImageMagick(generatedBuf, isLightGarment);
      if (transparentPng) {
        res.json({
          imageDataUrl: `data:image/png;base64,${transparentPng.toString('base64')}`,
          transparent: true,
        });
        return;
      }

      const outMime = generated.mime_type || 'image/png';
      res.json({
        imageDataUrl: `data:${outMime};base64,${generated.data}`,
        transparent: false,
        needsClientCutout: true,
        isLightGarment,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Image conversion failed.';
      if (message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID') || message.includes('403')) {
        res.status(502).json({
          error: 'Please check your Gemini API key in Settings > Secrets and try again.',
        });
        return;
      }
      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        res.status(429).json({
          error: 'Image conversion quota reached. Please ensure a billing-enabled API key is selected in Settings > Secrets.',
        });
        return;
      }
      res.status(502).json({ error: 'Unable to convert garment image right now. Please try again.' });
    }
  }
);

// Return 404 JSON for unknown /api/* paths instead of serving SPA index.html
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Mount Vite middleware in development or serve built dist/ in production
if (IS_PROD) {
  const distDir = path.resolve(process.cwd(), 'dist');
  app.use(express.static(distDir, { dotfiles: 'ignore', index: false }));
  app.get('*', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`SELECTIVE ONE server listening on http://0.0.0.0:${PORT}`);
});
