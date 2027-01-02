import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import session from 'express-session';
import connectMemoryStore from 'memorystore';
import multer from 'multer';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { renderIndexPage } from './views/index.js';
import { renderAdminPage } from './views/admin.js';
const MemoryStore = connectMemoryStore(session);
const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = fs.existsSync(path.join(__dirname, 'public'))
    ? __dirname
    : path.resolve(__dirname, '..');
const app = express();
app.disable('x-powered-by');
const PORT = Number(process.env.PROFILE_PORT || process.env.PORT || 25606);
// Ensure local directories exist
const dataDir = path.join(ROOT_DIR, 'data');
const uploadsDir = path.join(ROOT_DIR, 'public', 'uploads');
if (!fs.existsSync(dataDir))
    fs.mkdirSync(dataDir, { recursive: true });
if (!fs.existsSync(uploadsDir))
    fs.mkdirSync(uploadsDir, { recursive: true });
// Initialize SQLite database with performance PRAGMAs
const dbPath = path.join(dataDir, 'profile.db');
const db = new DatabaseSync(dbPath);
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;
  PRAGMA temp_store = MEMORY;
  PRAGMA foreign_keys = ON;
`);
// Execute migrations / table setup
db.exec(`
  CREATE TABLE IF NOT EXISTS profile (
    id INTEGER PRIMARY KEY,
    data TEXT NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS admin_users (
    id INTEGER PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS media_files (
    id INTEGER PRIMARY KEY,
    filename TEXT UNIQUE NOT NULL,
    original_name TEXT,
    mimetype TEXT,
    size INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS analytics_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_type TEXT NOT NULL,
    target TEXT,
    path TEXT DEFAULT '/',
    referrer TEXT,
    user_agent TEXT,
    ip_hash TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_analytics_type_created ON analytics_events(event_type, created_at);

  CREATE TABLE IF NOT EXISTS security_config (
    id INTEGER PRIMARY KEY,
    data TEXT NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS ip_rules (
    ip TEXT PRIMARY KEY,
    rule_type TEXT NOT NULL,
    reason TEXT,
    expires_at INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS security_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_type TEXT NOT NULL,
    ip TEXT,
    method TEXT,
    path TEXT,
    reason TEXT,
    payload_snippet TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_security_logs_created ON security_logs(created_at);
`);
// Seed profile from config/profile.json if empty
const existingProfile = db.prepare('SELECT data FROM profile WHERE id = 1').get();
if (!existingProfile) {
    let initialProfile = {};
    const seedConfigPath = path.join(ROOT_DIR, 'config', 'profile.json');
    if (fs.existsSync(seedConfigPath)) {
        try {
            initialProfile = JSON.parse(fs.readFileSync(seedConfigPath, 'utf8'));
        }
        catch (err) {
            console.error('Error reading default profile.json:', err);
        }
    }
    db.prepare('INSERT INTO profile (id, data) VALUES (1, ?)').run(JSON.stringify(initialProfile));
    console.log('Initialized local profile data from profile.json');
}
// Default security config
const DEFAULT_SECURITY_CONFIG = {
    antiSqli: true,
    antiDdos: true,
    rateLimitMax: 120,
    rateLimitWindowSec: 60,
    burstLimit: 40,
    banDurationMin: 10,
    loginMaxAttempts: 5
};
const existingSecCfg = db.prepare('SELECT data FROM security_config WHERE id = 1').get();
if (!existingSecCfg) {
    db.prepare('INSERT INTO security_config (id, data) VALUES (1, ?)').run(JSON.stringify(DEFAULT_SECURITY_CONFIG));
}
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    return { hash, salt };
}
function verifyPassword(password, storedHash, salt) {
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(storedHash, 'hex'));
}
// Seed admin user if none exists
const adminCountRow = db.prepare('SELECT COUNT(*) as count FROM admin_users').get();
if (adminCountRow.count === 0) {
    const defaultEmail = process.env.PROFILE_ADMIN_EMAIL || process.env.ADMIN_EMAIL || 'admin@elaina.local';
    const defaultPassword = process.env.PROFILE_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || 'admin123';
    const { hash, salt } = hashPassword(defaultPassword);
    db.prepare('INSERT INTO admin_users (email, password_hash, salt) VALUES (?, ?, ?)').run(defaultEmail.toLowerCase(), hash, salt);
    console.log(`Seeded admin account: ${defaultEmail}`);
}
// In-memory caches
let cachedProfile = null;
let cachedSecurityConfig = null;
const ipRulesCache = new Map();
function loadIpRulesCache() {
    ipRulesCache.clear();
    const rows = db.prepare('SELECT ip, rule_type, reason, expires_at FROM ip_rules').all();
    const now = Date.now();
    for (const row of rows) {
        if (row.expires_at && row.expires_at <= now) {
            db.prepare('DELETE FROM ip_rules WHERE ip = ?').run(row.ip);
            continue;
        }
        ipRulesCache.set(row.ip, { ruleType: row.rule_type, reason: row.reason, expiresAt: row.expires_at });
    }
}
loadIpRulesCache();
function normalizeProfileLayout(raw) {
    const legacyTheme = raw.theme;
    if (legacyTheme?.layout === 'ryu') {
        legacyTheme.layout = 'nguyen';
    }
    const legacyObj = raw['ryu'];
    if (legacyObj && !raw.nguyen) {
        const { showAurora: _ignored, ...rest } = legacyObj;
        raw.nguyen = rest;
    }
    if ('ryu' in raw) {
        delete raw['ryu'];
    }
    return raw;
}
async function getProfile() {
    if (cachedProfile)
        return cachedProfile;
    try {
        const row = db.prepare('SELECT data FROM profile WHERE id = 1').get();
        const parsed = row ? JSON.parse(row.data) : {};
        cachedProfile = normalizeProfileLayout(parsed);
        return cachedProfile;
    }
    catch (err) {
        console.error('Error reading local profile:', err.message);
        return {};
    }
}
async function saveProfile(profileData) {
    db.prepare(`
    INSERT INTO profile (id, data, updated_at)
    VALUES (1, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = CURRENT_TIMESTAMP
  `).run(JSON.stringify(profileData));
    cachedProfile = profileData;
}
function getSecurityConfig() {
    if (cachedSecurityConfig)
        return cachedSecurityConfig;
    try {
        const row = db.prepare('SELECT data FROM security_config WHERE id = 1').get();
        cachedSecurityConfig = {
            ...DEFAULT_SECURITY_CONFIG,
            ...(row ? JSON.parse(row.data) : {})
        };
        return cachedSecurityConfig;
    }
    catch {
        return { ...DEFAULT_SECURITY_CONFIG };
    }
}
function saveSecurityConfig(cfg) {
    const clean = {
        antiSqli: Boolean(cfg.antiSqli),
        antiDdos: Boolean(cfg.antiDdos),
        rateLimitMax: Math.max(10, Math.min(5000, parseInt(String(cfg.rateLimitMax ?? 120), 10) || 120)),
        rateLimitWindowSec: Math.max(5, Math.min(3600, parseInt(String(cfg.rateLimitWindowSec ?? 60), 10) || 60)),
        burstLimit: Math.max(5, Math.min(1000, parseInt(String(cfg.burstLimit ?? 40), 10) || 40)),
        banDurationMin: Math.max(1, Math.min(1440, parseInt(String(cfg.banDurationMin ?? 10), 10) || 10)),
        loginMaxAttempts: Math.max(3, Math.min(50, parseInt(String(cfg.loginMaxAttempts ?? 5), 10) || 5))
    };
    db.prepare(`
    INSERT INTO security_config (id, data, updated_at)
    VALUES (1, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = CURRENT_TIMESTAMP
  `).run(JSON.stringify(clean));
    cachedSecurityConfig = clean;
    return clean;
}
function getClientIp(req) {
    const xff = req.headers['x-forwarded-for'];
    let raw = Array.isArray(xff) ? xff[0] : (typeof xff === 'string' ? xff.split(',')[0].trim() : '');
    if (!raw)
        raw = req.socket?.remoteAddress || '0.0.0.0';
    if (raw.startsWith('::ffff:'))
        raw = raw.slice(7);
    return raw;
}
function logSecurityEvent(eventType, ip, method, reqPath, reason, snippet = '') {
    try {
        db.prepare(`
      INSERT INTO security_logs (event_type, ip, method, path, reason, payload_snippet)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(eventType, String(ip).slice(0, 64), String(method).slice(0, 12), String(reqPath).slice(0, 255), String(reason).slice(0, 255), String(snippet).slice(0, 300));
    }
    catch (err) {
        console.error('Security log write failed:', err.message);
    }
}
function banIp(ip, reason, durationMin) {
    if (!ip || ip === '127.0.0.1' || ip === '::1')
        return;
    const rule = ipRulesCache.get(ip);
    if (rule && rule.ruleType === 'whitelist')
        return;
    const expiresAt = durationMin ? Date.now() + durationMin * 60 * 1000 : null;
    db.prepare(`
    INSERT INTO ip_rules (ip, rule_type, reason, expires_at)
    VALUES (?, 'ban', ?, ?)
    ON CONFLICT(ip) DO UPDATE SET rule_type = 'ban', reason = excluded.reason, expires_at = excluded.expires_at
  `).run(ip, reason, expiresAt);
    ipRulesCache.set(ip, { ruleType: 'ban', reason, expiresAt });
}
// Runtime traffic & request telemetry
const telemetry = {
    startedAt: Date.now(),
    totalRequests: 0,
    totalBytesIn: 0,
    totalBytesOut: 0,
    activeConnections: 0,
    latencySumMs: 0,
    latencyCount: 0,
    statusCounts: { '2xx': 0, '3xx': 0, '4xx': 0, '5xx': 0 },
    blockedCounts: { sqli: 0, ddos: 0, dos: 0, bruteforce: 0 },
    pathCounts: new Map(),
    ipActivity: new Map(),
    secondBuckets: new Array(60).fill(null).map(() => ({ sec: 0, requests: 0, blocked: 0, bytesOut: 0 })),
    recentRequests: [],
    reqSeq: 0
};
function recordSecondBucket(isBlocked, bytesOut) {
    const sec = Math.floor(Date.now() / 1000);
    const idx = sec % 60;
    const bucket = telemetry.secondBuckets[idx];
    if (bucket.sec !== sec) {
        bucket.sec = sec;
        bucket.requests = 0;
        bucket.blocked = 0;
        bucket.bytesOut = 0;
    }
    bucket.requests += 1;
    if (isBlocked)
        bucket.blocked += 1;
    bucket.bytesOut += bytesOut;
}
function pushRecentRequest(entry) {
    telemetry.recentRequests.unshift(entry);
    if (telemetry.recentRequests.length > 80) {
        telemetry.recentRequests.length = 80;
    }
}
const rateWindowMap = new Map();
const burstWindowMap = new Map();
const loginFailMap = new Map();
const emailCheckMap = new Map();
const analyticsCooldownMap = new Map();
setInterval(() => {
    const now = Date.now();
    for (const [ip, entry] of rateWindowMap) {
        if (now > entry.resetAt)
            rateWindowMap.delete(ip);
    }
    for (const [ip, entry] of burstWindowMap) {
        if (now > entry.resetAt)
            burstWindowMap.delete(ip);
    }
    for (const [ip, entry] of loginFailMap) {
        if (now > entry.resetAt)
            loginFailMap.delete(ip);
    }
    for (const [ip, entry] of emailCheckMap) {
        if (now > entry.resetAt)
            emailCheckMap.delete(ip);
    }
    for (const [k, entry] of analyticsCooldownMap) {
        if (now > entry.resetAt)
            analyticsCooldownMap.delete(k);
    }
    for (const [ip, rule] of ipRulesCache) {
        if (rule.expiresAt && rule.expiresAt <= now) {
            ipRulesCache.delete(ip);
            try {
                db.prepare('DELETE FROM ip_rules WHERE ip = ?').run(ip);
            }
            catch { }
        }
    }
}, 60 * 1000).unref();
const STATIC_EXT_RE = /\.(css|js|woff2?|ttf|eot|svg|png|jpe?g|gif|webp|ico|mp3|mp4|webm|ogg|wav|map)$/i;
function measureChunkBytes(chunk, encoding) {
    if (!chunk)
        return 0;
    if (Buffer.isBuffer(chunk))
        return chunk.length;
    const enc = typeof encoding === 'string' ? encoding : 'utf8';
    return Buffer.byteLength(String(chunk), enc);
}
// Security headers + Traffic telemetry + Anti-DDoS/DoS middleware
app.use((req, res, next) => {
    const startHr = process.hrtime.bigint();
    const ip = getClientIp(req);
    const reqBytes = parseInt(req.headers['content-length'] || '0', 10) || 0;
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    telemetry.totalRequests += 1;
    telemetry.totalBytesIn += reqBytes;
    telemetry.activeConnections += 1;
    let actionLabel = 'ALLOW';
    let finished = false;
    const originalWrite = res.write.bind(res);
    const originalEnd = res.end.bind(res);
    let bytesOut = 0;
    res.write = ((chunk, encoding, cb) => {
        bytesOut += measureChunkBytes(chunk, encoding);
        return originalWrite(chunk, encoding, cb);
    });
    res.end = ((chunk, encoding, cb) => {
        bytesOut += measureChunkBytes(chunk, encoding);
        return originalEnd(chunk, encoding, cb);
    });
    res.on('finish', () => {
        if (finished)
            return;
        finished = true;
        telemetry.activeConnections = Math.max(0, telemetry.activeConnections - 1);
        const ms = Number(process.hrtime.bigint() - startHr) / 1e6;
        telemetry.latencySumMs += ms;
        telemetry.latencyCount += 1;
        telemetry.totalBytesOut += bytesOut;
        const codeGroup = `${Math.floor(res.statusCode / 100)}xx`;
        if (telemetry.statusCounts[codeGroup] !== undefined) {
            telemetry.statusCounts[codeGroup] += 1;
        }
        const cleanPath = req.path || '/';
        if (telemetry.pathCounts.size < 500 || telemetry.pathCounts.has(cleanPath)) {
            telemetry.pathCounts.set(cleanPath, (telemetry.pathCounts.get(cleanPath) || 0) + 1);
        }
        const isBlocked = actionLabel !== 'ALLOW';
        recordSecondBucket(isBlocked, bytesOut);
        if (telemetry.ipActivity.size < 500 || telemetry.ipActivity.has(ip)) {
            const nowMs = Date.now();
            const prev = telemetry.ipActivity.get(ip) || { requests: 0, blocked: 0, firstSeen: nowMs, lastSeen: nowMs };
            prev.requests += 1;
            if (isBlocked)
                prev.blocked += 1;
            prev.lastSeen = nowMs;
            telemetry.ipActivity.set(ip, prev);
        }
        if (!cleanPath.startsWith('/api/admin/metrics')) {
            pushRecentRequest({
                id: ++telemetry.reqSeq,
                time: new Date().toISOString(),
                method: req.method,
                path: cleanPath,
                status: res.statusCode,
                ms: Math.round(ms * 10) / 10,
                ip,
                bytesOut,
                action: actionLabel
            });
        }
    });
    res.on('close', () => {
        if (!finished) {
            finished = true;
            telemetry.activeConnections = Math.max(0, telemetry.activeConnections - 1);
        }
    });
    const cfg = getSecurityConfig();
    const rule = ipRulesCache.get(ip);
    if (rule) {
        if (rule.expiresAt && rule.expiresAt <= Date.now()) {
            ipRulesCache.delete(ip);
            try {
                db.prepare('DELETE FROM ip_rules WHERE ip = ?').run(ip);
            }
            catch { }
        }
        else if (rule.ruleType === 'ban') {
            actionLabel = 'BLOCKED_BAN';
            telemetry.blockedCounts.ddos += 1;
            return res.status(403).json({ error: 'IP address is temporarily blocked.' });
        }
    }
    const isWhitelisted = (rule && rule.ruleType === 'whitelist') || ip === '127.0.0.1' || ip === '::1';
    const isAdminSession = Boolean(req.session && req.session.isAdmin);
    if (cfg.antiDdos && !isWhitelisted && !isAdminSession) {
        const now = Date.now();
        const isStatic = STATIC_EXT_RE.test(req.path);
        let burst = burstWindowMap.get(ip);
        if (!burst || now > burst.resetAt) {
            burst = { count: 0, resetAt: now + 5000 };
            burstWindowMap.set(ip, burst);
        }
        burst.count += 1;
        const effectiveBurstLimit = isStatic ? cfg.burstLimit * 4 : cfg.burstLimit;
        if (burst.count > effectiveBurstLimit) {
            actionLabel = 'BLOCKED_DOS';
            telemetry.blockedCounts.dos += 1;
            banIp(ip, `Burst DoS (${burst.count} req/5s)`, cfg.banDurationMin);
            logSecurityEvent('dos', ip, req.method, req.originalUrl, `Burst exceeded ${effectiveBurstLimit} req/5s`);
            res.setHeader('Retry-After', String(cfg.banDurationMin * 60));
            return res.status(429).json({ error: 'Too many requests (DoS burst protection).' });
        }
        let rate = rateWindowMap.get(ip);
        const windowMs = cfg.rateLimitWindowSec * 1000;
        if (!rate || now > rate.resetAt) {
            rate = { count: 0, resetAt: now + windowMs };
            rateWindowMap.set(ip, rate);
        }
        rate.count += 1;
        const effectiveRateLimit = isStatic ? cfg.rateLimitMax * 4 : cfg.rateLimitMax;
        if (rate.count > effectiveRateLimit) {
            actionLabel = 'RATE_LIMITED';
            telemetry.blockedCounts.ddos += 1;
            logSecurityEvent('ddos', ip, req.method, req.originalUrl, `Rate limit exceeded (${rate.count}/${effectiveRateLimit})`);
            res.setHeader('Retry-After', String(Math.ceil((rate.resetAt - now) / 1000)));
            return res.status(429).json({ error: 'Rate limit exceeded. Please slow down.' });
        }
    }
    req._setTelemetryAction = (act) => { actionLabel = act; };
    next();
});
// Static assets with cache headers
app.use('/fonts', express.static(path.join(ROOT_DIR, 'public', 'fonts'), { maxAge: '7d', etag: true }));
app.use('/webfonts', express.static(path.join(ROOT_DIR, 'public', 'webfonts'), { maxAge: '7d', etag: true }));
app.use('/vendor', express.static(path.join(ROOT_DIR, 'public', 'vendor'), { maxAge: '7d', etag: true }));
app.use(express.static(path.join(ROOT_DIR, 'public'), { etag: true }));
app.use('/uploads', express.static(uploadsDir, { maxAge: '1d', etag: true }));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(session({
    cookie: { maxAge: 1000 * 60 * 60 * 24, httpOnly: true, sameSite: 'lax' },
    store: new MemoryStore({
        checkPeriod: 1000 * 60 * 60 * 24
    }),
    secret: process.env.PROFILE_SESSION_SECRET || 'local-profile-session-secret',
    resave: false,
    saveUninitialized: false
}));
// Anti-SQLite Injection WAF Middleware
const SQLI_PATTERNS = [
    { name: 'UNION SELECT', re: /\bUNION\b\s+(?:\bALL\b\s+)?\bSELECT\b/i },
    { name: 'Boolean Tautology', re: /['"`]\s*(?:\bOR\b|\bAND\b)\s+['"`]?\w+['"`]?\s*=\s*['"`]?\w+/i },
    { name: 'SQLite System Table', re: /\b(?:sqlite_master|sqlite_temp_master|sqlite_schema)\b/i },
    { name: 'SQLite Dangerous Command', re: /\b(?:ATTACH|DETACH)\s+\bDATABASE\b|\bLOAD_EXTENSION\s*\(/i },
    { name: 'Stacked Query', re: /;\s*(?:DROP|DELETE|UPDATE|INSERT|ALTER|CREATE|PRAGMA|VACUUM)\b/i },
    { name: 'PRAGMA Injection', re: /\bPRAGMA\b\s+\w+\s*[=(]/i },
    { name: 'SQL Comment Bypass', re: /['";]\s*(?:--|\/\*)/ },
    { name: 'Timing/Blob Attack', re: /\b(?:SLEEP|BENCHMARK|RANDOMBLOB|ZEROBLOB)\s*\(\s*\d+/i }
];
function detectSqliInValue(val, depth = 0) {
    if (depth > 5 || val === null || val === undefined)
        return null;
    if (typeof val === 'string') {
        for (const pat of SQLI_PATTERNS) {
            if (pat.re.test(val)) {
                return { rule: pat.name, snippet: val.slice(0, 120) };
            }
        }
        return null;
    }
    if (Array.isArray(val)) {
        for (const item of val) {
            const hit = detectSqliInValue(item, depth + 1);
            if (hit)
                return hit;
        }
    }
    else if (typeof val === 'object') {
        for (const [k, v] of Object.entries(val)) {
            const hit = detectSqliInValue(k, depth + 1) || detectSqliInValue(v, depth + 1);
            if (hit)
                return hit;
        }
    }
    return null;
}
app.use((req, res, next) => {
    const cfg = getSecurityConfig();
    if (!cfg.antiSqli)
        return next();
    if (req.path === '/api/upload')
        return next();
    let decodedUrl = req.originalUrl || '';
    try {
        decodedUrl = decodeURIComponent(decodedUrl);
    }
    catch { }
    const hit = detectSqliInValue(decodedUrl) ||
        detectSqliInValue(req.query) ||
        detectSqliInValue(req.body);
    if (hit) {
        const ip = getClientIp(req);
        telemetry.blockedCounts.sqli += 1;
        if (req._setTelemetryAction)
            req._setTelemetryAction('BLOCKED_SQLI');
        logSecurityEvent('sqli', ip, req.method, req.originalUrl, hit.rule, hit.snippet);
        return res.status(403).json({ error: 'Request blocked by Anti-SQLite Injection WAF.' });
    }
    next();
});
const ALLOWED_TYPES = {
    image: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
    video: ['video/mp4', 'video/webm'],
    audio: ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a', 'audio/webm']
};
const ALL_ALLOWED = [...ALLOWED_TYPES.image, ...ALLOWED_TYPES.video, ...ALLOWED_TYPES.audio];
const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadsDir),
    filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `${file.fieldname}-${Date.now()}${ext}`);
    }
});
const upload = multer({
    storage,
    fileFilter: (_req, file, cb) => {
        if (ALL_ALLOWED.includes(file.mimetype)) {
            cb(null, true);
        }
        else {
            cb(new Error('File type not allowed. Only images, videos, and audio are accepted.'));
        }
    },
    limits: { fileSize: 50 * 1024 * 1024 }
});
function requireAuth(req, res, next) {
    if (req.session && req.session.isAdmin) {
        return next();
    }
    if (req.path.startsWith('/api/') || (req.headers.accept && req.headers.accept.includes('application/json'))) {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    return res.redirect('/admin');
}
function isValidUrl(str) {
    if (!str || str.trim() === '')
        return true;
    try {
        const u = new URL(str);
        return u.protocol === 'http:' || u.protocol === 'https:';
    }
    catch {
        return false;
    }
}
const handleHealthCheck = (req, res) => {
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS')
        return res.status(204).end();
    const checks = {};
    let dbOk = false;
    let storageOk = false;
    try {
        const row = db.prepare('SELECT 1 as alive').get();
        dbOk = Boolean(row && row.alive === 1);
        checks.database = dbOk ? 'ok' : 'error';
    }
    catch {
        checks.database = 'error';
    }
    try {
        storageOk = fs.existsSync(uploadsDir);
        checks.storage = storageOk ? 'ok' : 'error';
    }
    catch {
        checks.storage = 'error';
    }
    let status = 'operational';
    let statusCode = 200;
    if (!dbOk) {
        status = 'outage';
        statusCode = 503;
    }
    else if (!storageOk) {
        status = 'degraded';
    }
    const payload = {
        status,
        service: process.env.PROFILE_SERVICE_NAME || process.env.SERVICE_NAME || 'profile-web',
        uptime: Math.floor(process.uptime()),
        timestamp: Date.now(),
        checks
    };
    if (req.method === 'HEAD')
        return res.status(statusCode).end();
    return res.status(statusCode).json(payload);
};
app.all(['/health', '/api/health'], handleHealthCheck);
function resolveAssetForOg(src) {
    if (!src || typeof src !== 'string')
        return '';
    const trimmed = src.trim();
    if (/^https?:\/\//i.test(trimmed))
        return trimmed;
    if (trimmed.startsWith('/uploads/') || trimmed.startsWith('uploads/')) {
        return path.join(uploadsDir, path.basename(trimmed));
    }
    if (trimmed.startsWith('/')) {
        return path.join(ROOT_DIR, 'public', trimmed.slice(1));
    }
    if (trimmed.startsWith('public/')) {
        return path.join(ROOT_DIR, trimmed);
    }
    return path.join(uploadsDir, path.basename(trimmed));
}
function getSiteOriginAndDomain(req, profile) {
    const customUrl = (profile.seo?.siteUrl || '').trim();
    if (customUrl) {
        try {
            const normalized = /^https?:\/\//i.test(customUrl) ? customUrl : `https://${customUrl}`;
            const u = new URL(normalized);
            const origin = u.origin;
            const cleanPath = u.pathname === '/' ? '' : u.pathname.replace(/\/+$/, '');
            return { origin, domain: `${u.host}${cleanPath}` };
        }
        catch { }
    }
    const protoHeader = req.headers['x-forwarded-proto'];
    const rawProto = Array.isArray(protoHeader) ? protoHeader[0] : protoHeader;
    const proto = String(rawProto || req.protocol || 'http').split(',')[0].trim();
    const host = req.get('host') || `localhost:${PORT}`;
    return { origin: `${proto}://${host}`, domain: host };
}
function getOgHash(profile, domain) {
    const posterPath = path.join(dataDir, 'video-poster.png');
    let posterMtime = 0;
    try {
        if (fs.existsSync(posterPath))
            posterMtime = fs.statSync(posterPath).mtimeMs;
    }
    catch { }
    const bgType = profile.background?.type || '';
    const payload = {
        renderVersion: 'v5',
        name: (profile.seo?.ogName || profile.name || 'Profile').trim(),
        domain,
        avatar: profile.avatar || '',
        bg: profile.seo?.ogBackground || (['image', 'video'].includes(bgType) ? profile.background?.src : '') || '',
        embedColor: profile.seo?.embedColor || '',
        posterMtime
    };
    return crypto.createHash('sha1').update(JSON.stringify(payload)).digest('hex').slice(0, 12);
}
const OG_WIDTH = 1200;
const OG_HEIGHT = 630;
const OG_VIDEO_EXTS = ['.mp4', '.webm', '.mov', '.mkv', '.m4v'];
function isOgVideoSource(src) {
    if (!src || typeof src !== 'string')
        return false;
    const clean = src.split('?')[0].split('#')[0].toLowerCase();
    return OG_VIDEO_EXTS.some(ext => clean.endsWith(ext));
}
function escapeOgXml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}
async function loadOgBuffer(src) {
    if (!src)
        return null;
    try {
        if (src.startsWith('data:image/')) {
            const idx = src.indexOf('base64,');
            if (idx !== -1)
                return Buffer.from(src.slice(idx + 7), 'base64');
        }
        if (src.startsWith('http://') || src.startsWith('https://')) {
            const res = await fetch(src, {
                headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ProfileOG/1.0)' },
                signal: AbortSignal.timeout(8000)
            });
            if (!res.ok)
                return null;
            return Buffer.from(await res.arrayBuffer());
        }
        if (fs.existsSync(src))
            return fs.readFileSync(src);
    }
    catch {
        return null;
    }
    return null;
}
function buildOgDefaultBgSvg() {
    return Buffer.from(`
    <svg width="${OG_WIDTH}" height="${OG_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="topGlow" cx="50%" cy="15%" r="60%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.10"/>
          <stop offset="100%" stop-color="#0a0b0e" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="${OG_WIDTH}" height="${OG_HEIGHT}" fill="#0a0b0e"/>
      <rect width="${OG_WIDTH}" height="${OG_HEIGHT}" fill="url(#topGlow)"/>
    </svg>
  `);
}
function buildOgOverlaySvg(name, domain) {
    const cx = OG_WIDTH / 2;
    const cy = 215;
    const r = 105;
    const safeName = escapeOgXml(name || 'Profile');
    const safeDomain = escapeOgXml(domain || 'localhost');
    const approxDomainWidth = Math.max(80, safeDomain.length * 14.5);
    const iconSize = 24;
    const gap = 10;
    const rowStartX = Math.round(cx - (iconSize + gap + approxDomainWidth) / 2);
    const domainY = 472;
    const iconY = domainY - 21;
    return Buffer.from(`
    <svg width="${OG_WIDTH}" height="${OG_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="vignette" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#000000" stop-opacity="0.32"/>
          <stop offset="55%" stop-color="#050609" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#050609" stop-opacity="0.72"/>
        </linearGradient>
        <filter id="dropShadow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#000000" flood-opacity="0.65"/>
        </filter>
        <filter id="textShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="5" flood-color="#000000" flood-opacity="0.75"/>
        </filter>
      </defs>
      <rect width="${OG_WIDTH}" height="${OG_HEIGHT}" fill="url(#vignette)"/>
      <circle cx="${cx}" cy="${cy}" r="${r + 2}" fill="#000000" fill-opacity="0.45" filter="url(#dropShadow)"/>
      <circle cx="${cx}" cy="${cy}" r="${r + 2}" fill="none" stroke="#ffffff" stroke-opacity="0.82" stroke-width="4"/>
      <text x="${cx}" y="398" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="56" font-weight="700" fill="#ffffff" filter="url(#textShadow)">${safeName}</text>
      <g transform="translate(${rowStartX}, ${iconY})" fill="none" stroke="#d2d6de" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" opacity="0.92">
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
      </g>
      <text x="${rowStartX + iconSize + gap}" y="${domainY}" text-anchor="start" font-family="Segoe UI, Arial, sans-serif" font-size="26" font-weight="500" fill="#cdd2dc" fill-opacity="0.92">${safeDomain}</text>
    </svg>
  `);
}
async function generateOgImage({ outputPath, name, domain, avatarCandidates = [], bgPath, videoPosterPath }) {
    const { default: sharp } = await import('sharp');
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    let rawBg = null;
    if (bgPath) {
        if (isOgVideoSource(bgPath)) {
            if (videoPosterPath && fs.existsSync(videoPosterPath))
                rawBg = fs.readFileSync(videoPosterPath);
        }
        else {
            rawBg = await loadOgBuffer(bgPath);
        }
    }
    else if (videoPosterPath && fs.existsSync(videoPosterPath)) {
        rawBg = fs.readFileSync(videoPosterPath);
    }
    const bgSharp = rawBg
        ? sharp(rawBg, { pages: 1 }).resize(OG_WIDTH, OG_HEIGHT, { fit: 'cover', position: 'center' }).blur(14)
        : sharp(buildOgDefaultBgSvg()).resize(OG_WIDTH, OG_HEIGHT);
    const avatarSize = 210;
    let rawAvatar = null;
    for (const cand of avatarCandidates) {
        if (!cand)
            continue;
        rawAvatar = await loadOgBuffer(cand);
        if (rawAvatar)
            break;
    }
    const circleMask = Buffer.from(`<svg width="${avatarSize}" height="${avatarSize}" xmlns="http://www.w3.org/2000/svg"><circle cx="${avatarSize / 2}" cy="${avatarSize / 2}" r="${avatarSize / 2}" fill="#ffffff"/></svg>`);
    const avatarLayer = rawAvatar
        ? await sharp(rawAvatar, { pages: 1 }).resize(avatarSize, avatarSize, { fit: 'cover', position: 'center' }).ensureAlpha().composite([{ input: circleMask, blend: 'dest-in' }]).png().toBuffer()
        : await sharp({ create: { width: avatarSize, height: avatarSize, channels: 4, background: { r: 32, g: 34, b: 40, alpha: 1 } } }).composite([{ input: circleMask, blend: 'dest-in' }]).png().toBuffer();
    const overlaySvg = buildOgOverlaySvg(name, domain);
    await bgSharp
        .composite([
        { input: overlaySvg, top: 0, left: 0 },
        { input: avatarLayer, top: Math.round(215 - avatarSize / 2), left: Math.round(OG_WIDTH / 2 - avatarSize / 2) }
    ])
        .png({ compressionLevel: 9 })
        .toFile(outputPath);
    if (!rawAvatar) {
        console.warn('OG image generated without avatar. Candidates tried:', avatarCandidates);
    }
    return { hadAvatar: Boolean(rawAvatar) };
}
app.post('/api/og/video-poster', requireAuth, (req, res) => {
    try {
        const dataUrl = String(req.body?.dataUrl || '');
        const m = dataUrl.match(/^data:image\/(?:png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/);
        if (!m) {
            return res.status(400).json({ error: 'Invalid image dataUrl' });
        }
        const buf = Buffer.from(m[1], 'base64');
        if (buf.length > 2 * 1024 * 1024) {
            return res.status(400).json({ error: 'Poster image too large (max 2MB)' });
        }
        fs.writeFileSync(path.join(dataDir, 'video-poster.png'), buf);
        try {
            fs.unlinkSync(path.join(dataDir, 'og-cache.hash'));
        }
        catch { }
        res.json({ success: true });
    }
    catch {
        res.status(500).json({ error: 'Failed to save video poster' });
    }
});
app.get('/og-image.png', async (req, res) => {
    try {
        const profile = await getProfile();
        const { domain } = getSiteOriginAndDomain(req, profile);
        const hash = getOgHash(profile, domain);
        const cachePng = path.join(dataDir, 'og-cache.png');
        const cacheHashFile = path.join(dataDir, 'og-cache.hash');
        const posterPath = path.join(dataDir, 'video-poster.png');
        const forceRefresh = req.query.refresh === '1';
        let currentHash = '';
        if (!forceRefresh && fs.existsSync(cachePng) && fs.existsSync(cacheHashFile)) {
            currentHash = fs.readFileSync(cacheHashFile, 'utf8').trim();
        }
        if (forceRefresh || currentHash !== hash || !fs.existsSync(cachePng)) {
            const bgType = profile.background?.type || '';
            const bgCandidate = profile.seo?.ogBackground || (['image', 'video'].includes(bgType) ? profile.background?.src : '') || '';
            const localAvatar = resolveAssetForOg(profile.avatar || '');
            const ogRes = await generateOgImage({
                outputPath: cachePng,
                name: (profile.seo?.ogName || profile.name || 'Profile').trim(),
                domain,
                avatarCandidates: [localAvatar],
                bgPath: resolveAssetForOg(bgCandidate),
                videoPosterPath: fs.existsSync(posterPath) ? posterPath : ''
            });
            if (ogRes.hadAvatar) {
                fs.writeFileSync(cacheHashFile, hash, 'utf8');
            }
        }
        res.setHeader('Content-Type', 'image/png');
        res.setHeader('Cache-Control', forceRefresh ? 'no-cache, no-store' : 'public, max-age=300');
        return res.sendFile(cachePng);
    }
    catch (err) {
        console.error('OG image error:', err.message);
        return res.status(500).send('Failed to generate OG image');
    }
});
app.get('/', async (req, res) => {
    const profile = await getProfile();
    let totalViews = 0;
    try {
        const row = db.prepare(`SELECT COUNT(*) as count FROM analytics_events WHERE event_type = 'pageview'`).get();
        totalViews = row.count;
    }
    catch { }
    const { origin, domain } = getSiteOriginAndDomain(req, profile);
    const ogVersion = getOgHash(profile, domain);
    res.type('html').send(renderIndexPage({ profile, serverUptime: process.uptime(), totalViews, siteOrigin: origin, ogVersion }));
});
app.get('/admin', async (req, res) => {
    const profile = await getProfile();
    const isLoggedIn = Boolean(req.session && req.session.isAdmin);
    res.type('html').send(renderAdminPage({ profile, isLoggedIn }));
});
function isAllowedAdminEmail(email) {
    const normalized = String(email || '').trim().toLowerCase();
    if (!normalized || normalized.length > 120)
        return false;
    const envEmail = (process.env.PROFILE_ADMIN_EMAIL || process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    if (envEmail && normalized === envEmail)
        return true;
    const row = db.prepare('SELECT email FROM admin_users WHERE lower(email) = ? LIMIT 1').get(normalized);
    return Boolean(row);
}
app.post('/api/login/check-email', (req, res) => {
    const ip = getClientIp(req);
    const cfg = getSecurityConfig();
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email || email.length > 120) {
        return res.status(400).json({ error: 'Vui lòng nhập email hoặc tài khoản hợp lệ' });
    }
    const now = Date.now();
    let chk = emailCheckMap.get(ip);
    if (!chk || now > chk.resetAt) {
        chk = { count: 0, resetAt: now + 5 * 60 * 1000 };
        emailCheckMap.set(ip, chk);
    }
    chk.count += 1;
    if (chk.count > 8) {
        telemetry.blockedCounts.bruteforce += 1;
        banIp(ip, `Email check spam (${chk.count} attempts/5m)`, cfg.banDurationMin);
        logSecurityEvent('bruteforce', ip, req.method, req.originalUrl, `Email enumeration spam (${chk.count} attempts)`);
        return res.status(429).json({ error: `Quá nhiều yêu cầu kiểm tra email. IP bị khóa ${cfg.banDurationMin} phút.` });
    }
    if (!isAllowedAdminEmail(email)) {
        return res.status(401).json({ error: 'Email không tồn tại trong hệ thống quản trị' });
    }
    return res.json({ success: true, email });
});
app.post('/api/login', async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const ip = getClientIp(req);
    const cfg = getSecurityConfig();
    if (!email || !password) {
        return res.status(400).json({ error: 'Vui lòng nhập đầy đủ email và mật khẩu' });
    }
    if (!isAllowedAdminEmail(email)) {
        return res.status(401).json({ error: 'Email hoặc mật khẩu không đúng' });
    }
    try {
        let authenticated = false;
        const envPassword = process.env.PROFILE_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD;
        const envEmail = (process.env.PROFILE_ADMIN_EMAIL || process.env.ADMIN_EMAIL || '').trim().toLowerCase();
        const userRow = (db.prepare('SELECT * FROM admin_users WHERE lower(email) = ? LIMIT 1').get(email)
            || db.prepare('SELECT * FROM admin_users LIMIT 1').get());
        if (envPassword && (!envEmail || email === envEmail) && password.length === envPassword.length &&
            crypto.timingSafeEqual(Buffer.from(password), Buffer.from(envPassword))) {
            authenticated = true;
            req.session.user = { email };
        }
        else if (userRow && verifyPassword(password, userRow.password_hash, userRow.salt)) {
            authenticated = true;
            req.session.user = { email: userRow.email };
        }
        if (authenticated) {
            loginFailMap.delete(ip);
            emailCheckMap.delete(ip);
            req.session.isAdmin = true;
            return res.json({ success: true });
        }
        const now = Date.now();
        let fail = loginFailMap.get(ip);
        if (!fail || now > fail.resetAt) {
            fail = { count: 0, resetAt: now + 15 * 60 * 1000 };
            loginFailMap.set(ip, fail);
        }
        fail.count += 1;
        if (fail.count >= cfg.loginMaxAttempts) {
            telemetry.blockedCounts.bruteforce += 1;
            banIp(ip, `Brute-force login (${fail.count} failed attempts)`, cfg.banDurationMin);
            logSecurityEvent('bruteforce', ip, req.method, req.originalUrl, `Login brute-force (${fail.count} attempts)`);
            return res.status(429).json({ error: `Quá nhiều lần sai mật khẩu. IP bị khóa ${cfg.banDurationMin} phút.` });
        }
        return res.status(401).json({ error: 'Sai mật khẩu' });
    }
    catch (err) {
        console.error('Login error:', err);
        return res.status(500).json({ error: 'Lỗi xác thực hệ thống' });
    }
});
app.post('/api/logout', (req, res) => {
    req.session.destroy(() => { });
    res.json({ success: true });
});
app.get('/api/profile', async (_req, res) => {
    res.json(await getProfile());
});
app.post('/api/profile', requireAuth, async (req, res) => {
    try {
        const currentProfile = await getProfile();
        const updates = req.body;
        if (updates.socials && Array.isArray(updates.socials)) {
            for (const social of updates.socials) {
                if (social.url && !isValidUrl(social.url)) {
                    return res.status(400).json({ error: `Invalid URL for ${social.name}: ${social.url}` });
                }
            }
        }
        if (updates.links && Array.isArray(updates.links)) {
            for (const link of updates.links) {
                if (link.url && !isValidUrl(link.url)) {
                    return res.status(400).json({ error: `Invalid URL for ${link.title}: ${link.url}` });
                }
            }
        }
        const merged = { ...currentProfile, ...updates };
        if (updates.background)
            merged.background = { ...(currentProfile.background || {}), ...updates.background };
        if (updates.music)
            merged.music = { ...(currentProfile.music || {}), ...updates.music };
        if (updates.theme)
            merged.theme = { ...(currentProfile.theme || {}), ...updates.theme };
        if (updates.effects)
            merged.effects = { ...(currentProfile.effects || {}), ...updates.effects };
        if (updates.seo)
            merged.seo = { ...(currentProfile.seo || {}), ...updates.seo };
        if (updates.discord)
            merged.discord = { ...(currentProfile.discord || {}), ...updates.discord };
        if (updates.nguyen) {
            merged.nguyen = {
                ...(currentProfile.nguyen || {}),
                ...updates.nguyen,
                couple: { ...(currentProfile.nguyen?.couple || {}), ...(updates.nguyen.couple || {}) },
                skills: { ...(currentProfile.nguyen?.skills || {}), ...(updates.nguyen.skills || {}) }
            };
        }
        if ('ryu' in merged)
            delete merged['ryu'];
        await saveProfile(merged);
        res.json({ success: true, profile: merged });
    }
    catch (err) {
        console.error('Error updating profile:', err);
        res.status(500).json({ error: 'Failed to update profile' });
    }
});
app.post('/api/upload', requireAuth, upload.single('file'), async (req, res) => {
    try {
        if (!req.file)
            return res.status(400).json({ error: 'No file uploaded' });
        const filename = req.file.filename;
        const filePath = '/uploads/' + filename;
        try {
            db.prepare(`
        INSERT INTO media_files (filename, original_name, mimetype, size)
        VALUES (?, ?, ?, ?)
      `).run(filename, req.file.originalname, req.file.mimetype, req.file.size);
        }
        catch (dbErr) {
            console.warn('Warning: Could not save media metadata to DB:', dbErr.message);
        }
        res.json({ success: true, path: filePath, filename });
    }
    catch (err) {
        console.error('Upload error:', err);
        res.status(400).json({ error: err.message });
    }
});
function isValidYoutubeUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string')
        return false;
    try {
        const u = new URL(rawUrl.trim());
        if (u.protocol !== 'http:' && u.protocol !== 'https:')
            return false;
        const host = u.hostname.toLowerCase();
        return ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be'].includes(host);
    }
    catch {
        return false;
    }
}
function parseTrackMeta(info) {
    let title = (info.track || info.title || 'Untitled Track').trim();
    let artist = (info.artist || info.creator || '').trim();
    if (!info.track && title.includes(' - ')) {
        const parts = title.split(' - ');
        if (parts.length >= 2) {
            if (!artist)
                artist = parts[0].trim();
            title = parts.slice(1).join(' - ').trim();
        }
    }
    title = title
        .replace(/\s*[\[(](?:official\s*(?:music\s*)?(?:video|audio|mv|lyric(?:s)?)|mv|hd|4k|lyrics?|remastered|remix\s*audio)[\])]/gi, '')
        .trim();
    if (!artist) {
        artist = (info.uploader || info.channel || 'Unknown Artist')
            .replace(/\s*-\s*Topic$/i, '')
            .trim();
    }
    const thumbnail = info.thumbnail || (Array.isArray(info.thumbnails) && info.thumbnails.length ? info.thumbnails[info.thumbnails.length - 1].url : '');
    return {
        title: title || 'Untitled Track',
        artist: artist || 'Unknown Artist',
        thumbnail,
        duration: info.duration || 0
    };
}
async function downloadImageToUploads(imageUrl, prefix) {
    if (!imageUrl)
        return '';
    try {
        const res = await fetch(imageUrl, { signal: AbortSignal.timeout(15000) });
        if (!res.ok)
            return imageUrl;
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        let ext = '.jpg';
        if (ct.includes('png'))
            ext = '.png';
        else if (ct.includes('webp'))
            ext = '.webp';
        const filename = `${prefix}-${Date.now()}${ext}`;
        const dest = path.join(uploadsDir, filename);
        const buf = Buffer.from(await res.arrayBuffer());
        fs.writeFileSync(dest, buf);
        try {
            db.prepare(`INSERT INTO media_files (filename, original_name, mimetype, size) VALUES (?, ?, ?, ?)`)
                .run(filename, filename, ct || 'image/jpeg', buf.length);
        }
        catch { }
        return '/uploads/' + filename;
    }
    catch {
        return imageUrl;
    }
}
function parseYtDlpJson(stdout) {
    const lines = String(stdout || '').trim().split(/\r?\n/).filter(Boolean);
    for (let i = lines.length - 1; i >= 0; i--) {
        try {
            return JSON.parse(lines[i]);
        }
        catch { }
    }
    throw new Error('Could not parse yt-dlp metadata');
}
app.post('/api/youtube/download-audio', requireAuth, async (req, res) => {
    const { url } = req.body || {};
    if (!isValidYoutubeUrl(url)) {
        return res.status(400).json({ error: 'Invalid YouTube URL' });
    }
    try {
        const ts = Date.now();
        const outTpl = path.join(uploadsDir, `yt-audio-${ts}.%(ext)s`);
        const { stdout } = await execFileAsync('yt-dlp', [
            '-f', 'bestaudio[ext=m4a]/bestaudio[ext=webm]/bestaudio',
            '--no-playlist',
            '--no-warnings',
            '--print-json',
            '-o', outTpl,
            String(url).trim()
        ], { timeout: 110000, maxBuffer: 10 * 1024 * 1024 });
        const info = parseYtDlpJson(stdout);
        const savedFile = fs.readdirSync(uploadsDir).find(f => f.startsWith(`yt-audio-${ts}.`));
        if (!savedFile) {
            return res.status(500).json({ error: 'Audio download did not produce a file' });
        }
        const fullPath = path.join(uploadsDir, savedFile);
        const stats = fs.statSync(fullPath);
        const ext = path.extname(savedFile).toLowerCase();
        const mime = ext === '.m4a' ? 'audio/mp4' : (ext === '.webm' ? 'audio/webm' : 'audio/mpeg');
        try {
            db.prepare(`INSERT INTO media_files (filename, original_name, mimetype, size) VALUES (?, ?, ?, ?)`)
                .run(savedFile, savedFile, mime, stats.size);
        }
        catch { }
        const meta = parseTrackMeta(info);
        const localAvatar = await downloadImageToUploads(meta.thumbnail, 'yt-cover');
        res.json({
            success: true,
            src: '/uploads/' + savedFile,
            title: meta.title,
            artist: meta.artist,
            avatar: localAvatar,
            duration: meta.duration
        });
    }
    catch (err) {
        const e = err;
        console.error('YouTube audio download error:', e.message);
        res.status(500).json({ error: 'YouTube audio download failed: ' + (e.stderr ? String(e.stderr).slice(0, 180) : e.message) });
    }
});
app.post('/api/youtube/download-background', requireAuth, async (req, res) => {
    const { url, mode } = req.body || {};
    if (!isValidYoutubeUrl(url)) {
        return res.status(400).json({ error: 'Invalid YouTube URL' });
    }
    const targetMode = mode === 'image' ? 'image' : 'video';
    try {
        if (targetMode === 'image') {
            const { stdout } = await execFileAsync('yt-dlp', [
                '--dump-json',
                '--no-playlist',
                '--no-warnings',
                String(url).trim()
            ], { timeout: 45000, maxBuffer: 10 * 1024 * 1024 });
            const info = parseYtDlpJson(stdout);
            const meta = parseTrackMeta(info);
            if (!meta.thumbnail) {
                return res.status(404).json({ error: 'No thumbnail found for this video' });
            }
            const localImg = await downloadImageToUploads(meta.thumbnail, 'yt-bg');
            return res.json({ success: true, type: 'image', src: localImg, title: meta.title, artist: meta.artist });
        }
        const ts = Date.now();
        const outTpl = path.join(uploadsDir, `yt-bg-${ts}.%(ext)s`);
        const { stdout } = await execFileAsync('yt-dlp', [
            '-f', 'best[ext=mp4][height<=1080]/best[ext=mp4]/best[ext=webm][height<=1080]/best',
            '--no-playlist',
            '--no-warnings',
            '--print-json',
            '-o', outTpl,
            String(url).trim()
        ], { timeout: 110000, maxBuffer: 10 * 1024 * 1024 });
        const info = parseYtDlpJson(stdout);
        const savedFile = fs.readdirSync(uploadsDir).find(f => f.startsWith(`yt-bg-${ts}.`));
        if (!savedFile) {
            return res.status(500).json({ error: 'Video download did not produce a file' });
        }
        const fullPath = path.join(uploadsDir, savedFile);
        const stats = fs.statSync(fullPath);
        const ext = path.extname(savedFile).toLowerCase();
        const mime = ext === '.webm' ? 'video/webm' : 'video/mp4';
        try {
            db.prepare(`INSERT INTO media_files (filename, original_name, mimetype, size) VALUES (?, ?, ?, ?)`)
                .run(savedFile, savedFile, mime, stats.size);
        }
        catch { }
        const meta = parseTrackMeta(info);
        res.json({ success: true, type: 'video', src: '/uploads/' + savedFile, title: meta.title, artist: meta.artist });
    }
    catch (err) {
        const e = err;
        console.error('YouTube background download error:', e.message);
        res.status(500).json({ error: 'YouTube background download failed: ' + (e.stderr ? String(e.stderr).slice(0, 180) : e.message) });
    }
});
app.delete('/api/upload/:filename', requireAuth, async (req, res) => {
    const filename = path.basename(String(req.params.filename || ''));
    const targetPath = path.join(uploadsDir, filename);
    try {
        if (fs.existsSync(targetPath))
            fs.unlinkSync(targetPath);
        db.prepare('DELETE FROM media_files WHERE filename = ?').run(filename);
        res.json({ success: true });
    }
    catch (err) {
        console.error('File delete error:', err);
        res.status(500).json({ error: 'Failed to delete file' });
    }
});
app.get('/api/uploads', requireAuth, async (_req, res) => {
    try {
        if (!fs.existsSync(uploadsDir))
            return res.json([]);
        const files = fs.readdirSync(uploadsDir);
        const fileList = files
            .filter(f => !f.startsWith('.'))
            .map(f => {
            const stats = fs.statSync(path.join(uploadsDir, f));
            return { name: f, path: '/uploads/' + f, size: stats.size, modified: stats.mtime };
        })
            .sort((a, b) => b.modified.getTime() - a.modified.getTime());
        res.json(fileList);
    }
    catch {
        res.json([]);
    }
});
app.post('/api/analytics/track', (req, res) => {
    try {
        const { event_type, target, path: pagePath, referrer } = req.body || {};
        if (!event_type || !['pageview', 'click'].includes(event_type)) {
            return res.status(400).json({ error: 'Invalid event type' });
        }
        const userAgent = String(req.headers['user-agent'] || '').slice(0, 255);
        const ip = getClientIp(req);
        const now = Date.now();
        const cooldownKey = `${ip}:${event_type}`;
        let cd = analyticsCooldownMap.get(cooldownKey);
        if (event_type === 'pageview') {
            if (cd && now < cd.resetAt) {
                return res.json({ success: true, deduplicated: true });
            }
            analyticsCooldownMap.set(cooldownKey, { count: 1, resetAt: now + 30 * 1000 });
        }
        else {
            if (!cd || now > cd.resetAt) {
                cd = { count: 0, resetAt: now + 60 * 1000 };
                analyticsCooldownMap.set(cooldownKey, cd);
            }
            cd.count += 1;
            if (cd.count > 20) {
                return res.status(429).json({ error: 'Analytics click rate limit' });
            }
        }
        const ipHash = crypto.createHash('sha256').update(ip + 'analytics_salt').digest('hex').substring(0, 16);
        db.prepare(`
      INSERT INTO analytics_events (event_type, target, path, referrer, user_agent, ip_hash)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(event_type, target ? String(target).slice(0, 255) : null, pagePath ? String(pagePath).slice(0, 255) : '/', referrer ? String(referrer).slice(0, 255) : null, userAgent, ipHash);
        res.json({ success: true });
    }
    catch {
        res.status(500).json({ error: 'Failed to record analytics' });
    }
});
app.get('/api/analytics/stats', requireAuth, (_req, res) => {
    try {
        const totalPageviews = db.prepare(`SELECT COUNT(*) as count FROM analytics_events WHERE event_type = 'pageview'`).get().count;
        const totalClicks = db.prepare(`SELECT COUNT(*) as count FROM analytics_events WHERE event_type = 'click'`).get().count;
        const uniqueVisitors = db.prepare(`SELECT COUNT(DISTINCT ip_hash) as count FROM analytics_events WHERE event_type = 'pageview'`).get().count;
        const pageviewsToday = db.prepare(`SELECT COUNT(*) as count FROM analytics_events WHERE event_type = 'pageview' AND created_at >= date('now', 'start of day')`).get().count;
        const clicksToday = db.prepare(`SELECT COUNT(*) as count FROM analytics_events WHERE event_type = 'click' AND created_at >= date('now', 'start of day')`).get().count;
        const topLinks = db.prepare(`
      SELECT target, COUNT(*) as clicks FROM analytics_events
      WHERE event_type = 'click' AND target IS NOT NULL
      GROUP BY target ORDER BY clicks DESC LIMIT 10
    `).all();
        const dailyStats = db.prepare(`
      SELECT date(created_at) as day,
             SUM(CASE WHEN event_type = 'pageview' THEN 1 ELSE 0 END) as pageviews,
             SUM(CASE WHEN event_type = 'click' THEN 1 ELSE 0 END) as clicks,
             COUNT(DISTINCT ip_hash) as visitors
      FROM analytics_events
      WHERE created_at >= date('now', '-14 days')
      GROUP BY date(created_at) ORDER BY day ASC
    `).all();
        res.json({ totalPageviews, totalClicks, uniqueVisitors, pageviewsToday, clicksToday, topLinks, dailyStats });
    }
    catch {
        res.status(500).json({ error: 'Failed to retrieve analytics stats' });
    }
});
app.delete('/api/analytics/clear', requireAuth, (_req, res) => {
    try {
        db.prepare('DELETE FROM analytics_events').run();
        res.json({ success: true });
    }
    catch {
        res.status(500).json({ error: 'Failed to clear analytics' });
    }
});
app.get('/api/admin/metrics', requireAuth, (_req, res) => {
    try {
        const nowSec = Math.floor(Date.now() / 1000);
        let rpm = 0;
        let rps = 0;
        let blockedLastMin = 0;
        let bytesOutLastMin = 0;
        const timeline = [];
        for (let i = 59; i >= 0; i--) {
            const targetSec = nowSec - i;
            const b = telemetry.secondBuckets[((targetSec % 60) + 60) % 60];
            const match = b && b.sec === targetSec;
            const reqCount = match ? b.requests : 0;
            const blkCount = match ? b.blocked : 0;
            const bOut = match ? b.bytesOut : 0;
            rpm += reqCount;
            blockedLastMin += blkCount;
            bytesOutLastMin += bOut;
            if (i === 0 || i === 1)
                rps = Math.max(rps, reqCount);
            timeline.push({ sec: targetSec, requests: reqCount, blocked: blkCount });
        }
        const mem = process.memoryUsage();
        let dbSize = 0;
        try {
            dbSize = fs.statSync(dbPath).size;
        }
        catch { }
        const topPaths = Array.from(telemetry.pathCounts.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10)
            .map(([p, count]) => ({ path: p, count }));
        const topIps = Array.from(telemetry.ipActivity.entries())
            .sort((a, b) => (b[1].blocked - a[1].blocked) || (b[1].requests - a[1].requests))
            .slice(0, 15)
            .map(([ip, info]) => {
            const rule = ipRulesCache.get(ip);
            let status = 'NORMAL';
            if (rule?.ruleType === 'ban')
                status = 'BANNED';
            else if (rule?.ruleType === 'whitelist')
                status = 'WHITELIST';
            else if (info.blocked > 0 || info.requests > 150)
                status = 'SUSPICIOUS';
            return {
                ip,
                requests: info.requests,
                blocked: info.blocked,
                firstSeen: info.firstSeen,
                lastSeen: info.lastSeen,
                status
            };
        });
        res.json({
            uptimeSec: Math.floor(process.uptime()),
            totalRequests: telemetry.totalRequests,
            rpm,
            rps,
            blockedLastMin,
            activeConnections: telemetry.activeConnections,
            avgLatencyMs: telemetry.latencyCount ? Math.round((telemetry.latencySumMs / telemetry.latencyCount) * 10) / 10 : 0,
            totalBytesIn: telemetry.totalBytesIn,
            totalBytesOut: telemetry.totalBytesOut,
            bytesOutLastMin,
            statusCounts: telemetry.statusCounts,
            blockedCounts: telemetry.blockedCounts,
            memoryRssMB: Math.round(mem.rss / 1024 / 1024),
            memoryHeapMB: Math.round(mem.heapUsed / 1024 / 1024),
            dbSizeKB: Math.round(dbSize / 1024),
            topPaths,
            topIps,
            recentRequests: telemetry.recentRequests.slice(0, 40),
            timeline
        });
    }
    catch {
        res.status(500).json({ error: 'Failed to retrieve metrics' });
    }
});
app.post('/api/admin/metrics/reset', requireAuth, (_req, res) => {
    telemetry.totalRequests = 0;
    telemetry.totalBytesIn = 0;
    telemetry.totalBytesOut = 0;
    telemetry.latencySumMs = 0;
    telemetry.latencyCount = 0;
    telemetry.statusCounts = { '2xx': 0, '3xx': 0, '4xx': 0, '5xx': 0 };
    telemetry.blockedCounts = { sqli: 0, ddos: 0, dos: 0, bruteforce: 0 };
    telemetry.pathCounts.clear();
    telemetry.ipActivity.clear();
    telemetry.recentRequests = [];
    res.json({ success: true });
});
app.get('/api/admin/security/check-ip/:ip', requireAuth, (req, res) => {
    try {
        const targetIp = decodeURIComponent(String(req.params.ip || '')).trim();
        if (!targetIp || targetIp.length > 64 || !/^[a-fA-F0-9.:]+$/.test(targetIp)) {
            return res.status(400).json({ error: 'Invalid IP address' });
        }
        const rule = db.prepare('SELECT ip, rule_type, reason, expires_at, created_at FROM ip_rules WHERE ip = ?').get(targetIp) || null;
        const activity = telemetry.ipActivity.get(targetIp) || null;
        const recentLogs = db.prepare('SELECT id, event_type, method, path, reason, payload_snippet, created_at FROM security_logs WHERE ip = ? ORDER BY id DESC LIMIT 20').all(targetIp);
        res.json({ ip: targetIp, rule, activity, recentLogs });
    }
    catch {
        res.status(500).json({ error: 'Failed to check IP' });
    }
});
app.get('/api/admin/security', requireAuth, (_req, res) => {
    try {
        const config = getSecurityConfig();
        const rules = db.prepare('SELECT ip, rule_type, reason, expires_at, created_at FROM ip_rules ORDER BY created_at DESC').all();
        const logs = db.prepare('SELECT id, event_type, ip, method, path, reason, payload_snippet, created_at FROM security_logs ORDER BY id DESC LIMIT 100').all();
        res.json({
            config,
            rules,
            logs,
            blockedCounts: telemetry.blockedCounts
        });
    }
    catch {
        res.status(500).json({ error: 'Failed to load security data' });
    }
});
app.post('/api/admin/security/config', requireAuth, (req, res) => {
    try {
        const updated = saveSecurityConfig((req.body || {}));
        res.json({ success: true, config: updated });
    }
    catch {
        res.status(500).json({ error: 'Failed to update security config' });
    }
});
app.post('/api/admin/security/ip', requireAuth, (req, res) => {
    try {
        const { ip, ruleType, reason, durationMin } = req.body || {};
        const cleanIp = String(ip || '').trim();
        if (!cleanIp || cleanIp.length > 64 || !/^[a-fA-F0-9.:]+$/.test(cleanIp)) {
            return res.status(400).json({ error: 'Invalid IP address' });
        }
        if (!['ban', 'whitelist'].includes(ruleType)) {
            return res.status(400).json({ error: 'Invalid rule type' });
        }
        const dur = durationMin ? parseInt(String(durationMin), 10) : null;
        const expiresAt = (ruleType === 'ban' && dur && dur > 0) ? Date.now() + dur * 60 * 1000 : null;
        const cleanReason = String(reason || (ruleType === 'ban' ? 'Manual admin ban' : 'Whitelisted by admin')).slice(0, 200);
        db.prepare(`
      INSERT INTO ip_rules (ip, rule_type, reason, expires_at)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(ip) DO UPDATE SET rule_type = excluded.rule_type, reason = excluded.reason, expires_at = excluded.expires_at
    `).run(cleanIp, ruleType, cleanReason, expiresAt);
        ipRulesCache.set(cleanIp, { ruleType, reason: cleanReason, expiresAt });
        if (ruleType === 'ban') {
            logSecurityEvent('manual_ban', cleanIp, 'ADMIN', '/api/admin/security/ip', cleanReason);
        }
        res.json({ success: true });
    }
    catch {
        res.status(500).json({ error: 'Failed to save IP rule' });
    }
});
app.delete('/api/admin/security/ip/:ip', requireAuth, (req, res) => {
    try {
        const targetIp = decodeURIComponent(String(req.params.ip || ''));
        db.prepare('DELETE FROM ip_rules WHERE ip = ?').run(targetIp);
        ipRulesCache.delete(targetIp);
        res.json({ success: true });
    }
    catch {
        res.status(500).json({ error: 'Failed to remove IP rule' });
    }
});
app.delete('/api/admin/security/logs', requireAuth, (_req, res) => {
    try {
        db.prepare('DELETE FROM security_logs').run();
        res.json({ success: true });
    }
    catch {
        res.status(500).json({ error: 'Failed to clear security logs' });
    }
});
app.use((err, _req, res, _next) => {
    console.error('Server error:', err);
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'File too large. Maximum size is 50MB.' });
    }
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
});
const server = app.listen(PORT, () => {
    console.log(`\n  Local Profile website running at http://localhost:${PORT}`);
    console.log(`  Local Admin panel at http://localhost:${PORT}/admin\n`);
});
server.requestTimeout = 120000;
server.headersTimeout = 15000;
server.keepAliveTimeout = 10000;
