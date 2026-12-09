import crypto from 'crypto';
import dotenv from 'dotenv';
import express, {type NextFunction, type Request, type Response} from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ADMIN_EMAIL = (
  process.env.ADMIN_EMAIL || 'rahul.hajong@vertexgroupofcompanies.com'
)
  .trim()
  .toLowerCase();

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const DATA_DIR = path.resolve(__dirname, 'data');
const ADMIN_FILE = path.resolve(DATA_DIR, 'admin.json');
const TOOLS_FILE = path.resolve(DATA_DIR, 'custom-tools.json');

interface StoredAdminCredential {
  email: string;
  salt: string;
  hash: string;
  updatedAt: string;
}

interface StoredTool {
  id: string;
  name: string;
  url: string;
  category: 'Audit & QA' | 'Operations' | 'Analytics' | 'Support' | 'Custom';
  description: string;
  buttonLabel: string;
  iconKey: 'link';
  isDefault: false;
}

const VALID_CATEGORIES = new Set<StoredTool['category']>([
  'Audit & QA',
  'Operations',
  'Analytics',
  'Support',
  'Custom',
]);

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
}

function safePathInsideData(targetPath: string): string {
  const resolved = path.resolve(targetPath);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid data file path');
  }
  return resolved;
}

function readStoredAdmin(): StoredAdminCredential | null {
  try {
    const file = safePathInsideData(ADMIN_FILE);
    if (!fs.existsSync(file)) return null;
    const raw = fs.readFileSync(file, 'utf8');
    const parsed = JSON.parse(raw) as StoredAdminCredential;
    if (!parsed?.email || !parsed?.salt || !parsed?.hash) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeStoredAdmin(record: StoredAdminCredential): void {
  ensureDataDir();
  const file = safePathInsideData(ADMIN_FILE);
  fs.writeFileSync(file, JSON.stringify(record, null, 2), {mode: 0o600});
}

function readStoredTools(): StoredTool[] {
  try {
    const file = safePathInsideData(TOOLS_FILE);
    if (!fs.existsSync(file)) return [];
    const raw = fs.readFileSync(file, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredTool[]) : [];
  } catch {
    return [];
  }
}

function writeStoredTools(tools: StoredTool[]): void {
  ensureDataDir();
  const file = safePathInsideData(TOOLS_FILE);
  fs.writeFileSync(file, JSON.stringify(tools, null, 2), {mode: 0o600});
}

function hashPasswordScrypt(password: string, saltHex: string): string {
  return crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), 64).toString('hex');
}

function constantTimeStringMatch(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function verifyPassword(password: string): boolean {
  const envPassword = process.env.ADMIN_PASSWORD;
  if (envPassword && envPassword.length > 0) {
    return constantTimeStringMatch(password, envPassword);
  }
  const stored = readStoredAdmin();
  if (!stored) return false;
  const computed = hashPasswordScrypt(password, stored.salt);
  return crypto.timingSafeEqual(
    Buffer.from(computed, 'hex'),
    Buffer.from(stored.hash, 'hex')
  );
}

function signAdminToken(email: string): string {
  const payload = {
    email,
    role: 'admin',
    exp: Date.now() + 12 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyAdminToken(token: string): {email: string} | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      email?: string;
      role?: string;
      exp?: number;
    };
    if (
      payload.role !== 'admin' ||
      !payload.email ||
      !payload.exp ||
      payload.exp < Date.now()
    ) {
      return null;
    }
    return {email: payload.email};
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice('Bearer '.length).trim();
}

interface AuthenticatedRequest extends Request {
  adminEmail?: string;
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({error: 'Admin authentication required'});
    return;
  }
  const verified = verifyAdminToken(token);
  if (!verified) {
    res.status(401).json({error: 'Invalid or expired admin session'});
    return;
  }
  req.adminEmail = verified.email;
  next();
}

const loginAttempts = new Map<string, {count: number; resetAt: number}>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt < now) {
    loginAttempts.set(ip, {count: 1, resetAt: now + 15 * 60 * 1000});
    return false;
  }
  entry.count += 1;
  return entry.count > 25;
}

function validateSafeUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048) return null;
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProto);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({limit: '100kb'}));

  app.get('/api/auth/status', (req: Request, res: Response) => {
    const envPasswordSet = Boolean(
      process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length > 0
    );
    const storedAdmin = readStoredAdmin();
    const needsSetup = !envPasswordSet && !storedAdmin;
    const token = extractBearerToken(req);
    const verified = token ? verifyAdminToken(token) : null;

    res.json({
      needsSetup,
      adminEmail: ADMIN_EMAIL,
      authenticated: Boolean(verified),
      email: verified?.email ?? null,
    });
  });

  app.post('/api/auth/setup', (req: Request, res: Response) => {
    const envPasswordSet = Boolean(
      process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length > 0
    );
    if (envPasswordSet || readStoredAdmin()) {
      res.status(403).json({error: 'Admin password is already configured'});
      return;
    }

    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (email !== ADMIN_EMAIL) {
      res.status(403).json({error: 'Only the designated admin email can claim access'});
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({error: 'Password must be between 8 and 128 characters'});
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPasswordScrypt(password, salt);
    writeStoredAdmin({
      email: ADMIN_EMAIL,
      salt,
      hash,
      updatedAt: new Date().toISOString(),
    });

    const token = signAdminToken(ADMIN_EMAIL);
    res.status(201).json({token, email: ADMIN_EMAIL});
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({error: 'Too many login attempts. Please wait and try again.'});
      return;
    }

    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password || email !== ADMIN_EMAIL || !verifyPassword(password)) {
      res.status(401).json({error: 'Invalid admin email or password'});
      return;
    }

    const token = signAdminToken(ADMIN_EMAIL);
    res.json({token, email: ADMIN_EMAIL});
  });

  app.get('/api/tools', (_req: Request, res: Response) => {
    res.json({tools: readStoredTools()});
  });

  app.post('/api/tools', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const validUrl = validateSafeUrl(req.body?.url);
    const categoryRaw = typeof req.body?.category === 'string' ? req.body.category : 'Custom';
    const category = VALID_CATEGORIES.has(categoryRaw as StoredTool['category'])
      ? (categoryRaw as StoredTool['category'])
      : 'Custom';
    const buttonLabel =
      typeof req.body?.buttonLabel === 'string' && req.body.buttonLabel.trim()
        ? req.body.buttonLabel.trim().slice(0, 60)
        : 'Open Here';
    const description =
      typeof req.body?.description === 'string' && req.body.description.trim()
        ? req.body.description.trim().slice(0, 400)
        : `Direct access link to ${name} for daily agent operations.`;

    if (!name || name.length > 100) {
      res.status(400).json({error: 'Tool name is required (max 100 characters)'});
      return;
    }
    if (!validUrl) {
      res.status(400).json({error: 'Valid http:// or https:// URL is required'});
      return;
    }

    const newTool: StoredTool = {
      id: `custom-${crypto.randomUUID()}`,
      name,
      url: validUrl,
      category,
      description,
      buttonLabel,
      iconKey: 'link',
      isDefault: false,
    };

    const existing = readStoredTools();
    const updated = [...existing, newTool];
    writeStoredTools(updated);
    res.status(201).json({tool: newTool});
  });

  app.delete('/api/tools/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!id.startsWith('custom-')) {
      res.status(400).json({error: 'Only custom links can be removed'});
      return;
    }

    const existing = readStoredTools();
    const next = existing.filter((t) => t.id !== id);
    if (next.length === existing.length) {
      res.status(404).json({error: 'Custom link not found'});
      return;
    }
    writeStoredTools(next);
    res.json({removedId: id});
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
