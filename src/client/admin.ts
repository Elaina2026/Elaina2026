import type { ProfileData, SongItem } from '../types/profile.js';

interface CropperInstance {
  destroy: () => void;
  setAspectRatio: (ratio: number) => void;
  zoomTo: (ratio: number) => void;
  zoom: (delta: number) => void;
  rotate: (deg: number) => void;
  scaleX: (val: number) => void;
  scaleY: (val: number) => void;
  reset: () => void;
  getData: (rounded?: boolean) => { width: number; height: number };
  getCroppedCanvas: (opts: {
    width: number;
    height: number;
    imageSmoothingEnabled: boolean;
    imageSmoothingQuality: string;
  }) => HTMLCanvasElement;
}

declare const Cropper: new (
  el: HTMLImageElement,
  opts: Record<string, unknown>
) => CropperInstance;

(function () {
  'use strict';

  const dataEl = document.getElementById('__data__');
  let profile: ProfileData = dataEl?.dataset.profile
    ? (JSON.parse(decodeURIComponent(dataEl.dataset.profile)) as ProfileData)
    : {};
  const isLoggedIn = dataEl ? dataEl.dataset.loggedIn === 'true' : false;
  let liveRefreshEnabled = true;
  let liveTimer: ReturnType<typeof setInterval> | null = null;

  function escapeHtml(str: unknown): string {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message: string, type: 'success' | 'error' | 'info' = 'info'): void {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icons: Record<string, string> = {
      success: 'fa-circle-check',
      error: 'fa-circle-xmark',
      info: 'fa-circle-info'
    };
    toast.innerHTML = `<i class="fa-solid ${icons[type] || icons.info}"></i> <span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('fade-out');
      setTimeout(() => toast.remove(), 250);
    }, 3000);
  }

  async function apiCall<T = Record<string, unknown>>(
    url: string,
    method = 'GET',
    body: unknown = null
  ): Promise<T> {
    const options: RequestInit = {
      method,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' }
    };
    if (body !== null) options.body = JSON.stringify(body);
    const res = await fetch(url, options);
    const data = (await res.json()) as T & { error?: string };
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  }

  async function uploadFile(file: File): Promise<{ path: string; filename: string }> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch('/api/upload', { method: 'POST', body: formData });
    const data = (await res.json()) as { path: string; filename: string; error?: string };
    if (!res.ok) throw new Error(data.error || 'Upload failed');
    return data;
  }

  function formatBytes(bytes?: number): string {
    if (!bytes || bytes < 1024) return `${bytes || 0} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function parseDateValue(val: unknown): Date | null {
    if (!val) return null;
    if (typeof val === 'number') return new Date(val);
    const s = String(val).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
      const [y, m, d] = s.split('-').map(Number);
      return new Date(y, m - 1, d);
    }
    if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(s)) {
      return new Date(s.replace(' ', 'T') + 'Z');
    }
    const dt = new Date(s);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }

  function formatDateDMY(val: unknown): string {
    const dt = parseDateValue(val);
    if (!dt) return String(val || '-');
    const dd = String(dt.getDate()).padStart(2, '0');
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const yyyy = dt.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }

  function formatDateTimeDMY(val: unknown): string {
    const dt = parseDateValue(val);
    if (!dt) return String(val || '-');
    const hh = String(dt.getHours()).padStart(2, '0');
    const mi = String(dt.getMinutes()).padStart(2, '0');
    const ss = String(dt.getSeconds()).padStart(2, '0');
    return `${formatDateDMY(dt)} ${hh}:${mi}:${ss}`;
  }

  function formatUptime(sec: number): string {
    const d = Math.floor(sec / 86400);
    const h = Math.floor((sec % 86400) / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    if (d > 0) return `${d}d ${h}h ${m}m`;
    if (h > 0) return `${h}h ${m}m ${s}s`;
    if (m > 0) return `${m}m ${s}s`;
    return `${s}s`;
  }

  function initLogin(): void {
    const loginForm = document.getElementById('loginForm') as HTMLFormElement | null;
    const loginError = document.getElementById('loginError');
    const stepEmail = document.getElementById('loginStepEmail');
    const stepPassword = document.getElementById('loginStepPassword');
    const stepBadge = document.getElementById('loginStepBadge');
    const subtitle = document.getElementById('loginSubtitle');
    const emailInput = document.getElementById('loginEmail') as HTMLInputElement | null;
    const passwordInput = document.getElementById('loginPassword') as HTMLInputElement | null;
    const nextBtn = document.getElementById('loginNextBtn') as HTMLButtonElement | null;
    const backBtn = document.getElementById('loginBackBtn');
    const emailBadge = document.getElementById('loginEmailBadge');
    const togglePassword = document.getElementById('togglePassword');
    if (!loginForm) return;

    let verifiedEmail = '';

    const showLoginError = (msg: string, targetInput: HTMLInputElement | null) => {
      if (loginError) {
        loginError.textContent = msg;
        loginError.classList.remove('hidden');
      }
      if (targetInput) {
        targetInput.classList.add('shake');
        setTimeout(() => targetInput.classList.remove('shake'), 400);
      }
    };

    const clearLoginError = () => {
      loginError?.classList.add('hidden');
    };

    const goToStep2 = (email: string) => {
      verifiedEmail = email;
      if (emailBadge) emailBadge.textContent = email;
      stepEmail?.classList.add('hidden');
      stepPassword?.classList.remove('hidden');
      if (stepBadge) stepBadge.textContent = 'STEP 2 OF 2';
      if (subtitle) subtitle.textContent = 'Enter your password to sign in';
      clearLoginError();
      if (passwordInput) {
        passwordInput.required = true;
        passwordInput.focus();
      }
    };

    const goToStep1 = () => {
      verifiedEmail = '';
      stepPassword?.classList.add('hidden');
      stepEmail?.classList.remove('hidden');
      if (stepBadge) stepBadge.textContent = 'STEP 1 OF 2';
      if (subtitle) subtitle.textContent = 'Enter your administrator email to continue';
      clearLoginError();
      if (passwordInput) {
        passwordInput.required = false;
        passwordInput.value = '';
      }
      emailInput?.focus();
    };

    async function handleNextStep(): Promise<void> {
      const email = (emailInput?.value || '').trim();
      if (!email) return showLoginError('Vui lòng nhập email', emailInput);
      const orig = nextBtn ? nextBtn.innerHTML : '';
      if (nextBtn) {
        nextBtn.disabled = true;
        nextBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Checking...';
      }
      try {
        const res = await apiCall<{ email?: string }>('/api/login/check-email', 'POST', { email });
        goToStep2(res.email || email);
      } catch (err) {
        showLoginError((err as Error).message || 'Email không hợp lệ', emailInput);
      } finally {
        if (nextBtn) {
          nextBtn.disabled = false;
          nextBtn.innerHTML = orig;
        }
      }
    }

    nextBtn?.addEventListener('click', () => { void handleNextStep(); });
    backBtn?.addEventListener('click', goToStep1);

    emailInput?.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        void handleNextStep();
      }
    });

    if (togglePassword && passwordInput) {
      togglePassword.addEventListener('click', () => {
        const iconEl = togglePassword.querySelector('i');
        if (passwordInput.type === 'password') {
          passwordInput.type = 'text';
          if (iconEl) iconEl.className = 'fa-solid fa-eye-slash';
        } else {
          passwordInput.type = 'password';
          if (iconEl) iconEl.className = 'fa-solid fa-eye';
        }
      });
    }

    loginForm.addEventListener('submit', async (e: SubmitEvent) => {
      e.preventDefault();
      if (!verifiedEmail) return void handleNextStep();
      const password = passwordInput ? passwordInput.value : '';
      try {
        await apiCall('/api/login', 'POST', { email: verifiedEmail, password });
        window.location.reload();
      } catch (err) {
        showLoginError((err as Error).message || 'Sai mật khẩu', passwordInput);
      }
    });
  }

  function initNavigation(): void {
    const navItems = document.querySelectorAll<HTMLElement>('.nav-item[data-tab]');
    const tabContents = document.querySelectorAll<HTMLElement>('.tab-content');
    const topbarTitle = document.getElementById('topbarTitle');
    const hamburger = document.getElementById('hamburgerBtn');
    const sidebar = document.getElementById('sidebar');
    const sidebarClose = document.getElementById('sidebarClose');
    const sidebarBackdrop = document.getElementById('sidebarBackdrop');

    const closeDrawer = () => {
      sidebar?.classList.remove('open');
      sidebarBackdrop?.classList.remove('open');
    };

    navItems.forEach((item) => {
      item.addEventListener('click', () => {
        const tab = item.dataset.tab;
        navItems.forEach((n) => n.classList.remove('active'));
        item.classList.add('active');
        tabContents.forEach((t) => t.classList.remove('active'));
        if (tab) document.getElementById(`tab-${tab}`)?.classList.add('active');
        if (topbarTitle) topbarTitle.textContent = (item.textContent || '').trim();
        if (window.innerWidth <= 768) closeDrawer();

        if (tab === 'traffic') { void loadMetrics(); void loadAnalytics(); }
        if (tab === 'security') { void loadSecurity(); void loadMetrics(); }
        if (tab === 'system') void loadSystem();
      });
    });

    if (hamburger && sidebar) {
      hamburger.addEventListener('click', () => {
        const next = !sidebar.classList.contains('open');
        sidebar.classList.toggle('open', next);
        sidebarBackdrop?.classList.toggle('open', next);
      });
    }
    sidebarClose?.addEventListener('click', closeDrawer);
    sidebarBackdrop?.addEventListener('click', closeDrawer);

    document.getElementById('logoutBtn')?.addEventListener('click', async () => {
      try {
        await apiCall('/api/logout', 'POST');
        window.location.reload();
      } catch {
        showToast('Logout failed', 'error');
      }
    });
  }

  interface MetricsResponse {
    uptimeSec?: number;
    totalRequests?: number;
    rpm?: number;
    rps?: number;
    blockedLastMin?: number;
    activeConnections?: number;
    avgLatencyMs?: number;
    totalBytesIn?: number;
    totalBytesOut?: number;
    statusCounts?: Record<string, number>;
    memoryRssMB?: number;
    memoryHeapMB?: number;
    dbSizeKB?: number;
    timeline?: Array<{ requests: number; blocked: number }>;
    topPaths?: Array<{ path: string; count: number }>;
    recentRequests?: Array<{ method: string; path: string; status: number; ms: number; action: string }>;
    topIps?: Array<{ ip: string; requests: number; blocked: number; lastSeen: number; status: string }>;
  }

  async function loadMetrics(): Promise<void> {
    try {
      const m = await apiCall<MetricsResponse>('/api/admin/metrics');
      setText('metricRpm', (m.rpm || 0).toLocaleString());
      setText('metricRps', m.rps || 0);
      setText('metricTotalReq', (m.totalRequests || 0).toLocaleString());
      setText('metricActiveConn', m.activeConnections || 0);
      setText('metricBytesOut', formatBytes(m.totalBytesOut));
      setText('metricBytesIn', formatBytes(m.totalBytesIn));
      setText('metricLatency', `${m.avgLatencyMs || 0} ms`);
      setText('metricBlockedMin', m.blockedLastMin || 0);

      setText('status2xx', (m.statusCounts?.['2xx'] || 0).toLocaleString());
      setText('status3xx', (m.statusCounts?.['3xx'] || 0).toLocaleString());
      setText('status4xx', (m.statusCounts?.['4xx'] || 0).toLocaleString());
      setText('status5xx', (m.statusCounts?.['5xx'] || 0).toLocaleString());

      const barsEl = document.getElementById('trafficBars');
      if (barsEl && Array.isArray(m.timeline)) {
        const maxReq = Math.max(1, ...m.timeline.map((b) => b.requests));
        barsEl.innerHTML = m.timeline
          .map((b) => {
            const pct = Math.max(4, Math.round((b.requests / maxReq) * 100));
            const cls =
              b.blocked > 0
                ? 'traffic-bar has-blocked'
                : b.requests > 0
                ? 'traffic-bar has-traffic'
                : 'traffic-bar';
            return `<div class="${cls}" style="height:${b.requests === 0 ? 4 : pct}%" title="${b.requests} req (${b.blocked} blocked)"></div>`;
          })
          .join('');
      }

      const pathsBody = document.querySelector('#topPathsTable tbody');
      if (pathsBody) {
        pathsBody.innerHTML =
          m.topPaths && m.topPaths.length > 0
            ? m.topPaths
                .map(
                  (p) =>
                    `<tr><td><code>${escapeHtml(p.path)}</code></td><td class="num-col">${p.count}</td></tr>`
                )
                .join('')
            : `<tr><td colspan="2" class="empty-cell">Waiting for requests...</td></tr>`;
      }

      const reqBody = document.querySelector('#recentRequestsTable tbody');
      if (reqBody) {
        reqBody.innerHTML =
          m.recentRequests && m.recentRequests.length > 0
            ? m.recentRequests
                .slice(0, 20)
                .map(
                  (r) => `
                  <tr>
                    <td><span class="badge-mono">${escapeHtml(r.method)}</span></td>
                    <td style="max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${escapeHtml(r.path)}">${escapeHtml(r.path)}</td>
                    <td>${r.status}</td>
                    <td class="num-col">${r.ms}</td>
                    <td><span class="badge-mono ${r.action !== 'ALLOW' ? 'solid' : ''}">${escapeHtml(r.action)}</span></td>
                  </tr>`
                )
                .join('')
            : `<tr><td colspan="5" class="empty-cell">No requests recorded yet.</td></tr>`;
      }

      const topIpsBody = document.querySelector('#topIpsTable tbody');
      if (topIpsBody) {
        topIpsBody.innerHTML =
          m.topIps && m.topIps.length > 0
            ? m.topIps
                .map(
                  (item) => `
                  <tr>
                    <td><code>${escapeHtml(item.ip)}</code></td>
                    <td class="num-col">${item.requests}</td>
                    <td class="num-col">${item.blocked}</td>
                    <td style="white-space:nowrap;">${formatDateTimeDMY(item.lastSeen)}</td>
                    <td><span class="badge-mono ${item.status === 'BANNED' || item.status === 'SUSPICIOUS' ? 'solid' : ''}">${escapeHtml(item.status)}</span></td>
                    <td class="num-col">
                      ${
                        item.status === 'BANNED'
                          ? `<button type="button" class="btn btn-sm btn-outline" data-quick-unban="${escapeHtml(item.ip)}">Unban</button>`
                          : `<button type="button" class="btn btn-sm btn-danger" data-quick-ban="${escapeHtml(item.ip)}">Ban</button>`
                      }
                    </td>
                  </tr>`
                )
                .join('')
            : `<tr><td colspan="6" class="empty-cell">No active IP telemetry yet.</td></tr>`;
      }
    } catch {}
  }

  async function loadAnalytics(): Promise<void> {
    try {
      const stats = await apiCall<{
        totalPageviews?: number;
        uniqueVisitors?: number;
        totalClicks?: number;
        pageviewsToday?: number;
        topLinks?: Array<{ target?: string; clicks: number }>;
        dailyStats?: Array<{ day: string; pageviews: number; clicks: number; visitors: number }>;
      }>('/api/analytics/stats');

      setText('statTotalPageviews', (stats.totalPageviews || 0).toLocaleString());
      setText('statUniqueVisitors', (stats.uniqueVisitors || 0).toLocaleString());
      setText('statTotalClicks', (stats.totalClicks || 0).toLocaleString());
      setText('statTodayPageviews', (stats.pageviewsToday || 0).toLocaleString());

      const topLinksTbody = document.querySelector('#topLinksTable tbody');
      if (topLinksTbody) {
        topLinksTbody.innerHTML =
          stats.topLinks && stats.topLinks.length > 0
            ? stats.topLinks
                .map(
                  (link) => `
                  <tr>
                    <td style="max-width:240px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${escapeHtml(link.target || '')}">${escapeHtml(link.target || 'Unknown')}</td>
                    <td class="num-col"><strong>${link.clicks}</strong></td>
                  </tr>`
                )
                .join('')
            : `<tr><td colspan="2" class="empty-cell">No clicks recorded yet.</td></tr>`;
      }

      const dailyTbody = document.querySelector('#dailyStatsTable tbody');
      if (dailyTbody) {
        dailyTbody.innerHTML =
          stats.dailyStats && stats.dailyStats.length > 0
            ? stats.dailyStats
                .map(
                  (d) => `
                  <tr>
                    <td>${escapeHtml(formatDateDMY(d.day))}</td>
                    <td class="num-col">${d.pageviews}</td>
                    <td class="num-col">${d.clicks}</td>
                    <td class="num-col">${d.visitors}</td>
                  </tr>`
                )
                .join('')
            : `<tr><td colspan="4" class="empty-cell">No traffic data yet.</td></tr>`;
      }
    } catch (err) {
      showToast('Failed to load analytics: ' + (err as Error).message, 'error');
    }
  }

  function initTrafficTab(): void {
    document.getElementById('refreshMetricsBtn')?.addEventListener('click', () => {
      void loadMetrics();
      showToast('Telemetry refreshed', 'info');
    });
    document.getElementById('resetMetricsBtn')?.addEventListener('click', async () => {
      await apiCall('/api/admin/metrics/reset', 'POST');
      void loadMetrics();
      showToast('Runtime counters reset', 'success');
    });
    document.getElementById('refreshAnalyticsBtn')?.addEventListener('click', () => {
      void loadAnalytics();
      showToast('Analytics refreshed', 'info');
    });
    document.getElementById('clearAnalyticsBtn')?.addEventListener('click', async () => {
      if (!confirm('Reset all visitor analytics data?')) return;
      await apiCall('/api/analytics/clear', 'DELETE');
      void loadAnalytics();
      showToast('Analytics data cleared', 'success');
    });

    const liveToggle = document.getElementById('liveRefreshToggle');
    liveToggle?.addEventListener('click', () => {
      liveRefreshEnabled = !liveRefreshEnabled;
      liveToggle.classList.toggle('is-live', liveRefreshEnabled);
      liveToggle.innerHTML = `<span class="live-dot"></span> Live: ${liveRefreshEnabled ? 'ON' : 'OFF'}`;
    });

    void loadMetrics();
    void loadAnalytics();
    if (liveTimer) clearInterval(liveTimer);
    liveTimer = setInterval(() => {
      if (!liveRefreshEnabled || document.hidden) return;
      if (document.getElementById('tab-traffic')?.classList.contains('active')) {
        void loadMetrics();
      }
    }, 5000);
  }

  async function loadSecurity(): Promise<void> {
    try {
      const data = await apiCall<{
        config?: Record<string, unknown>;
        blockedCounts?: Record<string, number>;
        rules?: Array<{ ip: string; rule_type: string; reason?: string; expires_at?: number | null }>;
        logs?: Array<{ created_at: string; event_type: string; ip: string; path: string; reason: string; payload_snippet?: string }>;
      }>('/api/admin/security');
      const cfg = data.config || {};
      const bc = data.blockedCounts || {};

      setText('secBlockedSqli', (bc.sqli || 0).toLocaleString());
      setText('secBlockedDdos', (bc.ddos || 0).toLocaleString());
      setText('secBlockedDos', (bc.dos || 0).toLocaleString());
      setText('secBlockedBrute', (bc.bruteforce || 0).toLocaleString());

      setChecked('secAntiSqli', cfg.antiSqli !== false);
      setChecked('secAntiDdos', cfg.antiDdos !== false);
      setVal('secRateMax', String(cfg.rateLimitMax || 120));
      setVal('secRateWindow', String(cfg.rateLimitWindowSec || 60));
      setVal('secBurstLimit', String(cfg.burstLimit || 40));
      setVal('secBanDuration', String(cfg.banDurationMin || 10));
      setVal('secLoginMax', String(cfg.loginMaxAttempts || 5));

      const rulesBody = document.querySelector('#ipRulesTable tbody');
      if (rulesBody) {
        rulesBody.innerHTML =
          data.rules && data.rules.length > 0
            ? data.rules
                .map(
                  (r) => `
                  <tr>
                    <td><code>${escapeHtml(r.ip)}</code></td>
                    <td><span class="badge-mono ${r.rule_type === 'ban' ? 'solid' : ''}">${escapeHtml(r.rule_type.toUpperCase())}</span></td>
                    <td>${escapeHtml(r.reason || '-')}</td>
                    <td>${r.expires_at ? formatDateTimeDMY(r.expires_at) : 'Permanent'}</td>
                    <td class="num-col"><button class="btn btn-sm btn-outline" data-remove-ip="${escapeHtml(r.ip)}">Remove</button></td>
                  </tr>`
                )
                .join('')
            : `<tr><td colspan="5" class="empty-cell">No IP rules configured.</td></tr>`;
      }

      const logsBody = document.querySelector('#securityLogsTable tbody');
      if (logsBody) {
        logsBody.innerHTML =
          data.logs && data.logs.length > 0
            ? data.logs
                .map(
                  (l) => `
                  <tr>
                    <td style="white-space:nowrap;">${escapeHtml(formatDateTimeDMY(l.created_at))}</td>
                    <td><span class="badge-mono solid">${escapeHtml(l.event_type.toUpperCase())}</span></td>
                    <td><code>${escapeHtml(l.ip)}</code></td>
                    <td><code>${escapeHtml(l.path)}</code></td>
                    <td style="max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${escapeHtml(l.payload_snippet || l.reason)}">${escapeHtml(l.reason)}${l.payload_snippet ? ' — ' + escapeHtml(l.payload_snippet) : ''}</td>
                  </tr>`
                )
                .join('')
            : `<tr><td colspan="5" class="empty-cell">No security incidents recorded.</td></tr>`;
      }
    } catch (err) {
      showToast('Failed to load security data: ' + (err as Error).message, 'error');
    }
  }

  function initSecurityTab(): void {
    document.getElementById('saveSecurityBtn')?.addEventListener('click', async () => {
      try {
        await apiCall('/api/admin/security/config', 'POST', {
          antiSqli: getChecked('secAntiSqli'),
          antiDdos: getChecked('secAntiDdos'),
          rateLimitMax: parseInt(getVal('secRateMax'), 10),
          rateLimitWindowSec: parseInt(getVal('secRateWindow'), 10),
          burstLimit: parseInt(getVal('secBurstLimit'), 10),
          banDurationMin: parseInt(getVal('secBanDuration'), 10),
          loginMaxAttempts: parseInt(getVal('secLoginMax'), 10)
        });
        showToast('Security policy updated!', 'success');
        void loadSecurity();
      } catch (err) {
        showToast((err as Error).message, 'error');
      }
    });

    document.getElementById('addIpRuleBtn')?.addEventListener('click', async () => {
      const ip = getVal('ipRuleAddress').trim();
      const ruleType = getVal('ipRuleType');
      const durationMin = getVal('ipRuleDuration').trim();
      const reason = getVal('ipRuleReason').trim();
      if (!ip) return showToast('Enter an IP address', 'error');
      try {
        await apiCall('/api/admin/security/ip', 'POST', { ip, ruleType, durationMin, reason });
        setVal('ipRuleAddress', '');
        setVal('ipRuleDuration', '');
        setVal('ipRuleReason', '');
        showToast(`IP ${ip} added to ${ruleType}`, 'success');
        void loadSecurity();
      } catch (err) {
        showToast((err as Error).message, 'error');
      }
    });

    document.getElementById('ipRulesTable')?.addEventListener('click', async (e: MouseEvent) => {
      const btn = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-remove-ip]');
      const ip = btn?.dataset.removeIp;
      if (!ip) return;
      try {
        await apiCall(`/api/admin/security/ip/${encodeURIComponent(ip)}`, 'DELETE');
        showToast(`Removed rule for ${ip}`, 'info');
        void loadSecurity();
      } catch (err) {
        showToast((err as Error).message, 'error');
      }
    });

    document.getElementById('clearSecLogsBtn')?.addEventListener('click', async () => {
      if (!confirm('Clear all security event logs?')) return;
      try {
        await apiCall('/api/admin/security/logs', 'DELETE');
        void loadSecurity();
        showToast('Security logs cleared', 'success');
      } catch (err) {
        showToast((err as Error).message, 'error');
      }
    });

    const checkIpBtn = document.getElementById('checkIpBtn');
    const checkIpInput = document.getElementById('checkIpInput') as HTMLInputElement | null;
    const checkIpResult = document.getElementById('checkIpResult');
    if (checkIpBtn && checkIpInput && checkIpResult) {
      checkIpBtn.addEventListener('click', async () => {
        const ip = checkIpInput.value.trim();
        if (!ip) return showToast('Enter an IP address', 'error');
        try {
          const res = await apiCall<{
            ip: string;
            rule?: { rule_type: string; reason?: string } | null;
            activity?: { requests: number; blocked: number; lastSeen: number } | null;
            recentLogs?: Array<{ created_at: string; event_type: string; path: string; reason: string }>;
          }>(`/api/admin/security/check-ip/${encodeURIComponent(ip)}`);
          const ruleText = res.rule ? `${res.rule.rule_type.toUpperCase()} (${res.rule.reason || '-'})` : 'None';
          const actText = res.activity
            ? `${res.activity.requests} reqs / ${res.activity.blocked} blocked (Last: ${formatDateTimeDMY(res.activity.lastSeen)})`
            : 'No active traffic';
          const logsHtml =
            res.recentLogs && res.recentLogs.length > 0
              ? res.recentLogs
                  .slice(0, 5)
                  .map((l) => `<div>• [${escapeHtml(formatDateTimeDMY(l.created_at))}] <strong>${escapeHtml(l.event_type.toUpperCase())}</strong> ${escapeHtml(l.path)} — ${escapeHtml(l.reason)}</div>`)
                  .join('')
              : '<div>No security incidents for this IP.</div>';
          checkIpResult.innerHTML = `
            <div><strong>IP:</strong> <code>${escapeHtml(res.ip)}</code> · <strong>Rule:</strong> <span class="badge-mono">${escapeHtml(ruleText)}</span></div>
            <div><strong>Runtime Traffic:</strong> ${escapeHtml(actText)}</div>
            <div><strong>Recent Incidents:</strong>${logsHtml}</div>
          `;
          checkIpResult.classList.remove('hidden');
        } catch (err) {
          showToast((err as Error).message, 'error');
        }
      });
    }

    document.getElementById('topIpsTable')?.addEventListener('click', async (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const banBtn = target?.closest<HTMLElement>('[data-quick-ban]');
      const unbanBtn = target?.closest<HTMLElement>('[data-quick-unban]');
      try {
        if (banBtn?.dataset.quickBan) {
          const ip = banBtn.dataset.quickBan;
          await apiCall('/api/admin/security/ip', 'POST', { ip, ruleType: 'ban', durationMin: 60, reason: 'Manual quick ban' });
          showToast(`Banned ${ip} for 60m`, 'success');
          void loadSecurity();
          void loadMetrics();
        } else if (unbanBtn?.dataset.quickUnban) {
          const ip = unbanBtn.dataset.quickUnban;
          await apiCall(`/api/admin/security/ip/${encodeURIComponent(ip)}`, 'DELETE');
          showToast(`Unbanned ${ip}`, 'info');
          void loadSecurity();
          void loadMetrics();
        }
      } catch (err) {
        showToast((err as Error).message, 'error');
      }
    });
  }

  async function loadSystem(): Promise<void> {
    try {
      const [m, files] = await Promise.all([
        apiCall<MetricsResponse>('/api/admin/metrics'),
        apiCall<Array<{ name: string; path: string; size: number; modified: string }>>('/api/uploads')
      ]);
      setText('sysUptime', formatUptime(m.uptimeSec || 0));
      setText('sysMemRss', `${m.memoryRssMB || 0} MB`);
      setText('sysMemHeap', `${m.memoryHeapMB || 0} MB`);
      setText('sysDbSize', `${m.dbSizeKB || 0} KB`);

      const totalBytes = files.reduce((acc, f) => acc + (f.size || 0), 0);
      setText('sysFileCount', files.length);
      setText('sysFileSize', formatBytes(totalBytes));

      const tbody = document.querySelector('#storageFilesTable tbody');
      if (tbody) {
        tbody.innerHTML =
          files.length > 0
            ? files
                .map(
                  (f) => `
                  <tr>
                    <td><a href="${escapeHtml(f.path)}" target="_blank" class="inline-link"><code>${escapeHtml(f.name)}</code></a></td>
                    <td>${formatBytes(f.size)}</td>
                    <td>${formatDateTimeDMY(f.modified)}</td>
                    <td class="num-col"><button class="btn btn-sm btn-danger" data-delete-file="${escapeHtml(f.name)}"><i class="fa-solid fa-trash"></i></button></td>
                  </tr>`
                )
                .join('')
            : `<tr><td colspan="4" class="empty-cell">No uploaded files.</td></tr>`;
      }
    } catch {
      showToast('Failed to load system info', 'error');
    }
  }

  function initSystemTab(): void {
    document.getElementById('refreshSystemBtn')?.addEventListener('click', () => {
      void loadSystem();
      showToast('System stats refreshed', 'info');
    });
    document.getElementById('storageFilesTable')?.addEventListener('click', async (e: MouseEvent) => {
      const btn = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-delete-file]');
      const filename = btn?.dataset.deleteFile;
      if (!filename || !confirm(`Delete uploaded file "${filename}"?`)) return;
      try {
        await apiCall(`/api/upload/${encodeURIComponent(filename)}`, 'DELETE');
        showToast('File deleted', 'success');
        void loadSystem();
      } catch (err) {
        showToast((err as Error).message, 'error');
      }
    });
  }

  interface CropOptions {
    title?: string;
    aspectRatio?: number;
    circleMode?: boolean;
    outputWidth?: number;
    outputHeight?: number;
    onUploaded?: (res: { path: string; filename: string }) => void;
  }

  let cropStudio: {
    cropper: CropperInstance | null;
    flipX: number;
    flipY: number;
    outputWidth: number;
    outputHeight: number;
    onUploaded: (res: { path: string; filename: string }) => void;
    fileName: string;
  } | null = null;
  let refreshPlaylistUI: (() => void) | null = null;

  function openCropperModal(file: File, opts: CropOptions = {}): void {
    const modal = document.getElementById('cropperModal');
    const stage = document.getElementById('cropperStage');
    const titleEl = document.getElementById('cropperTitle');
    const dimsEl = document.getElementById('cropperDims');
    const imageToCrop = document.getElementById('imageToCrop') as HTMLImageElement | null;
    const confirmBtn = document.getElementById('cropperConfirm') as HTMLButtonElement | null;
    const ratioPills = document.getElementById('cropperRatioPills');
    const zoomSlider = document.getElementById('cropZoomSlider') as HTMLInputElement | null;
    if (!modal || !imageToCrop) return;

    const {
      title = 'Crop Studio',
      aspectRatio = 1,
      circleMode = false,
      outputWidth = 500,
      outputHeight = 500,
      onUploaded = () => {}
    } = opts;

    if (titleEl) titleEl.textContent = title;
    stage?.classList.toggle('cropper-circle-mode', Boolean(circleMode));

    ratioPills?.querySelectorAll<HTMLElement>('[data-ratio]').forEach((btn) => {
      const r = btn.dataset.ratio === 'NaN' ? NaN : parseFloat(btn.dataset.ratio || '1');
      const match = (Number.isNaN(aspectRatio) && Number.isNaN(r)) || Math.abs(r - aspectRatio) < 0.01;
      btn.classList.toggle('active', match);
    });

    cropStudio = {
      cropper: null,
      flipX: 1,
      flipY: 1,
      outputWidth,
      outputHeight,
      onUploaded,
      fileName: file.name || 'cropped.png'
    };

    const reader = new FileReader();
    reader.onload = (event) => {
      modal.classList.remove('hidden');
      imageToCrop.onload = () => {
        if (!cropStudio) return;
        cropStudio.cropper?.destroy();
        if (zoomSlider) zoomSlider.value = '1';
        cropStudio.cropper = new Cropper(imageToCrop, {
          aspectRatio,
          viewMode: 1,
          dragMode: 'move',
          autoCropArea: 0.85,
          restore: false,
          guides: true,
          center: true,
          highlight: false,
          preview: '.cropper-live-preview',
          crop(ev: { detail: { width?: number; height?: number } }) {
            if (dimsEl) {
              dimsEl.textContent = `${Math.round(ev.detail.width || 0)} \u00d7 ${Math.round(ev.detail.height || 0)} px`;
            }
          }
        });
      };
      imageToCrop.src = String(event.target?.result || '');
    };
    reader.readAsDataURL(file);

    if (confirmBtn) {
      confirmBtn.disabled = false;
      confirmBtn.innerHTML = '<i class="fa-solid fa-crop-simple"></i> Crop &amp; Upload';
    }
  }

  function closeCropperModal(): void {
    document.getElementById('cropperModal')?.classList.add('hidden');
    cropStudio?.cropper?.destroy();
    cropStudio = null;
  }

  function initCropStudio(): void {
    const modal = document.getElementById('cropperModal');
    if (!modal) return;
    const cancelTop = document.getElementById('cropperCancel');
    const cancelBottom = document.getElementById('cropperCancelBtn');
    const confirmBtn = document.getElementById('cropperConfirm') as HTMLButtonElement | null;
    const ratioPills = document.getElementById('cropperRatioPills');
    const zoomSlider = document.getElementById('cropZoomSlider') as HTMLInputElement | null;

    cancelTop?.addEventListener('click', closeCropperModal);
    cancelBottom?.addEventListener('click', closeCropperModal);
    document.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeCropperModal();
    });

    ratioPills?.addEventListener('click', (e: MouseEvent) => {
      const btn = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-ratio]');
      if (!btn || !cropStudio?.cropper) return;
      ratioPills.querySelectorAll('[data-ratio]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const ratio = btn.dataset.ratio === 'NaN' ? NaN : parseFloat(btn.dataset.ratio || '1');
      cropStudio.cropper.setAspectRatio(ratio);
    });

    zoomSlider?.addEventListener('input', () => {
      cropStudio?.cropper?.zoomTo(parseFloat(zoomSlider.value));
    });
    document.getElementById('cropZoomIn')?.addEventListener('click', () => cropStudio?.cropper?.zoom(0.15));
    document.getElementById('cropZoomOut')?.addEventListener('click', () => cropStudio?.cropper?.zoom(-0.15));
    document.getElementById('cropRotateLeft')?.addEventListener('click', () => cropStudio?.cropper?.rotate(-90));
    document.getElementById('cropRotateRight')?.addEventListener('click', () => cropStudio?.cropper?.rotate(90));
    document.getElementById('cropFlipH')?.addEventListener('click', () => {
      if (!cropStudio?.cropper) return;
      cropStudio.flipX *= -1;
      cropStudio.cropper.scaleX(cropStudio.flipX);
    });
    document.getElementById('cropFlipV')?.addEventListener('click', () => {
      if (!cropStudio?.cropper) return;
      cropStudio.flipY *= -1;
      cropStudio.cropper.scaleY(cropStudio.flipY);
    });
    document.getElementById('cropReset')?.addEventListener('click', () => {
      if (!cropStudio?.cropper) return;
      cropStudio.flipX = 1;
      cropStudio.flipY = 1;
      cropStudio.cropper.reset();
      if (zoomSlider) zoomSlider.value = '1';
    });

    confirmBtn?.addEventListener('click', () => {
      if (!cropStudio?.cropper) return;
      confirmBtn.disabled = true;
      confirmBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Uploading...';
      const activeStudio = cropStudio;
      const data = activeStudio.cropper!.getData(true);
      const w = activeStudio.outputWidth || Math.max(100, Math.min(2000, data.width));
      const h = activeStudio.outputHeight || Math.max(100, Math.min(2000, data.height));
      const canvas = activeStudio.cropper!.getCroppedCanvas({
        width: w,
        height: h,
        imageSmoothingEnabled: true,
        imageSmoothingQuality: 'high'
      });
      canvas.toBlob(async (blob) => {
        try {
          if (!blob) throw new Error('Could not crop image');
          const outFile = new File([blob], 'cropped.png', { type: 'image/png' });
          const res = await uploadFile(outFile);
          activeStudio.onUploaded(res);
          closeCropperModal();
        } catch (err) {
          showToast((err as Error).message || 'Upload failed', 'error');
          confirmBtn.disabled = false;
          confirmBtn.innerHTML = '<i class="fa-solid fa-crop-simple"></i> Crop &amp; Upload';
        }
      }, 'image/png');
    });
  }

  function captureVideoPoster(videoUrl: string): Promise<boolean> {
    return new Promise((resolve) => {
      if (!videoUrl) return resolve(false);
      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.crossOrigin = 'anonymous';
      video.preload = 'auto';

      let done = false;
      const timer = setTimeout(() => cleanup(false), 8000);
      const cleanup = (ok: boolean) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        video.removeAttribute('src');
        video.load();
        resolve(ok);
      };

      video.addEventListener(
        'loadedmetadata',
        () => {
          const dur = Number.isFinite(video.duration) ? video.duration : 0;
          video.currentTime = dur > 1 ? Math.min(1.5, dur * 0.2) : 0;
        },
        { once: true }
      );

      video.addEventListener(
        'seeked',
        async () => {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = 1200;
            canvas.height = 630;
            const ctx = canvas.getContext('2d');
            if (!ctx) return cleanup(false);
            const vw = video.videoWidth || 1200;
            const vh = video.videoHeight || 630;
            const scale = Math.max(1200 / vw, 630 / vh);
            const dw = vw * scale;
            const dh = vh * scale;
            ctx.drawImage(video, (1200 - dw) / 2, (630 - dh) / 2, dw, dh);
            const dataUrl = canvas.toDataURL('image/png');
            await apiCall('/api/og/video-poster', 'POST', { dataUrl });
            cleanup(true);
          } catch {
            cleanup(false);
          }
        },
        { once: true }
      );

      video.addEventListener('error', () => cleanup(false), { once: true });
      video.src = videoUrl;
    });
  }

  function initFileUploads(): void {
    initCropStudio();

    const avatarFile = document.getElementById('avatarFile') as HTMLInputElement | null;
    const avatarPreview = document.getElementById('avatarPreview') as HTMLImageElement | null;
    const avatarUrl = document.getElementById('avatarUrl') as HTMLInputElement | null;
    avatarFile?.addEventListener('change', () => {
      const file = avatarFile.files?.[0];
      if (!file) return;
      avatarFile.value = '';
      openCropperModal(file, {
        title: 'Crop Avatar',
        aspectRatio: 1,
        circleMode: true,
        outputWidth: 400,
        outputHeight: 400,
        onUploaded: (data) => {
          if (avatarUrl) avatarUrl.value = data.path;
          if (avatarPreview) avatarPreview.src = data.path;
          showToast('Avatar cropped & uploaded!', 'success');
        }
      });
    });

    const bgFile = document.getElementById('bgFile') as HTMLInputElement | null;
    const bgSrc = document.getElementById('bgSrc') as HTMLInputElement | null;
    const bgType = document.getElementById('bgType') as HTMLSelectElement | null;
    bgFile?.addEventListener('change', async () => {
      const file = bgFile.files?.[0];
      if (!file) return;
      bgFile.value = '';
      if (file.type?.startsWith('image/')) {
        openCropperModal(file, {
          title: 'Crop Background Image',
          aspectRatio: 16 / 9,
          circleMode: false,
          outputWidth: 1920,
          outputHeight: 1080,
          onUploaded: (data) => {
            if (bgSrc) bgSrc.value = data.path;
            if (bgType) bgType.value = 'image';
            showToast('Background image cropped & uploaded!', 'success');
          }
        });
      } else {
        try {
          const data = await uploadFile(file);
          if (bgSrc) bgSrc.value = data.path;
          if (bgType) bgType.value = 'video';
          await captureVideoPoster(data.path);
          showToast('Background video uploaded!', 'success');
        } catch (err) {
          showToast((err as Error).message, 'error');
        }
      }
    });
  }

  function renderIconHTML(iconStr?: string): string {
    if (!iconStr) return '<i class="fa-solid fa-link"></i>';
    const trimmed = iconStr.trim();
    if (trimmed.startsWith('<svg')) return `<span class="svg-icon">${trimmed}</span>`;
    if (/^https?:\/\/.+/i.test(trimmed)) return `<img class="svg-icon" src="${escapeHtml(trimmed)}" alt="icon">`;
    return `<i class="${escapeHtml(trimmed)}"></i>`;
  }

  function initSocials(): void {
    const socialsList = document.getElementById('socialsList');
    const addSocialBtn = document.getElementById('addSocialBtn');
    if (!socialsList || !addSocialBtn) return;

    function renderSocials(): void {
      if (!socialsList) return;
      socialsList.innerHTML = '';
      (profile.socials || []).forEach((social, index) => {
        const item = document.createElement('div');
        item.className = 'dynamic-item';
        item.innerHTML = `
          <div class="item-header">
            <span>${renderIconHTML(social.icon)} ${escapeHtml(social.name || 'Social #' + (index + 1))}</span>
            <div class="item-actions">
              <button type="button" class="btn btn-sm btn-danger" data-action="remove-social" data-index="${index}">
                <i class="fa-solid fa-trash"></i>
              </button>
            </div>
          </div>
          <div class="item-fields">
            <div class="form-group"><label>Name</label><input type="text" data-social="${index}" data-field="name" value="${escapeHtml(social.name || '')}" placeholder="Discord"></div>
            <div class="form-group"><label>Icon (FA class, SVG URL, or inline SVG)</label><input type="text" data-social="${index}" data-field="icon" value="${escapeHtml(social.icon || '')}" placeholder="fa-brands fa-discord"></div>
            <div class="form-group full-width"><label>URL</label><input type="text" data-social="${index}" data-field="url" value="${escapeHtml(social.url || '')}" placeholder="https://..."></div>
            <div class="form-group">
              <label>Color</label>
              <div class="color-input-wrapper">
                <input type="color" data-social="${index}" data-field="colorPicker" value="${escapeHtml(social.color || '#ffffff')}">
                <input type="text" data-social="${index}" data-field="color" value="${escapeHtml(social.color || '')}" placeholder="#ffffff">
              </div>
            </div>
          </div>`;
        socialsList.appendChild(item);
      });
    }
    renderSocials();

    addSocialBtn.addEventListener('click', () => {
      if (!profile.socials) profile.socials = [];
      profile.socials.push({ name: '', icon: 'fa-solid fa-link', url: '', color: '#ffffff' });
      renderSocials();
    });

    socialsList.addEventListener('click', (e: MouseEvent) => {
      const btn = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-action="remove-social"]');
      if (!btn || !profile.socials) return;
      profile.socials.splice(parseInt(btn.dataset.index || '0', 10), 1);
      renderSocials();
    });

    socialsList.addEventListener('input', (e: Event) => {
      const el = e.target as HTMLInputElement;
      const idx = parseInt(el.dataset.social || '-1', 10);
      const field = el.dataset.field as 'name' | 'icon' | 'url' | 'color' | 'colorPicker' | undefined;
      if (idx < 0 || !field || !profile.socials?.[idx]) return;
      if (field === 'colorPicker') {
        profile.socials[idx].color = el.value;
        const textInp = socialsList.querySelector<HTMLInputElement>(`[data-social="${idx}"][data-field="color"]`);
        if (textInp) textInp.value = el.value;
      } else {
        profile.socials[idx][field] = el.value;
        if (field === 'name' || field === 'icon') {
          const header = el.closest('.dynamic-item')?.querySelector('.item-header span');
          if (header) {
            header.innerHTML = `${renderIconHTML(profile.socials[idx].icon)} ${escapeHtml(profile.socials[idx].name || 'Social #' + (idx + 1))}`;
          }
        }
      }
    });

    document.querySelectorAll<HTMLElement>('.icon-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const icon = chip.dataset.icon || '';
        navigator.clipboard.writeText(icon).then(() => showToast(`Copied: ${icon}`, 'success')).catch(() => {});
      });
    });
  }

  function initLinks(): void {
    const linksList = document.getElementById('linksList');
    const addLinkBtn = document.getElementById('addLinkBtn');
    if (!linksList || !addLinkBtn) return;

    function renderLinks(): void {
      if (!linksList) return;
      linksList.innerHTML = '';
      const links = profile.links || [];
      links.forEach((link, index) => {
        const item = document.createElement('div');
        item.className = 'dynamic-item';
        item.innerHTML = `
          <div class="item-header">
            <span>${renderIconHTML(link.icon)} ${escapeHtml(link.title || 'Link #' + (index + 1))}</span>
            <div class="item-actions">
              <button type="button" class="btn btn-sm btn-outline" data-action="move-link-up" data-index="${index}" ${index === 0 ? 'disabled' : ''}><i class="fa-solid fa-arrow-up"></i></button>
              <button type="button" class="btn btn-sm btn-outline" data-action="move-link-down" data-index="${index}" ${index === links.length - 1 ? 'disabled' : ''}><i class="fa-solid fa-arrow-down"></i></button>
              <button type="button" class="btn btn-sm btn-danger" data-action="remove-link" data-index="${index}"><i class="fa-solid fa-trash"></i></button>
            </div>
          </div>
          <div class="item-fields">
            <div class="form-group"><label>Title</label><input type="text" data-link="${index}" data-field="title" value="${escapeHtml(link.title || '')}" placeholder="My Website"></div>
            <div class="form-group"><label>Icon</label><input type="text" data-link="${index}" data-field="icon" value="${escapeHtml(link.icon || '')}" placeholder="fa-solid fa-globe"></div>
            <div class="form-group full-width"><label>URL</label><input type="text" data-link="${index}" data-field="url" value="${escapeHtml(link.url || '')}" placeholder="https://..."></div>
            <div class="form-group">
              <label>Color (optional)</label>
              <div class="color-input-wrapper">
                <input type="color" data-link="${index}" data-field="colorPicker" value="${escapeHtml(link.color || '#ffffff')}">
                <input type="text" data-link="${index}" data-field="color" value="${escapeHtml(link.color || '')}" placeholder="#ffffff">
              </div>
            </div>
          </div>`;
        linksList.appendChild(item);
      });
    }
    renderLinks();

    addLinkBtn.addEventListener('click', () => {
      if (!profile.links) profile.links = [];
      profile.links.push({ title: '', url: '', icon: 'fa-solid fa-link', color: '' });
      renderLinks();
    });

    linksList.addEventListener('click', (e: MouseEvent) => {
      const btn = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-action]');
      if (!btn || !profile.links) return;
      const action = btn.dataset.action;
      const idx = parseInt(btn.dataset.index || '0', 10);
      if (action === 'remove-link') profile.links.splice(idx, 1);
      else if (action === 'move-link-up' && idx > 0) [profile.links[idx], profile.links[idx - 1]] = [profile.links[idx - 1], profile.links[idx]];
      else if (action === 'move-link-down' && idx < profile.links.length - 1) [profile.links[idx], profile.links[idx + 1]] = [profile.links[idx + 1], profile.links[idx]];
      renderLinks();
    });

    linksList.addEventListener('input', (e: Event) => {
      const el = e.target as HTMLInputElement;
      const idx = parseInt(el.dataset.link || '-1', 10);
      const field = el.dataset.field as 'title' | 'icon' | 'url' | 'color' | 'colorPicker' | undefined;
      if (idx < 0 || !field || !profile.links?.[idx]) return;
      if (field === 'colorPicker') {
        profile.links[idx].color = el.value;
        const textInp = linksList.querySelector<HTMLInputElement>(`[data-link="${idx}"][data-field="color"]`);
        if (textInp) textInp.value = el.value;
      } else {
        profile.links[idx][field] = el.value;
        if (field === 'title' || field === 'icon') {
          const header = el.closest('.dynamic-item')?.querySelector('.item-header span');
          if (header) {
            header.innerHTML = `${renderIconHTML(profile.links[idx].icon)} ${escapeHtml(profile.links[idx].title || 'Link #' + (idx + 1))}`;
          }
        }
      }
    });
  }

  function initPlaylist(): void {
    const playlistList = document.getElementById('playlistList');
    const addSongBtn = document.getElementById('addSongBtn');
    if (!playlistList || !addSongBtn) return;

    if (profile.music && profile.music.src && !profile.music.playlist) {
      profile.music.playlist = [{
        title: profile.music.title || '',
        artist: profile.music.artist || '',
        src: profile.music.src || '',
        avatar: '',
        lyrics: profile.music.lyrics || ''
      }];
    }

    function renderPlaylist(): void {
      if (!playlistList) return;
      playlistList.innerHTML = '';
      const playlist: SongItem[] = profile.music?.playlist || [];
      playlist.forEach((song, index) => {
        const item = document.createElement('div');
        item.className = 'dynamic-item';
        item.innerHTML = `
          <div class="item-header">
            <span><i class="fa-solid fa-music"></i> ${escapeHtml(song.title || 'Song #' + (index + 1))}</span>
            <div class="item-actions">
              <button type="button" class="btn btn-sm btn-outline" data-action="move-song-up" data-index="${index}" ${index === 0 ? 'disabled' : ''}><i class="fa-solid fa-arrow-up"></i></button>
              <button type="button" class="btn btn-sm btn-outline" data-action="move-song-down" data-index="${index}" ${index === playlist.length - 1 ? 'disabled' : ''}><i class="fa-solid fa-arrow-down"></i></button>
              <button type="button" class="btn btn-sm btn-danger" data-action="remove-song" data-index="${index}"><i class="fa-solid fa-trash"></i></button>
            </div>
          </div>
          <div class="item-fields">
            <div class="form-group"><label>Title</label><input type="text" data-song="${index}" data-field="title" value="${escapeHtml(song.title || '')}" placeholder="Song Title"></div>
            <div class="form-group"><label>Artist</label><input type="text" data-song="${index}" data-field="artist" value="${escapeHtml(song.artist || '')}" placeholder="Artist Name"></div>
            <div class="form-group full-width">
              <label>Audio File or YouTube URL</label>
              <div class="upload-controls">
                <input type="file" id="songAudioFile_${index}" data-song="${index}" data-type="audio" accept="audio/*" hidden>
                <div class="btn-row">
                  <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('songAudioFile_${index}').click()"><i class="fa-solid fa-upload"></i> Upload Audio</button>
                  <button type="button" class="btn btn-outline btn-sm" data-action="yt-fetch-song" data-index="${index}"><i class="fa-brands fa-youtube"></i> YT Download + Auto Meta</button>
                </div>
                <div class="input-group"><input type="text" data-song="${index}" data-field="src" value="${escapeHtml(song.src || '')}" placeholder="Audio URL or YouTube Link"></div>
              </div>
            </div>
            <div class="form-group full-width">
              <label>Cover Image</label>
              <div class="upload-controls">
                <input type="file" id="songAvatarFile_${index}" data-song="${index}" data-type="image" accept="image/*" hidden>
                <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('songAvatarFile_${index}').click()"><i class="fa-solid fa-upload"></i> Upload Cover</button>
                <div class="input-group"><input type="text" data-song="${index}" data-field="avatar" value="${escapeHtml(song.avatar || '')}" placeholder="Cover Image URL"></div>
              </div>
            </div>
            <div class="form-group">
              <label>Lyrics Offset (sec)</label>
              <input type="number" step="0.1" data-song="${index}" data-field="lyricsOffset" value="${song.lyricsOffset ?? 0}" placeholder="0">
            </div>
            <div class="form-group full-width">
              <label>Synced Lyrics (LRC format, optional)</label>
              <textarea rows="2" data-song="${index}" data-field="lyrics" placeholder="[00:12.50] Lyric line...">${escapeHtml(song.lyrics || '')}</textarea>
            </div>
          </div>`;
        playlistList.appendChild(item);
      });
    }
    renderPlaylist();
    refreshPlaylistUI = renderPlaylist;

    addSongBtn.addEventListener('click', () => {
      if (!profile.music) profile.music = {};
      if (!profile.music.playlist) profile.music.playlist = [];
      profile.music.playlist.push({ title: '', artist: '', src: '', avatar: '', lyrics: '' });
      renderPlaylist();
    });

    playlistList.addEventListener('click', async (e: MouseEvent) => {
      const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[data-action]');
      if (!btn || !profile.music?.playlist) return;
      const action = btn.dataset.action;
      const idx = parseInt(btn.dataset.index || '0', 10);
      const pl = profile.music.playlist;
      if (action === 'yt-fetch-song') {
        const song = pl[idx];
        if (!song || !song.src || !/youtu\.?be/i.test(song.src)) {
          return showToast('Paste a valid YouTube URL in the Audio field first', 'error');
        }
        const origHtml = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Downloading...';
        try {
          const data = await apiCall<{ src: string; title?: string; artist?: string; avatar?: string }>('/api/youtube/download-audio', 'POST', { url: song.src });
          song.src = data.src;
          song.title = data.title || song.title;
          song.artist = data.artist || song.artist;
          if (data.avatar) song.avatar = data.avatar;
          renderPlaylist();
          showToast(`Downloaded: ${song.title} — ${song.artist}`, 'success');
        } catch (err) {
          showToast((err as Error).message, 'error');
          btn.disabled = false;
          btn.innerHTML = origHtml;
        }
        return;
      }
      if (action === 'remove-song') pl.splice(idx, 1);
      else if (action === 'move-song-up' && idx > 0) [pl[idx], pl[idx - 1]] = [pl[idx - 1], pl[idx]];
      else if (action === 'move-song-down' && idx < pl.length - 1) [pl[idx], pl[idx + 1]] = [pl[idx + 1], pl[idx]];
      renderPlaylist();
    });

    playlistList.addEventListener('input', (e: Event) => {
      const el = e.target as HTMLInputElement | HTMLTextAreaElement;
      const idx = parseInt(el.dataset.song || '-1', 10);
      const field = el.dataset.field as 'title' | 'artist' | 'src' | 'avatar' | 'lyrics' | 'lyricsOffset' | undefined;
      if (idx < 0 || !field || !profile.music?.playlist?.[idx]) return;
      if (field === 'lyricsOffset') {
        profile.music.playlist[idx].lyricsOffset = parseFloat(el.value) || 0;
      } else {
        profile.music.playlist[idx][field] = el.value;
      }
      if (field === 'title') {
        const header = el.closest('.dynamic-item')?.querySelector('.item-header span');
        if (header) {
          header.innerHTML = `<i class="fa-solid fa-music"></i> ${escapeHtml(profile.music.playlist[idx].title || 'Song #' + (idx + 1))}`;
        }
      }
    });

    playlistList.addEventListener('change', async (e: Event) => {
      const el = e.target as HTMLInputElement;
      if (el.type !== 'file' || !el.files?.length) return;
      const idx = parseInt(el.dataset.song || '-1', 10);
      const file = el.files[0];
      el.value = '';
      if (idx < 0 || !profile.music?.playlist?.[idx]) return;
      if (el.dataset.type === 'image') {
        openCropperModal(file, {
          title: 'Crop Track Cover',
          aspectRatio: 1,
          circleMode: false,
          outputWidth: 500,
          outputHeight: 500,
          onUploaded: (data) => {
            if (!profile.music?.playlist?.[idx]) return;
            profile.music.playlist[idx].avatar = data.path;
            const textInp = playlistList.querySelector<HTMLInputElement>(`[data-song="${idx}"][data-field="avatar"]`);
            if (textInp) textInp.value = data.path;
            showToast('Cover cropped & uploaded!', 'success');
          }
        });
        return;
      }
      try {
        const data = await uploadFile(file);
        profile.music.playlist[idx].src = data.path;
        const textInp = playlistList.querySelector<HTMLInputElement>(`[data-song="${idx}"][data-field="src"]`);
        if (textInp) textInp.value = data.path;
        showToast('Audio uploaded!', 'success');
      } catch (err) {
        showToast((err as Error).message, 'error');
      }
    });
  }

  function initYoutubeDownloaders(): void {
    const bgBtn = document.getElementById('ytBgDownloadBtn') as HTMLButtonElement | null;
    const bgUrl = document.getElementById('ytBgUrl') as HTMLInputElement | null;
    const bgMode = document.getElementById('ytBgMode') as HTMLSelectElement | null;
    const bgSrc = document.getElementById('bgSrc') as HTMLInputElement | null;
    const bgType = document.getElementById('bgType') as HTMLSelectElement | null;

    if (bgBtn && bgUrl) {
      bgBtn.addEventListener('click', async () => {
        const url = bgUrl.value.trim();
        if (!url) return showToast('Enter a YouTube URL', 'error');
        const orig = bgBtn.innerHTML;
        bgBtn.disabled = true;
        bgBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Downloading...';
        try {
          const data = await apiCall<{ src: string; type: string; title: string }>('/api/youtube/download-background', 'POST', {
            url,
            mode: bgMode ? bgMode.value : 'video'
          });
          if (bgSrc) bgSrc.value = data.src;
          if (bgType) bgType.value = data.type;
          if (data.type === 'video') await captureVideoPoster(data.src);
          bgUrl.value = '';
          showToast(`Background ready: ${data.title}`, 'success');
        } catch (err) {
          showToast((err as Error).message, 'error');
        } finally {
          bgBtn.disabled = false;
          bgBtn.innerHTML = orig;
        }
      });
    }

    const audioBtn = document.getElementById('ytAudioDownloadBtn') as HTMLButtonElement | null;
    const audioUrl = document.getElementById('ytAudioUrl') as HTMLInputElement | null;
    if (audioBtn && audioUrl) {
      audioBtn.addEventListener('click', async () => {
        const url = audioUrl.value.trim();
        if (!url) return showToast('Enter a YouTube URL', 'error');
        const orig = audioBtn.innerHTML;
        audioBtn.disabled = true;
        audioBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Downloading...';
        try {
          const data = await apiCall<{ src: string; title?: string; artist?: string; avatar?: string }>('/api/youtube/download-audio', 'POST', { url });
          if (!profile.music) profile.music = {};
          if (!profile.music.playlist) profile.music.playlist = [];
          profile.music.playlist.push({
            title: data.title || 'Untitled Track',
            artist: data.artist || 'Unknown Artist',
            src: data.src,
            avatar: data.avatar || '',
            lyrics: ''
          });
          refreshPlaylistUI?.();
          audioUrl.value = '';
          showToast(`Added: ${data.title} — ${data.artist}`, 'success');
        } catch (err) {
          showToast((err as Error).message, 'error');
        } finally {
          audioBtn.disabled = false;
          audioBtn.innerHTML = orig;
        }
      });
    }
  }

  function initSliders(): void {
    const bindSlider = (id: string, labelId: string, suffix: string) => {
      const s = document.getElementById(id) as HTMLInputElement | null;
      const l = document.getElementById(labelId);
      if (s && l) s.addEventListener('input', () => { l.textContent = s.value + suffix; });
    };
    bindSlider('themeBorderRadius', 'radiusValue', 'px');
    bindSlider('bgBlur', 'blurValue', 'px');
    bindSlider('adminMusicVolume', 'musicVolumeValue', '%');

    const ov = document.getElementById('bgOverlayOpacity') as HTMLInputElement | null;
    const ovL = document.getElementById('overlayValue');
    if (ov && ovL) ov.addEventListener('input', () => { ovL.textContent = parseFloat(ov.value).toFixed(2); });

    const syncColor = (cId: string, tId: string) => {
      const c = document.getElementById(cId) as HTMLInputElement | null;
      const t = document.getElementById(tId) as HTMLInputElement | null;
      if (!c || !t) return;
      c.addEventListener('input', () => { t.value = c.value; });
      t.addEventListener('input', () => { if (/^#[0-9a-fA-F]{6}$/.test(t.value)) c.value = t.value; });
    };
    syncColor('themePrimary', 'themePrimaryText');
    syncColor('themeSecondary', 'themeSecondaryText');
    syncColor('themeAccent', 'themeAccentText');
    syncColor('seoEmbedColor', 'seoEmbedColorText');
  }

  function initSeoPreview(): void {
    const titleInp = document.getElementById('seoTitle') as HTMLInputElement | null;
    const descInp = document.getElementById('seoDescription') as HTMLTextAreaElement | null;
    const colorPicker = document.getElementById('seoEmbedColor') as HTMLInputElement | null;
    const colorText = document.getElementById('seoEmbedColorText') as HTMLInputElement | null;
    const bgFile = document.getElementById('seoOgBgFile') as HTMLInputElement | null;
    const bgUrl = document.getElementById('seoOgBackground') as HTMLInputElement | null;
    const refreshBtn = document.getElementById('refreshOgPreviewBtn');
    const previewCard = document.getElementById('discordEmbedPreviewCard');
    const previewTitle = document.getElementById('discordEmbedPreviewTitle');
    const previewDesc = document.getElementById('discordEmbedPreviewDesc');
    const previewImg = document.getElementById('ogImagePreview') as HTMLImageElement | null;

    const updateTextPreview = () => {
      if (previewTitle) previewTitle.textContent = (titleInp?.value || getVal('profileName') || 'Profile').trim();
      if (previewDesc) previewDesc.textContent = (descInp?.value || getVal('profileBio') || '').trim();
      if (previewCard) {
        const c = (colorText?.value || colorPicker?.value || '#1e1f22').trim();
        if (/^#[0-9a-fA-F]{3,8}$/.test(c)) previewCard.style.borderLeftColor = c;
      }
    };

    [titleInp, descInp, colorPicker, colorText].forEach((el) => {
      el?.addEventListener('input', updateTextPreview);
    });

    bgFile?.addEventListener('change', () => {
      const file = bgFile.files?.[0];
      if (!file) return;
      bgFile.value = '';
      openCropperModal(file, {
        title: 'Crop Embed Background (1200x630)',
        aspectRatio: 1200 / 630,
        circleMode: false,
        outputWidth: 1200,
        outputHeight: 630,
        onUploaded: (data) => {
          if (bgUrl) bgUrl.value = data.path;
          showToast('Embed background cropped & uploaded! Save to apply.', 'success');
        }
      });
    });

    if (refreshBtn && previewImg) {
      refreshBtn.addEventListener('click', () => {
        previewImg.src = `/og-image.png?refresh=1&t=${Date.now()}`;
        showToast('Refreshing OG embed banner...', 'info');
      });
    }
  }

  function parseCsvList(val: string): string[] {
    return val
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function initSave(): void {
    const saveBtn = document.getElementById('saveBtn') as HTMLButtonElement | null;
    if (!saveBtn) return;

    saveBtn.addEventListener('click', async () => {
      saveBtn.disabled = true;
      saveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';
      try {
        const particlesOn = getChecked('effectParticles');
        const gradientOn = getChecked('effectGradient');
        const layoutVal = getVal('themeLayout') === 'classic' ? 'classic' : 'nguyen';

        const data: ProfileData = {
          name: getVal('profileName'),
          username: getVal('profileUsername'),
          bio: getVal('profileBio'),
          quote: getVal('profileQuote'),
          avatar: getVal('avatarUrl'),
          avatarDecor: getVal('avatarDecor'),
          welcomeScreen: {
            enabled: getChecked('welcomeEnabled'),
            title: getVal('welcomeTitle'),
            subtitle: getVal('welcomeSubtitle')
          },
          textEffects: {
            nameEffect: getVal('nameEffect'),
            nameFont: getVal('nameFont'),
            bioEffect: getVal('bioEffect'),
            titleEffect: getVal('titleEffect')
          },
          background: {
            type: getVal('bgType'),
            src: getVal('bgSrc'),
            overlay: getChecked('bgOverlay'),
            overlayOpacity: parseFloat(getVal('bgOverlayOpacity') || '0.6'),
            blur: parseInt(getVal('bgBlur') || '0', 10),
            particles: particlesOn,
            animatedGradient: gradientOn
          },
          music: {
            enabled: getChecked('musicEnabled'),
            autoplay: getChecked('musicAutoplay'),
            playlist: profile.music?.playlist || [],
            volume: parseInt(getVal('adminMusicVolume') || '20', 10)
          },
          theme: {
            layout: layoutVal,
            primaryColor: getVal('themePrimaryText') || getVal('themePrimary'),
            secondaryColor: getVal('themeSecondaryText') || getVal('themeSecondary'),
            accentColor: getVal('themeAccentText') || getVal('themeAccent'),
            fontFamily: getVal('themeFont'),
            borderRadius: parseInt(getVal('themeBorderRadius') || '16', 10)
          },
          nguyen: {
            city: getVal('nguyenCity').trim(),
            tagline: getVal('nguyenTagline'),
            githubUsername: getVal('nguyenGithubUsername'),
            skills: {
              frontend: parseCsvList(getVal('nguyenSkillsFrontend')),
              backend: parseCsvList(getVal('nguyenSkillsBackend')),
              tools: parseCsvList(getVal('nguyenSkillsTools'))
            },
            couple: {
              enabled: getChecked('nguyenCoupleEnabled'),
              since: getVal('nguyenCoupleSince') || '2026-01-01',
              leftName: getVal('profileName') || 'Nguyên',
              leftHandle: getVal('profileUsername') || '@elaina_2026',
              leftAvatar: getVal('avatarUrl'),
              rightName: getVal('nguyenCoupleRightName'),
              rightHandle: getVal('nguyenCoupleRightHandle'),
              rightAvatar: getVal('nguyenCoupleRightAvatar'),
              quote: getVal('nguyenCoupleQuote')
            }
          },
          socials: profile.socials || [],
          links: profile.links || [],
          effects: {
            particles: particlesOn,
            animatedGradient: gradientOn,
            glowEffect: getChecked('effectGlow')
          },
          seo: {
            title: getVal('seoTitle'),
            description: getVal('seoDescription'),
            keywords: getVal('seoKeywords'),
            siteUrl: getVal('seoSiteUrl'),
            ogName: getVal('seoOgName'),
            embedColor: getVal('seoEmbedColorText') || getVal('seoEmbedColor'),
            ogBackground: getVal('seoOgBackground')
          },
          discord: {
            enabled: getChecked('discordEnabled'),
            syncAvatar: getChecked('discordSyncAvatar'),
            replaceHeader: getChecked('discordReplaceHeader'),
            showActivity: getChecked('discordShowActivity'),
            userId: getVal('discordUserId'),
            fakeActivity: {
              enabled: getChecked('fakeActivityEnabled'),
              name: getVal('fakeActivityName'),
              applicationId: getVal('fakeActivityAppId'),
              details: getVal('fakeActivityDetails'),
              state: getVal('fakeActivityState'),
              largeImage: getVal('fakeActivityLargeImg'),
              largeText: getVal('fakeActivityLargeText'),
              smallImage: getVal('fakeActivitySmallImg'),
              smallText: getVal('fakeActivitySmallText')
            }
          }
        };

        const result = await apiCall<{ profile?: ProfileData }>('/api/profile', 'POST', data);
        profile = result.profile || data;
        if (data.background?.type === 'video' && data.background?.src && !data.seo?.ogBackground) {
          await captureVideoPoster(data.background.src);
        }
        const ogImg = document.getElementById('ogImagePreview') as HTMLImageElement | null;
        if (ogImg) ogImg.src = `/og-image.png?refresh=1&t=${Date.now()}`;
        showToast('Profile saved!', 'success');
      } catch (err) {
        showToast((err as Error).message || 'Failed to save', 'error');
      } finally {
        saveBtn.disabled = false;
        saveBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Changes';
      }
    });
  }

  function getVal(id: string): string {
    const el = document.getElementById(id) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null;
    return el ? el.value : '';
  }
  function setVal(id: string, v: string): void {
    const el = document.getElementById(id) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null;
    if (el) el.value = v;
  }
  function getChecked(id: string): boolean {
    const el = document.getElementById(id) as HTMLInputElement | null;
    return el ? el.checked : false;
  }
  function setChecked(id: string, v: boolean): void {
    const el = document.getElementById(id) as HTMLInputElement | null;
    if (el) el.checked = Boolean(v);
  }
  function setText(id: string, v: string | number): void {
    const el = document.getElementById(id);
    if (el) el.textContent = String(v);
  }

  document.addEventListener('DOMContentLoaded', () => {
    initLogin();
    if (isLoggedIn) {
      initNavigation();
      initTrafficTab();
      initSecurityTab();
      initSystemTab();
      initFileUploads();
      initSocials();
      initLinks();
      initPlaylist();
      initYoutubeDownloaders();
      initSliders();
      initSeoPreview();
      initSave();
    }
  });
})();
