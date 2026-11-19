import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import type { Request, Response, NextFunction } from 'express';
import {
  createFavouritePlace,
  createPasswordResetCode,
  createSavedRoute,
  deleteFavouritePlace,
  deleteSavedRoute,
  getUserBySessionToken,
  getUserFavouritePlaces,
  getUserSavedData,
  getUserSavedRoutes,
  loginUser,
  registerUser,
  renameSavedRoute,
  resetPasswordWithCode,
  revokeSessionToken,
  setUserSavedData,
  updateFavouritePlace,
  validateLoginInput,
  validateRegistrationInput,
  type PublicUser,
} from './server/auth.ts';

const SESSION_COOKIE_NAME = 'pathwise_session';

interface AuthenticatedRequest extends Request {
  authUser?: PublicUser;
  authToken?: string;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

function extractToken(req: Request): string | undefined {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[SESSION_COOKIE_NAME];
}

function setSessionCookie(req: Request, res: Response, token: string, maxAgeMs: number): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: isHttps ? 'none' : 'lax',
    secure: isHttps,
    maxAge: maxAgeMs,
    path: '/',
  });
}

function clearSessionCookie(req: Request, res: Response): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: isHttps ? 'none' : 'lax',
    secure: isHttps,
    path: '/',
  });
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractToken(req);
  const user = getUserBySessionToken(token);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please log in to continue.' });
    return;
  }
  req.authUser = user;
  req.authToken = token;
  next();
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'pathwise-auth-api' });
  });

  // Serve standalone MapLibre Web Worker script without Vite client transform
  const maplibreWorkerPath = path.resolve(
    process.cwd(),
    'node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs'
  );
  app.get('/maplibre-gl-worker.mjs', (_req, res) => {
    res.type('application/javascript; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.sendFile(maplibreWorkerPath);
  });

  // Register new account
  app.post('/api/auth/register', (req, res) => {
    const validation = validateRegistrationInput(req.body || {});
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const result = registerUser({
      fullName: validation.fullName,
      email: validation.email,
      password: validation.password,
    });

    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    setSessionCookie(req, res, result.token, result.maxAgeMs);
    res.status(201).json({
      user: result.user,
      token: result.token,
      message: 'Account created successfully.',
    });
  });

  // Login existing account
  app.post('/api/auth/login', (req, res) => {
    const validation = validateLoginInput(req.body || {});
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const rememberMe = Boolean(req.body?.rememberMe);
    const result = loginUser({
      email: validation.email,
      password: validation.password,
      rememberMe,
    });

    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    setSessionCookie(req, res, result.token, result.maxAgeMs);
    res.json({
      user: result.user,
      token: result.token,
      rememberMe,
      message: 'Logged in successfully.',
    });
  });

  // Current authenticated session
  app.get('/api/auth/me', (req, res) => {
    const token = extractToken(req);
    const user = getUserBySessionToken(token);
    if (!user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }
    res.json({ user });
  });

  // Logout
  app.post('/api/auth/logout', (req, res) => {
    const token = extractToken(req);
    revokeSessionToken(token);
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // Forgot password request
  app.post('/api/auth/forgot-password', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email : '';
    const result = createPasswordResetCode(email);
    if (!result.ok) {
      res.status(400).json({ error: result.message });
      return;
    }
    res.json({
      ok: true,
      message: result.message,
      verificationCode: result.verificationCode,
    });
  });

  // Reset password confirmation
  app.post('/api/auth/reset-password', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email : '';
    const code = typeof req.body?.code === 'string' ? req.body.code : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const result = resetPasswordWithCode({ email, code, newPassword });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ ok: true, message: 'Password updated successfully. You can now log in.' });
  });

  // Protected user saved places, recent destinations & routes
  app.get('/api/user/data', requireAuth, (req: AuthenticatedRequest, res) => {
    const data = getUserSavedData(req.authUser!.id);
    res.json({ data });
  });

  app.put('/api/user/data', requireAuth, (req: AuthenticatedRequest, res) => {
    const savedPlaces = req.body?.savedPlaces;
    const savedRoutes = req.body?.savedRoutes;
    const recentDestinations = req.body?.recentDestinations;
    setUserSavedData(req.authUser!.id, {
      savedPlaces: Array.isArray(savedPlaces) ? savedPlaces : [],
      savedRoutes: Array.isArray(savedRoutes) ? savedRoutes : [],
      recentDestinations: Array.isArray(recentDestinations) ? recentDestinations : undefined,
    });
    res.json({ ok: true });
  });

  // Protected Favourite Places CRUD (FAVOURITE_PLACES)
  app.get('/api/favourites', requireAuth, (req: AuthenticatedRequest, res) => {
    const favourites = getUserFavouritePlaces(req.authUser!.id);
    res.json({ favourites });
  });

  app.post('/api/favourites', requireAuth, (req: AuthenticatedRequest, res) => {
    const result = createFavouritePlace(req.authUser!.id, req.body || {});
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.status(201).json({ favourite: result.favourite });
  });

  app.patch('/api/favourites/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const favouriteId = typeof req.params.id === 'string' ? req.params.id : '';
    const result = updateFavouritePlace(req.authUser!.id, favouriteId, req.body || {});
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ favourite: result.favourite });
  });

  app.delete('/api/favourites/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const favouriteId = typeof req.params.id === 'string' ? req.params.id : '';
    const result = deleteFavouritePlace(req.authUser!.id, favouriteId);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ ok: true });
  });

  // Protected Saved Routes CRUD (saved_routes relational store + Map index)
  app.get('/api/saved-routes', requireAuth, (req: AuthenticatedRequest, res) => {
    const savedRoutes = getUserSavedRoutes(req.authUser!.id);
    res.json({ savedRoutes });
  });

  app.post('/api/saved-routes', requireAuth, (req: AuthenticatedRequest, res) => {
    const result = createSavedRoute(req.authUser!.id, req.body || {});
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.status(201).json({ savedRoute: result.savedRoute });
  });

  app.patch('/api/saved-routes/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const routeId = typeof req.params.id === 'string' ? req.params.id : '';
    const result = renameSavedRoute(req.authUser!.id, routeId, req.body?.route_name);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ savedRoute: result.savedRoute });
  });

  app.delete('/api/saved-routes/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const routeId = typeof req.params.id === 'string' ? req.params.id : '';
    const result = deleteSavedRoute(req.authUser!.id, routeId);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ ok: true });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: !hmrDisabled,
        watch: hmrDisabled ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  let cliPort: number | undefined;
  for (let i = 0; i < process.argv.length; i++) {
    const arg = process.argv[i];
    if (arg === '--port' || arg === '-p') {
      const next = Number(process.argv[i + 1]);
      if (Number.isFinite(next) && next > 0) cliPort = next;
    } else if (arg.startsWith('--port=')) {
      const val = Number(arg.slice('--port='.length));
      if (Number.isFinite(val) && val > 0) cliPort = val;
    }
  }
  const port = cliPort || Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`PathWise server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start PathWise server:', err);
  process.exit(1);
});
