import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface StoredUser {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  fullName: string;
  email: string;
  createdAt: string;
}

export interface StoredSession {
  id: string;
  userId: string;
  expiresAt: number;
  rememberMe: boolean;
  createdAt: string;
}

export interface PasswordResetEntry {
  email: string;
  codeHash: string;
  expiresAt: number;
}

export type FavouriteCategory =
  | 'Home'
  | 'College / University'
  | 'Workplace'
  | 'Frequently Visited'
  | 'Other';

export const ALLOWED_FAVOURITE_CATEGORIES: FavouriteCategory[] = [
  'Home',
  'College / University',
  'Workplace',
  'Frequently Visited',
  'Other',
];

export interface FavouritePlaceRecord {
  favourite_id: string;
  user_id: string;
  place_name: string;
  latitude: number;
  longitude: number;
  address: string;
  category: FavouriteCategory;
  created_at: string;
}

export interface SavedRouteRecord {
  id: string;
  user_id: string;
  route_name: string;
  source_name: string;
  source_latitude: number;
  source_longitude: number;
  source_address: string;
  destination_name: string;
  destination_latitude: number;
  destination_longitude: number;
  destination_address: string;
  distance_km: number;
  estimated_time: number;
  travel_mode: string;
  algorithm_name: string;
  route_geometry: [number, number][];
  preferences?: Record<string, unknown>;
  traffic_level?: 'low' | 'moderate' | 'heavy';
  cost?: number;
  created_at: string;
}

export interface UserSavedData {
  savedPlaces: unknown[];
  savedRoutes: unknown[];
  recentDestinations?: unknown[];
}

interface AuthStoreFile {
  sessionSecret: string;
  users: StoredUser[];
  sessions: StoredSession[];
  passwordResets: PasswordResetEntry[];
  userData: Record<string, UserSavedData>;
  favouritePlaces: FavouritePlaceRecord[];
  savedRoutes: SavedRouteRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.join(DATA_DIR, 'auth-store.json');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function ensureStoreLoaded(): AuthStoreFile {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial: AuthStoreFile = {
      sessionSecret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
      users: [],
      sessions: [],
      passwordResets: [],
      userData: {},
      favouritePlaces: [],
      savedRoutes: [],
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }

  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<AuthStoreFile>;
    const normalized: AuthStoreFile = {
      sessionSecret:
        process.env.SESSION_SECRET ||
        parsed.sessionSecret ||
        crypto.randomBytes(32).toString('hex'),
      users: Array.isArray(parsed.users) ? parsed.users : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      passwordResets: Array.isArray(parsed.passwordResets) ? parsed.passwordResets : [],
      userData: parsed.userData && typeof parsed.userData === 'object' ? parsed.userData : {},
      favouritePlaces: Array.isArray(parsed.favouritePlaces) ? parsed.favouritePlaces : [],
      savedRoutes: Array.isArray(parsed.savedRoutes) ? parsed.savedRoutes : [],
    };
    // Migrate legacy savedRoutes embedded inside userData into top-level savedRoutes once
    const existingIds = new Set(normalized.savedRoutes.map(r => r.id));
    for (const [uid, data] of Object.entries(normalized.userData)) {
      if (!data || !Array.isArray(data.savedRoutes)) continue;
      for (const rawItem of data.savedRoutes) {
        if (!rawItem || typeof rawItem !== 'object') continue;
        const sr = rawItem as Record<string, any>;
        const id = typeof sr.id === 'string' && sr.id ? sr.id : `rt_${crypto.randomUUID()}`;
        if (existingIds.has(id)) continue;
        const src = sr.source || {};
        const dst = sr.destination || {};
        if (!src.name || !dst.name) continue;
        existingIds.add(id);
        normalized.savedRoutes.push({
          id,
          user_id: uid,
          route_name: typeof sr.name === 'string' && sr.name.trim() ? sr.name.trim() : `${src.name} → ${dst.name}`,
          source_name: String(src.name),
          source_latitude: Number(src.lat) || 0,
          source_longitude: Number(src.lng) || 0,
          source_address: String(src.address || 'Bengaluru, Karnataka'),
          destination_name: String(dst.name),
          destination_latitude: Number(dst.lat) || 0,
          destination_longitude: Number(dst.lng) || 0,
          destination_address: String(dst.address || 'Bengaluru, Karnataka'),
          distance_km: Number(sr.distanceKm) || 0,
          estimated_time: Number(sr.durationMin) || 0,
          travel_mode: String(sr.preferences?.travelMode || 'driving'),
          algorithm_name: String(sr.algorithmId || 'a_star'),
          route_geometry: Array.isArray(sr.coordinates) ? sr.coordinates : [],
          preferences: sr.preferences && typeof sr.preferences === 'object' ? sr.preferences : undefined,
          traffic_level: sr.trafficLevel,
          cost: typeof sr.cost === 'number' ? sr.cost : undefined,
          created_at: typeof sr.savedAt === 'string' ? sr.savedAt : new Date().toISOString(),
        });
      }
    }
    // Prune expired sessions and resets on load
    const now = Date.now();
    normalized.sessions = normalized.sessions.filter(s => s.expiresAt > now);
    normalized.passwordResets = normalized.passwordResets.filter(r => r.expiresAt > now);
    return normalized;
  } catch {
    const fallback: AuthStoreFile = {
      sessionSecret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
      users: [],
      sessions: [],
      passwordResets: [],
      userData: {},
      favouritePlaces: [],
      savedRoutes: [],
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(fallback, null, 2), 'utf-8');
    return fallback;
  }
}

let store: AuthStoreFile = ensureStoreLoaded();

// Secondary Hash Map index: user_id -> SavedRouteRecord[] for O(1) user route lookups
const savedRoutesByUserIndex = new Map<string, SavedRouteRecord[]>();
function rebuildSavedRoutesIndex(): void {
  savedRoutesByUserIndex.clear();
  for (const route of store.savedRoutes) {
    const list = savedRoutesByUserIndex.get(route.user_id) || [];
    list.push(route);
    savedRoutesByUserIndex.set(route.user_id, list);
  }
}
rebuildSavedRoutesIndex();

function persistStore(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function getSecret(): string {
  return process.env.SESSION_SECRET || store.sessionSecret;
}

function hashPassword(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64).toString('hex');
}

function verifyPassword(password: string, saltHex: string, storedHashHex: string): boolean {
  const derived = crypto.scryptSync(password, saltHex, 64);
  const expected = Buffer.from(storedHashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function signSessionId(sessionId: string): string {
  const sig = crypto.createHmac('sha256', getSecret()).update(sessionId).digest('hex');
  return `${sessionId}.${sig}`;
}

function verifySignedToken(token: string): string | null {
  const dotIdx = token.lastIndexOf('.');
  if (dotIdx <= 0) return null;
  const sessionId = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!sessionId || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', getSecret()).update(sessionId).digest('hex');
  const sigBuf = Buffer.from(sig, 'hex');
  const expectedBuf = Buffer.from(expectedSig, 'hex');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
  return sessionId;
}

export function toPublicUser(user: StoredUser): PublicUser {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    createdAt: user.createdAt,
  };
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function validateRegistrationInput(input: {
  fullName?: unknown;
  email?: unknown;
  password?: unknown;
  confirmPassword?: unknown;
}): { ok: true; fullName: string; email: string; password: string } | { ok: false; error: string } {
  const fullName = typeof input.fullName === 'string' ? input.fullName.trim() : '';
  const email = typeof input.email === 'string' ? normalizeEmail(input.email) : '';
  const password = typeof input.password === 'string' ? input.password : '';
  const confirmPassword =
    typeof input.confirmPassword === 'string' ? input.confirmPassword : undefined;

  if (fullName.length < 2 || fullName.length > 80) {
    return { ok: false, error: 'Full name must be between 2 and 80 characters.' };
  }
  if (!EMAIL_REGEX.test(email) || email.length > 160) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (password.length < 8 || password.length > 128) {
    return { ok: false, error: 'Password must be at least 8 characters long.' };
  }
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
    return {
      ok: false,
      error: 'Password must include at least one letter and one number.',
    };
  }
  if (confirmPassword !== undefined && confirmPassword !== password) {
    return { ok: false, error: 'Passwords do not match.' };
  }

  return { ok: true, fullName, email, password };
}

export function validateLoginInput(input: {
  email?: unknown;
  password?: unknown;
}): { ok: true; email: string; password: string } | { ok: false; error: string } {
  const email = typeof input.email === 'string' ? normalizeEmail(input.email) : '';
  const password = typeof input.password === 'string' ? input.password : '';

  if (!EMAIL_REGEX.test(email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (!password) {
    return { ok: false, error: 'Please enter your password.' };
  }
  return { ok: true, email, password };
}

export function registerUser(params: {
  fullName: string;
  email: string;
  password: string;
}): { ok: true; user: PublicUser; token: string; maxAgeMs: number } | { ok: false; status: number; error: string } {
  const normalized = normalizeEmail(params.email);
  const existing = store.users.find(u => u.email === normalized);
  if (existing) {
    return {
      ok: false,
      status: 409,
      error: 'An account with this email already exists. Please sign in instead.',
    };
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(params.password, salt);
  const user: StoredUser = {
    id: `usr_${crypto.randomUUID()}`,
    fullName: params.fullName.trim(),
    email: normalized,
    passwordHash,
    passwordSalt: salt,
    createdAt: new Date().toISOString(),
  };

  store.users.push(user);

  const maxAgeMs = 1000 * 60 * 60 * 24; // 24 hours default
  const session: StoredSession = {
    id: crypto.randomBytes(24).toString('hex'),
    userId: user.id,
    expiresAt: Date.now() + maxAgeMs,
    rememberMe: false,
    createdAt: new Date().toISOString(),
  };
  store.sessions.push(session);
  persistStore();

  return {
    ok: true,
    user: toPublicUser(user),
    token: signSessionId(session.id),
    maxAgeMs,
  };
}

export function loginUser(params: {
  email: string;
  password: string;
  rememberMe?: boolean;
}): { ok: true; user: PublicUser; token: string; maxAgeMs: number } | { ok: false; status: number; error: string } {
  const normalized = normalizeEmail(params.email);
  const user = store.users.find(u => u.email === normalized);
  if (!user || !verifyPassword(params.password, user.passwordSalt, user.passwordHash)) {
    return {
      ok: false,
      status: 401,
      error: 'Invalid email address or password.',
    };
  }

  const rememberMe = Boolean(params.rememberMe);
  const maxAgeMs = rememberMe ? 1000 * 60 * 60 * 24 * 30 : 1000 * 60 * 60 * 24;

  // Prune expired sessions opportunistically
  const now = Date.now();
  store.sessions = store.sessions.filter(s => s.expiresAt > now);

  const session: StoredSession = {
    id: crypto.randomBytes(24).toString('hex'),
    userId: user.id,
    expiresAt: now + maxAgeMs,
    rememberMe,
    createdAt: new Date().toISOString(),
  };
  store.sessions.push(session);
  persistStore();

  return {
    ok: true,
    user: toPublicUser(user),
    token: signSessionId(session.id),
    maxAgeMs,
  };
}

export function getUserBySessionToken(token: string | undefined): PublicUser | null {
  if (!token) return null;
  const sessionId = verifySignedToken(token);
  if (!sessionId) return null;

  const now = Date.now();
  const session = store.sessions.find(s => s.id === sessionId && s.expiresAt > now);
  if (!session) return null;

  const user = store.users.find(u => u.id === session.userId);
  if (!user) return null;

  return toPublicUser(user);
}

export function revokeSessionToken(token: string | undefined): void {
  if (!token) return;
  const sessionId = verifySignedToken(token);
  if (!sessionId) return;
  const prevLen = store.sessions.length;
  store.sessions = store.sessions.filter(s => s.id !== sessionId);
  if (store.sessions.length !== prevLen) {
    persistStore();
  }
}

export function createPasswordResetCode(emailInput: string): {
  ok: boolean;
  message: string;
  verificationCode?: string;
} {
  const email = normalizeEmail(emailInput);
  if (!EMAIL_REGEX.test(email)) {
    return { ok: false, message: 'Please enter a valid email address.' };
  }

  const user = store.users.find(u => u.email === email);
  if (!user) {
    return {
      ok: false,
      message: 'No PathWise account was found with that email address.',
    };
  }

  const code = String(crypto.randomInt(100000, 999999));
  const codeHash = crypto.createHash('sha256').update(code).digest('hex');

  store.passwordResets = store.passwordResets.filter(r => r.email !== email);
  store.passwordResets.push({
    email,
    codeHash,
    expiresAt: Date.now() + 1000 * 60 * 10, // 10 minutes
  });
  persistStore();

  return {
    ok: true,
    message: 'A 6-digit verification code has been generated for your account (valid for 10 minutes).',
    verificationCode: code,
  };
}

export function resetPasswordWithCode(params: {
  email: string;
  code: string;
  newPassword: string;
}): { ok: true } | { ok: false; error: string } {
  const email = normalizeEmail(params.email);
  const code = params.code.trim();

  if (!EMAIL_REGEX.test(email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (!/^\d{6}$/.test(code)) {
    return { ok: false, error: 'Please enter the 6-digit verification code.' };
  }
  if (params.newPassword.length < 8 || !/[a-zA-Z]/.test(params.newPassword) || !/\d/.test(params.newPassword)) {
    return {
      ok: false,
      error: 'New password must be at least 8 characters and include a letter and a number.',
    };
  }

  const now = Date.now();
  const entry = store.passwordResets.find(r => r.email === email && r.expiresAt > now);
  if (!entry) {
    return { ok: false, error: 'Reset code expired or not requested. Please request a new code.' };
  }

  const codeHash = crypto.createHash('sha256').update(code).digest('hex');
  if (!crypto.timingSafeEqual(Buffer.from(codeHash, 'hex'), Buffer.from(entry.codeHash, 'hex'))) {
    return { ok: false, error: 'Invalid verification code.' };
  }

  const user = store.users.find(u => u.email === email);
  if (!user) {
    return { ok: false, error: 'Account not found.' };
  }

  const newSalt = crypto.randomBytes(16).toString('hex');
  user.passwordSalt = newSalt;
  user.passwordHash = hashPassword(params.newPassword, newSalt);
  // Invalidate existing sessions and reset entry
  store.sessions = store.sessions.filter(s => s.userId !== user.id);
  store.passwordResets = store.passwordResets.filter(r => r.email !== email);
  persistStore();

  return { ok: true };
}

export function getUserSavedData(userId: string): UserSavedData | null {
  return store.userData[userId] || null;
}

export function setUserSavedData(userId: string, data: UserSavedData): void {
  store.userData[userId] = {
    savedPlaces: Array.isArray(data.savedPlaces) ? data.savedPlaces.slice(0, 100) : [],
    savedRoutes: Array.isArray(data.savedRoutes) ? data.savedRoutes.slice(0, 100) : [],
    recentDestinations: Array.isArray(data.recentDestinations)
      ? data.recentDestinations.slice(0, 20)
      : store.userData[userId]?.recentDestinations || [],
  };
  persistStore();
}

function isValidFavouriteCategory(val: unknown): val is FavouriteCategory {
  return typeof val === 'string' && (ALLOWED_FAVOURITE_CATEGORIES as string[]).includes(val);
}

function isNearSameLocation(
  latA: number,
  lngA: number,
  latB: number,
  lngB: number
): boolean {
  // Roughly ~35m tolerance at Bengaluru latitude
  return Math.abs(latA - latB) < 0.00035 && Math.abs(lngA - lngB) < 0.00035;
}

export function getUserFavouritePlaces(userId: string): FavouritePlaceRecord[] {
  return store.favouritePlaces
    .filter(f => f.user_id === userId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export function createFavouritePlace(
  userId: string,
  input: {
    place_name?: unknown;
    latitude?: unknown;
    longitude?: unknown;
    address?: unknown;
    category?: unknown;
  }
):
  | { ok: true; favourite: FavouritePlaceRecord }
  | { ok: false; status: number; error: string } {
  const placeName = typeof input.place_name === 'string' ? input.place_name.trim() : '';
  const address = typeof input.address === 'string' ? input.address.trim() : '';
  const latitude = typeof input.latitude === 'number' ? input.latitude : Number(input.latitude);
  const longitude = typeof input.longitude === 'number' ? input.longitude : Number(input.longitude);
  const category: FavouriteCategory = isValidFavouriteCategory(input.category)
    ? input.category
    : 'Frequently Visited';

  if (placeName.length < 2 || placeName.length > 120) {
    return {
      ok: false,
      status: 400,
      error: 'Place name must be between 2 and 120 characters.',
    };
  }

  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    return { ok: false, status: 400, error: 'Valid latitude is required.' };
  }

  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    return { ok: false, status: 400, error: 'Valid longitude is required.' };
  }

  if (address.length > 260) {
    return { ok: false, status: 400, error: 'Address must be under 260 characters.' };
  }

  if (input.category !== undefined && !isValidFavouriteCategory(input.category)) {
    return {
      ok: false,
      status: 400,
      error: `Invalid category. Choose one of: ${ALLOWED_FAVOURITE_CATEGORIES.join(', ')}.`,
    };
  }

  const normalizedName = placeName.toLowerCase();
  const userFavs = store.favouritePlaces.filter(f => f.user_id === userId);
  const duplicate = userFavs.find(
    f =>
      f.place_name.trim().toLowerCase() === normalizedName ||
      isNearSameLocation(f.latitude, f.longitude, latitude, longitude)
  );

  if (duplicate) {
    return {
      ok: false,
      status: 409,
      error: `"${duplicate.place_name}" is already saved in your favourite places.`,
    };
  }

  const record: FavouritePlaceRecord = {
    favourite_id: `fav_${crypto.randomUUID()}`,
    user_id: userId,
    place_name: placeName,
    latitude: Number(latitude.toFixed(6)),
    longitude: Number(longitude.toFixed(6)),
    address: address || 'Bengaluru, Karnataka',
    category,
    created_at: new Date().toISOString(),
  };

  store.favouritePlaces.push(record);
  persistStore();
  return { ok: true, favourite: record };
}

export function updateFavouritePlace(
  userId: string,
  favouriteId: string,
  input: {
    place_name?: unknown;
    address?: unknown;
    category?: unknown;
  }
):
  | { ok: true; favourite: FavouritePlaceRecord }
  | { ok: false; status: number; error: string } {
  const index = store.favouritePlaces.findIndex(
    f => f.favourite_id === favouriteId && f.user_id === userId
  );

  if (index === -1) {
    return {
      ok: false,
      status: 404,
      error: 'Favourite place not found for this account.',
    };
  }

  const existing = store.favouritePlaces[index];
  let nextName = existing.place_name;
  let nextAddress = existing.address;
  let nextCategory = existing.category;

  if (input.place_name !== undefined) {
    const trimmed = typeof input.place_name === 'string' ? input.place_name.trim() : '';
    if (trimmed.length < 2 || trimmed.length > 120) {
      return {
        ok: false,
        status: 400,
        error: 'Place name must be between 2 and 120 characters.',
      };
    }
    const duplicateName = store.favouritePlaces.find(
      f =>
        f.user_id === userId &&
        f.favourite_id !== favouriteId &&
        f.place_name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicateName) {
      return {
        ok: false,
        status: 409,
        error: `Another favourite named "${duplicateName.place_name}" already exists.`,
      };
    }
    nextName = trimmed;
  }

  if (input.address !== undefined) {
    const trimmedAddr = typeof input.address === 'string' ? input.address.trim() : '';
    if (trimmedAddr.length > 260) {
      return { ok: false, status: 400, error: 'Address must be under 260 characters.' };
    }
    if (trimmedAddr.length > 0) {
      nextAddress = trimmedAddr;
    }
  }

  if (input.category !== undefined) {
    if (!isValidFavouriteCategory(input.category)) {
      return {
        ok: false,
        status: 400,
        error: `Invalid category. Choose one of: ${ALLOWED_FAVOURITE_CATEGORIES.join(', ')}.`,
      };
    }
    nextCategory = input.category;
  }

  const updated: FavouritePlaceRecord = {
    ...existing,
    place_name: nextName,
    address: nextAddress,
    category: nextCategory,
  };

  store.favouritePlaces[index] = updated;
  persistStore();
  return { ok: true, favourite: updated };
}

export function deleteFavouritePlace(
  userId: string,
  favouriteId: string
): { ok: true } | { ok: false; status: number; error: string } {
  const index = store.favouritePlaces.findIndex(
    f => f.favourite_id === favouriteId && f.user_id === userId
  );

  if (index === -1) {
    return {
      ok: false,
      status: 404,
      error: 'Favourite place not found for this account.',
    };
  }

  store.favouritePlaces.splice(index, 1);
  persistStore();
  return { ok: true };
}

export function getUserSavedRoutes(userId: string): SavedRouteRecord[] {
  const indexed = savedRoutesByUserIndex.get(userId) || [];
  return [...indexed].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export function createSavedRoute(
  userId: string,
  input: Record<string, unknown>
):
  | { ok: true; savedRoute: SavedRouteRecord }
  | { ok: false; status: number; error: string } {
  const routeName = typeof input.route_name === 'string' ? input.route_name.trim() : '';
  const sourceName = typeof input.source_name === 'string' ? input.source_name.trim() : '';
  const destName = typeof input.destination_name === 'string' ? input.destination_name.trim() : '';
  const srcLat = Number(input.source_latitude);
  const srcLng = Number(input.source_longitude);
  const dstLat = Number(input.destination_latitude);
  const dstLng = Number(input.destination_longitude);
  const distanceKm = Number(input.distance_km);
  const estimatedTime = Number(input.estimated_time);
  const travelMode = typeof input.travel_mode === 'string' ? input.travel_mode.trim() : 'driving';
  const algorithmName =
    typeof input.algorithm_name === 'string' ? input.algorithm_name.trim() : 'a_star';

  if (routeName.length < 2 || routeName.length > 140) {
    return { ok: false, status: 400, error: 'Route name must be between 2 and 140 characters.' };
  }
  if (!sourceName || !destName) {
    return { ok: false, status: 400, error: 'Starting point and destination names are required.' };
  }
  if (
    !Number.isFinite(srcLat) ||
    !Number.isFinite(srcLng) ||
    !Number.isFinite(dstLat) ||
    !Number.isFinite(dstLng)
  ) {
    return { ok: false, status: 400, error: 'Valid source and destination coordinates are required.' };
  }
  if (isNearSameLocation(srcLat, srcLng, dstLat, dstLng)) {
    return {
      ok: false,
      status: 400,
      error: 'Starting point and destination cannot be identical.',
    };
  }
  if (!Number.isFinite(distanceKm) || distanceKm < 0 || !Number.isFinite(estimatedTime) || estimatedTime < 0) {
    return { ok: false, status: 400, error: 'Valid distance and estimated time are required.' };
  }

  const userRoutes = savedRoutesByUserIndex.get(userId) || [];
  const normalizedName = routeName.toLowerCase();
  const duplicateByName = userRoutes.find(
    r => r.route_name.trim().toLowerCase() === normalizedName
  );
  if (duplicateByName) {
    return {
      ok: false,
      status: 409,
      error: `A saved route named "${duplicateByName.route_name}" already exists.`,
    };
  }

  const sameCorridor = userRoutes.find(
    r =>
      isNearSameLocation(r.source_latitude, r.source_longitude, srcLat, srcLng) &&
      isNearSameLocation(r.destination_latitude, r.destination_longitude, dstLat, dstLng) &&
      r.travel_mode === travelMode &&
      r.algorithm_name === algorithmName
  );
  if (sameCorridor) {
    return {
      ok: false,
      status: 409,
      error: `This exact corridor is already saved as "${sameCorridor.route_name}".`,
    };
  }

  const rawGeom = Array.isArray(input.route_geometry) ? input.route_geometry : [];
  const cleanGeometry: [number, number][] = rawGeom
    .filter(
      (pt): pt is [number, number] =>
        Array.isArray(pt) &&
        pt.length >= 2 &&
        typeof pt[0] === 'number' &&
        typeof pt[1] === 'number' &&
        Number.isFinite(pt[0]) &&
        Number.isFinite(pt[1])
    )
    .slice(0, 2500)
    .map(([lng, lat]) => [Number(lng.toFixed(6)), Number(lat.toFixed(6))]);

  const requestedId = typeof input.id === 'string' && input.id.trim() ? input.id.trim() : null;
  const recordId =
    requestedId && !store.savedRoutes.some(r => r.id === requestedId)
      ? requestedId
      : `rt_${crypto.randomUUID()}`;

  const trafficLevel =
    input.traffic_level === 'low' ||
    input.traffic_level === 'moderate' ||
    input.traffic_level === 'heavy'
      ? input.traffic_level
      : undefined;

  const record: SavedRouteRecord = {
    id: recordId,
    user_id: userId,
    route_name: routeName,
    source_name: sourceName,
    source_latitude: Number(srcLat.toFixed(6)),
    source_longitude: Number(srcLng.toFixed(6)),
    source_address:
      typeof input.source_address === 'string' && input.source_address.trim()
        ? input.source_address.trim().slice(0, 260)
        : 'Bengaluru, Karnataka',
    destination_name: destName,
    destination_latitude: Number(dstLat.toFixed(6)),
    destination_longitude: Number(dstLng.toFixed(6)),
    destination_address:
      typeof input.destination_address === 'string' && input.destination_address.trim()
        ? input.destination_address.trim().slice(0, 260)
        : 'Bengaluru, Karnataka',
    distance_km: Number(distanceKm.toFixed(2)),
    estimated_time: Number(estimatedTime.toFixed(1)),
    travel_mode: travelMode,
    algorithm_name: algorithmName,
    route_geometry: cleanGeometry,
    preferences:
      input.preferences && typeof input.preferences === 'object'
        ? (input.preferences as Record<string, unknown>)
        : undefined,
    traffic_level: trafficLevel,
    cost: typeof input.cost === 'number' && Number.isFinite(input.cost) ? input.cost : undefined,
    created_at:
      typeof input.created_at === 'string' && !Number.isNaN(Date.parse(input.created_at))
        ? input.created_at
        : new Date().toISOString(),
  };

  store.savedRoutes.push(record);
  rebuildSavedRoutesIndex();
  persistStore();
  return { ok: true, savedRoute: record };
}

export function renameSavedRoute(
  userId: string,
  routeId: string,
  routeNameInput: unknown
):
  | { ok: true; savedRoute: SavedRouteRecord }
  | { ok: false; status: number; error: string } {
  const index = store.savedRoutes.findIndex(r => r.id === routeId && r.user_id === userId);
  if (index === -1) {
    return { ok: false, status: 404, error: 'Saved route not found for this account.' };
  }

  const nextName = typeof routeNameInput === 'string' ? routeNameInput.trim() : '';
  if (nextName.length < 2 || nextName.length > 140) {
    return { ok: false, status: 400, error: 'Route name must be between 2 and 140 characters.' };
  }

  const duplicate = store.savedRoutes.find(
    r =>
      r.user_id === userId &&
      r.id !== routeId &&
      r.route_name.trim().toLowerCase() === nextName.toLowerCase()
  );
  if (duplicate) {
    return {
      ok: false,
      status: 409,
      error: `Another saved route named "${duplicate.route_name}" already exists.`,
    };
  }

  const updated: SavedRouteRecord = {
    ...store.savedRoutes[index],
    route_name: nextName,
  };
  store.savedRoutes[index] = updated;
  rebuildSavedRoutesIndex();
  persistStore();
  return { ok: true, savedRoute: updated };
}

export function deleteSavedRoute(
  userId: string,
  routeId: string
): { ok: true } | { ok: false; status: number; error: string } {
  const index = store.savedRoutes.findIndex(r => r.id === routeId && r.user_id === userId);
  if (index === -1) {
    return { ok: false, status: 404, error: 'Saved route not found for this account.' };
  }

  store.savedRoutes.splice(index, 1);
  rebuildSavedRoutesIndex();
  persistStore();
  return { ok: true };
}
