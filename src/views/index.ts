import type { ProfileData, SongItem } from '../types/profile.js';
import { esc, renderIcon } from './html.js';

export interface IndexViewProps {
  profile: ProfileData;
  serverUptime: number;
  totalViews: number;
  siteOrigin: string;
  ogVersion: string;
}

const CIRCUMFLEX_BASES: Record<string, { base: string; upper: boolean }> = {
  'ê': { base: 'e', upper: false },
  'Ê': { base: 'E', upper: true },
  'â': { base: 'a', upper: false },
  'Â': { base: 'A', upper: true },
  'ô': { base: 'o', upper: false },
  'Ô': { base: 'O', upper: true }
};

function renderOrbitronToonHtml(raw: string): string {
  let inner = '';
  for (const ch of String(raw || '')) {
    const mapped = CIRCUMFLEX_BASES[ch];
    if (mapped) {
      const capCls = mapped.upper ? ' ndn-acc-cap' : '';
      inner += `<span class="ndn-acc${capCls}">${mapped.base}<svg class="ndn-hat" viewBox="0 0 14 8" aria-hidden="true"><path d="M2 6.5 L7 1.8 L12 6.5"/></svg></span>`;
    } else {
      inner += esc(ch);
    }
  }
  return `<span class="ndn-stroke" aria-hidden="true">${inner}</span><span class="ndn-fill">${inner}</span>`;
}

function renderSkillIcon(skill: string): string {
  const s = String(skill || '').toLowerCase();
  if (s.includes('typescript') || s === 'ts') {
    return `<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M3 3h18v18H3V3zm10.7 13.7v1.8c.5.3 1.2.4 2 .4 1.6 0 2.7-.8 2.7-2.2 0-1.1-.6-1.7-2-2.2l-.7-.3c-.7-.3-1-.5-1-.9 0-.4.4-.7 1-.7.6 0 1.2.2 1.7.5l.6-1.5c-.6-.4-1.4-.6-2.3-.6-1.6 0-2.7.9-2.7 2.2 0 1.1.7 1.7 2 2.2l.7.3c.7.3 1 .5 1 1 0 .5-.4.8-1.1.8-.8 0-1.5-.3-2.1-.8zm-2.3-4.6h2.1v-1.6H7.2v1.6h2.1v6.6h1.9v-6.6z"/></svg>`;
  }
  if (s.includes('tailwind')) {
    return `<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M12 6c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35C13.4 10.84 14.54 12 17 12c2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.31-.74-1.91-1.35C15.6 7.16 14.46 6 12 6zM7 12c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35C8.4 16.84 9.54 18 12 18c2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.31-.74-1.91-1.35C10.6 13.16 9.46 12 7 12z"/></svg>`;
  }
  if (s.includes('express')) {
    return `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15c0-3.3 2.2-6 5-6s4.8 2.4 4.8 5.4H4.2"/><path d="M4 15c0 2.4 2.1 4.2 5 4.2 1.8 0 3.3-.6 4.2-1.6"/><path d="m14.5 9.5 5.5 9M20 9.5l-5.5 9"/></svg>`;
  }
  if (s.includes('sqlite')) {
    return `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="5.5" rx="7" ry="2.8"/><path d="M5 5.5v13c0 1.55 3.13 2.8 7 2.8s7-1.25 7-2.8v-13"/><path d="M5 12c0 1.55 3.13 2.8 7 2.8s7-1.25 7-2.8"/></svg>`;
  }
  if (s.includes('vs code') || s.includes('vscode')) {
    return `<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M17.5 2.5 9.8 9.6 5.2 6.1 3.5 7v10l1.7.9 4.6-3.5 7.7 7.1 3-1.4V3.9l-3-1.4zm0 4.3v10.4L12 12l5.5-5.2z"/></svg>`;
  }
  if (s.includes('minecraft') || s.includes('roblox')) {
    return `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5 20 7v10l-8 4.5L4 17V7l8-4.5z"/><path d="M12 21.5V12M20 7l-8 5-8-5"/></svg>`;
  }
  if (s.includes('honor') || s.includes('game')) {
    return `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="7" width="19" height="10" rx="5"/><path d="M7.5 10.5v3M6 12h3M16.5 11h.01M18.2 12.8h.01"/></svg>`;
  }
  let cls = 'fa-solid fa-terminal';
  if (s.includes('react')) cls = 'fa-brands fa-react';
  else if (s === 'js' || s.includes('javascript')) cls = 'fa-brands fa-js';
  else if (s.includes('html') || s.includes('css')) cls = 'fa-brands fa-html5';
  else if (s.includes('node')) cls = 'fa-brands fa-node-js';
  else if (s.includes('python')) cls = 'fa-brands fa-python';
  else if (s.includes('rust')) cls = 'fa-brands fa-rust';
  else if (s.includes('go')) cls = 'fa-brands fa-golang';
  else if (s.includes('git')) cls = 'fa-brands fa-git-alt';
  else if (s.includes('docker')) cls = 'fa-brands fa-docker';
  else if (s.includes('linux')) cls = 'fa-brands fa-linux';
  else if (s.includes('postgres') || s.includes('sql') || s.includes('db')) cls = 'fa-solid fa-database';
  else if (s.includes('vite') || s.includes('next')) cls = 'fa-solid fa-bolt';
  else if (s.includes('code')) cls = 'fa-solid fa-code';
  return `<i class="${esc(cls)}" aria-hidden="true"></i>`;
}

export function renderIndexPage({
  profile,
  serverUptime,
  totalViews,
  siteOrigin,
  ogVersion
}: IndexViewProps): string {
  const cacheBust = Date.now();
  const ogTitle = profile.seo?.title || profile.name || 'Profile';
  const ogDesc = profile.seo?.description || profile.bio || '';
  const ogImgUrl = `${siteOrigin || ''}/og-image.png?v=${ogVersion || '1'}`;
  const initialLayout = profile.theme?.layout === 'classic' ? 'classic' : 'nguyen';
  const nguyenCfg = profile.nguyen || {};
  const nguyenCity = (nguyenCfg.city || '').trim();
  const nguyenSkills = nguyenCfg.skills || {};
  const frontendSkills =
    Array.isArray(nguyenSkills.frontend) && nguyenSkills.frontend.length
      ? nguyenSkills.frontend
      : ['TypeScript', 'Tailwind', 'HTML/CSS', 'React'];
  const backendSkills =
    Array.isArray(nguyenSkills.backend) && nguyenSkills.backend.length
      ? nguyenSkills.backend
      : ['Node.js', 'Express', 'SQLite', 'Python'];
  const toolsSkills =
    Array.isArray(nguyenSkills.tools) && nguyenSkills.tools.length
      ? nguyenSkills.tools
      : ['Minecraft', 'Honor of Kings', 'Git', 'VS Code'];

  const githubSocial = (profile.socials || []).find((s) => /github\.com/i.test(s.url || ''));
  let githubHandle = nguyenCfg.githubUsername || '';
  if (!githubHandle && githubSocial?.url) {
    const m = githubSocial.url.match(/github\.com\/([A-Za-z0-9-]+)/i);
    if (m) githubHandle = m[1];
  }
  const githubUrl = githubSocial?.url || (githubHandle ? `https://github.com/${githubHandle}` : '#');

  const isMusicEnabled = Boolean(profile.music?.enabled);
  const rawSiteHost = (profile.seo?.siteUrl || siteOrigin || 'elaina2026.io.vn').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  const welcomeDomain = (rawSiteHost || 'elaina2026.io.vn').toUpperCase();
  const welcomeName = (profile.name || 'Nguyên').trim();
  const welcomeSub = (
    profile.welcomeScreen?.title && profile.welcomeScreen.title !== 'Welcome'
      ? profile.welcomeScreen.title
      : isMusicEnabled
        ? 'INTERACTIVE PORTFOLIO · SOUND READY'
        : 'INTERACTIVE PORTFOLIO'
  ).trim();
  const welcomeCtaText = (
    profile.welcomeScreen?.subtitle && profile.welcomeScreen.subtitle !== 'click to enter'
      ? profile.welcomeScreen.subtitle
      : 'Click anywhere to enter'
  ).trim();
  let playlist: SongItem[] = Array.isArray(profile.music?.playlist) ? profile.music.playlist : [];
  if (playlist.length === 0 && profile.music?.src) {
    playlist = [
      {
        title: profile.music.title || '',
        artist: profile.music.artist || '',
        src: profile.music.src,
        avatar: ''
      }
    ];
  }

  let musicHtml = '';
  if (isMusicEnabled && playlist.length > 0) {
    const firstSong = playlist[0];
    const defaultVol = profile.music?.volume !== undefined ? profile.music.volume : 20;
    const defaultCoverSvg =
      'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><circle cx=%2250%22 cy=%2250%22 r=%2250%22 fill=%22%2318191e%22/><circle cx=%2250%22 cy=%2250%22 r=%2216%22 fill=%22%230b0c10%22/></svg>';
    const initialTitle = firstSong.title || 'Unknown Title';
    const initialArtist = firstSong.artist || '';
    const initialPillMeta = initialArtist ? `${initialTitle} — ${initialArtist}` : initialTitle;

    musicHtml = `
          <div class="di-wrapper" id="musicPlayer">
            <div class="di-shell" id="diShell" role="region" aria-label="Dynamic Island music player">
              <button type="button" class="di-pill" id="diPillBtn" aria-expanded="false" aria-controls="diExpanded">
                <img src="${esc(firstSong.avatar || defaultCoverSvg)}" class="di-mini-cover" id="diMiniCover" alt="Cover" onerror="this.src='${defaultCoverSvg}'">
                <span class="di-pill-text-wrap">
                  <span class="di-pill-text is-meta" id="diPillText">${esc(initialPillMeta)}</span>
                </span>
                <span class="di-eq" id="diMiniEq" aria-hidden="true"><i></i><i></i><i></i></span>
              </button>

              <div class="di-expanded" id="diExpanded" hidden>
                <div class="di-header">
                  <img src="${esc(firstSong.avatar || defaultCoverSvg)}" class="di-cover" id="musicAvatar" alt="Cover" onerror="this.src='${defaultCoverSvg}'">
                  <div class="di-meta">
                    <div class="di-title" id="musicTitleDisplay">${esc(initialTitle)}</div>
                    <div class="di-artist" id="musicArtistDisplay">${esc(initialArtist || 'Unknown Artist')}</div>
                  </div>
                  <div class="di-header-actions">
                    <button type="button" class="di-icon-btn" id="diLyricsToggle" aria-label="Toggle lyrics" aria-expanded="false" title="Lyrics" hidden>
                      <i class="fa-solid fa-music"></i>
                    </button>
                    <button type="button" class="di-icon-btn" id="diCollapseBtn" aria-label="Collapse music player" title="Collapse">
                      <i class="fa-solid fa-chevron-up"></i>
                    </button>
                  </div>
                </div>

                <div class="di-seek-row">
                  <span class="di-time" id="musicCurrentTime">0:00</span>
                  <div class="di-slider di-seek-slider" id="musicProgressBarWrapper" role="slider" tabindex="0" aria-label="Seek audio" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
                    <div class="di-slider-track">
                      <div class="di-slider-fill" id="musicProgressBar"></div>
                    </div>
                  </div>
                  <span class="di-time di-time-right" id="musicTotalTime">0:00</span>
                </div>

                <div class="di-controls-row">
                  <div class="di-volume-group">
                    <button type="button" class="di-icon-btn" id="diMuteBtn" aria-label="Mute" title="Mute / Unmute">
                      <i class="fa-solid fa-volume-high" id="diMuteIcon"></i>
                    </button>
                    <div class="di-slider di-volume-slider" id="musicVolumeWrapper" role="slider" tabindex="0" aria-label="Volume" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${esc(defaultVol)}">
                      <div class="di-slider-track">
                        <div class="di-slider-fill" id="musicVolumeFill" style="width: ${esc(defaultVol)}%"></div>
                      </div>
                    </div>
                  </div>

                  <div class="di-transport">
                    <button type="button" class="di-icon-btn" id="musicPrev" aria-label="Previous track" title="Previous">
                      <i class="fa-solid fa-backward-step"></i>
                    </button>
                    <button type="button" class="di-play-btn" id="musicToggle" aria-label="Play or pause track" title="Play / Pause">
                      <i class="fa-solid fa-play" id="musicIcon"></i>
                    </button>
                    <button type="button" class="di-icon-btn" id="musicNext" aria-label="Next track" title="Next">
                      <i class="fa-solid fa-forward-step"></i>
                    </button>
                  </div>

                  <span class="di-eq di-eq-expanded" id="diExpandedEq" aria-hidden="true"><i></i><i></i><i></i></span>
                </div>

                <div class="di-playlist" id="diPlaylist" role="list" aria-label="Playlist" ${playlist.length <= 1 ? 'hidden' : ''}></div>
                <div class="di-lyrics-collapse" id="diLyricsCollapse" hidden>
                  <div class="di-lyrics-inner">
                    <div class="di-lyrics-drawer" id="diLyricsDrawer"></div>
                  </div>
                </div>
              </div>
            </div>
            <audio id="audioPlayer" preload="auto" src="${esc(firstSong.src)}"></audio>
            <div id="youtubePlayer" style="display:none;position:absolute;width:0;height:0;pointer-events:none;opacity:0;"></div>
          </div>`;
  }

  let skillIdx = 0;
  const renderSkillPills = (skills: string[]) =>
    skills
      .map((sk) => {
        skillIdx += 1;
        return `
                            <span class="nguyen-skill-pill nguyen-reveal" style="transition-delay: ${140 + skillIdx * 18}ms;">
                              <span class="nguyen-skill-icon">${renderSkillIcon(sk)}</span>
                              <span>${esc(sk)}</span>
                            </span>`;
      })
      .join('');

  const skillGroups = [
    { label: 'Frontend', items: frontendSkills },
    { label: 'Backend & Data', items: backendSkills },
    { label: 'Games & Tools', items: toolsSkills }
  ].filter((g) => g.items.length > 0);
  const totalSkills = skillGroups.reduce((acc, g) => acc + g.items.length, 0);
  const skillGroupsHtml = skillGroups
    .map(
      (grp) => `
                        <div class="nguyen-skill-group">
                          <div class="nguyen-skill-group-head">
                            <span class="nguyen-skill-group-title">
                              <span class="nguyen-skill-group-dot" aria-hidden="true"></span>
                              ${esc(grp.label)}
                            </span>
                            <span class="nguyen-skill-group-count">${String(grp.items.length).padStart(2, '0')}</span>
                          </div>
                          <div class="flex flex-wrap gap-2">
                            ${renderSkillPills(grp.items)}
                          </div>
                        </div>`
    )
    .join('');

  const hasYoutubeTrack =
    (profile.music?.playlist || []).some((s) => s.src && /youtu\.be|youtube\.com/i.test(s.src)) ||
    Boolean(profile.music?.src && /youtu\.be|youtube\.com/i.test(profile.music.src));

  const backgroundContent =
    profile.background?.type === 'video' && profile.background?.src
      ? `<video class="bg-video" autoplay muted loop playsinline id="bgVideo"><source src="${esc(profile.background.src)}"></video>`
      : profile.background?.type === 'image' && profile.background?.src
        ? `<div class="bg-image" style="background-image: url('${esc(profile.background.src)}')"></div>`
        : '';

  return `<!DOCTYPE html>
<html lang="en" class="${(profile.theme?.layout || 'nguyen') === 'nguyen' ? 'layout-nguyen' : ''}">

<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>
    ${esc(profile.seo?.title || profile.name || 'Profile')}
  </title>
  <meta name="description" content="${esc(profile.seo?.description || profile.bio || '')}">
  <meta name="keywords" content="${esc(profile.seo?.keywords || '')}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${esc(siteOrigin || '')}/">
  <meta property="og:title" content="${esc(ogTitle)}">
  <meta property="og:description" content="${esc(ogDesc)}">
  <meta property="og:image" content="${esc(ogImgUrl)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:type" content="image/png">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(ogTitle)}">
  <meta name="twitter:description" content="${esc(ogDesc)}">
  <meta name="twitter:image" content="${esc(ogImgUrl)}">
  <meta name="theme-color" content="${esc(profile.seo?.embedColor || profile.theme?.primaryColor || '#050608')}">

  <link rel="stylesheet" href="/fonts/google-fonts.css">
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@700&family=IBM+Plex+Mono:wght@400;500&family=Kalam:wght@700&family=Lora:ital,wght@0,500;1,400&family=Orbitron:wght@800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap">
  <link rel="stylesheet" href="/fonts/fontawesome.css">
  <link rel="icon" href="${esc(profile.avatar || '/favicon.ico')}">
  <link rel="stylesheet" href="/css/style.css?v=${cacheBust}">
  <link rel="stylesheet" href="/css/tailwind.css?v=${cacheBust}">

  <style>
    :root {
      --primary: ${esc(profile.theme?.primaryColor || '#a855f7')};
      --secondary: ${esc(profile.theme?.secondaryColor || '#6366f1')};
      --accent: ${esc(profile.theme?.accentColor || '#ec4899')};
      --font-family: '${esc(profile.theme?.fontFamily || 'Inter')}', sans-serif;
      --border-radius: ${esc(profile.theme?.borderRadius || 16)}px;
      --bg-overlay-opacity: ${esc(profile.background?.overlayOpacity || 0.6)};
      --bg-blur: ${esc(profile.background?.blur || 0)}px;
      --name-font: '${esc(profile.textEffects?.nameFont || profile.theme?.fontFamily || 'Inter')}', sans-serif;
    }
  </style>
  <script>
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    if (!window.matchMedia || !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.documentElement.classList.add('swarm-boot-white');
      setTimeout(function () {
        document.documentElement.classList.remove('swarm-boot-white');
      }, 2500);
    }
  </script>
</head>

<body class="${profile.welcomeScreen?.enabled !== false ? 'awaiting-enter' : 'profile-entered'}" data-layout="${initialLayout}">

  ${
    profile.welcomeScreen?.enabled !== false
      ? `
  <div class="nguyen-gate" id="welcomeOverlay" role="button" tabindex="0" aria-label="Enter profile">
    <canvas id="welcomeAsciiCanvas" class="nguyen-gate-canvas" aria-hidden="true"></canvas>
    <div class="wg-atmo" aria-hidden="true"></div>
    <div class="wg-frame" id="welcomeFrame" aria-hidden="true">
      <span class="wg-corner tl"></span>
      <span class="wg-corner tr"></span>
      <span class="wg-corner bl"></span>
      <span class="wg-corner br"></span>
    </div>
    <div class="wg-top" id="welcomeTopPill">
      <span class="wg-dot" aria-hidden="true"></span>
      <span class="wg-domain">${esc(welcomeDomain)}</span>
      <span class="wg-sep" aria-hidden="true"></span>
      <span class="wg-tag">GATE // 01</span>
    </div>
    <div class="wg-bottom" id="welcomeBottom">
      <div class="wg-brand" id="welcomeBrand">
        <div class="wg-eyebrow">${esc(welcomeSub)}</div>
        <div class="wg-wordmark">${esc(welcomeName)}</div>
        <div class="wg-divider" aria-hidden="true"><span></span></div>
      </div>
      <div class="wg-cta" id="welcomeEnterCue" data-default-label="${esc(welcomeCtaText)}">
        <span class="wg-cta-sheen" aria-hidden="true"></span>
        <span class="wg-cta-icon" aria-hidden="true"><i class="fa-solid ${isMusicEnabled ? 'fa-volume-high' : 'fa-arrow-right'}"></i></span>
        <span class="wg-cta-text" id="welcomeEnterLabel">${esc(welcomeCtaText)}</span>
        <kbd class="wg-cta-kbd" aria-hidden="true">ENTER</kbd>
      </div>
    </div>
  </div>`
      : ''
  }

      <div class="background-container" id="bgContainer">
        ${backgroundContent}
        ${profile.background?.animatedGradient || profile.background?.type === 'gradient' ? '<div class="bg-animated-gradient" id="animatedGradient"></div>' : ''}
        ${profile.background?.overlay ? '<div class="bg-overlay"></div>' : ''}
        ${profile.background?.blur ? '<div class="bg-blur"></div>' : ''}
      </div>

      ${profile.effects?.particles || profile.background?.particles ? '<canvas id="particleCanvas" class="particle-canvas"></canvas>' : ''}

          <div class="site-utility-bar" aria-label="Profile utilities">
            <div class="utility-pill" title="Current date and time">
              <i class="fa-regular fa-clock"></i>
              <span id="liveDateTime">--/--/---- · --:--</span>
            </div>
            <div class="utility-pill" title="Total profile views">
              <i class="fa-regular fa-eye"></i>
              <span id="siteViewCount">${esc(totalViews ?? 0)}</span>
            </div>
            <button type="button" class="utility-btn" id="replayAiBuildBtn" title="Phát lại hiệu ứng AI tạo website" aria-label="Replay AI build effect">
              <i class="fa-solid fa-wand-magic-sparkles"></i>
            </button>
            <button type="button" class="utility-btn" id="copyProfileUrlBtn" title="Copy profile link" aria-label="Copy profile link">
              <i class="fa-solid fa-link"></i>
            </button>
          </div>
          <div id="siteToast" class="site-toast" role="status" aria-live="polite"></div>

          ${musicHtml}

          <!-- CLASSIC OBSIDIAN LAYOUT -->
          <main class="profile-container ${profile.discord?.enabled && profile.discord?.userId && profile.discord?.replaceHeader !== false ? 'discord-as-header' : ''}" id="profileContainer">

                <div class="profile-card glass-card">

                  ${
                    profile.discord?.enabled && profile.discord?.userId
                      ? `
                    <div class="discord-status-card glass-card ${profile.discord?.replaceHeader !== false ? 'discord-as-header' : ''}" id="discordStatusCard" data-userid="${esc(profile.discord.userId)}" data-syncavatar="${profile.discord.syncAvatar ? 'true' : 'false'}" data-showactivity="${profile.discord?.showActivity !== false ? 'true' : 'false'}" style="display: none;">
                      
                      <div class="discord-card-banner" id="discordCardBanner" style="display: none;">
                        <img src="" alt="Discord Banner" class="discord-card-banner-img" id="discordCardBannerImg">
                      </div>

                      <div class="discord-basic-info">
                        <div class="discord-avatar-wrapper">
                          <img src="" alt="Discord Avatar" class="discord-avatar" id="discordAvatar">
                          <img src="" alt="Avatar Frame" class="discord-avatar-frame" id="discordAvatarFrame" style="display: none;">
                          <div class="discord-status-indicator" id="discordStatusIndicator"></div>
                          <div class="discord-thought-bubble" id="discordThoughtBubble" style="display: none;"></div>
                        </div>
                        <div class="discord-info">
                          <div class="discord-name-row">
                            <div class="discord-name" id="discordName">Loading...</div>
                            <span class="discord-guild-tag" id="discordGuildTag" style="display: none;"></span>
                          </div>
                          <div class="discord-badges" id="discordBadges"></div>
                          <div class="discord-bio" id="discordBio">Fetching status...</div>
                        </div>
                      </div>
                      
                      ${
                        profile.bio && profile.discord?.replaceHeader !== false
                          ? `
                      <div class="discord-about-me">
                        <div class="discord-about-me-title">ABOUT ME</div>
                        <div class="discord-about-me-content">${esc(profile.bio)}</div>
                      </div>`
                          : ''
                      }
                      
                      <div class="discord-activity-section" id="discordActivitySection" style="display: none;">
                        <div class="discord-activity-header" id="discordActivityHeader">
                          <div class="discord-activity-header-left">
                            <span id="discordActivityHeaderText">ACTIVITY</span>
                            <span class="discord-activity-platform-tag" id="discordActivityPlatformTag" style="display: none;">
                              <i class="fa-brands fa-meta" id="discordActivityPlatformIcon"></i>
                            </span>
                          </div>
                          <div class="discord-activity-header-right">
                            <i class="fa-solid fa-ellipsis"></i>
                          </div>
                        </div>
                        <div class="discord-activity-card">
                          <div class="discord-activity-assets">
                            <img src="" class="discord-activity-large-image" id="discordActivityLargeImg" alt="Activity Image">
                            <img src="" class="discord-activity-small-image" id="discordActivitySmallImg" alt="Activity Small Image" style="display: none;">
                          </div>
                          <div class="discord-activity-details-container">
                            <div class="discord-activity-name" id="discordActivityName"></div>
                            <div class="discord-activity-state" id="discordActivityDetails"></div>
                            <div class="discord-activity-state" id="discordActivityState"></div>
                            <div class="discord-activity-extra" id="discordActivityExtra" style="display: none;"></div>

                            <div class="discord-activity-time" id="discordActivityTime" style="display: none;">
                              <i class="fa-regular fa-clock"></i> <span id="discordActivityTimer"></span>
                            </div>

                            <div class="discord-activity-progress-wrapper" id="discordActivityProgressWrapper" style="display: none;">
                              <span class="discord-time-text left" id="discordActivityCurrentTime">0:00</span>
                              <div class="discord-activity-progress-bar">
                                <div class="discord-activity-progress-fill" id="discordActivityProgressFill"></div>
                              </div>
                              <span class="discord-time-text right" id="discordActivityTotalTime">0:00</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div class="discord-watermark-wrapper">
                        <i class="fa-brands fa-discord discord-watermark"></i>
                      </div>
                    </div>`
                      : ''
                  }

                  <div id="defaultProfileHeader">
                    <div class="avatar-wrapper">
                      <div class="avatar-glow"></div>
                      <img src="${esc(profile.avatar || '')}" alt="${esc(profile.name || 'Avatar')}" class="avatar" id="mainAvatar"
                        onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22120%22 height=%22120%22 viewBox=%220 0 120 120%22><rect width=%22120%22 height=%22120%22 fill=%22%23333%22/><text x=%2260%22 y=%2265%22 text-anchor=%22middle%22 fill=%22%23888%22 font-size=%2240%22>?</text></svg>'">
                      <img class="avatar-frame" id="mainAvatarFrame" src="${esc(profile.avatarDecor || '')}" alt="Avatar Frame" ${!profile.avatarDecor ? 'style="display:none;"' : ''} onerror="this.style.display='none'">
                    </div>

                    <div class="profile-info">
                      <h1 class="profile-name">
                        ${esc(profile.name || 'Your Name')}
                      </h1>
                      <p class="profile-username">
                        ${esc(profile.username || '@username')}
                      </p>
                      <p class="profile-bio">
                        ${esc(profile.bio || '')}
                      </p>
                      ${
                        profile.quote
                          ? `<p class="profile-quote"><i class="fa-solid fa-quote-left quote-icon"></i> ${esc(profile.quote)}</p>`
                          : ''
                      }
                    </div>
                  </div>

                  ${
                    profile.socials && profile.socials.length > 0
                      ? `
                    <div class="social-icons">
                      ${profile.socials
                        .map(
                          (social, index) => `
                        <a href="${esc(social.url)}" target="_blank" rel="noopener noreferrer" class="social-icon-link"
                          title="${esc(social.name)}" aria-label="${esc(social.name)}"
                          data-track-name="${esc(social.name || 'Social Link')}"
                          style="--social-color: ${esc(social.color || 'var(--primary)')}; --delay: ${index * 0.1}s">
                          ${renderIcon(social.icon)}
                        </a>`
                        )
                        .join('')}
                    </div>`
                      : ''
                  }

                  ${
                    profile.links && profile.links.length > 0
                      ? `
                    <div class="links-container">
                      ${profile.links
                        .map(
                          (link, index) => `
                        <a href="${esc(link.url)}" target="_blank" rel="noopener noreferrer"
                          class="link-button glass-button"
                          data-track-name="${esc(link.title || 'Custom Link')}"
                          style="--link-color: ${esc(link.color || 'var(--primary)')}; --delay: ${index * 0.1}s">
                          ${link.icon ? renderIcon(link.icon, 'link-icon') : ''}
                          <span class="link-text">
                            ${esc(link.title)}
                          </span>
                          <i class="fa-solid fa-arrow-up-right-from-square link-arrow"></i>
                        </a>`
                        )
                        .join('')}
                    </div>`
                      : ''
                  }

                </div>

          </main>

          <!-- NGUYEN MONOCHROME LIQUID GLASS & BENTO LAYOUT -->
          <div class="nguyen-root" id="nguyenRoot">
            <nav class="nguyen-dot-nav" id="nguyenDotNav" aria-label="Section navigation">
              <button type="button" class="nguyen-dot is-active" data-nguyen-target="nguyenIntro" aria-label="Hero section"></button>
              <button type="button" class="nguyen-dot" data-nguyen-target="nguyenBento" aria-label="Profile bento section"></button>
            </nav>

            <!-- Section 1: Hero -->
            <section id="nguyenIntro" class="nguyen-section nguyen-intro">
              <div class="max-w-[460px] mx-auto">
                <h1 class="nguyen-hero-name">${esc(profile.name || 'Nguyên')}</h1>
                <div class="nguyen-weather-bar" id="nguyenWeatherBar" data-city="${esc(nguyenCity)}">
                  <i class="fa-solid fa-cloud text-zinc-200" id="nguyenWeatherIcon"></i>
                  <span class="font-mono font-semibold tabular-nums text-white" id="nguyenWeatherTemp">--°C</span>
                  <span class="nguyen-weather-sep">·</span>
                  <span id="nguyenWeatherCond">Loading</span>
                  <span class="nguyen-weather-sep">·</span>
                  <i class="fa-solid fa-wind text-zinc-300 text-xs"></i>
                  <span class="font-mono tabular-nums" id="nguyenWeatherWind">-- km/h</span>
                  <span class="nguyen-weather-sep">·</span>
                  <span class="text-zinc-300" id="nguyenWeatherCity">${esc(nguyenCity || 'Detecting...')}</span>
                </div>
                <p class="nguyen-tagline">${esc(nguyenCfg.tagline || profile.bio || '')}</p>
              </div>
              <button type="button" class="nguyen-scroll-cue" id="nguyenScrollDownBtn" aria-label="Scroll to profile bento">
                <i class="fa-solid fa-chevron-down text-xs"></i>
              </button>
            </section>

            <!-- Section 2: Symmetric 2-Row Bento Grid -->
            <section id="nguyenBento" class="nguyen-section nguyen-bento">
              <div class="w-full max-w-[880px] mx-auto flex flex-col gap-5">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                  <!-- Left Column: Getting to know me -->
                  <div class="flex flex-col gap-3 min-w-0">
                    <div class="flex items-baseline justify-between px-1 min-h-[26px] nguyen-reveal" style="transition-delay: 40ms;">
                      <h2 id="nguyenCol1Heading" class="text-[1.1rem] font-extrabold tracking-tight text-white leading-tight">Getting to know me.</h2>
                    </div>

                    ${
                      profile.socials && profile.socials.length > 0
                        ? `
                      <div class="nguyen-glass nguyen-social-dock nguyen-reveal" style="transition-delay: 80ms;">
                        ${profile.socials
                          .map(
                            (social) => `
                          <a href="${esc(social.url)}" target="_blank" rel="noopener noreferrer"
                            class="nguyen-social-tile"
                            title="${esc(social.name)}" aria-label="${esc(social.name)}"
                            data-track-name="${esc(social.name || 'Social Link')}">
                            ${renderIcon(social.icon)}
                          </a>`
                          )
                          .join('')}
                      </div>`
                        : ''
                    }

                    ${
                      profile.discord?.enabled && profile.discord?.userId
                        ? `
                      <div class="nguyen-glass nguyen-reveal" id="nguyenDiscordCard" style="transition-delay: 160ms;">
                        <div class="flex items-start justify-between gap-3">
                          <div class="flex items-center gap-3 min-w-0">
                            <div class="relative w-[52px] h-[52px] shrink-0">
                              <img src="${esc(profile.avatar || '')}" alt="Discord Avatar" id="nguyenDiscordAvatar" class="w-full h-full rounded-full object-cover bg-zinc-900">
                              <img src="" alt="" id="nguyenDiscordFrame" class="nguyen-avatar-frame" style="display: none;">
                              <span class="nguyen-status-dot" id="nguyenDiscordDot"></span>
                            </div>
                            <div class="min-w-0">
                              <div class="flex items-center gap-2 flex-wrap">
                                <span class="nguyen-discord-name" id="nguyenDiscordName">${renderOrbitronToonHtml(profile.name || 'Nguyên')}</span>
                                <span class="nguyen-guild-tag" id="nguyenDiscordTag" style="display: none;"></span>
                              </div>
                              <div class="flex items-center gap-1 mt-1" id="nguyenDiscordBadges"></div>
                              <p class="text-[0.78rem] text-zinc-300/80 truncate mt-0.5" id="nguyenDiscordBio">${esc(profile.username || '@elaina_2026')}</p>
                            </div>
                          </div>
                          <i class="fa-brands fa-discord text-zinc-300/60 text-base shrink-0 mt-1"></i>
                        </div>

                        <div class="nguyen-subcard" id="nguyenDiscordActivity" style="display: none;">
                          <div class="text-[0.66rem] font-bold uppercase tracking-wider text-zinc-300 mb-2" id="nguyenActivityHeaderText">ACTIVITY</div>
                          <div class="flex items-center gap-3">
                            <div class="relative w-[48px] h-[48px] shrink-0">
                              <img src="" alt="" id="nguyenActivityLargeImg" class="w-full h-full rounded-[10px] object-cover bg-zinc-900">
                              <img src="" alt="" id="nguyenActivitySmallImg" class="absolute -bottom-1 -right-1 w-5 h-5 rounded-full object-cover border-2 border-[#090a0e]" style="display: none;">
                            </div>
                            <div class="min-w-0 flex-1">
                              <div class="font-semibold text-[0.84rem] text-white truncate" id="nguyenActivityName"></div>
                              <div class="text-[0.74rem] text-zinc-300/80 truncate" id="nguyenActivityDetails"></div>
                              <div class="text-[0.72rem] text-zinc-400 truncate" id="nguyenActivityState"></div>
                            </div>
                          </div>
                        </div>
                      </div>`
                        : ''
                    }

                    ${
                      profile.links && profile.links.length > 0
                        ? profile.links
                            .map(
                              (link, idx) => `
                        <a href="${esc(link.url)}" target="_blank" rel="noopener noreferrer"
                          class="nguyen-glass nguyen-reveal flex items-center justify-between gap-3"
                          data-track-name="${esc(link.title || 'Custom Link')}"
                          style="transition-delay: ${200 + idx * 40}ms;">
                          <div class="flex items-center gap-3 min-w-0">
                            <div class="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-white shrink-0">
                              ${link.icon ? renderIcon(link.icon) : '<i class="fa-solid fa-link"></i>'}
                            </div>
                            <div class="min-w-0">
                              <div class="font-semibold text-[0.88rem] text-white truncate">${esc(link.title)}</div>
                              <div class="font-mono text-[0.72rem] text-zinc-400 truncate">${esc((link.url || '').replace(/^https?:\/\//, ''))}</div>
                            </div>
                          </div>
                          <i class="fa-solid fa-arrow-up-right-from-square text-xs text-zinc-400 shrink-0"></i>
                        </a>`
                            )
                            .join('')
                        : ''
                    }

                    ${
                      githubHandle
                        ? `
                      <a href="${esc(githubUrl)}" target="_blank" rel="noopener noreferrer"
                        class="nguyen-glass nguyen-reveal block" id="nguyenGithubCard" data-github="${esc(githubHandle)}"
                        data-track-name="GitHub Card" style="transition-delay: 240ms;">
                        <div class="flex items-center justify-between gap-3">
                          <div class="flex items-center gap-3 min-w-0">
                            <img src="${esc(profile.avatar || '')}" alt="${esc(githubHandle)}" id="nguyenGithubAvatar" class="w-[50px] h-[50px] rounded-xl object-cover bg-zinc-900 shrink-0 border border-white/20">
                            <div class="min-w-0">
                              <div class="flex items-center gap-1.5 flex-wrap">
                                <span class="font-bold text-[0.94rem] text-white truncate" id="nguyenGithubName">${esc(profile.name || 'Nguyên')}</span>
                                <span class="font-mono text-[0.74rem] text-zinc-400 truncate">@${esc(githubHandle)}</span>
                              </div>
                              <div class="flex items-center gap-3.5 mt-1.5 text-[0.75rem] text-zinc-300 font-mono tabular-nums">
                                <span><strong class="text-white" id="nguyenGithubFollowing">-</strong> following</span>
                                <span><strong class="text-white" id="nguyenGithubFollowers">-</strong> followers</span>
                                <span><strong class="text-white" id="nguyenGithubRepos">-</strong> repos</span>
                              </div>
                            </div>
                          </div>
                          <i class="fa-brands fa-github text-zinc-300/75 text-lg shrink-0"></i>
                        </div>
                      </a>`
                        : ''
                    }
                  </div>

                  <!-- Right Column: Couple or About (matches left column height) -->
                  <div class="flex flex-col gap-3 min-w-0">
                    ${
                      nguyenCfg.couple?.enabled
                        ? `
                      <div class="flex items-baseline justify-between px-1 min-h-[26px] nguyen-reveal" style="transition-delay: 40ms;">
                        <h2 id="nguyenCol2Heading" class="text-[1.1rem] font-extrabold tracking-tight text-white leading-tight">Been together.</h2>
                        <span class="font-mono text-[11px] text-zinc-300 tabular-nums" id="nguyenCoupleSinceLabel">since ${esc(nguyenCfg.couple.since || '2026-01-01')}</span>
                      </div>
                      <div class="nguyen-glass nguyen-reveal flex-1 flex flex-col justify-between" id="nguyenCoupleCard" data-since="${esc(nguyenCfg.couple.since || '2026-01-01')}" style="transition-delay: 120ms;">
                        <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                          <div class="flex flex-col items-center text-center min-w-0">
                            <img src="${esc(nguyenCfg.couple.leftAvatar || profile.avatar || '')}" alt="${esc(nguyenCfg.couple.leftName || profile.name || 'Nguyên')}" class="w-[50px] h-[50px] rounded-full object-cover border border-white/25">
                            <div class="font-bold text-[0.86rem] text-white mt-2 truncate max-w-full">${esc(nguyenCfg.couple.leftName || profile.name || 'Nguyên')}</div>
                            <div class="font-mono text-[0.7rem] text-zinc-400 truncate max-w-full">${esc(nguyenCfg.couple.leftHandle || profile.username || '@elaina_2026')}</div>
                          </div>
                          <div class="flex items-center gap-2">
                            <span class="w-4 h-px bg-white/15"></span>
                            <span class="nguyen-heart-badge"><i class="fa-solid fa-heart"></i></span>
                            <span class="w-4 h-px bg-white/15"></span>
                          </div>
                          <div class="flex flex-col items-center text-center min-w-0">
                            <img src="${esc(nguyenCfg.couple.rightAvatar || profile.avatar || '')}" alt="${esc(nguyenCfg.couple.rightName || 'Partner')}" class="w-[50px] h-[50px] rounded-full object-cover border border-white/25">
                            <div class="font-bold text-[0.86rem] text-white mt-2 truncate max-w-full">${esc(nguyenCfg.couple.rightName || 'Partner')}</div>
                            <div class="font-mono text-[0.7rem] text-zinc-400 truncate max-w-full">${esc(nguyenCfg.couple.rightHandle || '@partner')}</div>
                          </div>
                        </div>
                        <div class="mt-3">
                          <div class="h-px bg-white/10 mb-3.5"></div>
                          <div class="grid grid-cols-4 gap-2">
                            <div class="nguyen-tile-box">
                              <div class="font-mono font-bold text-base text-white tabular-nums" id="nguyenCoupleDays">0</div>
                              <div class="font-mono text-[10px] tracking-wider text-zinc-400 mt-0.5">DAYS</div>
                            </div>
                            <div class="nguyen-tile-box">
                              <div class="font-mono font-bold text-base text-white tabular-nums" id="nguyenCoupleHours">00</div>
                              <div class="font-mono text-[10px] tracking-wider text-zinc-400 mt-0.5">HOURS</div>
                            </div>
                            <div class="nguyen-tile-box">
                              <div class="font-mono font-bold text-base text-white tabular-nums" id="nguyenCoupleMins">00</div>
                              <div class="font-mono text-[10px] tracking-wider text-zinc-400 mt-0.5">MINS</div>
                            </div>
                            <div class="nguyen-tile-box">
                              <div class="font-mono font-bold text-base text-white tabular-nums" id="nguyenCoupleSecs">00</div>
                              <div class="font-mono text-[10px] tracking-wider text-zinc-400 mt-0.5">SECS</div>
                            </div>
                          </div>
                          ${nguyenCfg.couple.quote ? `<p class="mt-3 text-center italic font-serif text-[0.75rem] text-white/60">"${esc(nguyenCfg.couple.quote)}"</p>` : ''}
                        </div>
                      </div>`
                        : `
                      <div class="flex items-baseline justify-between px-1 min-h-[26px] nguyen-reveal" style="transition-delay: 40ms;">
                        <div class="flex items-baseline gap-2.5 min-w-0">
                          <h2 id="nguyenCol2Heading" class="text-[1.1rem] font-extrabold tracking-tight text-white leading-tight">About me.</h2>
                          <span class="font-mono text-[11px] text-zinc-300 truncate">${esc(profile.username || '@elaina_2026')}</span>
                        </div>
                      </div>
                      <div class="nguyen-about-stage">
                        <button
                          type="button"
                          class="nguyen-mascot-btn nguyen-reveal"
                          id="nguyenMascotBtn"
                          aria-pressed="false"
                          aria-label="Bật âm thanh linh vật"
                          title="Bấm để bật âm thanh"
                          style="transition-delay: 140ms;"
                        >
                          <video
                            id="nguyenMascotVideo"
                            class="nguyen-mascot-video"
                            src="/media/mascot-elaina.webm"
                            poster="/media/mascot-elaina-poster.png"
                            autoplay
                            loop
                            muted
                            playsinline
                            preload="auto"
                          ></video>
                          <span class="nguyen-mascot-sound" id="nguyenMascotSound" aria-hidden="true">
                            <i class="fa-solid fa-volume-xmark"></i>
                          </span>
                        </button>
                        <div class="nguyen-glass nguyen-reveal flex-1 flex flex-col justify-between" id="nguyenAboutCard" style="transition-delay: 120ms;">
                          <p class="text-[0.86rem] leading-relaxed text-zinc-200/90">${esc(profile.bio || '')}</p>
                          <div class="mt-4">
                            <div class="h-px bg-white/10 mb-3.5"></div>
                            <div class="grid grid-cols-3 gap-2">
                              <div class="nguyen-tile-box">
                                <div class="font-mono font-semibold text-xs text-white tabular-nums" id="nguyenTodayDate">--/--/----</div>
                                <div class="font-mono text-[10px] tracking-wider text-zinc-400 mt-0.5">DATE</div>
                              </div>
                              <div class="nguyen-tile-box">
                                <div class="font-mono font-semibold text-xs text-white tabular-nums" id="nguyenClockTime">--:--:--</div>
                                <div class="font-mono text-[10px] tracking-wider text-zinc-400 mt-0.5">LOCAL</div>
                              </div>
                              <div class="nguyen-tile-box">
                                <div class="font-mono font-semibold text-xs text-white tabular-nums">${esc(totalViews ?? 0)}</div>
                                <div class="font-mono text-[10px] tracking-wider text-zinc-400 mt-0.5">VIEWS</div>
                              </div>
                            </div>
                            ${profile.quote ? `<p class="mt-3 text-center italic font-serif text-[0.75rem] text-white/60">"${esc(profile.quote)}"</p>` : ''}
                          </div>
                        </div>
                      </div>`
                    }
                  </div>
                </div>

                ${
                  skillGroups.length > 0
                    ? `
                <!-- Row 2: Full-Width 3-Column Skills Card -->
                <div class="flex flex-col gap-2.5 min-w-0">
                  <div class="flex items-baseline justify-between px-1 min-h-[26px] nguyen-reveal" style="transition-delay: 140ms;">
                    <h2 class="text-[1.1rem] font-extrabold tracking-tight text-white leading-tight">Skills.</h2>
                    <span class="font-mono text-[11px] text-zinc-300 tabular-nums">${totalSkills} stack</span>
                  </div>
                  <div class="nguyen-glass nguyen-skills-card nguyen-reveal" data-cols="${skillGroups.length}" style="transition-delay: 180ms;">
                    ${skillGroupsHtml}
                  </div>
                </div>`
                    : ''
                }
              </div>
            </section>
          </div>

          <div id="__data__" style="display:none" data-profile="${esc(encodeURIComponent(JSON.stringify(profile)))}" data-serveruptime="${esc(serverUptime)}">
          </div>
          <script src="/vendor/typewriter.js"></script>
          ${hasYoutubeTrack ? '<script src="https://www.youtube.com/iframe_api"></script>' : ''}
          <script src="/js/main.js?v=${cacheBust}"></script>
</body>

</html>`;
}
