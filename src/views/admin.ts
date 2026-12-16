import type { ProfileData } from '../types/profile.js';
import { esc } from './html.js';

export interface AdminViewProps {
  profile: ProfileData;
  isLoggedIn: boolean;
}

export function renderAdminPage({ profile, isLoggedIn }: AdminViewProps): string {
  const cacheBust = Date.now();
  const sel = (cond: boolean) => (cond ? 'selected' : '');
  const chk = (cond: boolean) => (cond ? 'checked' : '');

  const loginOverlay = !isLoggedIn
    ? `
    <div class="login-screen" id="loginScreen">
      <div class="login-card">
        <div class="login-icon">
          <i class="fa-solid fa-shield-halved"></i>
        </div>
        <div class="login-step-badge" id="loginStepBadge">STEP 1 OF 2</div>
        <h1 class="login-title">ADMIN PANEL</h1>
        <p class="login-subtitle" id="loginSubtitle">Enter your administrator email to continue</p>

        <form id="loginForm" class="login-form">
          <div id="loginStepEmail" class="login-step">
            <div class="input-group">
              <i class="fa-solid fa-envelope input-icon"></i>
              <input type="text" id="loginEmail" placeholder="Email hoặc tài khoản Admin" required autocomplete="email">
            </div>
            <button type="button" id="loginNextBtn" class="btn btn-primary btn-full">
              Tiếp theo <i class="fa-solid fa-arrow-right"></i>
            </button>
          </div>

          <div id="loginStepPassword" class="login-step hidden">
            <div class="login-email-pill">
              <span id="loginEmailBadge"></span>
              <button type="button" id="loginBackBtn" class="login-back-btn" title="Change email">
                <i class="fa-solid fa-pen"></i>
              </button>
            </div>
            <div class="input-group">
              <i class="fa-solid fa-lock input-icon"></i>
              <input type="password" id="loginPassword" placeholder="Admin Password" autocomplete="current-password">
              <button type="button" class="toggle-password" id="togglePassword" aria-label="Show or hide password">
                <i class="fa-solid fa-eye"></i>
              </button>
            </div>
            <button type="submit" id="loginSubmitBtn" class="btn btn-primary btn-full">
              <i class="fa-solid fa-right-to-bracket"></i> Đăng nhập
            </button>
          </div>
        </form>
        <div id="loginError" class="error-msg hidden"></div>
      </div>
    </div>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">

<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Admin Panel - Profile</title>
  <link rel="stylesheet" href="/fonts/google-fonts.css">
  <link rel="stylesheet" href="/fonts/fontawesome.css">
  <link rel="stylesheet" href="/vendor/cropper.min.css">
  <link rel="icon" href="${esc(profile.avatar || '/favicon.ico')}">
  <link rel="stylesheet" href="/css/admin.css?v=${cacheBust}">
</head>

<body>

  ${loginOverlay}

  <div class="admin-dashboard ${isLoggedIn ? '' : 'hidden'}" id="adminDashboard">
    <div class="sidebar-backdrop" id="sidebarBackdrop"></div>

    <aside class="sidebar" id="sidebar">
      <div class="sidebar-header">
        <div class="sidebar-logo">
          <span class="logo-mark"><i class="fa-solid fa-terminal"></i></span>
          <div class="logo-text">
            <strong>PROFILE</strong>
            <span>CONTROL CENTER</span>
          </div>
        </div>
        <button class="sidebar-close" id="sidebarClose" aria-label="Close navigation" aria-controls="sidebar">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <nav class="sidebar-nav">
        <div class="nav-group-label">MONITORING &amp; SECURITY</div>
        <button class="nav-item active" data-tab="traffic">
          <i class="fa-solid fa-chart-line"></i> Traffic &amp; Requests
        </button>
        <button class="nav-item" data-tab="security">
          <i class="fa-solid fa-shield-halved"></i> Security &amp; WAF
        </button>
        <button class="nav-item" data-tab="system">
          <i class="fa-solid fa-server"></i> System &amp; Storage
        </button>

        <div class="nav-group-label">PROFILE &amp; CONTENT</div>
        <button class="nav-item" data-tab="profile">
          <i class="fa-solid fa-user"></i> Profile &amp; Discord
        </button>
        <button class="nav-item" data-tab="links">
          <i class="fa-solid fa-link"></i> Socials &amp; Links
        </button>

        <div class="nav-group-label">DESIGN &amp; MEDIA</div>
        <button class="nav-item" data-tab="appearance">
          <i class="fa-solid fa-sliders"></i> Appearance &amp; FX
        </button>
        <button class="nav-item" data-tab="media">
          <i class="fa-solid fa-photo-film"></i> Background &amp; Music
        </button>
        <button class="nav-item" data-tab="seo">
          <i class="fa-solid fa-magnifying-glass"></i> SEO
        </button>
      </nav>

      <div class="sidebar-footer">
        <a href="/" class="nav-item" target="_blank" rel="noopener">
          <i class="fa-solid fa-arrow-up-right-from-square"></i> View Site
        </a>
        <button class="nav-item logout-btn" id="logoutBtn">
          <i class="fa-solid fa-right-from-bracket"></i> Logout
        </button>
      </div>
    </aside>

    <main class="admin-main">
      <header class="topbar">
        <div class="topbar-left">
          <button class="hamburger" id="hamburgerBtn" aria-label="Open navigation" aria-controls="sidebar">
            <i class="fa-solid fa-bars"></i>
          </button>
          <div>
            <h2 class="topbar-title" id="topbarTitle">Traffic &amp; Requests</h2>
            <p class="topbar-subtitle" id="topbarStatus">Live telemetry · Monochrome Dark Mode</p>
          </div>
        </div>
        <div class="topbar-actions">
          <button class="btn btn-outline btn-sm is-live" id="liveRefreshToggle" title="Auto-refresh metrics every 5s">
            <span class="live-dot"></span> Live: ON
          </button>
          <button class="btn btn-primary" id="saveBtn">
            <i class="fa-solid fa-floppy-disk"></i> Save Changes
          </button>
        </div>
      </header>

      <div class="tab-contents">

        <!-- 1. TRAFFIC & REQUESTS -->
        <div class="tab-content active" id="tab-traffic">
          <div class="section-card">
            <div class="section-header-row">
              <div>
                <h3 class="section-title"><i class="fa-solid fa-wave-square"></i> Live Traffic &amp; Request Telemetry</h3>
                <p class="section-desc compact-desc">Real-time HTTP request throughput, bandwidth, response latency, and status distribution.</p>
              </div>
              <div class="header-actions">
                <button type="button" class="btn btn-outline btn-sm" id="refreshMetricsBtn">
                  <i class="fa-solid fa-arrows-rotate"></i> Refresh
                </button>
                <button type="button" class="btn btn-outline btn-sm" id="resetMetricsBtn">
                  <i class="fa-solid fa-eraser"></i> Reset Counters
                </button>
              </div>
            </div>

            <div class="stats-grid-4">
              <div class="stat-card">
                <div class="stat-top">
                  <span class="stat-label">Requests / Min</span>
                  <span class="stat-icon"><i class="fa-solid fa-gauge-high"></i></span>
                </div>
                <span class="stat-value" id="metricRpm">0</span>
                <span class="stat-meta"><span id="metricRps">0</span> req/s peak</span>
              </div>
              <div class="stat-card">
                <div class="stat-top">
                  <span class="stat-label">Total Requests</span>
                  <span class="stat-icon"><i class="fa-solid fa-globe"></i></span>
                </div>
                <span class="stat-value" id="metricTotalReq">0</span>
                <span class="stat-meta"><span id="metricActiveConn">0</span> active conn</span>
              </div>
              <div class="stat-card">
                <div class="stat-top">
                  <span class="stat-label">Bandwidth (Out)</span>
                  <span class="stat-icon"><i class="fa-solid fa-arrow-right-arrow-left"></i></span>
                </div>
                <span class="stat-value" id="metricBytesOut">0 KB</span>
                <span class="stat-meta">In: <span id="metricBytesIn">0 KB</span></span>
              </div>
              <div class="stat-card">
                <div class="stat-top">
                  <span class="stat-label">Avg Latency</span>
                  <span class="stat-icon"><i class="fa-solid fa-bolt"></i></span>
                </div>
                <span class="stat-value" id="metricLatency">0 ms</span>
                <span class="stat-meta">Blocked (1m): <span id="metricBlockedMin">0</span></span>
              </div>
            </div>

            <div class="chart-panel">
              <div class="chart-header">
                <span>60-Second Request Stream</span>
                <span class="chart-legend">
                  <span class="legend-dot allowed"></span> Allowed
                  <span class="legend-dot blocked"></span> Blocked
                </span>
              </div>
              <div class="traffic-bars" id="trafficBars"></div>
            </div>

            <div class="status-pills-row">
              <div class="status-pill"><span>2xx OK</span><strong id="status2xx">0</strong></div>
              <div class="status-pill"><span>3xx Redirect</span><strong id="status3xx">0</strong></div>
              <div class="status-pill"><span>4xx Client</span><strong id="status4xx">0</strong></div>
              <div class="status-pill"><span>5xx Server</span><strong id="status5xx">0</strong></div>
            </div>

            <div class="split-grid">
              <div class="subcard">
                <h4><i class="fa-solid fa-route"></i> Top Requested Paths</h4>
                <div class="table-wrapper">
                  <table class="mono-table" id="topPathsTable">
                    <thead>
                      <tr><th>Path</th><th class="num-col">Hits</th></tr>
                    </thead>
                    <tbody>
                      <tr><td colspan="2" class="empty-cell">Waiting for requests...</td></tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div class="subcard">
                <h4><i class="fa-solid fa-list"></i> Recent Requests</h4>
                <div class="table-wrapper">
                  <table class="mono-table" id="recentRequestsTable">
                    <thead>
                      <tr><th>Method</th><th>Path</th><th>Status</th><th class="num-col">ms</th><th>Action</th></tr>
                    </thead>
                    <tbody>
                      <tr><td colspan="5" class="empty-cell">No requests recorded yet.</td></tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          <div class="section-card">
            <div class="section-header-row">
              <div>
                <h3 class="section-title"><i class="fa-solid fa-chart-simple"></i> Visitor Analytics</h3>
                <p class="section-desc compact-desc">Privacy-first pageviews, unique visitors, and link click tracking.</p>
              </div>
              <div class="header-actions">
                <button type="button" class="btn btn-outline btn-sm" id="refreshAnalyticsBtn">
                  <i class="fa-solid fa-arrows-rotate"></i> Refresh
                </button>
                <button type="button" class="btn btn-danger btn-sm" id="clearAnalyticsBtn">
                  <i class="fa-solid fa-trash"></i> Reset Data
                </button>
              </div>
            </div>

            <div class="stats-grid-4">
              <div class="stat-card">
                <div class="stat-top">
                  <span class="stat-label">Total Pageviews</span>
                  <span class="stat-icon"><i class="fa-solid fa-eye"></i></span>
                </div>
                <span class="stat-value" id="statTotalPageviews">0</span>
              </div>
              <div class="stat-card">
                <div class="stat-top">
                  <span class="stat-label">Unique Visitors</span>
                  <span class="stat-icon"><i class="fa-solid fa-users"></i></span>
                </div>
                <span class="stat-value" id="statUniqueVisitors">0</span>
              </div>
              <div class="stat-card">
                <div class="stat-top">
                  <span class="stat-label">Total Link Clicks</span>
                  <span class="stat-icon"><i class="fa-solid fa-arrow-pointer"></i></span>
                </div>
                <span class="stat-value" id="statTotalClicks">0</span>
              </div>
              <div class="stat-card">
                <div class="stat-top">
                  <span class="stat-label">Today's Views</span>
                  <span class="stat-icon"><i class="fa-solid fa-calendar-day"></i></span>
                </div>
                <span class="stat-value" id="statTodayPageviews">0</span>
              </div>
            </div>

            <div class="split-grid">
              <div class="subcard">
                <h4><i class="fa-solid fa-arrow-pointer"></i> Top Clicked Links</h4>
                <div class="table-wrapper">
                  <table class="mono-table" id="topLinksTable">
                    <thead>
                      <tr><th>Target Link</th><th class="num-col">Clicks</th></tr>
                    </thead>
                    <tbody>
                      <tr><td colspan="2" class="empty-cell">No clicks recorded yet.</td></tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div class="subcard">
                <h4><i class="fa-solid fa-calendar-days"></i> Daily Activity (14 Days)</h4>
                <div class="table-wrapper">
                  <table class="mono-table" id="dailyStatsTable">
                    <thead>
                      <tr><th>Date</th><th class="num-col">Views</th><th class="num-col">Clicks</th><th class="num-col">Visitors</th></tr>
                    </thead>
                    <tbody>
                      <tr><td colspan="4" class="empty-cell">No traffic data yet.</td></tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 2. SECURITY & WAF -->
        <div class="tab-content" id="tab-security">
          <div class="section-card">
            <div class="section-header-row">
              <div>
                <h3 class="section-title"><i class="fa-solid fa-shield-halved"></i> Anti-SQLite Injection &amp; Anti-DDoS / DoS</h3>
                <p class="section-desc compact-desc">Active WAF inspection, sliding-window rate limiting, burst DoS auto-ban, and login brute-force defense.</p>
              </div>
              <button type="button" class="btn btn-primary btn-sm" id="saveSecurityBtn">
                <i class="fa-solid fa-check"></i> Apply Security Policy
              </button>
            </div>

            <div class="stats-grid-4">
              <div class="stat-card">
                <div class="stat-top">
                  <span class="stat-label">SQLi Blocked</span>
                  <span class="stat-icon"><i class="fa-solid fa-database"></i></span>
                </div>
                <span class="stat-value" id="secBlockedSqli">0</span>
              </div>
              <div class="stat-card">
                <div class="stat-top">
                  <span class="stat-label">DDoS Rate-Limited</span>
                  <span class="stat-icon"><i class="fa-solid fa-shield"></i></span>
                </div>
                <span class="stat-value" id="secBlockedDdos">0</span>
              </div>
              <div class="stat-card">
                <div class="stat-top">
                  <span class="stat-label">DoS Burst Banned</span>
                  <span class="stat-icon"><i class="fa-solid fa-ban"></i></span>
                </div>
                <span class="stat-value" id="secBlockedDos">0</span>
              </div>
              <div class="stat-card">
                <div class="stat-top">
                  <span class="stat-label">Brute-Force</span>
                  <span class="stat-icon"><i class="fa-solid fa-user-lock"></i></span>
                </div>
                <span class="stat-value" id="secBlockedBrute">0</span>
              </div>
            </div>

            <div class="form-grid" style="margin-top: 20px;">
              <div class="form-group">
                <label class="toggle-label">
                  <input type="checkbox" id="secAntiSqli" checked>
                  <span class="toggle-switch"></span>
                  Anti-SQLite Injection WAF
                </label>
              </div>
              <div class="form-group">
                <label class="toggle-label">
                  <input type="checkbox" id="secAntiDdos" checked>
                  <span class="toggle-switch"></span>
                  Anti-DDoS &amp; Burst DoS Shield
                </label>
              </div>
              <div class="form-group">
                <label>Rate Limit (Max Requests / Window)</label>
                <input type="number" id="secRateMax" min="10" max="5000" value="120">
              </div>
              <div class="form-group">
                <label>Rate Window (Seconds)</label>
                <input type="number" id="secRateWindow" min="5" max="3600" value="60">
              </div>
              <div class="form-group">
                <label>DoS Burst Limit (Requests / 5s)</label>
                <input type="number" id="secBurstLimit" min="5" max="1000" value="40">
              </div>
              <div class="form-group">
                <label>Auto-Ban Duration (Minutes)</label>
                <input type="number" id="secBanDuration" min="1" max="1440" value="10">
              </div>
              <div class="form-group">
                <label>Max Failed Logins (per 15m)</label>
                <input type="number" id="secLoginMax" min="3" max="50" value="5">
              </div>
            </div>
          </div>

          <div class="section-card">
            <h3 class="section-title"><i class="fa-solid fa-ban"></i> IP Firewall Rules (Ban / Whitelist)</h3>
            <div class="ip-rule-form">
              <input type="text" id="ipRuleAddress" placeholder="IP Address (e.g. 203.0.113.42)">
              <select id="ipRuleType">
                <option value="ban">Ban IP</option>
                <option value="whitelist">Whitelist IP</option>
              </select>
              <input type="number" id="ipRuleDuration" placeholder="Minutes (blank = permanent)" min="1">
              <input type="text" id="ipRuleReason" placeholder="Reason (optional)">
              <button type="button" class="btn btn-primary btn-sm" id="addIpRuleBtn">
                <i class="fa-solid fa-plus"></i> Add Rule
              </button>
            </div>
            <div class="table-wrapper" style="margin-top: 16px;">
              <table class="mono-table" id="ipRulesTable">
                <thead>
                  <tr><th>IP Address</th><th>Rule</th><th>Reason</th><th>Expires</th><th class="num-col">Action</th></tr>
                </thead>
                <tbody>
                  <tr><td colspan="5" class="empty-cell">No IP rules configured.</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <div class="section-card">
            <div class="section-header-row">
              <div>
                <h3 class="section-title"><i class="fa-solid fa-magnifying-glass-location"></i> Check IP &amp; Live IP Monitor</h3>
                <p class="section-desc compact-desc">Inspect any IP's request count, blocked status, and recent security events.</p>
              </div>
            </div>
            <div class="check-ip-bar">
              <input type="text" id="checkIpInput" placeholder="Enter IP address to check (e.g. 203.0.113.42)">
              <button type="button" class="btn btn-primary btn-sm" id="checkIpBtn">
                <i class="fa-solid fa-magnifying-glass"></i> Check IP
              </button>
            </div>
            <div id="checkIpResult" class="check-ip-result hidden"></div>

            <div class="table-wrapper" style="margin-top: 16px;">
              <table class="mono-table" id="topIpsTable">
                <thead>
                  <tr><th>IP Address</th><th class="num-col">Requests</th><th class="num-col">Blocked</th><th>Last Seen</th><th>Status</th><th class="num-col">Action</th></tr>
                </thead>
                <tbody>
                  <tr><td colspan="6" class="empty-cell">No active IP telemetry yet.</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <div class="section-card">
            <div class="section-header-row">
              <h3 class="section-title"><i class="fa-solid fa-file-shield"></i> Security Event Logs</h3>
              <button type="button" class="btn btn-danger btn-sm" id="clearSecLogsBtn">
                <i class="fa-solid fa-trash"></i> Clear Logs
              </button>
            </div>
            <div class="table-wrapper">
              <table class="mono-table" id="securityLogsTable">
                <thead>
                  <tr><th>Time</th><th>Type</th><th>IP</th><th>Path</th><th>Reason / Payload</th></tr>
                </thead>
                <tbody>
                  <tr><td colspan="5" class="empty-cell">No security incidents recorded.</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- 3. SYSTEM & STORAGE -->
        <div class="tab-content" id="tab-system">
          <div class="section-card">
            <div class="section-header-row">
              <div>
                <h3 class="section-title"><i class="fa-solid fa-microchip"></i> Runtime &amp; Optimization Status</h3>
                <p class="section-desc compact-desc">SQLite WAL mode, in-memory profile caching, static asset caching, and Slowloris HTTP timeouts are active.</p>
              </div>
              <button type="button" class="btn btn-outline btn-sm" id="refreshSystemBtn">
                <i class="fa-solid fa-arrows-rotate"></i> Refresh
              </button>
            </div>

            <div class="stats-grid-4">
              <div class="stat-card">
                <div class="stat-top">
                  <span class="stat-label">Server Uptime</span>
                  <span class="stat-icon"><i class="fa-solid fa-clock"></i></span>
                </div>
                <span class="stat-value" id="sysUptime">0s</span>
              </div>
              <div class="stat-card">
                <div class="stat-top">
                  <span class="stat-label">Memory (RSS)</span>
                  <span class="stat-icon"><i class="fa-solid fa-memory"></i></span>
                </div>
                <span class="stat-value" id="sysMemRss">0 MB</span>
                <span class="stat-meta">Heap: <span id="sysMemHeap">0 MB</span></span>
              </div>
              <div class="stat-card">
                <div class="stat-top">
                  <span class="stat-label">SQLite DB Size</span>
                  <span class="stat-icon"><i class="fa-solid fa-hard-drive"></i></span>
                </div>
                <span class="stat-value" id="sysDbSize">0 KB</span>
                <span class="stat-meta">WAL Mode Active</span>
              </div>
              <div class="stat-card">
                <div class="stat-top">
                  <span class="stat-label">Uploaded Files</span>
                  <span class="stat-icon"><i class="fa-solid fa-file-arrow-up"></i></span>
                </div>
                <span class="stat-value" id="sysFileCount">0</span>
                <span class="stat-meta">Total: <span id="sysFileSize">0 MB</span></span>
              </div>
            </div>
          </div>

          <div class="section-card">
            <h3 class="section-title"><i class="fa-solid fa-folder-open"></i> Media Storage Manager</h3>
            <p class="section-desc compact-desc">Inspect or remove unused files in <code>/public/uploads</code> to keep storage lean.</p>
            <div class="table-wrapper">
              <table class="mono-table" id="storageFilesTable">
                <thead>
                  <tr><th>Filename</th><th>Size</th><th>Modified</th><th class="num-col">Action</th></tr>
                </thead>
                <tbody>
                  <tr><td colspan="4" class="empty-cell">Loading files...</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- 4. PROFILE & DISCORD -->
        <div class="tab-content" id="tab-profile">
          <div class="section-card">
            <h3 class="section-title"><i class="fa-solid fa-camera"></i> Avatar &amp; Frame</h3>
            <div class="avatar-upload-area">
              <div class="avatar-preview">
                <img id="avatarPreview" src="${esc(profile.avatar || '')}" alt="Avatar"
                  onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22100%22 height=%22100%22><rect width=%22100%22 height=%22100%22 fill=%22%231a1a1a%22/><text x=%2250%22 y=%2255%22 text-anchor=%22middle%22 fill=%22%23888%22 font-size=%2230%22>?</text></svg>'">
              </div>
              <div class="upload-controls">
                <input type="file" id="avatarFile" accept="image/*" hidden>
                <button type="button" class="btn btn-outline" onclick="document.getElementById('avatarFile').click()">
                  <i class="fa-solid fa-upload"></i> Upload &amp; Crop Avatar
                </button>
                <div class="input-group">
                  <input type="text" id="avatarUrl" placeholder="Or paste image URL" value="${esc(profile.avatar || '')}">
                </div>
                <div class="form-group" style="margin-top: 6px;">
                  <label>Avatar Decor URL (Animated Frame)</label>
                  <input type="text" id="avatarDecor" placeholder="Paste Discord decor link..." value="${esc(profile.avatarDecor || '')}">
                </div>
              </div>
            </div>
          </div>

          <div class="section-card">
            <h3 class="section-title"><i class="fa-solid fa-id-card"></i> Personal Info</h3>
            <div class="form-grid">
              <div class="form-group">
                <label>Display Name</label>
                <input type="text" id="profileName" value="${esc(profile.name || '')}" placeholder="Your Name">
              </div>
              <div class="form-group">
                <label>Username</label>
                <input type="text" id="profileUsername" value="${esc(profile.username || '')}" placeholder="@username">
              </div>
              <div class="form-group full-width">
                <label>Bio</label>
                <textarea id="profileBio" rows="3" placeholder="Tell the world about yourself...">${esc(profile.bio || '')}</textarea>
              </div>
              <div class="form-group full-width">
                <label>Quote</label>
                <input type="text" id="profileQuote" value="${esc(profile.quote || '')}" placeholder="Your favorite quote...">
              </div>
            </div>
          </div>

          <div class="section-card">
            <h3 class="section-title"><i class="fa-brands fa-discord"></i> Discord Status (Lanyard)</h3>
            <p class="section-desc compact-desc">Show real-time Discord status and activity. Join <a href="https://discord.gg/lanyard" target="_blank" rel="noopener" class="inline-link">Lanyard Discord</a> for live presence.</p>
            <div class="form-grid">
              <div class="form-group">
                <label class="toggle-label">
                  <input type="checkbox" id="discordEnabled" ${chk(Boolean(profile.discord?.enabled))}>
                  <span class="toggle-switch"></span>
                  Enable Discord Status
                </label>
              </div>
              <div class="form-group">
                <label class="toggle-label">
                  <input type="checkbox" id="discordSyncAvatar" ${chk(Boolean(profile.discord?.syncAvatar))}>
                  <span class="toggle-switch"></span>
                  Sync Avatar &amp; Banner
                </label>
              </div>
              <div class="form-group">
                <label class="toggle-label">
                  <input type="checkbox" id="discordReplaceHeader" ${chk(profile.discord?.replaceHeader !== false)}>
                  <span class="toggle-switch"></span>
                  Use as Main Header
                </label>
              </div>
              <div class="form-group">
                <label class="toggle-label">
                  <input type="checkbox" id="discordShowActivity" ${chk(profile.discord?.showActivity !== false)}>
                  <span class="toggle-switch"></span>
                  Show Activity / Spotify
                </label>
              </div>
              <div class="form-group full-width">
                <label>Discord User ID</label>
                <input type="text" id="discordUserId" value="${esc(profile.discord?.userId || '')}" placeholder="e.g., 1347195888916889754">
              </div>
            </div>
          </div>

          <div class="section-card">
            <h3 class="section-title"><i class="fa-solid fa-masks-theater"></i> Custom / Fake Activity</h3>
            <div class="form-grid">
              <div class="form-group full-width">
                <label class="toggle-label">
                  <input type="checkbox" id="fakeActivityEnabled" ${chk(Boolean(profile.discord?.fakeActivity?.enabled))}>
                  <span class="toggle-switch"></span>
                  Enable Fake Activity
                </label>
              </div>
              <div class="form-group">
                <label>Activity Name</label>
                <input type="text" id="fakeActivityName" value="${esc(profile.discord?.fakeActivity?.name || '')}" placeholder="Visual Studio Code">
              </div>
              <div class="form-group">
                <label>Application ID (Optional)</label>
                <input type="text" id="fakeActivityAppId" value="${esc(profile.discord?.fakeActivity?.applicationId || '')}" placeholder="383226320970055681">
              </div>
              <div class="form-group">
                <label>Details</label>
                <input type="text" id="fakeActivityDetails" value="${esc(profile.discord?.fakeActivity?.details || '')}" placeholder="Editing index.ts">
              </div>
              <div class="form-group">
                <label>State</label>
                <input type="text" id="fakeActivityState" value="${esc(profile.discord?.fakeActivity?.state || '')}" placeholder="Workspace: Profile">
              </div>
              <div class="form-group">
                <label>Large Image URL</label>
                <input type="text" id="fakeActivityLargeImg" value="${esc(profile.discord?.fakeActivity?.largeImage || '')}" placeholder="https://...">
              </div>
              <div class="form-group">
                <label>Large Image Text</label>
                <input type="text" id="fakeActivityLargeText" value="${esc(profile.discord?.fakeActivity?.largeText || '')}" placeholder="Editing">
              </div>
              <div class="form-group">
                <label>Small Image URL</label>
                <input type="text" id="fakeActivitySmallImg" value="${esc(profile.discord?.fakeActivity?.smallImage || '')}" placeholder="https://...">
              </div>
              <div class="form-group">
                <label>Small Image Text</label>
                <input type="text" id="fakeActivitySmallText" value="${esc(profile.discord?.fakeActivity?.smallText || '')}" placeholder="TypeScript">
              </div>
            </div>
          </div>

          <div class="section-card">
            <h3 class="section-title"><i class="fa-solid fa-door-open"></i> Welcome Screen</h3>
            <div class="form-grid">
              <div class="form-group full-width">
                <label class="toggle-label">
                  <input type="checkbox" id="welcomeEnabled" ${chk(profile.welcomeScreen?.enabled !== false)}>
                  <span class="toggle-switch"></span>
                  Enable Welcome / Click-to-Enter Overlay
                </label>
              </div>
              <div class="form-group">
                <label>Welcome Title</label>
                <input type="text" id="welcomeTitle" value="${esc(profile.welcomeScreen?.title || 'Welcome')}" placeholder="Welcome">
              </div>
              <div class="form-group">
                <label>Welcome Subtitle</label>
                <input type="text" id="welcomeSubtitle" value="${esc(profile.welcomeScreen?.subtitle || 'click to enter')}" placeholder="click to enter">
              </div>
            </div>
          </div>
        </div>

        <!-- 5. SOCIALS & LINKS -->
        <div class="tab-content" id="tab-links">
          <div class="section-card">
            <h3 class="section-title"><i class="fa-solid fa-share-nodes"></i> Social Media Icons</h3>
            <p class="section-desc">Click any chip to copy its Font Awesome class, or paste an SVG URL / inline SVG.</p>
            <div class="icon-reference">
              <span class="icon-chip" data-icon="fa-brands fa-discord"><i class="fa-brands fa-discord"></i> Discord</span>
              <span class="icon-chip" data-icon="fa-brands fa-github"><i class="fa-brands fa-github"></i> GitHub</span>
              <span class="icon-chip" data-icon="fa-brands fa-youtube"><i class="fa-brands fa-youtube"></i> YouTube</span>
              <span class="icon-chip" data-icon="fa-brands fa-tiktok"><i class="fa-brands fa-tiktok"></i> TikTok</span>
              <span class="icon-chip" data-icon="fa-brands fa-instagram"><i class="fa-brands fa-instagram"></i> Instagram</span>
              <span class="icon-chip" data-icon="fa-brands fa-facebook"><i class="fa-brands fa-facebook"></i> Facebook</span>
              <span class="icon-chip" data-icon="fa-brands fa-twitter"><i class="fa-brands fa-twitter"></i> Twitter</span>
              <span class="icon-chip" data-icon="fa-brands fa-spotify"><i class="fa-brands fa-spotify"></i> Spotify</span>
              <span class="icon-chip" data-icon="fa-brands fa-twitch"><i class="fa-brands fa-twitch"></i> Twitch</span>
              <span class="icon-chip" data-icon="fa-brands fa-telegram"><i class="fa-brands fa-telegram"></i> Telegram</span>
              <span class="icon-chip" data-icon="fa-solid fa-globe"><i class="fa-solid fa-globe"></i> Website</span>
              <span class="icon-chip" data-icon="fa-solid fa-envelope"><i class="fa-solid fa-envelope"></i> Email</span>
            </div>
            <div id="socialsList" class="dynamic-list"></div>
            <button type="button" class="btn btn-outline btn-full" id="addSocialBtn">
              <i class="fa-solid fa-plus"></i> Add Social
            </button>
          </div>

          <div class="section-card">
            <h3 class="section-title"><i class="fa-solid fa-link"></i> Custom Link Buttons</h3>
            <p class="section-desc">Buttons displayed below your social icons.</p>
            <div id="linksList" class="dynamic-list"></div>
            <button type="button" class="btn btn-outline btn-full" id="addLinkBtn">
              <i class="fa-solid fa-plus"></i> Add Link
            </button>
          </div>
        </div>

        <!-- 6. APPEARANCE & FX -->
        <div class="tab-content" id="tab-appearance">
          <div class="section-card">
            <h3 class="section-title"><i class="fa-solid fa-layer-group"></i> Website Layout &amp; Nguyen Theme</h3>
            <div class="form-grid">
              <div class="form-group">
                <label>Public Website Layout</label>
                <select id="themeLayout">
                  <option value="nguyen" ${sel((profile.theme?.layout || 'nguyen') === 'nguyen')}>Nguyen Style (Liquid Glass &amp; Bento)</option>
                  <option value="classic" ${sel(profile.theme?.layout === 'classic')}>Classic Obsidian (Centered Card)</option>
                </select>
              </div>
              <div class="form-group">
                <label>Location / Address (blank = Auto-detect IP)</label>
                <input type="text" id="nguyenCity" value="${esc(profile.nguyen?.city || '')}" placeholder="Auto-detect IP (or enter Ho Chi Minh, Ha Noi)">
              </div>
              <div class="form-group full-width">
                <label>Hero Tagline (Nguyen Hero)</label>
                <input type="text" id="nguyenTagline" value="${esc(profile.nguyen?.tagline || '')}" placeholder="Short sentence under weather bar...">
              </div>
              <div class="form-group full-width">
                <label>GitHub Username</label>
                <input type="text" id="nguyenGithubUsername" value="${esc(profile.nguyen?.githubUsername || '')}" placeholder="Elaina2026">
              </div>
              <div class="form-group full-width">
                <label>Frontend Skills (comma-separated)</label>
                <input type="text" id="nguyenSkillsFrontend" value="${esc((profile.nguyen?.skills?.frontend || ['TypeScript', 'Tailwind', 'HTML/CSS', 'React']).join(', '))}" placeholder="TypeScript, Tailwind, React">
              </div>
              <div class="form-group full-width">
                <label>Backend &amp; Data Skills (comma-separated)</label>
                <input type="text" id="nguyenSkillsBackend" value="${esc((profile.nguyen?.skills?.backend || ['Node.js', 'Express', 'SQLite', 'Python']).join(', '))}" placeholder="Node.js, Express, SQLite, Python">
              </div>
              <div class="form-group full-width">
                <label>Games &amp; Tools (comma-separated)</label>
                <input type="text" id="nguyenSkillsTools" value="${esc((profile.nguyen?.skills?.tools || ['Minecraft', 'Honor of Kings', 'Git', 'VS Code']).join(', '))}" placeholder="Minecraft, Honor of Kings, Git, VS Code">
              </div>
              <div class="form-group full-width">
                <label class="toggle-label">
                  <input type="checkbox" id="nguyenCoupleEnabled" ${chk(Boolean(profile.nguyen?.couple?.enabled))}>
                  <span class="toggle-switch"></span>
                  Show "Been together" Counter Card (Nguyen Layout)
                </label>
              </div>
              <div class="form-group">
                <label>Since Date (YYYY-MM-DD)</label>
                <input type="text" id="nguyenCoupleSince" value="${esc(profile.nguyen?.couple?.since || '2026-01-01')}" placeholder="2026-01-01">
              </div>
              <div class="form-group">
                <label>Partner Name</label>
                <input type="text" id="nguyenCoupleRightName" value="${esc(profile.nguyen?.couple?.rightName || '')}" placeholder="Partner name">
              </div>
              <div class="form-group">
                <label>Partner Handle</label>
                <input type="text" id="nguyenCoupleRightHandle" value="${esc(profile.nguyen?.couple?.rightHandle || '')}" placeholder="@partner">
              </div>
              <div class="form-group">
                <label>Partner Avatar URL</label>
                <input type="text" id="nguyenCoupleRightAvatar" value="${esc(profile.nguyen?.couple?.rightAvatar || '')}" placeholder="https://...">
              </div>
              <div class="form-group full-width">
                <label>Counter Quote</label>
                <input type="text" id="nguyenCoupleQuote" value="${esc(profile.nguyen?.couple?.quote || '')}" placeholder="You mean everything to me...">
              </div>
            </div>
          </div>

          <div class="section-card">
            <h3 class="section-title"><i class="fa-solid fa-droplet"></i> Theme Colors</h3>
            <div class="form-grid">
              <div class="form-group">
                <label>Primary Color</label>
                <div class="color-input-wrapper">
                  <input type="color" id="themePrimary" value="${esc(profile.theme?.primaryColor || '#ffffff')}">
                  <input type="text" id="themePrimaryText" value="${esc(profile.theme?.primaryColor || '#ffffff')}" placeholder="#ffffff">
                </div>
              </div>
              <div class="form-group">
                <label>Secondary Color</label>
                <div class="color-input-wrapper">
                  <input type="color" id="themeSecondary" value="${esc(profile.theme?.secondaryColor || '#a3a3a3')}">
                  <input type="text" id="themeSecondaryText" value="${esc(profile.theme?.secondaryColor || '#a3a3a3')}" placeholder="#a3a3a3">
                </div>
              </div>
              <div class="form-group">
                <label>Accent Color</label>
                <div class="color-input-wrapper">
                  <input type="color" id="themeAccent" value="${esc(profile.theme?.accentColor || '#e5e5e5')}">
                  <input type="text" id="themeAccentText" value="${esc(profile.theme?.accentColor || '#e5e5e5')}" placeholder="#e5e5e5">
                </div>
              </div>
            </div>
          </div>

          <div class="section-card">
            <h3 class="section-title"><i class="fa-solid fa-font"></i> Typography &amp; Text Effects</h3>
            <div class="form-grid">
              <div class="form-group">
                <label>Theme Font Family</label>
                <select id="themeFont">
                  <option value="Inter" ${sel(profile.theme?.fontFamily === 'Inter')}>Inter</option>
                  <option value="Outfit" ${sel(profile.theme?.fontFamily === 'Outfit')}>Outfit</option>
                  <option value="Poppins" ${sel(profile.theme?.fontFamily === 'Poppins')}>Poppins</option>
                  <option value="JetBrains Mono" ${sel(profile.theme?.fontFamily === 'JetBrains Mono')}>JetBrains Mono</option>
                </select>
              </div>
              <div class="form-group">
                <label>Border Radius: <span id="radiusValue">${esc(profile.theme?.borderRadius || 16)}px</span></label>
                <input type="range" id="themeBorderRadius" min="0" max="32" value="${esc(profile.theme?.borderRadius || 16)}">
              </div>
              <div class="form-group">
                <label>Profile Name Effect</label>
                <select id="nameEffect">
                  <option value="typewriter" ${sel(profile.textEffects?.nameEffect === 'typewriter')}>Typewriter</option>
                  <option value="glitch" ${sel(profile.textEffects?.nameEffect === 'glitch')}>Glitch</option>
                  <option value="neon" ${sel(profile.textEffects?.nameEffect === 'neon')}>Neon</option>
                  <option value="gradient" ${sel(profile.textEffects?.nameEffect === 'gradient')}>Gradient</option>
                  <option value="wave" ${sel(profile.textEffects?.nameEffect === 'wave')}>Wave</option>
                  <option value="bounce" ${sel(profile.textEffects?.nameEffect === 'bounce')}>Bounce</option>
                  <option value="3d" ${sel(profile.textEffects?.nameEffect === '3d')}>3D</option>
                  <option value="discord-pop" ${sel(profile.textEffects?.nameEffect === 'discord-pop')}>Discord Pop</option>
                  <option value="static" ${sel(profile.textEffects?.nameEffect === 'static')}>Static</option>
                </select>
              </div>
              <div class="form-group">
                <label>Profile Name Font</label>
                <select id="nameFont">
                  <option value="" ${sel(!profile.textEffects?.nameFont)}>Same as Theme</option>
                  <option value="Inter" ${sel(profile.textEffects?.nameFont === 'Inter')}>Inter</option>
                  <option value="Outfit" ${sel(profile.textEffects?.nameFont === 'Outfit')}>Outfit</option>
                  <option value="Poppins" ${sel(profile.textEffects?.nameFont === 'Poppins')}>Poppins</option>
                  <option value="JetBrains Mono" ${sel(profile.textEffects?.nameFont === 'JetBrains Mono')}>JetBrains Mono</option>
                  <option value="Pacifico" ${sel(profile.textEffects?.nameFont === 'Pacifico')}>Pacifico</option>
                  <option value="VT323" ${sel(profile.textEffects?.nameFont === 'VT323')}>VT323 (Pixel)</option>
                  <option value="Righteous" ${sel(profile.textEffects?.nameFont === 'Righteous')}>Righteous</option>
                  <option value="Orbitron" ${sel(profile.textEffects?.nameFont === 'Orbitron')}>Orbitron</option>
                </select>
              </div>
              <div class="form-group">
                <label>Bio Effect</label>
                <select id="bioEffect">
                  <option value="static" ${sel(profile.textEffects?.bioEffect === 'static')}>Static</option>
                  <option value="typewriter" ${sel(profile.textEffects?.bioEffect === 'typewriter')}>Typewriter</option>
                  <option value="fade-in" ${sel(profile.textEffects?.bioEffect === 'fade-in')}>Fade In</option>
                  <option value="slide-up" ${sel(profile.textEffects?.bioEffect === 'slide-up')}>Slide Up</option>
                  <option value="gradient" ${sel(profile.textEffects?.bioEffect === 'gradient')}>Gradient</option>
                  <option value="glow" ${sel(profile.textEffects?.bioEffect === 'glow')}>Glow</option>
                  <option value="blur-reveal" ${sel(profile.textEffects?.bioEffect === 'blur-reveal')}>Blur Reveal</option>
                  <option value="rainbow" ${sel(profile.textEffects?.bioEffect === 'rainbow')}>Rainbow</option>
                  <option value="flicker" ${sel(profile.textEffects?.bioEffect === 'flicker')}>Flicker</option>
                  <option value="letter-spacing" ${sel(profile.textEffects?.bioEffect === 'letter-spacing')}>Letter Spacing</option>
                </select>
              </div>
              <div class="form-group">
                <label>Browser Tab Title Effect</label>
                <select id="titleEffect">
                  <option value="typewriter" ${sel(profile.textEffects?.titleEffect === 'typewriter')}>Typewriter</option>
                  <option value="scrolling" ${sel(profile.textEffects?.titleEffect === 'scrolling')}>Scrolling</option>
                  <option value="blink" ${sel(profile.textEffects?.titleEffect === 'blink')}>Blink</option>
                  <option value="bounce" ${sel(profile.textEffects?.titleEffect === 'bounce')}>Bounce</option>
                  <option value="static" ${sel(profile.textEffects?.titleEffect === 'static')}>Static</option>
                </select>
              </div>
            </div>
          </div>

          <div class="section-card">
            <h3 class="section-title"><i class="fa-solid fa-wand-sparkles"></i> Visual Effects</h3>
            <div class="form-grid">
              <div class="form-group">
                <label class="toggle-label">
                  <input type="checkbox" id="effectParticles" ${chk(Boolean(profile.effects?.particles || profile.background?.particles))}>
                  <span class="toggle-switch"></span>
                  Floating Particles
                </label>
              </div>
              <div class="form-group">
                <label class="toggle-label">
                  <input type="checkbox" id="effectGradient" ${chk(Boolean(profile.effects?.animatedGradient || profile.background?.animatedGradient))}>
                  <span class="toggle-switch"></span>
                  Animated Gradient Overlay
                </label>
              </div>
              <div class="form-group">
                <label class="toggle-label">
                  <input type="checkbox" id="effectGlow" ${chk(Boolean(profile.effects?.glowEffect))}>
                  <span class="toggle-switch"></span>
                  Cursor Glow Effect
                </label>
              </div>
            </div>
          </div>
        </div>

        <!-- 7. BACKGROUND & MUSIC -->
        <div class="tab-content" id="tab-media">
          <div class="section-card">
            <h3 class="section-title"><i class="fa-solid fa-image"></i> Background</h3>
            <div class="form-grid">
              <div class="form-group">
                <label>Background Type</label>
                <select id="bgType">
                  <option value="gradient" ${sel(profile.background?.type === 'gradient')}>Animated Gradient</option>
                  <option value="image" ${sel(profile.background?.type === 'image')}>Image</option>
                  <option value="video" ${sel(profile.background?.type === 'video')}>Video</option>
                </select>
              </div>
              <div class="form-group">
                <label class="toggle-label" style="margin-top: 24px;">
                  <input type="checkbox" id="bgOverlay" ${chk(Boolean(profile.background?.overlay))}>
                  <span class="toggle-switch"></span>
                  Dark Overlay
                </label>
              </div>
              <div class="form-group full-width" id="bgSrcGroup">
                <label>Background Source</label>
                <div class="upload-controls">
                  <input type="file" id="bgFile" accept="image/*,video/mp4,video/webm" hidden>
                  <div class="btn-row">
                    <button type="button" class="btn btn-outline" onclick="document.getElementById('bgFile').click()">
                      <i class="fa-solid fa-upload"></i> Upload Image / Video
                    </button>
                  </div>
                  <div class="input-group">
                    <input type="text" id="bgSrc" placeholder="Or paste URL" value="${esc(profile.background?.src || '')}">
                  </div>
                  <div class="yt-download-bar">
                    <input type="text" id="ytBgUrl" placeholder="Paste YouTube URL to download background...">
                    <select id="ytBgMode">
                      <option value="video">Video (MP4)</option>
                      <option value="image">Thumbnail (Image)</option>
                    </select>
                    <button type="button" class="btn btn-primary btn-sm" id="ytBgDownloadBtn">
                      <i class="fa-brands fa-youtube"></i> Download BG
                    </button>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label>Overlay Opacity: <span id="overlayValue">${esc(profile.background?.overlayOpacity || 0.6)}</span></label>
                <input type="range" id="bgOverlayOpacity" min="0" max="1" step="0.05" value="${esc(profile.background?.overlayOpacity || 0.6)}">
              </div>
              <div class="form-group">
                <label>Blur: <span id="blurValue">${esc(profile.background?.blur || 0)}px</span></label>
                <input type="range" id="bgBlur" min="0" max="20" value="${esc(profile.background?.blur || 0)}">
              </div>
            </div>
          </div>

          <div class="section-card">
            <h3 class="section-title"><i class="fa-solid fa-music"></i> Music Player &amp; Playlist</h3>
            <div class="form-grid">
              <div class="form-group">
                <label class="toggle-label">
                  <input type="checkbox" id="musicEnabled" ${chk(Boolean(profile.music?.enabled))}>
                  <span class="toggle-switch"></span>
                  Enable Music Player
                </label>
              </div>
              <div class="form-group">
                <label class="toggle-label">
                  <input type="checkbox" id="musicAutoplay" ${chk(Boolean(profile.music?.autoplay))}>
                  <span class="toggle-switch"></span>
                  Autoplay on Enter
                </label>
              </div>
              <div class="form-group full-width">
                <label>Default Volume: <span id="musicVolumeValue">${esc(profile.music?.volume !== undefined ? profile.music.volume : 20)}%</span></label>
                <input type="range" id="adminMusicVolume" min="0" max="100" value="${esc(profile.music?.volume !== undefined ? profile.music.volume : 20)}">
              </div>
              <div class="form-group full-width">
                <label>Auto-Download from YouTube (Audio + Auto Title / Artist / Cover)</label>
                <div class="yt-download-bar yt-audio-bar">
                  <input type="text" id="ytAudioUrl" placeholder="Paste YouTube / YouTube Music URL...">
                  <button type="button" class="btn btn-primary btn-sm" id="ytAudioDownloadBtn">
                    <i class="fa-brands fa-youtube"></i> Download &amp; Add Track
                  </button>
                </div>
              </div>
              <div class="form-group full-width">
                <div id="playlistList" class="dynamic-list"></div>
                <button class="btn btn-outline btn-full" id="addSongBtn" type="button">
                  <i class="fa-solid fa-plus"></i> Add Song
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 8. SEO -->
        <div class="tab-content" id="tab-seo">
          <div class="section-card">
            <h3 class="section-title"><i class="fa-solid fa-magnifying-glass"></i> SEO Metadata</h3>
            <div class="form-grid">
              <div class="form-group full-width">
                <label>Page Title</label>
                <input type="text" id="seoTitle" value="${esc(profile.seo?.title || '')}" placeholder="Your Name - Personal Profile">
              </div>
              <div class="form-group full-width">
                <label>Meta Description</label>
                <textarea id="seoDescription" rows="3" placeholder="Description for search engines...">${esc(profile.seo?.description || '')}</textarea>
              </div>
              <div class="form-group full-width">
                <label>Keywords</label>
                <input type="text" id="seoKeywords" value="${esc(profile.seo?.keywords || '')}" placeholder="profile, bio, links, social media">
              </div>
              <div class="form-group">
                <label>Site URL / Domain (shown on Embed Banner)</label>
                <input type="text" id="seoSiteUrl" value="${esc(profile.seo?.siteUrl || '')}" placeholder="https://yourdomain.com">
              </div>
              <div class="form-group">
                <label>Embed Card Display Name</label>
                <input type="text" id="seoOgName" value="${esc(profile.seo?.ogName || '')}" placeholder="${esc(profile.name || 'Display Name')}">
              </div>
              <div class="form-group">
                <label>Embed Left Bar Color</label>
                <div class="color-input-wrapper">
                  <input type="color" id="seoEmbedColor" value="${esc(profile.seo?.embedColor || '#1e1f22')}">
                  <input type="text" id="seoEmbedColorText" value="${esc(profile.seo?.embedColor || '#1e1f22')}" placeholder="#1e1f22">
                </div>
              </div>
              <div class="form-group">
                <label>Embed Background Image (optional, blurs behind avatar)</label>
                <div class="upload-controls">
                  <input type="file" id="seoOgBgFile" accept="image/*" hidden>
                  <div class="btn-row">
                    <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('seoOgBgFile').click()">
                      <i class="fa-solid fa-upload"></i> Upload &amp; Crop (16:9)
                    </button>
                  </div>
                  <div class="input-group">
                    <input type="text" id="seoOgBackground" value="${esc(profile.seo?.ogBackground || '')}" placeholder="Leave blank to use Background Image or Dark Obsidian">
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="section-card">
            <div class="section-header-row">
              <div>
                <h3 class="section-title"><i class="fa-brands fa-discord"></i> Live Discord / Social Embed Preview</h3>
                <p class="section-desc compact-desc">Preview how your link looks when shared on Discord, Facebook, Twitter/X, or Telegram. Click <strong>Save Changes</strong> then refresh preview.</p>
              </div>
              <button type="button" class="btn btn-outline btn-sm" id="refreshOgPreviewBtn">
                <i class="fa-solid fa-arrows-rotate"></i> Refresh Banner
              </button>
            </div>
            <div class="discord-embed-preview-wrap">
              <div class="discord-embed-preview" id="discordEmbedPreviewCard" style="border-left-color: ${esc(profile.seo?.embedColor || '#1e1f22')};">
                <div class="discord-embed-title" id="discordEmbedPreviewTitle">${esc(profile.seo?.title || profile.name || '@Profile')}</div>
                <div class="discord-embed-desc" id="discordEmbedPreviewDesc">${esc(profile.seo?.description || profile.bio || '')}</div>
                <img src="/og-image.png" alt="OpenGraph Embed Banner" class="discord-embed-img" id="ogImagePreview">
              </div>
            </div>
          </div>
        </div>

      </div>
    </main>
  </div>

  <div class="toast-container" id="toastContainer"></div>

  <div id="cropperModal" class="avatar-cropper-wrapper hidden" role="dialog" aria-modal="true" aria-labelledby="cropperTitle">
    <div class="cropper-modal-content">
      <div class="cropper-header">
        <div class="cropper-header-left">
          <h3 id="cropperTitle">Crop Studio</h3>
          <span class="cropper-dims-badge" id="cropperDims">0 &times; 0 px</span>
        </div>
        <button id="cropperCancel" class="btn btn-icon" aria-label="Close cropper"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="cropper-body">
        <div class="cropper-studio-grid">
          <div class="cropper-stage" id="cropperStage">
            <div class="img-container">
              <img id="imageToCrop" src="" alt="Crop Preview">
            </div>
          </div>
          <div class="cropper-inspector">
            <div class="cropper-panel-block">
              <span class="cropper-block-label">Live Preview</span>
              <div class="cropper-preview-row">
                <div class="cropper-live-preview cropper-preview-circle"></div>
                <div class="cropper-live-preview cropper-preview-square"></div>
              </div>
            </div>
            <div class="cropper-panel-block">
              <span class="cropper-block-label">Aspect Ratio</span>
              <div class="cropper-ratio-pills" id="cropperRatioPills">
                <button type="button" class="btn btn-sm btn-outline active" data-ratio="1">1:1</button>
                <button type="button" class="btn btn-sm btn-outline" data-ratio="1.7777777777777777">16:9</button>
                <button type="button" class="btn btn-sm btn-outline" data-ratio="1.3333333333333333">4:3</button>
                <button type="button" class="btn btn-sm btn-outline" data-ratio="NaN">Free</button>
              </div>
            </div>
            <div class="cropper-panel-block">
              <span class="cropper-block-label">Zoom</span>
              <div class="cropper-zoom-row">
                <button type="button" class="btn btn-icon" id="cropZoomOut" title="Zoom Out"><i class="fa-solid fa-minus"></i></button>
                <input type="range" id="cropZoomSlider" min="0.1" max="3" step="0.05" value="1">
                <button type="button" class="btn btn-icon" id="cropZoomIn" title="Zoom In"><i class="fa-solid fa-plus"></i></button>
              </div>
            </div>
            <div class="cropper-panel-block">
              <span class="cropper-block-label">Transform</span>
              <div class="cropper-tools-grid">
                <button type="button" class="btn btn-sm btn-outline" id="cropRotateLeft" title="Rotate -90deg"><i class="fa-solid fa-rotate-left"></i> -90&deg;</button>
                <button type="button" class="btn btn-sm btn-outline" id="cropRotateRight" title="Rotate +90deg"><i class="fa-solid fa-rotate-right"></i> +90&deg;</button>
                <button type="button" class="btn btn-sm btn-outline" id="cropFlipH" title="Flip Horizontal"><i class="fa-solid fa-arrows-left-right"></i> Flip H</button>
                <button type="button" class="btn btn-sm btn-outline" id="cropFlipV" title="Flip Vertical"><i class="fa-solid fa-arrows-up-down"></i> Flip V</button>
                <button type="button" class="btn btn-sm btn-outline cropper-reset-btn" id="cropReset"><i class="fa-solid fa-arrow-rotate-left"></i> Reset</button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="cropper-footer">
        <button type="button" id="cropperCancelBtn" class="btn btn-outline">Cancel</button>
        <button type="button" id="cropperConfirm" class="btn btn-primary"><i class="fa-solid fa-crop-simple"></i> Crop &amp; Upload</button>
      </div>
    </div>
  </div>

  <div id="__data__" style="display:none" data-profile="${esc(encodeURIComponent(JSON.stringify(profile)))}" data-logged-in="${isLoggedIn ? 'true' : 'false'}"></div>
  <script src="/vendor/cropper.min.js"></script>
  <script src="/js/admin.js?v=${cacheBust}"></script>
</body>

</html>`;
}
