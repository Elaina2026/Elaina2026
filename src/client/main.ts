import type { ProfileData, SongItem } from '../types/profile.js';
import { initSwarmCursorsEffect, type SwarmBuildController } from './swarm.js';

declare const Typewriter: new (el: Element, opts: Record<string, unknown>) => unknown;

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  loadVideoById: (id: string) => void;
  seekTo: (sec: number, allowSeekAhead: boolean) => void;
  setVolume: (vol: number) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
}

declare const YT: {
  Player: new (id: string, opts: Record<string, unknown>) => YTPlayerInstance;
  PlayerState: { PLAYING: number; PAUSED: number; ENDED: number };
};

interface WindowWithExtras extends Window {
  __musicPlay?: () => void;
  onYouTubeIframeAPIReady?: () => void;
  pendingYtId?: string | null;
}

const win = window as WindowWithExtras;

(function () {
  'use strict';

  const dataEl = document.getElementById('__data__');
  const profile: ProfileData = dataEl?.dataset.profile
    ? (JSON.parse(decodeURIComponent(dataEl.dataset.profile)) as ProfileData)
    : {};

  // ---- 1. CLASSIC PARTICLES ----
  function initParticles(): void {
    const canvas = document.getElementById('particleCanvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId = 0;
    let mouseX = 0;
    let mouseY = 0;

    function resize() {
      if (!canvas) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    });

    const colors = [
      profile.theme?.primaryColor || '#a855f7',
      profile.theme?.secondaryColor || '#6366f1',
      profile.theme?.accentColor || '#ec4899',
      '#ffffff'
    ];

    class Particle {
      x = 0;
      y = 0;
      size = 1;
      speedX = 0;
      speedY = 0;
      opacity = 0.2;
      fadeDirection = 1;
      color = '#ffffff';

      constructor() {
        this.reset();
      }

      reset() {
        if (!canvas) return;
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 2 + 0.5;
        this.speedX = (Math.random() - 0.5) * 0.5;
        this.speedY = (Math.random() - 0.5) * 0.5;
        this.opacity = Math.random() * 0.5 + 0.1;
        this.fadeDirection = Math.random() > 0.5 ? 1 : -1;
        this.color = colors[Math.floor(Math.random() * colors.length)];
      }

      update() {
        if (!canvas) return;
        this.x += this.speedX;
        this.y += this.speedY;
        const dx = mouseX - this.x;
        const dy = mouseY - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 0 && dist < 120) {
          const force = (120 - dist) / 120;
          this.x -= (dx / dist) * force * 0.5;
          this.y -= (dy / dist) * force * 0.5;
        }
        this.opacity += this.fadeDirection * 0.003;
        if (this.opacity >= 0.6) this.fadeDirection = -1;
        if (this.opacity <= 0.05) this.fadeDirection = 1;
        if (this.x < -10) this.x = canvas.width + 10;
        if (this.x > canvas.width + 10) this.x = -10;
        if (this.y < -10) this.y = canvas.height + 10;
        if (this.y > canvas.height + 10) this.y = -10;
      }

      draw() {
        if (!ctx) return;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.globalAlpha = this.opacity;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    const count = window.innerWidth < 768 ? 15 : 40;
    const particles: Particle[] = [];
    for (let i = 0; i < count; i++) particles.push(new Particle());

    function animate() {
      if (!canvas || !ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.update();
        p.draw();
      }
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 10000) {
            const dist = Math.sqrt(distSq);
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = profile.theme?.primaryColor || '#a855f7';
            ctx.globalAlpha = (1 - dist / 100) * 0.08;
            ctx.lineWidth = 0.5;
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
        }
      }
      animationId = requestAnimationFrame(animate);
    }

    animate();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) cancelAnimationFrame(animationId);
      else animate();
    });
  }

  // ---- 2. SILKY 120FPS-GRADE FLIP DYNAMIC ISLAND ----
  interface LyricLine {
    time: number | null;
    text: string;
    isBreak?: boolean;
  }

  function initMusicPlayer(): void {
    const diShell = document.getElementById('diShell');
    const diPillBtn = document.getElementById('diPillBtn') as HTMLButtonElement | null;
    const diExpanded = document.getElementById('diExpanded');
    const diCollapseBtn = document.getElementById('diCollapseBtn');
    const diMiniCover = document.getElementById('diMiniCover') as HTMLImageElement | null;
    const diPillText = document.getElementById('diPillText');
    const diLyricsToggle = document.getElementById('diLyricsToggle') as HTMLButtonElement | null;
    const diLyricsCollapse = document.getElementById('diLyricsCollapse');
    const diLyricsDrawer = document.getElementById('diLyricsDrawer');
    const diPlaylist = document.getElementById('diPlaylist');
    const diMuteBtn = document.getElementById('diMuteBtn');
    const diMuteIcon = document.getElementById('diMuteIcon');
    const volumeWrapper = document.getElementById('musicVolumeWrapper');
    const volumeFill = document.getElementById('musicVolumeFill');

    const audio = document.getElementById('audioPlayer') as HTMLAudioElement | null;
    const toggleBtn = document.getElementById('musicToggle') as HTMLButtonElement | null;
    const prevBtn = document.getElementById('musicPrev');
    const nextBtn = document.getElementById('musicNext');
    const icon = document.getElementById('musicIcon');
    const titleDisplay = document.getElementById('musicTitleDisplay');
    const artistDisplay = document.getElementById('musicArtistDisplay');
    const avatarImg = document.getElementById('musicAvatar') as HTMLImageElement | null;

    const progressBar = document.getElementById('musicProgressBar');
    const progressBarWrapper = document.getElementById('musicProgressBarWrapper');
    const currentTimeDisplay = document.getElementById('musicCurrentTime');
    const totalTimeDisplay = document.getElementById('musicTotalTime');

    if (!audio || !toggleBtn || !diShell) return;

    const DEFAULT_COVER_SVG =
      'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><circle cx=%2250%22 cy=%2250%22 r=%2250%22 fill=%22%2318191e%22/><circle cx=%2250%22 cy=%2250%22 r=%2216%22 fill=%22%230b0c10%22/></svg>';

    let playlist: SongItem[] = Array.isArray(profile.music?.playlist) ? profile.music.playlist : [];
    if (playlist.length === 0 && profile.music?.src) {
      playlist = [{
        title: profile.music.title || 'Unknown Title',
        artist: profile.music.artist || '',
        src: profile.music.src,
        avatar: '',
        lyrics: profile.music.lyrics || ''
      }];
    }
    let currentSongIndex = 0;

    const defaultVolume =
      profile.music?.volume !== undefined ? Math.max(0, Math.min(1, profile.music.volume / 100)) : 0.2;
    let currentVolume = defaultVolume;
    let lastNonZeroVolume = defaultVolume > 0 ? defaultVolume : 0.2;
    audio.volume = currentVolume;

    let isPlaying = false;
    let isExpanded = false;
    let isLyricsOpen = false;
    let isYoutube = false;
    let ytPlayer: YTPlayerInstance | null = null;
    let ytInterval: ReturnType<typeof setInterval> | null = null;
    let parsedLyrics: { synced: boolean; lines: LyricLine[] } = { synced: false, lines: [] };
    let activeLyricIndex = -1;
    let activePillKey = '';
    let karaokeRafId: number | null = null;
    let morphToken = 0;
    let morphFallbackTimer: ReturnType<typeof setTimeout> | null = null;
    let isMorphing = false;
    let loadToken = 0;
    let pendingSeekTime: number | null = null;

    function extractYouTubeId(url: string): string | null {
      if (!url) return null;
      const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
      const match = url.match(regExp);
      return match && match[2].length === 11 ? match[2] : null;
    }

    function formatTime(seconds: number): string {
      if (isNaN(seconds) || seconds < 0) return '0:00';
      const mins = Math.floor(seconds / 60);
      const secs = Math.floor(seconds % 60);
      return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }

    function getSongMetaText(song?: SongItem): string {
      const t = song?.title || 'Unknown Title';
      const a = song?.artist || '';
      return a ? `${t} — ${a}` : t;
    }

    function animatePillWidth(applyContent: () => void): void {
      if (!diShell || isExpanded || isMorphing) {
        applyContent();
        return;
      }
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const startRect = diShell.getBoundingClientRect();
      if (prefersReduced || startRect.width <= 0) {
        applyContent();
        return;
      }

      const token = ++morphToken;
      if (morphFallbackTimer) {
        clearTimeout(morphFallbackTimer);
        morphFallbackTimer = null;
      }

      diShell.style.transition = 'none';
      diShell.style.width = '';
      applyContent();
      const endRect = diShell.getBoundingClientRect();

      if (Math.abs(endRect.width - startRect.width) < 4) {
        diShell.style.transition = '';
        return;
      }

      diShell.style.width = `${startRect.width}px`;
      void diShell.offsetWidth;
      diShell.style.transition = '';
      diShell.style.width = `${endRect.width}px`;

      const cleanup = () => {
        if (token !== morphToken || !diShell) return;
        diShell.style.width = '';
        if (morphFallbackTimer) {
          clearTimeout(morphFallbackTimer);
          morphFallbackTimer = null;
        }
      };

      const onEnd = (e: TransitionEvent) => {
        if (e.target === diShell && e.propertyName === 'width') {
          diShell.removeEventListener('transitionend', onEnd);
          cleanup();
        }
      };
      diShell.addEventListener('transitionend', onEnd);
      morphFallbackTimer = setTimeout(() => {
        diShell.removeEventListener('transitionend', onEnd);
        cleanup();
      }, 420);
    }

    function setPillToMeta(): void {
      activeLyricIndex = -1;
      activePillKey = 'meta';
      if (!diPillText) return;
      const nextText = getSongMetaText(playlist[currentSongIndex]);
      if (diPillText.textContent === nextText && diPillText.classList.contains('is-meta')) return;
      animatePillWidth(() => {
        if (!diPillText) return;
        diPillText.classList.remove('is-karaoke', 'is-line-enter');
        diPillText.classList.add('is-meta');
        diPillText.style.removeProperty('--karaoke');
        diPillText.style.removeProperty('background-position');
        diPillText.textContent = nextText;
      });
    }

    function parseLyrics(raw: string, songOffsetSec = 0): { synced: boolean; lines: LyricLine[] } {
      if (!raw || typeof raw !== 'string') return { synced: false, lines: [] };
      const rows = raw.split(/\r?\n/);
      const syncedLines: LyricLine[] = [];
      const plainLines: LyricLine[] = [];
      const tagRe = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;
      let tagOffsetSec = 0;

      for (const row of rows) {
        const trimmed = row.trim();
        if (!trimmed) continue;
        const offsetMatch = trimmed.match(/^\[offset:\s*([+-]?\d+)\s*\]$/i);
        if (offsetMatch) {
          tagOffsetSec = -parseInt(offsetMatch[1], 10) / 1000;
          continue;
        }
        const times: number[] = [];
        let m: RegExpExecArray | null;
        tagRe.lastIndex = 0;
        while ((m = tagRe.exec(trimmed)) !== null) {
          const mins = parseInt(m[1], 10);
          const secs = parseInt(m[2], 10);
          const msRaw = m[3] || '0';
          const frac =
            msRaw.length === 1
              ? parseInt(msRaw, 10) / 10
              : msRaw.length === 2
              ? parseInt(msRaw, 10) / 100
              : parseInt(msRaw, 10) / 1000;
          times.push(mins * 60 + secs + frac);
        }
        const text = trimmed.replace(tagRe, '').trim();
        if (times.length > 0) {
          for (const baseT of times) {
            const t = Math.max(0, baseT + tagOffsetSec + songOffsetSec);
            if (text) {
              syncedLines.push({ time: t, text });
            } else {
              syncedLines.push({ time: t, text: '', isBreak: true });
            }
          }
        } else if (!/^\[(ti|ar|al|by|offset|re|ve|length):/i.test(trimmed)) {
          plainLines.push({ time: null, text: trimmed });
        }
      }

      const hasTextLines = syncedLines.some((l) => !l.isBreak);
      if (hasTextLines) {
        syncedLines.sort((a, b) => (a.time ?? 0) - (b.time ?? 0));
        return { synced: true, lines: syncedLines };
      }
      return { synced: false, lines: plainLines };
    }

    function renderLyricsDrawer(): void {
      if (!diLyricsDrawer || !diLyricsToggle || !diLyricsCollapse) return;
      diLyricsDrawer.innerHTML = '';
      const visibleLines = parsedLyrics.lines.filter((l) => !l.isBreak && l.text);
      if (visibleLines.length === 0) {
        diLyricsToggle.hidden = true;
        isLyricsOpen = false;
        diLyricsCollapse.hidden = true;
        diLyricsCollapse.classList.remove('is-open');
        diLyricsToggle.classList.remove('is-active');
        diLyricsToggle.setAttribute('aria-expanded', 'false');
        return;
      }
      diLyricsToggle.hidden = false;
      diLyricsCollapse.hidden = false;
      parsedLyrics.lines.forEach((line, idx) => {
        if (line.isBreak || !line.text) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'di-lyric-line';
        btn.dataset.lyricIdx = String(idx);
        btn.textContent = line.text;
        if (line.time === null) {
          btn.disabled = true;
          btn.style.cursor = 'default';
        } else {
          const seekTarget = line.time;
          btn.addEventListener('click', () => {
            seekToTime(seekTarget);
            if (!isAudioActuallyPlaying()) playAudio();
          });
        }
        diLyricsDrawer.appendChild(btn);
      });
    }

    function setExpanded(next: boolean): void {
      const target = Boolean(next);
      if (isExpanded === target || !diShell) return;
      const token = ++morphToken;
      if (morphFallbackTimer) {
        clearTimeout(morphFallbackTimer);
        morphFallbackTimer = null;
      }

      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const startRect = diShell.getBoundingClientRect();

      isMorphing = true;
      diShell.style.transition = 'none';
      diShell.style.width = '';
      diShell.style.height = '';
      diShell.style.overflow = '';

      isExpanded = target;
      diShell.classList.toggle('is-expanded', isExpanded);
      if (diExpanded) diExpanded.hidden = !isExpanded;
      if (diPillBtn) diPillBtn.setAttribute('aria-expanded', String(isExpanded));

      if (prefersReduced || startRect.width <= 0 || startRect.height <= 0) {
        diShell.style.transition = '';
        isMorphing = false;
        return;
      }

      const endRect = diShell.getBoundingClientRect();

      diShell.style.width = `${startRect.width}px`;
      diShell.style.height = `${startRect.height}px`;
      diShell.style.overflow = 'hidden';
      void diShell.offsetWidth;

      diShell.style.transition = '';
      diShell.style.width = `${endRect.width}px`;
      diShell.style.height = `${endRect.height}px`;

      const cleanup = () => {
        if (token !== morphToken || !diShell) return;
        diShell.style.width = '';
        diShell.style.height = '';
        diShell.style.overflow = '';
        isMorphing = false;
        if (morphFallbackTimer) {
          clearTimeout(morphFallbackTimer);
          morphFallbackTimer = null;
        }
      };

      const onEnd = (e: TransitionEvent) => {
        if (e.target === diShell && (e.propertyName === 'width' || e.propertyName === 'height')) {
          diShell.removeEventListener('transitionend', onEnd);
          cleanup();
        }
      };

      diShell.addEventListener('transitionend', onEnd);
      morphFallbackTimer = setTimeout(() => {
        diShell?.removeEventListener('transitionend', onEnd);
        cleanup();
      }, 440);

      if (!isExpanded && isAudioActuallyPlaying()) {
        syncKaraoke(true);
        startKaraokeLoopIfNeeded();
      }
    }

    function updateVolumeUI(vol: number): void {
      const clamped = Math.max(0, Math.min(1, vol));
      const pct = Math.round(clamped * 100);
      if (volumeFill) volumeFill.style.width = `${pct}%`;
      if (volumeWrapper) volumeWrapper.setAttribute('aria-valuenow', String(pct));
      if (diMuteIcon) {
        if (clamped <= 0.001) diMuteIcon.className = 'fa-solid fa-volume-xmark';
        else if (clamped <= 0.5) diMuteIcon.className = 'fa-solid fa-volume-low';
        else diMuteIcon.className = 'fa-solid fa-volume-high';
      }
      if (diMuteBtn) {
        diMuteBtn.setAttribute('aria-label', clamped <= 0.001 ? 'Unmute' : 'Mute');
      }
    }

    function applyVolume(vol: number): void {
      currentVolume = Math.max(0, Math.min(1, vol));
      if (currentVolume > 0.001) lastNonZeroVolume = currentVolume;
      if (audio) audio.volume = currentVolume;
      if (ytPlayer) ytPlayer.setVolume(currentVolume * 100);
      updateVolumeUI(currentVolume);
    }

    function getCurrentPlaybackTime(): number {
      if (isYoutube && ytPlayer) return ytPlayer.getCurrentTime() || 0;
      return audio?.currentTime || 0;
    }

    function getDuration(): number {
      if (isYoutube && ytPlayer) return ytPlayer.getDuration() || 0;
      return audio?.duration || 0;
    }

    function updateDrawerLyricHighlight(idx: number, breakIdx = -1): void {
      if (!diLyricsDrawer) return;
      const btns = diLyricsDrawer.querySelectorAll<HTMLButtonElement>('.di-lyric-line');
      const progressIdx = idx >= 0 ? idx : breakIdx;
      let activeBtn: HTMLButtonElement | null = null;
      btns.forEach((btn) => {
        const i = Number(btn.dataset.lyricIdx ?? -1);
        const isActive = idx >= 0 && i === idx;
        btn.classList.toggle('is-active', isActive);
        btn.classList.toggle('is-passed', progressIdx >= 0 && i < progressIdx);
        if (isActive) activeBtn = btn;
      });
      if (isLyricsOpen && activeBtn) {
        (activeBtn as HTMLButtonElement).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }

    function stopKaraokeLoop(): void {
      if (karaokeRafId !== null) {
        cancelAnimationFrame(karaokeRafId);
        karaokeRafId = null;
      }
    }

    function isAudioActuallyPlaying(): boolean {
      if (isYoutube) return isPlaying;
      return Boolean(audio && !audio.paused && !audio.ended);
    }

    function applyKaraokePill(pillKey: string, text: string, pct: number, forcePill: boolean): void {
      if (!diPillText) return;
      const needsLineUpdate =
        forcePill ||
        activePillKey !== pillKey ||
        !diPillText.classList.contains('is-karaoke') ||
        diPillText.textContent !== text;

      if (needsLineUpdate) {
        activePillKey = pillKey;
        animatePillWidth(() => {
          if (!diPillText) return;
          diPillText.classList.remove('is-meta', 'is-line-enter');
          diPillText.classList.add('is-karaoke');
          diPillText.textContent = text;
          void diPillText.offsetWidth;
          diPillText.classList.add('is-line-enter');
        });
      }

      diPillText.style.setProperty('--karaoke', `${pct.toFixed(1)}%`);
      diPillText.style.backgroundPosition = `${(100 - pct).toFixed(1)}% 0`;
    }

    function syncKaraoke(forcePill = false): void {
      if (!isPlaying || !parsedLyrics.synced || parsedLyrics.lines.length === 0) {
        return;
      }
      const now = getCurrentPlaybackTime();
      const lines = parsedLyrics.lines;
      let idx = -1;
      for (let i = 0; i < lines.length; i++) {
        if (now >= (lines[i].time ?? 0)) idx = i;
        else break;
      }

      const dur = getDuration();

      if (idx === -1 || lines[idx]?.isBreak || !lines[idx]?.text) {
        let nextVocal: LyricLine | undefined;
        for (let j = idx + 1; j < lines.length; j++) {
          if (!lines[j].isBreak && lines[j].text) {
            nextVocal = lines[j];
            break;
          }
        }

        let pillKey = 'cue:intro';
        let label = '♪  • • •  Intro';
        let segStart = 0;
        let segEnd = nextVocal?.time ?? 5;

        if (idx !== -1) {
          segStart = lines[idx]?.time ?? 0;
          if (nextVocal) {
            pillKey = `cue:instrumental:${idx}`;
            label = '♪  • • •  Instrumental';
            segEnd = nextVocal.time ?? (segStart + 5);
          } else {
            pillKey = 'cue:outro';
            label = '♪  • • •  Outro';
            segEnd = dur > segStart ? dur : segStart + 8;
          }
        }

        const span = Math.max(0.25, segEnd - segStart);
        const pct = Math.max(0, Math.min(100, ((now - segStart) / span) * 100));

        if (activeLyricIndex !== -1 || forcePill) {
          activeLyricIndex = -1;
          updateDrawerLyricHighlight(-1, idx);
        }
        applyKaraokePill(pillKey, label, pct, forcePill);
        return;
      }

      const curLine = lines[idx];
      const curStart = curLine.time ?? 0;
      const nextLine = lines[idx + 1];
      const rawEnd = nextLine?.time ?? (dur > curStart ? dur : curStart + 5);
      const end = Math.min(rawEnd, curStart + 6.5);
      const span = Math.max(0.25, end - curStart);
      const pct = Math.max(0, Math.min(100, ((now - curStart) / span) * 100));

      if (idx !== activeLyricIndex) {
        activeLyricIndex = idx;
        updateDrawerLyricHighlight(idx);
      }
      applyKaraokePill(`line:${idx}`, curLine.text, pct, forcePill);
    }

    function tickKaraoke(): void {
      karaokeRafId = null;
      if (!isYoutube && audio && !audio.paused && !audio.ended) {
        isPlaying = true;
      }
      if (!isPlaying || !parsedLyrics.synced || parsedLyrics.lines.length === 0 || document.hidden) {
        return;
      }
      syncKaraoke();
      karaokeRafId = requestAnimationFrame(tickKaraoke);
    }

    function startKaraokeLoopIfNeeded(): void {
      if (isPlaying && parsedLyrics.synced && parsedLyrics.lines.length > 0 && !document.hidden) {
        syncKaraoke();
        if (karaokeRafId === null) karaokeRafId = requestAnimationFrame(tickKaraoke);
      } else {
        stopKaraokeLoop();
      }
    }

    function updateUI(): void {
      if (!diShell || !toggleBtn) return;
      diShell.classList.toggle('is-playing', isPlaying);
      if (isPlaying) {
        if (icon) icon.className = 'fa-solid fa-pause';
        toggleBtn.classList.add('playing');
      } else {
        if (icon) icon.className = 'fa-solid fa-play';
        toggleBtn.classList.remove('playing');
        setPillToMeta();
      }
      startKaraokeLoopIfNeeded();
    }

    function syncProgressUI(cur: number, dur: number): void {
      const pct = dur > 0 ? Math.max(0, Math.min(100, (cur / dur) * 100)) : 0;
      if (progressBar) progressBar.style.width = `${pct}%`;
      if (progressBarWrapper) progressBarWrapper.setAttribute('aria-valuenow', String(Math.round(pct)));
      if (currentTimeDisplay) currentTimeDisplay.textContent = formatTime(cur);
      if (totalTimeDisplay && dur > 0) totalTimeDisplay.textContent = formatTime(dur);
    }

    function syncYtTime(): void {
      if (isYoutube && ytPlayer) {
        const currentTime = ytPlayer.getCurrentTime();
        const duration = ytPlayer.getDuration();
        if (duration > 0) syncProgressUI(currentTime, duration);
        if (isPlaying) syncKaraoke();
      }
    }

    function seekToTime(timeSec: number): void {
      const clamped = Math.max(0, timeSec);
      const duration = getDuration();
      if (isYoutube && ytPlayer) {
        ytPlayer.seekTo(clamped, true);
      } else if (audio) {
        if (audio.readyState >= 1) {
          audio.currentTime = clamped;
          pendingSeekTime = null;
        } else {
          pendingSeekTime = clamped;
        }
      }
      if (duration > 0) syncProgressUI(clamped, duration);
      if (isPlaying) syncKaraoke(true);
    }

    function playAudio(): void {
      if (isYoutube && ytPlayer) {
        ytPlayer.playVideo();
        return;
      }
      if (!audio) return;
      const token = loadToken;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            if (token === loadToken && !isYoutube && audio && !audio.paused && !audio.ended) {
              isPlaying = true;
              updateUI();
              syncKaraoke(true);
            }
          })
          .catch((err: unknown) => {
            const errName = (err as { name?: string } | null)?.name;
            if (token === loadToken && !isYoutube && audio && audio.paused && errName !== 'AbortError') {
              isPlaying = false;
              updateUI();
            }
          });
      }
    }

    function pauseAudio(): void {
      if (isYoutube && ytPlayer) ytPlayer.pauseVideo();
      else if (audio) audio.pause();
    }

    function seekAudio(percent: number): void {
      const pct = Math.max(0, Math.min(1, percent));
      const duration = getDuration();
      if (!duration || isNaN(duration)) return;
      seekToTime(pct * duration);
    }

    function bindSlider(sliderEl: HTMLElement | null, onFraction: (pct: number) => void): void {
      if (!sliderEl) return;
      let dragging = false;

      function computeFraction(clientX: number): number {
        if (!sliderEl) return 0;
        const rect = sliderEl.getBoundingClientRect();
        if (!rect.width) return 0;
        return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      }

      sliderEl.addEventListener('pointerdown', (e: PointerEvent) => {
        e.stopPropagation();
        dragging = true;
        sliderEl.classList.add('is-dragging');
        if (sliderEl.setPointerCapture) {
          try { sliderEl.setPointerCapture(e.pointerId); } catch {}
        }
        onFraction(computeFraction(e.clientX));
      });

      sliderEl.addEventListener('pointermove', (e: PointerEvent) => {
        if (!dragging) return;
        onFraction(computeFraction(e.clientX));
      });

      const endDrag = (e: PointerEvent) => {
        if (!dragging) return;
        dragging = false;
        sliderEl.classList.remove('is-dragging');
        if (sliderEl.releasePointerCapture) {
          try { sliderEl.releasePointerCapture(e.pointerId); } catch {}
        }
      };

      sliderEl.addEventListener('pointerup', endDrag);
      sliderEl.addEventListener('pointercancel', endDrag);

      sliderEl.addEventListener('keydown', (e: KeyboardEvent) => {
        const nowVal = parseFloat(sliderEl.getAttribute('aria-valuenow') || '0') / 100;
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
          e.preventDefault();
          onFraction(Math.min(1, nowVal + 0.05));
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
          e.preventDefault();
          onFraction(Math.max(0, nowVal - 0.05));
        }
      });
    }

    function renderPlaylistPills(): void {
      if (!diPlaylist) return;
      diPlaylist.innerHTML = '';
      if (playlist.length <= 1) {
        diPlaylist.hidden = true;
        return;
      }
      diPlaylist.hidden = false;
      playlist.forEach((song, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'di-track-pill' + (idx === currentSongIndex ? ' is-active' : '');
        btn.textContent = song.title || `Track #${idx + 1}`;
        btn.title = getSongMetaText(song);
        if (idx === currentSongIndex) btn.setAttribute('aria-current', 'true');
        btn.addEventListener('click', () => {
          if (idx === currentSongIndex && isPlaying) return;
          currentSongIndex = idx;
          loadSong(currentSongIndex, true);
        });
        diPlaylist.appendChild(btn);
      });
    }

    function loadSong(index: number, autoPlay = false): void {
      if (playlist.length === 0 || !audio) return;
      loadToken += 1;
      pendingSeekTime = null;
      stopKaraokeLoop();
      if (ytInterval) {
        clearInterval(ytInterval);
        ytInterval = null;
      }

      const song = playlist[index];
      const ytId = extractYouTubeId(song.src);
      const coverSrc = song.avatar || DEFAULT_COVER_SVG;

      if (titleDisplay) titleDisplay.textContent = song.title || 'Unknown Title';
      if (artistDisplay) artistDisplay.textContent = song.artist || 'Unknown Artist';
      if (avatarImg) avatarImg.src = coverSrc;
      if (diMiniCover) diMiniCover.src = coverSrc;

      if (progressBar) progressBar.style.width = '0%';
      if (progressBarWrapper) progressBarWrapper.setAttribute('aria-valuenow', '0');
      if (currentTimeDisplay) currentTimeDisplay.textContent = '0:00';
      if (totalTimeDisplay) totalTimeDisplay.textContent = '0:00';

      activeLyricIndex = -1;
      activePillKey = '';
      parsedLyrics = parseLyrics(song.lyrics || '', Number(song.lyricsOffset) || 0);
      renderLyricsDrawer();
      renderPlaylistPills();

      if (ytId) {
        isYoutube = true;
        if (ytPlayer) {
          ytPlayer.loadVideoById(ytId);
          ytInterval = setInterval(syncYtTime, 500);
        } else {
          win.pendingYtId = ytId;
        }
        if (!autoPlay) {
          pauseAudio();
          isPlaying = false;
          updateUI();
        } else {
          isPlaying = true;
          updateUI();
          syncKaraoke(true);
        }
      } else {
        const wasYoutube = isYoutube;
        isYoutube = false;
        if (ytPlayer) ytPlayer.stopVideo();
        if (audio.getAttribute('src') !== song.src || wasYoutube) {
          audio.src = song.src;
          audio.load();
        } else if (audio.readyState >= 1 && audio.currentTime > 0) {
          audio.currentTime = 0;
        }
        if (!autoPlay) {
          pauseAudio();
          isPlaying = false;
          updateUI();
        } else {
          isPlaying = true;
          updateUI();
          syncKaraoke(true);
          playAudio();
        }
      }
    }

    win.onYouTubeIframeAPIReady = function () {
      const origin = window.location.origin;
      ytPlayer = new YT.Player('youtubePlayer', {
        height: '0',
        width: '0',
        playerVars: {
          playsinline: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          rel: 0,
          enablejsapi: 1,
          origin
        },
        events: {
          onReady: () => {
            if (!ytPlayer) return;
            ytPlayer.setVolume(currentVolume * 100);
            if (win.pendingYtId) {
              ytPlayer.loadVideoById(win.pendingYtId);
              win.pendingYtId = null;
              if (isPlaying) ytPlayer.playVideo();
              else ytPlayer.pauseVideo();
              ytInterval = setInterval(syncYtTime, 500);
            }
          },
          onStateChange: (event: { data: number }) => {
            if (!isYoutube) return;
            if (event.data === YT.PlayerState.PLAYING) {
              isPlaying = true;
              updateUI();
            } else if (event.data === YT.PlayerState.PAUSED || event.data === YT.PlayerState.ENDED) {
              isPlaying = false;
              updateUI();
              if (event.data === YT.PlayerState.ENDED && ytPlayer) {
                if (playlist.length > 1) {
                  currentSongIndex = (currentSongIndex + 1) % playlist.length;
                  loadSong(currentSongIndex, true);
                } else {
                  ytPlayer.seekTo(0, true);
                  playAudio();
                }
              }
            }
          }
        }
      });
    };

    const applyPendingSeekAndSync = () => {
      if (isYoutube || !audio) return;
      if (pendingSeekTime !== null && audio.readyState >= 1) {
        const target = pendingSeekTime;
        pendingSeekTime = null;
        audio.currentTime = target;
      }
      if (totalTimeDisplay && !isNaN(audio.duration) && audio.duration > 0) {
        totalTimeDisplay.textContent = formatTime(audio.duration);
      }
      if (!audio.paused && !audio.ended) {
        if (!isPlaying) {
          isPlaying = true;
          updateUI();
        }
        syncKaraoke();
        startKaraokeLoopIfNeeded();
      }
    };

    audio.addEventListener('loadedmetadata', applyPendingSeekAndSync);
    audio.addEventListener('canplay', applyPendingSeekAndSync);
    audio.addEventListener('timeupdate', () => {
      if (isYoutube) return;
      syncProgressUI(audio.currentTime, audio.duration);
      if (!audio.paused && !audio.ended) {
        if (!isPlaying) {
          isPlaying = true;
          updateUI();
        }
        syncKaraoke();
        startKaraokeLoopIfNeeded();
      }
    });
    audio.addEventListener('durationchange', () => {
      if (!isYoutube && totalTimeDisplay && !isNaN(audio.duration)) {
        totalTimeDisplay.textContent = formatTime(audio.duration);
      }
    });
    audio.addEventListener('play', () => {
      if (!isYoutube) {
        isPlaying = true;
        updateUI();
        syncKaraoke(true);
      }
    });
    audio.addEventListener('playing', () => {
      if (!isYoutube) {
        isPlaying = true;
        updateUI();
        syncKaraoke(true);
      }
    });
    audio.addEventListener('pause', () => {
      if (isYoutube) return;
      if (!audio.paused && !audio.ended) return;
      isPlaying = false;
      updateUI();
    });
    audio.addEventListener('seeked', () => {
      if (!isYoutube) {
        syncProgressUI(audio.currentTime, audio.duration);
        if (isPlaying || (!audio.paused && !audio.ended)) {
          isPlaying = true;
          syncKaraoke(true);
          startKaraokeLoopIfNeeded();
        } else {
          setPillToMeta();
        }
      }
    });
    audio.addEventListener('ended', () => {
      if (isYoutube) return;
      if (playlist.length > 1) {
        currentSongIndex = (currentSongIndex + 1) % playlist.length;
        loadSong(currentSongIndex, true);
      } else {
        audio.currentTime = 0;
        playAudio();
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !isYoutube && audio) {
        isPlaying = !audio.paused && !audio.ended;
        updateUI();
        if (isPlaying) syncKaraoke(true);
      }
      startKaraokeLoopIfNeeded();
    });

    if (diPillBtn) diPillBtn.addEventListener('click', () => setExpanded(true));
    if (diCollapseBtn) diCollapseBtn.addEventListener('click', () => setExpanded(false));
    if (diLyricsToggle && diLyricsCollapse) {
      diLyricsToggle.addEventListener('click', () => {
        isLyricsOpen = !isLyricsOpen;
        diLyricsCollapse.classList.toggle('is-open', isLyricsOpen);
        diLyricsToggle.classList.toggle('is-active', isLyricsOpen);
        diLyricsToggle.setAttribute('aria-expanded', String(isLyricsOpen));
        if (isLyricsOpen && activeLyricIndex >= 0) {
          updateDrawerLyricHighlight(activeLyricIndex);
        }
      });
    }

    document.addEventListener('pointerdown', (e: PointerEvent) => {
      if (isExpanded && diShell && e.target instanceof Node && !diShell.contains(e.target)) {
        setExpanded(false);
      }
    });
    document.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isExpanded) setExpanded(false);
    });

    toggleBtn.addEventListener('click', () => {
      if (isPlaying) pauseAudio();
      else playAudio();
    });

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        if (playlist.length <= 1) {
          seekAudio(0);
          playAudio();
          return;
        }
        currentSongIndex = (currentSongIndex - 1 + playlist.length) % playlist.length;
        loadSong(currentSongIndex, true);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        if (playlist.length <= 1) {
          seekAudio(0);
          playAudio();
          return;
        }
        currentSongIndex = (currentSongIndex + 1) % playlist.length;
        loadSong(currentSongIndex, true);
      });
    }
    if (diMuteBtn) {
      diMuteBtn.addEventListener('click', () => {
        if (currentVolume > 0.001) applyVolume(0);
        else applyVolume(lastNonZeroVolume || 0.2);
      });
    }

    bindSlider(progressBarWrapper, (pct) => seekAudio(pct));
    bindSlider(volumeWrapper, (pct) => applyVolume(pct));

    applyVolume(defaultVolume);
    win.__musicPlay = () => playAudio();

    if (playlist.length > 0) loadSong(0);
  }

  // ---- 3. RYU.REST EXACT Z-BUFFERED ASCII SCYTHE & ORBITING WISPS GATE ----
  const RAMP = '.,-~:;=!*#$@';
  const CELL_W = 6;
  const CELL_H = 9;
  const PALETTE_STEEL = ['#1c1e22', '#30343a', '#4c525a', '#727982', '#9ba3ad', '#c9d0d8', '#eef2f6', '#ffffff'];
  const PALETTE_MIST = ['#14171f', '#242936', '#3d4457', '#616b82', '#8f9bb5', '#c2cce0', '#e8eef9', '#ffffff'];

  function clamp(x: number, min: number, max: number): number {
    return x < min ? min : x > max ? max : x;
  }

  function smoothstep(e0: number, e1: number, x: number): number {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function hash2(x: number, y: number): number {
    const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return v - Math.floor(v);
  }

  function noise2(x: number, y: number): number {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy);
    const b = hash2(ix + 1, iy);
    const c = hash2(ix, iy + 1);
    const d = hash2(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }

  function segDist(
    px: number,
    py: number,
    ax: number,
    ay: number,
    bx: number,
    by: number
  ): { dist: number; t: number; side: number } {
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    const t = lenSq > 1e-8 ? clamp(((px - ax) * dx + (py - ay) * dy) / lenSq, 0, 1) : 0;
    const qx = ax + dx * t;
    const qy = ay + dy * t;
    const rx = px - qx;
    const ry = py - qy;
    const dist = Math.hypot(rx, ry);
    const len = Math.sqrt(lenSq) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    return { dist, t, side: rx * nx + ry * ny };
  }

  function buildAtlas(dpr: number): HTMLCanvasElement {
    const glyphW = Math.ceil(CELL_W * dpr);
    const glyphH = Math.ceil(CELL_H * dpr);
    const atlas = document.createElement('canvas');
    atlas.width = RAMP.length * glyphW;
    atlas.height = 2 * 8 * glyphH;
    const gCtx = atlas.getContext('2d');
    if (!gCtx) return atlas;

    const palettes = [PALETTE_STEEL, PALETTE_MIST];
    gCtx.textAlign = 'center';
    gCtx.textBaseline = 'middle';
    gCtx.font = `400 ${9 * dpr}px 'IBM Plex Mono', 'JetBrains Mono', ui-monospace, monospace`;

    for (let palIdx = 0; palIdx < palettes.length; palIdx += 1) {
      for (let shadeIdx = 0; shadeIdx < 8; shadeIdx += 1) {
        gCtx.fillStyle = palettes[palIdx][shadeIdx];
        const y = (palIdx * 8 + shadeIdx) * glyphH + glyphH * 0.52;
        for (let charIdx = 0; charIdx < RAMP.length; charIdx += 1) {
          gCtx.fillText(RAMP[charIdx], charIdx * glyphW + glyphW * 0.5, y);
        }
      }
    }
    return atlas;
  }

  function createGateRenderer(
    canvas: HTMLCanvasElement,
    callbacks: { onRevealStart?: () => void; onComplete?: () => void } = {}
  ) {
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) {
      return {
        triggerEnter: () => {
          callbacks.onRevealStart?.();
          callbacks.onComplete?.();
        },
        destroy: () => {}
      };
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let atlas = buildAtlas(dpr);
    const glyphW = Math.ceil(CELL_W * dpr);
    const glyphH = Math.ceil(CELL_H * dpr);

    let cols = 0;
    let rows = 0;
    let viewW = 0;
    let viewH = 0;
    let scale = 100;
    let destroyed = false;

    document.fonts?.ready
      .then(() => {
        if (!destroyed) atlas = buildAtlas(dpr);
      })
      .catch(() => {});

    let charBuf = new Int8Array();
    let palBuf = new Uint8Array();
    let shadeBuf = new Uint8Array();
    let depthBuf = new Float32Array();

    const onResize = () => {
      viewW = Math.max(1, window.innerWidth);
      viewH = Math.max(1, window.innerHeight);
      canvas.width = Math.max(1, Math.floor(viewW * dpr));
      canvas.height = Math.max(1, Math.floor(viewH * dpr));
      cols = Math.max(1, Math.floor(viewW / CELL_W));
      rows = Math.max(1, Math.floor(viewH / CELL_H));
      scale = Math.min(viewW, viewH) * (viewW < 640 ? 0.39 : 0.37);
      const total = cols * rows;
      charBuf = new Int8Array(total);
      palBuf = new Uint8Array(total);
      shadeBuf = new Uint8Array(total);
      depthBuf = new Float32Array(total);
      charBuf.fill(-1);
    };
    onResize();
    window.addEventListener('resize', onResize);

    const ash = Array.from({ length: 28 }, (_, i) => ({
      x: hash2(i, 1.3),
      y: hash2(i, 4.7),
      vx: (hash2(i, 7.1) - 0.5) * 0.018,
      vy: -0.008 - hash2(i, 9.2) * 0.016,
      phase: hash2(i, 2.9) * Math.PI * 2,
      shade: 1 + Math.floor(hash2(i, 5.5) * 3)
    }));

    const wisps = Array.from({ length: 9 }, (_, i) => ({
      angle0: (i / 9) * Math.PI * 2 + hash2(i, 3.1) * 0.4,
      speed: (i % 2 === 0 ? 1 : -1) * (0.42 + (i % 3) * 0.14),
      rx: 0.48 + (i % 3) * 0.19,
      ry: 0.24 + ((i + 1) % 3) * 0.14,
      tilt: -0.45 + (i % 5) * 0.22,
      zPhase: i * 1.1,
      radius: 0.052 + (i % 3) * 0.011,
      wobble: i * 0.9
    }));

    const burstWisps = Array.from({ length: 26 }, (_, i) => ({
      angle: (i / 26) * Math.PI * 2 + (hash2(i, 8.4) - 0.5) * 0.22,
      speed: 1.05 + hash2(i, 6.2) * 1.15,
      radius: 0.05 + hash2(i, 2.1) * 0.032,
      wobble: hash2(i, 4.4) * Math.PI * 2,
      delay: hash2(i, 9.8) * 0.12
    }));

    const plot = (gx: number, gy: number, intensity: number, pal: number, shade: number, z: number) => {
      if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) return;
      const idx = gy * cols + gx;
      if (z < depthBuf[idx]) return;
      charBuf[idx] = clamp(Math.floor(intensity * 11.999), 0, 11);
      palBuf[idx] = pal;
      shadeBuf[idx] = clamp(shade, 0, 7);
      depthBuf[idx] = z;
    };

    const BLADE_CX = 0.04;
    const BLADE_CY = 0.06;
    const SHAFT_PTS: [number, number][] = [
      [-0.32, -0.28],
      [-0.20, 0.16],
      [-0.14, 0.48],
      [-0.02, 0.74]
    ];
    const SPIKE_PTS: [number, number][] = [
      [-0.34, -0.33],
      [-0.48, -0.29],
      [-0.60, -0.20]
    ];

    const drawScythe = (cx: number, cy: number, angle: number, time: number, alpha: number, breathe = 1) => {
      if (alpha <= 0.02) return;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const pivotY = -0.06;

      const minGx = Math.max(0, Math.floor((cx - scale * 0.85) / CELL_W));
      const maxGx = Math.min(cols - 1, Math.ceil((cx + scale * 0.85) / CELL_W));
      const minGy = Math.max(0, Math.floor((cy - scale * 0.78) / CELL_H));
      const maxGy = Math.min(rows - 1, Math.ceil((cy + scale * 0.88) / CELL_H));

      const gleamPos = ((time * 0.3) % 1.4) - 0.2;
      const invScale = 1 / scale;
      const invBreathe = 1 / Math.max(0.85, breathe);

      for (let gy = minGy; gy <= maxGy; gy += 1) {
        const ny = (gy * CELL_H + CELL_H * 0.5 - cy) * invScale - pivotY;
        for (let gx = minGx; gx <= maxGx; gx += 1) {
          const nx = ((gx * CELL_W + CELL_W * 0.5 - cx) * invScale) * invBreathe;
          const x = nx * cosA + ny * sinA;
          const y = -nx * sinA + ny * cosA + pivotY;

          const ex = x + 0.33;
          const ey = y + 0.30;
          const eDistSq = ex * ex + ey * ey;
          if (eDistSq <= 0.001024) {
            const d = Math.sqrt(eDistSq);
            const v = clamp((1 - d / 0.036) * alpha, 0.52, 1);
            plot(gx, gy, v, 1, d <= 0.016 ? 7 : 6, 2.8);
            continue;
          }
          if (eDistSq <= 0.003136) {
            const v = clamp((0.78 - (Math.sqrt(eDistSq) - 0.032) * 6.5) * alpha, 0.26, 0.88);
            plot(gx, gy, v, 0, clamp(Math.floor(v * 7), 2, 6), 2.3);
            continue;
          }

          if (x >= -0.35 && x <= 0.64 && y >= -0.58 && y <= -0.14) {
            const odx = x - BLADE_CX;
            const ody = y - BLADE_CY;
            const oSq = odx * odx + ody * ody;
            if (oSq <= 0.3844) {
              const idx = x - 0.1;
              const idy = y - 0.3;
              const iSq = idx * idx + idy * idy;
              if (iSq >= 0.4624) {
                const rOut = Math.sqrt(oSq);
                const rIn = Math.sqrt(iSq);
                const dBack = 0.62 - rOut;
                const dEdge = rIn - 0.68;
                const across = dBack / Math.max(0.01, dBack + dEdge);
                const along = clamp((x + 0.35) / 0.97, 0, 1);
                const gleam = Math.exp(-(((along - gleamPos) * 4.5) ** 2)) * 0.44;
                let lum: number;
                let sh: number;
                if (dBack < 0.055 || across < 0.2) {
                  lum = 0.96 - across * 0.55;
                  sh = across < 0.11 ? 7 : 6;
                } else if (dEdge < 0.042 || across > 0.8) {
                  lum = 0.86 + (across - 0.78) * 0.65;
                  sh = across > 0.9 ? 7 : 6;
                } else {
                  const mid = (across - 0.2) / 0.6;
                  lum = 0.17 + 0.09 * Math.sin(mid * Math.PI);
                  sh = 2;
                }
                const v = clamp((lum + gleam) * alpha, 0.15, 1);
                const shade = clamp(Math.max(sh, Math.floor((lum + gleam) * 7.2)), 2, 7);
                plot(gx, gy, v, 0, shade, 2.1);
                continue;
              }
            }
          }

          if (x >= -0.62 && x <= -0.32 && y >= -0.4 && y <= -0.14) {
            let minD = 999;
            let bestT = 0;
            for (let i = 0; i < SPIKE_PTS.length - 1; i += 1) {
              const s = segDist(x, y, SPIKE_PTS[i][0], SPIKE_PTS[i][1], SPIKE_PTS[i + 1][0], SPIKE_PTS[i + 1][1]);
              if (s.dist < minD) {
                minD = s.dist;
                bestT = (i + s.t) / (SPIKE_PTS.length - 1);
              }
            }
            const thick = 0.052 * (1 - bestT * 0.8);
            if (minD <= thick) {
              const v = clamp((0.92 - (minD / Math.max(0.004, thick)) * 0.36) * alpha, 0.28, 0.96);
              plot(gx, gy, v, 0, clamp(Math.floor(v * 7), 3, 7), 1.95);
              continue;
            }
          }

          const c1 = segDist(x, y, -0.22, 0.06, -0.04, 0.09);
          const c2 = segDist(x, y, -0.17, 0.35, 0.0, 0.38);
          const r1 = c1.t > 0.72 ? 0.032 : 0.017;
          const r2 = c2.t > 0.72 ? 0.031 : 0.017;
          if (c1.dist <= r1 || c2.dist <= r2) {
            const use1 = c1.dist / r1 <= c2.dist / r2;
            const ct = use1 ? c1.t : c2.t;
            const cd = use1 ? c1.dist / r1 : c2.dist / r2;
            const v = clamp(((ct > 0.72 ? 0.86 : 0.42 + ct * 0.22) - cd * 0.22) * alpha, 0.26, 0.96);
            plot(gx, gy, v, 0, clamp(Math.floor(v * 7), 3, 7), 1.75);
            continue;
          }

          if (x >= -0.38 && x <= 0.06 && y >= -0.32 && y <= 0.82) {
            let minD = 999;
            let bestT = 0;
            let bestSide = 0;
            for (let i = 0; i < SHAFT_PTS.length - 1; i += 1) {
              const s = segDist(x, y, SHAFT_PTS[i][0], SHAFT_PTS[i][1], SHAFT_PTS[i + 1][0], SHAFT_PTS[i + 1][1]);
              if (s.dist < minD) {
                minD = s.dist;
                bestT = (i + s.t) / (SHAFT_PTS.length - 1);
                bestSide = s.side;
              }
            }
            const tipTaper = bestT > 0.88 ? 1 - ((bestT - 0.88) / 0.12) * 0.65 : 1;
            const thick = 0.042 * (1 - bestT * 0.5) * tipTaper;
            if (minD <= thick) {
              const radial = minD / Math.max(0.004, thick);
              const lit = clamp(0.5 - (bestSide / Math.max(0.004, thick)) * 0.42, 0, 1);
              const band = Math.abs(bestT - 0.375) < 0.048 || Math.abs(bestT - 0.625) < 0.048 ? 0.62 : 1;
              const v = clamp((1 - radial * 0.34) * (0.52 + lit * 0.44) * (1 - bestT * 0.16) * band * alpha, 0.18, 0.96);
              plot(gx, gy, v, 0, clamp(Math.floor(v * 6.8), 2, 7), 1.65);
            }
          }
        }
      }
    };

    const drawWisp = (
      wx: number,
      wy: number,
      vx: number,
      vy: number,
      radiusNorm: number,
      time: number,
      wobble: number,
      alpha: number,
      depth: number
    ) => {
      if (alpha <= 0.04) return;
      const R = radiusNorm * scale;
      const minGx = Math.max(0, Math.floor((wx - R * 1.4) / CELL_W));
      const maxGx = Math.min(cols - 1, Math.ceil((wx + R * 1.4) / CELL_W));
      const minGy = Math.max(0, Math.floor((wy - R * 1.4) / CELL_H));
      const maxGy = Math.min(rows - 1, Math.ceil((wy + R * 1.4) / CELL_H));

      const speed = Math.hypot(vx, vy) || 1;
      const backX = -vx / speed;
      const backY = -vy / speed;
      const perpX = -backY;
      const perpY = backX;

      for (let k = 1; k <= 9; k += 1) {
        const f = k / 9;
        const sway = Math.sin(time * 7.5 + wobble + k * 0.65) * R * 0.34 * f;
        const tx = wx + backX * (R * (0.75 + k * 0.42)) + perpX * sway;
        const ty = wy + backY * (R * (0.75 + k * 0.42)) + perpY * sway;
        const tr = Math.max(1.5, R * (0.46 - f * 0.36));
        const x0 = Math.floor((tx - tr) / CELL_W);
        const x1 = Math.ceil((tx + tr) / CELL_W);
        const y0 = Math.floor((ty - tr) / CELL_H);
        const y1 = Math.ceil((ty + tr) / CELL_H);
        for (let gy = y0; gy <= y1; gy += 1) {
          for (let gx = x0; gx <= x1; gx += 1) {
            if (Math.hypot(gx * CELL_W + CELL_W * 0.5 - tx, gy * CELL_H + CELL_H * 0.5 - ty) <= tr) {
              const v = clamp((1 - f * 0.78) * 0.65 * alpha, 0.06, 0.75);
              const sh = clamp(Math.floor(1 + (1 - f) * 4.5), 1, 5);
              plot(gx, gy, v, 1, sh, depth - 0.3);
            }
          }
        }
      }

      for (let gy = minGy; gy <= maxGy; gy += 1) {
        const py = gy * CELL_H + CELL_H * 0.5;
        for (let gx = minGx; gx <= maxGx; gx += 1) {
          const dx = (gx * CELL_W + CELL_W * 0.5 - wx) / R;
          const dy = (py - wy) / (R * 1.12);
          const r = Math.hypot(dx, dy);
          if (r > 1) continue;
          if (Math.hypot(dx + 0.34, dy + 0.08) < 0.24 || Math.hypot(dx - 0.34, dy + 0.08) < 0.24) {
            continue;
          }
          const falloff = 1 - r * 0.48;
          const v = clamp(falloff * alpha, 0.15, 1);
          const sh = clamp(Math.floor(3 + falloff * 4.6), 3, 7);
          plot(gx, gy, v, 1, sh, depth);
        }
      }
    };

    let entering = false;
    let enterT = 0;
    let revealStarted = false;
    let done = false;
    let running = true;
    let rafId = 0;
    let startTs = 0;
    let lastTs = 0;

    const CYCLE_SEC = 4.2;
    const swingAngle = (t: number): number => {
      const u = (((t % CYCLE_SEC) + CYCLE_SEC) % CYCLE_SEC) / CYCLE_SEC;
      if (u < 0.55) {
        const p = u / 0.55;
        return p * p * (3 - 2 * p) * 0.42;
      }
      if (u < 0.68) {
        const p = (u - 0.55) / 0.13;
        return 0.42 - 1.03 * (p * p * (3 - 2 * p));
      }
      return -0.61 * (1 - (1 - (1 - (u - 0.68) / 0.32) ** 2.2));
    };

    const frame = (now: number) => {
      if (!running || done) return;
      if (startTs === 0) {
        startTs = now;
        lastTs = now - 25;
      }
      const dtMs = now - lastTs;
      if (!entering && dtMs < 25) {
        rafId = requestAnimationFrame(frame);
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, dtMs * 0.001));
      lastTs = now;
      const elapsed = (now - startTs) * 0.001;
      if (entering) enterT += dt;

      charBuf.fill(-1);
      depthBuf.fill(0);

      const cx = viewW * 0.5 + Math.sin(((Math.PI * 2) / 11.4) * elapsed) * scale * 0.015;
      const cy = viewH * 0.43 + Math.sin(((Math.PI * 2) / 4.3) * elapsed) * scale * 0.022;
      const breathe = 0.97 + 0.03 * Math.sin(elapsed * 0.7);

      let bgAlpha = 1;
      let revealP = 0;
      if (entering && enterT >= 0.58) {
        if (!revealStarted) {
          revealStarted = true;
          callbacks.onRevealStart?.();
        }
        revealP = clamp((enterT - 0.58) / 1.32, 0, 1);
        bgAlpha = 1 - smoothstep(0.15, 0.92, revealP);
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (bgAlpha > 0.01) {
        if (revealP > 0) {
          const maxR = Math.hypot(canvas.width, canvas.height) * 0.65;
          const r0 = Math.max(0, (revealP - 0.08) * maxR * 1.15);
          const r1 = r0 + maxR * 0.45;
          const grad = ctx.createRadialGradient(
            canvas.width * 0.5, canvas.height * 0.5, r0,
            canvas.width * 0.5, canvas.height * 0.5, r1
          );
          grad.addColorStop(0, 'rgba(9, 10, 11, 0)');
          grad.addColorStop(1, `rgba(9, 10, 11, ${bgAlpha.toFixed(3)})`);
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        } else {
          const rGrad = ctx.createRadialGradient(
            cx * dpr,
            cy * dpr,
            0,
            cx * dpr,
            cy * dpr,
            Math.max(canvas.width, canvas.height) * 0.72
          );
          rGrad.addColorStop(0, `rgba(22, 24, 31, ${bgAlpha.toFixed(3)})`);
          rGrad.addColorStop(0.48, `rgba(10, 11, 15, ${bgAlpha.toFixed(3)})`);
          rGrad.addColorStop(1, `rgba(5, 6, 8, ${bgAlpha.toFixed(3)})`);
          ctx.fillStyle = rGrad;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
      }

      const ashFade = entering && revealP > 0.55 ? 1 - smoothstep(0.55, 1, revealP) : 1;
      for (let i = 0; i < ash.length; i += 1) {
        const p = ash[i];
        p.x = (p.x + p.vx * dt + 1) % 1;
        p.y = (p.y + p.vy * dt + 1) % 1;
        const tw = 0.5 + 0.5 * Math.sin(elapsed * 1.8 + p.phase);
        if (tw > 0.35 && ashFade > 0.1) {
          plot(Math.floor(p.x * cols), Math.floor(p.y * rows), 0.12 * tw * ashFade, 1, p.shade, 0.2);
        }
      }

      const cycleU = (((elapsed % CYCLE_SEC) + CYCLE_SEC) % CYCLE_SEC) / CYCLE_SEC;
      let angle = swingAngle(elapsed);
      const vel = angle - swingAngle(elapsed - 0.045);
      let scytheAlpha = 1;

      if (!entering && cycleU >= 0.55 && cycleU <= 0.76) {
        const trailFade = Math.sin(((cycleU - 0.55) / 0.21) * Math.PI);
        for (let k = 1; k <= 4; k += 1) {
          const ta = angle - k * 1.25 * vel;
          const tc = Math.cos(ta);
          const ts = Math.sin(ta);
          const tf = trailFade * (1 - k * 0.2);
          for (let i = 0; i < 32; i += 1) {
            const s = i / 31;
            const th = -2.18 + s * 1.82;
            const r = 0.6 - (k - 1) * 0.013;
            const lx = BLADE_CX + Math.cos(th) * r;
            const ly = BLADE_CY + Math.sin(th) * r + 0.06;
            const rx = (lx * tc - ly * ts) * breathe;
            const ry = lx * ts + ly * tc;
            const lum = (0.18 + Math.sin(s * Math.PI) * 0.42) * tf;
            if (lum > 0.05) {
              plot(
                Math.round((cx + rx * scale) / CELL_W),
                Math.round((cy + (ry - 0.06) * scale) / CELL_H),
                lum,
                k >= 3 || i % 3 === 0 ? 1 : 0,
                clamp(Math.floor(2 + tf * 4.5), 1, 6),
                1.35 - k * 0.08
              );
            }
          }
        }
      }

      if (entering) {
        if (enterT < 0.26) {
          angle += (0.58 - angle) * smoothstep(0, 0.26, enterT);
        } else if (enterT < 0.58) {
          const sp = smoothstep(0.26, 0.58, enterT);
          angle = 0.58 - 1.4 * sp;
          for (let i = 0; i < 44; i += 1) {
            const u = i / 44;
            const a = -0.35 + (u - 0.5) * 2.1;
            const r = 0.58 + Math.sin(u * Math.PI) * 0.12;
            const px = cx + Math.cos(a) * r * scale;
            const py = cy - 0.08 * scale + Math.sin(a) * r * scale * 0.72;
            const arcLum = Math.sin(u * Math.PI) * sp;
            plot(
              Math.round(px / CELL_W),
              Math.round(py / CELL_H),
              0.35 + arcLum * 0.6,
              i % 3 === 0 ? 1 : 0,
              clamp(Math.floor(3 + arcLum * 4), 2, 7),
              1.4
            );
          }
        } else {
          angle = -0.82 - (enterT - 0.58) * 0.22;
          scytheAlpha = 1 - smoothstep(0.58, 1.12, enterT);
        }
      }

      drawScythe(cx, cy, angle, elapsed, scytheAlpha, breathe);

      if (!entering || enterT < 0.58) {
        const pull = entering ? 1 - smoothstep(0, 0.56, enterT) * 0.76 : 1;
        for (let i = 0; i < wisps.length; i += 1) {
          const w = wisps[i];
          const a = w.angle0 + elapsed * w.speed + (entering ? enterT * 2.8 : 0);
          const lx = Math.cos(a) * w.rx * pull;
          const ly = Math.sin(a) * w.ry * pull;
          const ct = Math.cos(w.tilt);
          const st = Math.sin(w.tilt);
          const ox = lx * ct - ly * st;
          const oy = lx * st + ly * ct;
          const vx0 = -Math.sin(a) * w.rx * w.speed;
          const vy0 = Math.cos(a) * w.ry * w.speed;
          const vx = vx0 * ct - vy0 * st;
          const vy = vx0 * st + vy0 * ct;
          const zWave = Math.sin(a + w.zPhase);
          const rScale = 0.95 + 0.15 * zWave;
          const zAlpha = zWave < 0 ? 0.7 : 1;
          drawWisp(
            cx + ox * scale,
            cy + oy * scale,
            vx,
            vy,
            w.radius * rScale,
            elapsed,
            w.wobble,
            scytheAlpha * zAlpha,
            zWave >= 0 ? 2.4 : 1.1
          );
        }
      }

      if (entering && enterT >= 0.58) {
        const postT = enterT - 0.58;
        const ringR = 0.1 + postT * 2.85;
        const ringAlpha = 1 - smoothstep(0.1, 1.15, postT);
        if (ringAlpha > 0.04) {
          const ringPx = ringR * scale;
          const count = Math.max(48, Math.floor(ringR * 160));
          for (let i = 0; i < count; i += 1) {
            const a = (i / count) * Math.PI * 2;
            const rNoisy = ringPx * (1 + 0.03 * noise2(Math.cos(a) * 3 + postT * 4, Math.sin(a) * 3));
            const px = cx + Math.cos(a) * rNoisy;
            const py = cy + Math.sin(a) * rNoisy;
            plot(
              Math.round(px / CELL_W),
              Math.round(py / CELL_H),
              0.72 * ringAlpha,
              i % 4 === 0 ? 1 : 0,
              clamp(Math.floor(ringAlpha * 7), 2, 7),
              2.1
            );
          }
        }

        for (let i = 0; i < burstWisps.length; i += 1) {
          const bw = burstWisps[i];
          const t = Math.max(0, postT - bw.delay);
          if (t <= 0) continue;
          const dist = t * bw.speed;
          const bx = cx + Math.cos(bw.angle) * dist * scale;
          const by = cy + Math.sin(bw.angle) * dist * scale;
          const bwAlpha = 1 - smoothstep(0.65, 1.25, postT);
          drawWisp(
            bx, by,
            Math.cos(bw.angle), Math.sin(bw.angle),
            bw.radius, elapsed, bw.wobble, bwAlpha, 2.6
          );
        }
      }

      for (let gy = 0; gy < rows; gy += 1) {
        const dy = Math.round(gy * CELL_H * dpr);
        const rowOff = gy * cols;
        for (let gx = 0; gx < cols; gx += 1) {
          const idx = rowOff + gx;
          const ch = charBuf[idx];
          if (ch < 0) continue;
          const sx = ch * glyphW;
          const sy = (palBuf[idx] * 8 + shadeBuf[idx]) * glyphH;
          const dx = Math.round(gx * CELL_W * dpr);
          ctx.drawImage(atlas, sx, sy, glyphW, glyphH, dx, dy, glyphW, glyphH);
        }
      }

      if (entering && enterT >= 1.9) {
        done = true;
        callbacks.onComplete?.();
      } else {
        rafId = requestAnimationFrame(frame);
      }
    };

    rafId = requestAnimationFrame(frame);

    return {
      triggerEnter: () => {
        if (!entering) {
          entering = true;
          enterT = 0;
        }
      },
      destroy: () => {
        destroyed = true;
        running = false;
        cancelAnimationFrame(rafId);
        window.removeEventListener('resize', onResize);
      }
    };
  }

  let aiBuildCtrl: SwarmBuildController | null = null;

  function initWelcomeGate(): void {
    const overlay = document.getElementById('welcomeOverlay');
    const canvas = document.getElementById('welcomeAsciiCanvas') as HTMLCanvasElement | null;
    if (!overlay || !canvas) {
      document.body.classList.remove('awaiting-enter');
      document.body.classList.add('profile-entered');
      aiBuildCtrl?.runHeroBuildPhase();
      return;
    }

    window.scrollTo(0, 0);
    aiBuildCtrl?.runWelcomePhase();

    let triggered = false;
    const gate = createGateRenderer(canvas, {
      onRevealStart: () => {
        window.scrollTo(0, 0);
        document.body.classList.remove('awaiting-enter');
        document.body.classList.add('profile-entered');
        window.dispatchEvent(new Event('scroll'));
        aiBuildCtrl?.runHeroBuildPhase();
      },
      onComplete: () => {
        overlay.classList.add('is-done');
        gate.destroy();
      }
    });

    function handleEnter(): void {
      if (triggered) return;
      triggered = true;
      window.scrollTo(0, 0);
      overlay?.classList.add('is-scattering');
      if (profile.music?.enabled && profile.music?.autoplay !== false) {
        win.__musicPlay?.();
      }
      gate.triggerEnter();
    }

    overlay.addEventListener('click', handleEnter);
    overlay.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleEnter();
      }
    });
  }

  // ---- 4. NGUYEN WIDGETS (SPOTLIGHT, DOT NAV, AUTO-IP WEATHER, GITHUB, CLOCK/COUPLE) ----
  function initNguyenWidgets(): void {
    // 1. Delegated Monochrome Liquid Glass spotlight on Bento section
    const bentoEl = document.getElementById('nguyenBento');
    let spotRaf = 0;
    let activeSpotCard: HTMLElement | null = null;
    let nextSpotX = 0;
    let nextSpotY = 0;
    let isAutoScrolling = false;

    const clearSpotlight = () => {
      if (spotRaf) {
        cancelAnimationFrame(spotRaf);
        spotRaf = 0;
      }
      if (activeSpotCard) {
        activeSpotCard.classList.remove('has-spot');
        activeSpotCard = null;
      }
    };

    if (bentoEl) {
      bentoEl.addEventListener('pointermove', (e: PointerEvent) => {
        if (isAutoScrolling) return;
        const card = (e.target as Element | null)?.closest<HTMLElement>('.nguyen-glass');
        if (!card) {
          clearSpotlight();
          return;
        }
        if (activeSpotCard && activeSpotCard !== card) {
          activeSpotCard.classList.remove('has-spot');
        }
        const rect = card.getBoundingClientRect();
        activeSpotCard = card;
        nextSpotX = e.clientX - rect.left;
        nextSpotY = e.clientY - rect.top;
        if (!spotRaf) {
          spotRaf = requestAnimationFrame(() => {
            spotRaf = 0;
            if (!activeSpotCard || isAutoScrolling) return;
            activeSpotCard.classList.add('has-spot');
            activeSpotCard.style.setProperty('--mx', `${nextSpotX}px`);
            activeSpotCard.style.setProperty('--my', `${nextSpotY}px`);
          });
        }
      });
      bentoEl.addEventListener('pointerleave', clearSpotlight);
    }

    // 2. Smooth Interruptible rAF Section Navigation (zero CSS-snap conflict, instant reverse)
    const isNguyenLayout = document.documentElement.classList.contains('layout-nguyen');
    const scrollCue = document.getElementById('nguyenScrollDownBtn');
    const introEl = document.getElementById('nguyenIntro');
    const dots = document.querySelectorAll<HTMLButtonElement>('.nguyen-dot[data-nguyen-target]');
    let activeSection: 'intro' | 'bento' = 'intro';
    let targetSection: 'intro' | 'bento' = 'intro';
    let lastWheelTs = 0;
    let lastWheelDir: 1 | -1 | 0 = 0;
    let ignoreTouch = true;
    let touchStartY = 0;
    let scrollRafId: number | null = null;

    function setActiveDot(idx: number): void {
      dots.forEach((d, i) => d.classList.toggle('is-active', i === idx));
    }

    function animateScrollTo(targetY: number, duration = 420): void {
      if (scrollRafId !== null) {
        cancelAnimationFrame(scrollRafId);
        scrollRafId = null;
      }
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const startY = window.scrollY;
      const delta = targetY - startY;
      if (prefersReduced || Math.abs(delta) < 2) {
        isAutoScrolling = false;
        document.body.classList.remove('is-scrolling');
        window.scrollTo(0, targetY);
        return;
      }

      isAutoScrolling = true;
      clearSpotlight();
      document.body.classList.add('is-scrolling');
      const startTime = performance.now();

      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - t, 4);
        window.scrollTo(0, startY + delta * eased);
        if (t < 1) {
          scrollRafId = requestAnimationFrame(step);
        } else {
          scrollRafId = null;
          isAutoScrolling = false;
          document.body.classList.remove('is-scrolling');
        }
      };
      scrollRafId = requestAnimationFrame(step);
    }

    function scrollToSection(section: 'intro' | 'bento'): void {
      if (section === 'bento' && bentoEl) {
        bentoEl.classList.add('is-revealed');
      }
      const el = section === 'intro' ? introEl : bentoEl;
      if (el) {
        const top = section === 'intro' ? 0 : el.offsetTop;
        animateScrollTo(top, 420);
      }
      targetSection = section;
      activeSection = section;
      setActiveDot(section === 'intro' ? 0 : 1);
    }

    if (scrollCue) {
      scrollCue.addEventListener('click', () => scrollToSection('bento'));
    }

    dots.forEach((dot) => {
      dot.addEventListener('click', () => {
        const targetId = dot.dataset.nguyenTarget;
        scrollToSection(targetId === 'nguyenBento' ? 'bento' : 'intro');
      });
    });

    if (isNguyenLayout) {
      window.addEventListener(
        'wheel',
        (e: WheelEvent) => {
          if (e.ctrlKey || document.body.classList.contains('swarm-rebuilding')) return;
          const gate = document.getElementById('welcomeOverlay');
          if (gate && !gate.classList.contains('is-done') && !gate.classList.contains('is-scattering')) {
            e.preventDefault();
            return;
          }
          const target = e.target as Element | null;
          const drawer = target?.closest<HTMLElement>('#diLyricsDrawer');
          if (drawer) {
            const canScrollDown = e.deltaY > 0 && drawer.scrollTop + drawer.clientHeight < drawer.scrollHeight - 1;
            const canScrollUp = e.deltaY < 0 && drawer.scrollTop > 1;
            if (!canScrollDown && !canScrollUp) e.preventDefault();
            return;
          }
          if (window.innerWidth < 768 || Math.abs(e.deltaY) < 4) return;

          const dir: 1 | -1 = e.deltaY > 0 ? 1 : -1;
          const now = Date.now();
          if (dir === lastWheelDir && now - lastWheelTs < 320) {
            e.preventDefault();
            return;
          }

          const bentoTop = bentoEl?.offsetTop || window.innerHeight;
          const inIntroContext = isAutoScrolling ? targetSection === 'intro' : window.scrollY < bentoTop * 0.55;
          const inBentoContext = isAutoScrolling ? targetSection === 'bento' : window.scrollY <= bentoTop + 40;

          if (dir > 0 && inIntroContext) {
            e.preventDefault();
            lastWheelDir = 1;
            lastWheelTs = now;
            scrollToSection('bento');
          } else if (dir < 0 && inBentoContext && (isAutoScrolling || window.scrollY > 4)) {
            e.preventDefault();
            lastWheelDir = -1;
            lastWheelTs = now;
            scrollToSection('intro');
          }
        },
        { passive: false }
      );

      window.addEventListener(
        'touchstart',
        (e: TouchEvent) => {
          if (window.innerWidth >= 768 || e.touches.length !== 1) {
            ignoreTouch = true;
            return;
          }
          const gate = document.getElementById('welcomeOverlay');
          if (gate && !gate.classList.contains('is-done') && !gate.classList.contains('is-scattering')) {
            ignoreTouch = true;
            return;
          }
          const target = e.target as Element | null;
          if (
            target &&
            (target.closest('#diLyricsDrawer') || target.closest('input[type="range"]') || target.closest('[role="slider"]'))
          ) {
            ignoreTouch = true;
          } else {
            ignoreTouch = false;
            touchStartY = e.touches[0].clientY;
          }
        },
        { passive: true }
      );

      window.addEventListener(
        'touchend',
        (e: TouchEvent) => {
          if (document.body.classList.contains('swarm-rebuilding')) return;
          if (ignoreTouch || window.innerWidth >= 768 || e.changedTouches.length === 0) return;
          const dy = touchStartY - e.changedTouches[0].clientY;
          const y = window.scrollY;
          if (y < window.innerHeight * 0.35 && dy > 36) {
            scrollToSection('bento');
          } else if (bentoEl && y >= bentoEl.offsetTop - 24 && y <= bentoEl.offsetTop + 28 && dy < -48) {
            scrollToSection('intro');
          }
        },
        { passive: true }
      );

      window.addEventListener('keydown', (e: KeyboardEvent) => {
        if (document.body.classList.contains('swarm-rebuilding')) return;
        const active = document.activeElement;
        if (active && ['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName)) return;
        if (active?.getAttribute('role') === 'slider') return;
        const gate = document.getElementById('welcomeOverlay');
        if (gate && !gate.classList.contains('is-done') && !gate.classList.contains('is-scattering')) {
          return;
        }
        if ((e.key === 'ArrowDown' || e.key === 'PageDown') && targetSection === 'intro') {
          e.preventDefault();
          scrollToSection('bento');
        } else if ((e.key === 'ArrowUp' || e.key === 'PageUp') && targetSection === 'bento') {
          e.preventDefault();
          scrollToSection('intro');
        }
      });

      if ('IntersectionObserver' in window && introEl && bentoEl) {
        const secObserver = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (entry.target === bentoEl && entry.isIntersecting && entry.intersectionRatio >= 0.05) {
                bentoEl.classList.add('is-revealed');
              }
              if (isAutoScrolling) continue;
              if (entry.target === introEl && entry.intersectionRatio >= 0.45) {
                activeSection = 'intro';
                targetSection = 'intro';
                setActiveDot(0);
              } else if (entry.target === bentoEl && entry.intersectionRatio >= 0.35) {
                activeSection = 'bento';
                targetSection = 'bento';
                setActiveDot(1);
              }
            }
          },
          { threshold: [0.05, 0.16, 0.35, 0.55] }
        );
        secObserver.observe(introEl);
        secObserver.observe(bentoEl);
      } else if (bentoEl) {
        bentoEl.classList.add('is-revealed');
      }
    }

    // 4. Weather (Admin Custom City OR Automatic IP Detection + 15m cache)
    const weatherBar = document.getElementById('nguyenWeatherBar');
    if (weatherBar) {
      const configuredCity = (weatherBar.dataset.city || '').trim();
      const useAutoIp = !configuredCity || configuredCity.toLowerCase() === 'auto';
      const cacheKey = `nguyen_weather_v2_${useAutoIp ? 'auto' : configuredCity.toLowerCase()}`;
      const tempEl = document.getElementById('nguyenWeatherTemp');
      const condEl = document.getElementById('nguyenWeatherCond');
      const windEl = document.getElementById('nguyenWeatherWind');
      const iconEl = document.getElementById('nguyenWeatherIcon');
      const cityEl = document.getElementById('nguyenWeatherCity');

      const mapWeatherCode = (code: number): { label: string; icon: string } => {
        if (code === 0) return { label: 'Clear', icon: 'fa-solid fa-sun' };
        if (code <= 3) return { label: 'Cloudy', icon: 'fa-solid fa-cloud' };
        if (code === 45 || code === 48) return { label: 'Foggy', icon: 'fa-solid fa-smog' };
        if (code >= 51 && code <= 67) return { label: 'Rain', icon: 'fa-solid fa-cloud-rain' };
        if (code >= 71 && code <= 77) return { label: 'Snow', icon: 'fa-solid fa-snowflake' };
        if (code >= 80 && code <= 82) return { label: 'Showers', icon: 'fa-solid fa-cloud-showers-heavy' };
        if (code >= 95) return { label: 'Storm', icon: 'fa-solid fa-cloud-bolt' };
        return { label: 'Cloudy', icon: 'fa-solid fa-cloud' };
      };

      const applyWeather = (temp: number, wind: number, code: number, cityName: string) => {
        const info = mapWeatherCode(code);
        if (tempEl) tempEl.textContent = `${Math.round(temp)}°C`;
        if (windEl) windEl.textContent = `${Math.round(wind)} km/h`;
        if (condEl) condEl.textContent = info.label;
        if (iconEl) iconEl.className = `${info.icon} text-zinc-200`;
        if (cityEl && cityName) cityEl.textContent = cityName;
      };

      async function detectLocationByIp(): Promise<{ city: string; latitude: number; longitude: number } | null> {
        try {
          const r = await fetch('https://get.geojs.io/v1/ip/geo.json', { signal: AbortSignal.timeout(5000) });
          if (r.ok) {
            const j = (await r.json()) as { city?: string; region?: string; country?: string; latitude?: string; longitude?: string };
            const lat = parseFloat(j.latitude || '');
            const lon = parseFloat(j.longitude || '');
            const name = (j.city || j.region || j.country || '').trim();
            if (Number.isFinite(lat) && Number.isFinite(lon) && name) {
              return { city: name, latitude: lat, longitude: lon };
            }
          }
        } catch {}
        try {
          const r = await fetch('https://ipwho.is/', { signal: AbortSignal.timeout(5000) });
          if (r.ok) {
            const j = (await r.json()) as { success?: boolean; city?: string; region?: string; country?: string; latitude?: number; longitude?: number };
            const name = (j.city || j.region || j.country || '').trim();
            if (j.success !== false && typeof j.latitude === 'number' && typeof j.longitude === 'number' && name) {
              return { city: name, latitude: j.latitude, longitude: j.longitude };
            }
          }
        } catch {}
        return null;
      }

      (async () => {
        try {
          const cachedRaw = sessionStorage.getItem(cacheKey);
          if (cachedRaw) {
            const cached = JSON.parse(cachedRaw) as { ts: number; temp: number; wind: number; code: number; city: string };
            if (Date.now() - cached.ts < 15 * 60 * 1000) {
              applyWeather(cached.temp, cached.wind, cached.code, cached.city);
              return;
            }
          }

          let lat = 10.8231;
          let lon = 106.6297;
          let displayCity = useAutoIp ? 'Ho Chi Minh' : configuredCity;

          if (useAutoIp) {
            const detected = await detectLocationByIp();
            if (detected) {
              lat = detected.latitude;
              lon = detected.longitude;
              displayCity = detected.city;
            }
          } else {
            const geoRes = await fetch(
              `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(configuredCity)}&count=1&language=en&format=json`
            );
            const geo = (await geoRes.json()) as { results?: Array<{ latitude: number; longitude: number }> };
            const loc = geo.results?.[0];
            if (!loc) throw new Error('City not found');
            lat = loc.latitude;
            lon = loc.longitude;
          }

          const wxRes = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m`
          );
          const wx = (await wxRes.json()) as {
            current?: { temperature_2m: number; weather_code: number; wind_speed_10m: number };
          };
          if (wx.current) {
            const payload = {
              ts: Date.now(),
              temp: wx.current.temperature_2m,
              wind: wx.current.wind_speed_10m,
              code: wx.current.weather_code,
              city: displayCity
            };
            sessionStorage.setItem(cacheKey, JSON.stringify(payload));
            applyWeather(payload.temp, payload.wind, payload.code, payload.city);
          }
        } catch {
          applyWeather(28, 8, 2, useAutoIp ? 'Ho Chi Minh' : configuredCity);
        }
      })();
    }

    // 5. Live GitHub Profile Card (15m cache)
    const ghCard = document.getElementById('nguyenGithubCard');
    if (ghCard?.dataset.github) {
      const user = ghCard.dataset.github.trim();
      const cacheKey = `nguyen_gh_v2_${user.toLowerCase()}`;
      const avatarEl = document.getElementById('nguyenGithubAvatar') as HTMLImageElement | null;
      const nameEl = document.getElementById('nguyenGithubName');
      const followingEl = document.getElementById('nguyenGithubFollowing');
      const followersEl = document.getElementById('nguyenGithubFollowers');
      const reposEl = document.getElementById('nguyenGithubRepos');

      const applyGh = (d: { avatar_url?: string; name?: string; following?: number; followers?: number; public_repos?: number }) => {
        if (avatarEl && d.avatar_url) avatarEl.src = d.avatar_url;
        if (nameEl && d.name) nameEl.textContent = d.name;
        if (followingEl && d.following !== undefined) followingEl.textContent = String(d.following);
        if (followersEl && d.followers !== undefined) followersEl.textContent = String(d.followers);
        if (reposEl && d.public_repos !== undefined) reposEl.textContent = String(d.public_repos);
      };

      (async () => {
        try {
          const cachedRaw = sessionStorage.getItem(cacheKey);
          if (cachedRaw) {
            const cached = JSON.parse(cachedRaw) as { ts: number; data: Record<string, unknown> };
            if (Date.now() - cached.ts < 15 * 60 * 1000) {
              applyGh(cached.data as { avatar_url?: string; name?: string; following?: number; followers?: number; public_repos?: number });
              return;
            }
          }
          const res = await fetch(`https://api.github.com/users/${encodeURIComponent(user)}`);
          if (!res.ok) return;
          const data = (await res.json()) as { avatar_url?: string; name?: string; following?: number; followers?: number; public_repos?: number };
          sessionStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), data }));
          applyGh(data);
        } catch {}
      })();
    }

    // 6. Couple live counter OR About Me live date/clock (DD/MM/YYYY)
    const coupleCard = document.getElementById('nguyenCoupleCard');
    const sinceLabel = document.getElementById('nguyenCoupleSinceLabel');
    const todayDateEl = document.getElementById('nguyenTodayDate');
    const clockTimeEl = document.getElementById('nguyenClockTime');

    if (coupleCard) {
      const rawSince = (coupleCard.dataset.since || '2026-01-01').trim();
      let startDt = new Date(rawSince + 'T00:00:00');
      if (isNaN(startDt.getTime())) startDt = new Date('2026-01-01T00:00:00');
      if (sinceLabel) {
        const dd = String(startDt.getDate()).padStart(2, '0');
        const mm = String(startDt.getMonth() + 1).padStart(2, '0');
        sinceLabel.textContent = `since ${dd}/${mm}/${startDt.getFullYear()}`;
      }
      const dEl = document.getElementById('nguyenCoupleDays');
      const hEl = document.getElementById('nguyenCoupleHours');
      const mEl = document.getElementById('nguyenCoupleMins');
      const sEl = document.getElementById('nguyenCoupleSecs');

      const tickCouple = () => {
        const diff = Math.max(0, Date.now() - startDt.getTime());
        const totalSec = Math.floor(diff / 1000);
        const days = Math.floor(totalSec / 86400);
        const hours = Math.floor((totalSec % 86400) / 3600);
        const mins = Math.floor((totalSec % 3600) / 60);
        const secs = totalSec % 60;
        if (dEl) dEl.textContent = String(days);
        if (hEl) hEl.textContent = String(hours).padStart(2, '0');
        if (mEl) mEl.textContent = String(mins).padStart(2, '0');
        if (sEl) sEl.textContent = String(secs).padStart(2, '0');
      };
      tickCouple();
      setInterval(tickCouple, 1000);
    }

    if (todayDateEl || clockTimeEl) {
      const tickLocal = () => {
        const now = new Date();
        const dd = String(now.getDate()).padStart(2, '0');
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const yyyy = now.getFullYear();
        const hh = String(now.getHours()).padStart(2, '0');
        const mi = String(now.getMinutes()).padStart(2, '0');
        const ss = String(now.getSeconds()).padStart(2, '0');
        if (todayDateEl) todayDateEl.textContent = `${dd}/${mm}/${yyyy}`;
        if (clockTimeEl) clockTimeEl.textContent = `${hh}:${mi}:${ss}`;
      };
      tickLocal();
      setInterval(tickLocal, 1000);
    }
  }

  // ---- 5. CLASSIC SCROLL ANIMATIONS & EFFECTS ----
  function initScrollAnimations(): void {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -50px 0px' }
    );
    document.querySelectorAll('.glass-button, .social-icon-link').forEach((el) => observer.observe(el));
  }

  function initGlowEffect(): void {
    if (!profile.effects?.glowEffect) return;
    const card = document.querySelector<HTMLElement>('.profile-card');
    if (!card) return;
    card.addEventListener('mousemove', (e: MouseEvent) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty('--glow-x', `${x}px`);
      card.style.setProperty('--glow-y', `${y}px`);
      card.style.background = `radial-gradient(300px circle at ${x}px ${y}px, rgba(255, 255, 255, 0.045), transparent 60%), rgba(17, 19, 23, 0.62)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.background = '';
    });
  }

  function initNameEffect(): void {
    const nameEl = document.querySelector<HTMLElement>('.profile-name');
    if (!nameEl) return;
    const effect = profile.textEffects?.nameEffect || 'typewriter';
    const nameText = profile.name || 'Your Name';
    nameEl.textContent = '';
    nameEl.className = 'profile-name';
    if (effect === 'typewriter' && typeof Typewriter !== 'undefined') {
      new Typewriter(nameEl, {
        strings: [nameText],
        autoStart: true,
        loop: true,
        wrapperClassName: 'Typewriter__wrapper',
        cursorClassName: 'Typewriter__cursor',
        delay: 75,
        pauseFor: 3000,
        deleteSpeed: 40
      });
    } else {
      nameEl.textContent = nameText;
      nameEl.setAttribute('data-text', nameText);
      if (effect !== 'static') nameEl.classList.add(`effect-${effect}`);
    }
  }

  function initBioEffect(): void {
    const bioEl = document.querySelector<HTMLElement>('.profile-bio');
    if (!bioEl) return;
    const effect = profile.textEffects?.bioEffect || 'static';
    const bioText = profile.bio || '';
    if (!bioText) return;
    bioEl.className = 'profile-bio';
    if (effect === 'typewriter' && typeof Typewriter !== 'undefined') {
      bioEl.textContent = '';
      new Typewriter(bioEl, {
        strings: [bioText],
        autoStart: true,
        loop: false,
        delay: 30,
        cursor: '▌'
      });
    } else if (effect !== 'static') {
      bioEl.textContent = bioText;
      bioEl.classList.add(`bio-${effect}`);
    }
  }

  function initTitleEffect(): void {
    const fullTitle = profile.seo?.title || profile.name || 'Profile';
    const effect = profile.textEffects?.titleEffect || 'typewriter';
    document.title = fullTitle;
    if (effect === 'typewriter') {
      let charIndex = 0;
      let isDeleting = false;
      function step() {
        if (!isDeleting) {
          charIndex++;
          document.title = fullTitle.substring(0, charIndex);
          if (charIndex >= fullTitle.length) {
            setTimeout(() => { isDeleting = true; step(); }, 4000);
            return;
          }
          setTimeout(step, 100 + Math.random() * 50);
        } else {
          charIndex--;
          if (charIndex <= 1) {
            document.title = fullTitle.substring(0, 1);
            setTimeout(() => { isDeleting = false; charIndex = 1; step(); }, 800);
            return;
          }
          document.title = fullTitle.substring(0, charIndex);
          setTimeout(step, 40 + Math.random() * 20);
        }
      }
      setTimeout(() => { charIndex = 0; step(); }, 1500);
    } else if (effect === 'scrolling') {
      let scrollText = fullTitle + ' \u2014 ';
      setInterval(() => {
        scrollText = scrollText.substring(1) + scrollText[0];
        document.title = scrollText;
      }, 300);
    } else if (effect === 'blink') {
      let isVisible = true;
      setInterval(() => {
        document.title = isVisible ? fullTitle : '\u200E';
        isVisible = !isVisible;
      }, 1000);
    } else if (effect === 'bounce') {
      let i = 0;
      let dir = 1;
      setInterval(() => {
        const title = fullTitle.split('');
        if (title[i]) title[i] = title[i].toUpperCase();
        document.title = title.join('');
        i += dir;
        if (i >= title.length - 1 || i <= 0) dir *= -1;
      }, 250);
    }
  }

  // ---- 6. UNIFIED DISCORD PRESENCE (CLASSIC + NGUYEN) ----
  let discordActivityTimerInterval: ReturnType<typeof setInterval> | null = null;

  function resolveDiscordAssetUrl(asset?: string, applicationId?: string): string {
    if (!asset) return '';
    if (asset.startsWith('http://') || asset.startsWith('https://')) return asset;
    if (asset.startsWith('mp:avatars/')) return `https://cdn.discordapp.com/avatars/${asset.replace('mp:avatars/', '')}`;
    if (asset.startsWith('mp:external/')) {
      const match = asset.match(/^mp:external\/[^\/]+\/(https?)\/(.+)$/);
      if (match) return `${match[1]}://${match[2]}`;
      return `https://media.discordapp.net/external/${asset.replace('mp:external/', '')}`;
    }
    if (asset.startsWith('spotify:')) return `https://i.scdn.co/image/${asset.replace('spotify:', '')}`;
    if (applicationId) return `https://cdn.discordapp.com/app-assets/${applicationId}/${asset}.png`;
    return '';
  }

  function renderWithTwemoji(text: string): string {
    if (!text) return '';
    const emojiRegex =
      /([\uD800-\uDBFF][\uDC00-\uDFFF]|[☀-➿]|[︀-️]|[⌀-⏿]|[⃐-⃿]|[⭐-⭕]|[‼-⁉]|[™-ℹ]|[▪-◾]|[©®‼⁉™ℹ↔-↙↩-↪⌚-⌛⌨⏏⏩-⏳⏸-⏺Ⓜ▪-▫▶◀◻-◾☀-☄☎☑☔-☕☘☝☠☢-☣☦☮☯☸-☺♀♂♈-♓♠♣♥-♦♨♻♾-♿⚒-⚗⚙⚛-⚜⚠-⚡⚪-⚫⚰-⚱⚽-⚾⛄-⛅⛈⛎-⛏⛑⛓-⛔⛩-⛪⛰-⛵⛷-⛺⛽✂✅✈-✍✏✒✔✖✝✡✨✳-✴❄❇❌❎❓-❕❗❣-❤➕-➗➡➰➿⤴-⤵⬅-⬇⬛-⬜⭐⭕〰〽㊗㊙])/g;

    return text.replace(emojiRegex, (match) => {
      const codePoints: string[] = [];
      for (let i = 0; i < match.length; i++) {
        const code = match.codePointAt(i);
        if (code) {
          if (code !== 0xfe0f && code !== 0xfe0e) codePoints.push(code.toString(16));
          if (code > 0xffff) i++;
        }
      }
      if (codePoints.length === 0) return match;
      const hex = codePoints.join('-');
      return `<img class="twemoji" src="https://cdnjs.cloudflare.com/ajax/libs/twemoji/14.0.2/svg/${hex}.svg" alt="${match}">`;
    });
  }

  function formatDuration(ms: number): string {
    if (isNaN(ms) || ms < 0) ms = 0;
    const totalSecs = Math.floor(ms / 1000);
    const hours = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    if (hours > 0) return `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  interface LanyardActivity {
    type: number;
    name?: string;
    details?: string;
    state?: string;
    platform?: string;
    created_at?: number;
    application_id?: string;
    timestamps?: { start?: number; end?: number };
    assets?: { large_image?: string; large_text?: string; small_image?: string; small_text?: string };
    emoji?: { id?: string; name?: string; animated?: boolean };
    is_spotify?: boolean;
  }

  interface LanyardData {
    discord_status?: string;
    discord_user?: {
      username?: string;
      global_name?: string;
      display_name?: string;
      avatar?: string;
      public_flags?: number;
      premium_since?: string;
      primary_guild?: { tag?: string; badge?: string; identity_guild_id?: string; identity_enabled?: boolean } | null;
      clan?: { tag?: string; badge?: string; identity_guild_id?: string; identity_enabled?: boolean } | null;
      display_name_styles?: { font_id?: string };
      avatar_decoration_data?: { asset?: string } | null;
    };
    listening_to_spotify?: boolean;
    spotify?: {
      song?: string;
      artist?: string;
      album?: string;
      album_art_url?: string;
      timestamps?: { start?: number; end?: number };
    };
    activities?: LanyardActivity[];
  }

  async function initDiscordStatus(): Promise<string> {
    const card = document.getElementById('discordStatusCard');
    if (!card) return 'skipped';
    const userId = card.dataset.userid;
    if (!userId) return 'skipped';

    const avatarEl = document.getElementById('discordAvatar') as HTMLImageElement | null;
    const statusEl = document.getElementById('discordStatusIndicator');
    const nameEl = document.getElementById('discordName');
    const bioEl = document.getElementById('discordBio');
    const bubbleEl = document.getElementById('discordThoughtBubble');
    const activitySection = document.getElementById('discordActivitySection');
    const discordAvatarFrameEl = document.getElementById('discordAvatarFrame') as HTMLImageElement | null;

    const nguyenAvatarEl = document.getElementById('nguyenDiscordAvatar') as HTMLImageElement | null;
    const nguyenFrameEl = document.getElementById('nguyenDiscordFrame') as HTMLImageElement | null;
    const nguyenDotEl = document.getElementById('nguyenDiscordDot');
    const nguyenNameEl = document.getElementById('nguyenDiscordName');
    const nguyenTagEl = document.getElementById('nguyenDiscordTag');
    const discordGuildTagEl = document.getElementById('discordGuildTag');
    const nguyenBioEl = document.getElementById('nguyenDiscordBio');
    const nguyenActivityEl = document.getElementById('nguyenDiscordActivity');
    const nguyenActHeader = document.getElementById('nguyenActivityHeaderText');
    const nguyenActName = document.getElementById('nguyenActivityName');
    const nguyenActDetails = document.getElementById('nguyenActivityDetails');
    const nguyenActState = document.getElementById('nguyenActivityState');
    const nguyenActLargeImg = document.getElementById('nguyenActivityLargeImg') as HTMLImageElement | null;
    const nguyenActSmallImg = document.getElementById('nguyenActivitySmallImg') as HTMLImageElement | null;

    let initialRenderDone = false;
    let cachedProfileData: { user?: { banner?: string }; badges?: Array<{ icon?: string; description?: string }> } | null | undefined;

    async function fetchExtendedProfile() {
      if (cachedProfileData !== undefined) return cachedProfileData;
      try {
        const profileRes = await fetch(`https://dcdn.dstn.to/profile/${userId}`);
        if (profileRes.ok) {
          cachedProfileData = (await profileRes.json()) as {
            user?: { banner?: string };
            badges?: Array<{ icon?: string; description?: string }>;
          };
          return cachedProfileData;
        }
      } catch {}
      cachedProfileData = null;
      return null;
    }

    function renderPresence(data: LanyardData): void {
      if (!data || !data.discord_user) return;

      if (profile.discord?.fakeActivity?.enabled) {
        if (!data.activities) data.activities = [];
        data.activities = data.activities.filter((a) => a.type !== 0);
        const fa = profile.discord.fakeActivity;
        data.activities.push({
          type: 0,
          name: fa.name || '',
          details: fa.details || '',
          state: fa.state || '',
          timestamps: { start: Date.now() - 3600000 },
          application_id: fa.applicationId || '',
          assets: {
            large_image: fa.largeImage || '',
            large_text: fa.largeText || '',
            small_image: fa.smallImage || '',
            small_text: fa.smallText || ''
          }
        });
      }

      const user = data.discord_user;
      const defaultHeader = document.getElementById('defaultProfileHeader');
      if (card?.classList.contains('discord-as-header') && defaultHeader) {
        defaultHeader.style.display = 'none';
      }

      const CIRCUMFLEX_MAP: Record<string, { base: string; upper: boolean }> = {
        'ê': { base: 'e', upper: false },
        'Ê': { base: 'E', upper: true },
        'â': { base: 'a', upper: false },
        'Â': { base: 'A', upper: true },
        'ô': { base: 'o', upper: false },
        'Ô': { base: 'O', upper: true }
      };

      const renderOrbitronToonElement = (el: HTMLElement | null, text: string): void => {
        if (!el) return;
        const buildRun = () => {
          const frag = document.createDocumentFragment();
          for (const ch of String(text || '')) {
            const mapped = CIRCUMFLEX_MAP[ch];
            if (mapped) {
              const wrap = document.createElement('span');
              wrap.className = mapped.upper ? 'ndn-acc ndn-acc-cap' : 'ndn-acc';
              wrap.appendChild(document.createTextNode(mapped.base));
              const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
              svg.setAttribute('class', 'ndn-hat');
              svg.setAttribute('viewBox', '0 0 14 8');
              svg.setAttribute('aria-hidden', 'true');
              const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
              p.setAttribute('d', 'M2 6.5 L7 1.8 L12 6.5');
              svg.appendChild(p);
              wrap.appendChild(svg);
              frag.appendChild(wrap);
            } else {
              frag.appendChild(document.createTextNode(ch));
            }
          }
          return frag;
        };
        const strokeSpan = document.createElement('span');
        strokeSpan.className = 'ndn-stroke';
        strokeSpan.setAttribute('aria-hidden', 'true');
        strokeSpan.appendChild(buildRun());

        const fillSpan = document.createElement('span');
        fillSpan.className = 'ndn-fill';
        fillSpan.appendChild(buildRun());

        el.replaceChildren(strokeSpan, fillSpan);
      };

      const nameText = user.global_name || user.display_name || user.username || 'Discord User';
      const nameEffect = profile.textEffects?.nameEffect || 'static';
      if (!initialRenderDone && nameEl) {
        nameEl.textContent = '';
        nameEl.className = 'discord-name';
        if (user.display_name_styles?.font_id) {
          nameEl.style.fontFamily = `var(--discord-font-${user.display_name_styles.font_id})`;
        }
        if (nameEffect === 'typewriter' && typeof Typewriter !== 'undefined') {
          new Typewriter(nameEl, {
            strings: [nameText],
            autoStart: true,
            loop: true,
            wrapperClassName: 'Typewriter__wrapper',
            cursorClassName: 'Typewriter__cursor',
            delay: 75,
            pauseFor: 3000,
            deleteSpeed: 40
          });
        } else if (nameEffect === 'static') {
          renderOrbitronToonElement(nameEl, nameText);
        } else {
          nameEl.textContent = nameText;
          nameEl.setAttribute('data-text', nameText);
          nameEl.classList.add(`effect-${nameEffect}`);
        }
      }
      if (nguyenNameEl) {
        renderOrbitronToonElement(nguyenNameEl, nameText);
      }

      const renderGuildTag = (
        el: HTMLElement | null,
        guild?: { tag?: string; badge?: string; identity_guild_id?: string; identity_enabled?: boolean } | null
      ): void => {
        if (!el) return;
        if (!guild?.tag || guild.identity_enabled === false) {
          el.textContent = '';
          el.style.display = 'none';
          return;
        }
        const nodes: Node[] = [];
        if (guild.identity_guild_id && guild.badge) {
          const img = document.createElement('img');
          img.className = 'nguyen-guild-badge-icon';
          img.width = 14;
          img.height = 14;
          img.alt = '';
          img.decoding = 'async';
          const primarySrc = `https://cdn.discordapp.com/clan-badges/${guild.identity_guild_id}/${guild.badge}.png?size=64`;
          const fallbackSrc = `https://cdn.discordapp.com/guild-tag-badges/${guild.identity_guild_id}/${guild.badge}.png?size=64`;
          let triedFallback = false;
          img.addEventListener('error', () => {
            if (!triedFallback) {
              triedFallback = true;
              img.src = fallbackSrc;
            } else {
              img.remove();
            }
          });
          img.src = primarySrc;
          nodes.push(img);
        }
        const label = document.createElement('span');
        label.textContent = guild.tag;
        nodes.push(label);
        el.replaceChildren(...nodes);
        el.title = `Discord Server Tag: ${guild.tag}`;
        el.style.display = 'inline-flex';
      };

      const guild = user.primary_guild || user.clan || null;
      renderGuildTag(nguyenTagEl, guild);
      renderGuildTag(discordGuildTagEl, guild);

      const avatarHash = user.avatar;
      const discordAvatarUrl = avatarHash
        ? `https://cdn.discordapp.com/avatars/${userId}/${avatarHash}.${avatarHash.startsWith('a_') ? 'gif' : 'png'}?size=256`
        : 'https://cdn.discordapp.com/embed/avatars/0.png';

      if (avatarEl && avatarEl.src !== discordAvatarUrl) avatarEl.src = discordAvatarUrl;
      if (nguyenAvatarEl && nguyenAvatarEl.src !== discordAvatarUrl) nguyenAvatarEl.src = discordAvatarUrl;

      let discordAvatarFrameUrl = '';
      if (user.avatar_decoration_data?.asset) {
        discordAvatarFrameUrl = `https://cdn.discordapp.com/avatar-decoration-presets/${user.avatar_decoration_data.asset}.png?size=160&passthrough=true`;
      }

      if (discordAvatarFrameEl) {
        if (discordAvatarFrameUrl) {
          discordAvatarFrameEl.src = discordAvatarFrameUrl;
          discordAvatarFrameEl.style.display = 'block';
        } else {
          discordAvatarFrameEl.style.display = 'none';
        }
      }
      if (nguyenFrameEl) {
        if (discordAvatarFrameUrl) {
          nguyenFrameEl.src = discordAvatarFrameUrl;
          nguyenFrameEl.style.display = 'block';
        } else {
          nguyenFrameEl.style.display = 'none';
        }
      }

      if (card?.dataset.syncavatar === 'true') {
        const mainAvatar = document.getElementById('mainAvatar') as HTMLImageElement | null;
        if (mainAvatar && mainAvatar.src !== discordAvatarUrl) mainAvatar.src = discordAvatarUrl;

        const mainAvatarFrame = document.querySelector<HTMLImageElement>('.avatar-wrapper .avatar-frame');
        if (mainAvatarFrame) {
          if (discordAvatarFrameUrl) {
            mainAvatarFrame.src = discordAvatarFrameUrl;
            mainAvatarFrame.style.display = 'block';
          } else {
            mainAvatarFrame.style.display = 'none';
          }
        }

        const bannerWrapper = document.getElementById('discordCardBanner');
        const bannerImg = document.getElementById('discordCardBannerImg') as HTMLImageElement | null;
        if (bannerWrapper && bannerImg) {
          fetchExtendedProfile()
            .then((extData) => {
              const bannerHash = extData?.user?.banner;
              if (bannerHash) {
                const isGif = bannerHash.startsWith('a_');
                const nextSrc = `https://cdn.discordapp.com/banners/${userId}/${bannerHash}.${isGif ? 'gif' : 'png'}?size=1024`;
                if (bannerImg.src !== nextSrc) bannerImg.src = nextSrc;
                bannerWrapper.style.display = 'block';
                card.classList.add('has-banner');
              } else {
                bannerWrapper.style.display = 'none';
                card.classList.remove('has-banner');
              }
            })
            .catch(() => {
              bannerWrapper.style.display = 'none';
              card.classList.remove('has-banner');
            });
        }

        const favicon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
        if (favicon && favicon.href !== discordAvatarUrl) favicon.href = discordAvatarUrl;
      }

      const discordStatus = data.discord_status || 'offline';
      if (statusEl) statusEl.className = `discord-status-indicator ${discordStatus}`;
      if (nguyenDotEl) nguyenDotEl.className = `nguyen-status-dot ${discordStatus}`;

      let customStatusHTML = '';
      let activeStatusText = '';
      const activities = data.activities || [];
      const customStatus = activities.find((a) => a.type === 4);

      if (customStatus) {
        const text = customStatus.state || '';
        const parsedText = renderWithTwemoji(text);
        if (customStatus.emoji) {
          if (customStatus.emoji.id) {
            const ext = customStatus.emoji.animated ? 'gif' : 'png';
            customStatusHTML = `<img src="https://cdn.discordapp.com/emojis/${customStatus.emoji.id}.${ext}?size=32" alt="${customStatus.emoji.name || ''}"> <span>${parsedText}</span>`;
          } else if (customStatus.emoji.name) {
            customStatusHTML = `<span>${renderWithTwemoji(customStatus.emoji.name)} ${parsedText}</span>`;
          } else {
            customStatusHTML = `<span>${parsedText}</span>`;
          }
        } else if (text) {
          customStatusHTML = `<span>${parsedText}</span>`;
        }
      }

      if (bubbleEl) {
        if (customStatusHTML) {
          bubbleEl.innerHTML = customStatusHTML;
          bubbleEl.style.display = 'flex';
        } else {
          bubbleEl.style.display = 'none';
        }
      }

      let selectedActivity: LanyardActivity | undefined;
      if (data.listening_to_spotify && data.spotify) {
        selectedActivity = {
          type: 2,
          name: 'Spotify',
          details: data.spotify.song || '',
          state: `by ${data.spotify.artist || ''}`,
          assets: {
            large_image: data.spotify.album_art_url || '',
            large_text: data.spotify.album || ''
          },
          timestamps: data.spotify.timestamps,
          is_spotify: true
        };
      } else {
        const nonCustom = activities.filter((a) => a.type !== 4);
        for (const t of [0, 1, 2, 3, 5]) {
          selectedActivity = nonCustom.find((a) => a.type === t);
          if (selectedActivity) break;
        }
        if (!selectedActivity && nonCustom.length > 0) selectedActivity = nonCustom[0];
      }

      if (selectedActivity) {
        const actName = selectedActivity.name || '';
        if (selectedActivity.is_spotify || actName.toLowerCase() === 'spotify') {
          activeStatusText = `Listening to ${selectedActivity.details || 'Spotify'}`;
        } else if (selectedActivity.type === 0) activeStatusText = `Playing ${actName}`;
        else if (selectedActivity.type === 1) activeStatusText = `Streaming ${actName}`;
        else if (selectedActivity.type === 2) activeStatusText = `Listening to ${actName}`;
        else if (selectedActivity.type === 3) activeStatusText = `Watching ${actName}`;
        else if (selectedActivity.type === 5) activeStatusText = `Competing in ${actName}`;
        else activeStatusText = actName;
      } else if (customStatus?.state) {
        activeStatusText = customStatus.state;
      }

      if (bioEl) {
        if (activeStatusText) {
          bioEl.textContent = activeStatusText;
          bioEl.style.display = 'block';
        } else {
          bioEl.style.display = 'none';
        }
      }
      if (nguyenBioEl) {
        nguyenBioEl.textContent = activeStatusText || `@${user.username || 'discord'}`;
      }

      if (discordActivityTimerInterval) {
        clearInterval(discordActivityTimerInterval);
        discordActivityTimerInterval = null;
      }

      if (selectedActivity && activitySection && card?.dataset.showactivity === 'true') {
        const headerTextEl = document.getElementById('discordActivityHeaderText');
        const platformTagEl = document.getElementById('discordActivityPlatformTag');
        const platformIconEl = document.getElementById('discordActivityPlatformIcon');
        const actNameEl = document.getElementById('discordActivityName');
        const actDetailsEl = document.getElementById('discordActivityDetails');
        const actStateEl = document.getElementById('discordActivityState');
        const actExtraEl = document.getElementById('discordActivityExtra');
        const largeImgEl = document.getElementById('discordActivityLargeImg') as HTMLImageElement | null;
        const smallImgEl = document.getElementById('discordActivitySmallImg') as HTMLImageElement | null;
        const timeEl = document.getElementById('discordActivityTime');
        const timerSpan = document.getElementById('discordActivityTimer');
        const progressWrapper = document.getElementById('discordActivityProgressWrapper');
        const progressFill = document.getElementById('discordActivityProgressFill');
        const currentTimeEl = document.getElementById('discordActivityCurrentTime');
        const totalTimeEl = document.getElementById('discordActivityTotalTime');

        const actName = selectedActivity.name || '';
        const isSpotify = selectedActivity.is_spotify || actName.toLowerCase() === 'spotify';
        const rawName = selectedActivity.name || nameText;
        const upperName = rawName.toUpperCase();

        const activityHeaderLabel = isSpotify
          ? 'LISTENING TO SPOTIFY'
          : selectedActivity.type === 2
          ? `LISTENING TO ${upperName}`
          : selectedActivity.type === 1
          ? `STREAMING ${upperName}`
          : selectedActivity.type === 3
          ? `WATCHING ${upperName}`
          : selectedActivity.type === 5
          ? `COMPETING IN ${upperName}`
          : `PLAYING ${upperName}`;

        if (headerTextEl) headerTextEl.textContent = activityHeaderLabel;
        if (nguyenActHeader) nguyenActHeader.textContent = activityHeaderLabel;

        if (platformTagEl && platformIconEl) {
          const platform = selectedActivity.platform || '';
          if (platform === 'meta_quest' || platform === 'quest' || platform === 'oculus') {
            platformIconEl.className = 'fa-brands fa-meta';
            platformTagEl.title = 'Meta Quest';
            platformTagEl.style.display = 'inline-flex';
          } else if (platform === 'ps5' || platform === 'ps4' || platform === 'playstation') {
            platformIconEl.className = 'fa-brands fa-playstation';
            platformTagEl.title = 'PlayStation';
            platformTagEl.style.display = 'inline-flex';
          } else if (platform === 'xbox') {
            platformIconEl.className = 'fa-brands fa-xbox';
            platformTagEl.title = 'Xbox';
            platformTagEl.style.display = 'inline-flex';
          } else {
            platformTagEl.style.display = 'none';
          }
        }

        const assets = selectedActivity.assets || {};
        const appId = selectedActivity.application_id || '';

        const mainTitleHtml = isSpotify
          ? renderWithTwemoji(selectedActivity.details || 'Spotify')
          : renderWithTwemoji(selectedActivity.details || selectedActivity.name || '');
        const subDetailsHtml = isSpotify
          ? renderWithTwemoji(selectedActivity.state || '')
          : renderWithTwemoji(selectedActivity.details ? selectedActivity.state || '' : '');
        const extraLine = isSpotify
          ? assets.large_text
            ? `on ${assets.large_text}`
            : ''
          : assets.large_text || (!selectedActivity.details ? selectedActivity.state || '' : '');
        const subStateHtml = renderWithTwemoji(extraLine);

        if (actNameEl) actNameEl.innerHTML = mainTitleHtml;
        if (actDetailsEl) {
          actDetailsEl.innerHTML = subDetailsHtml;
          actDetailsEl.style.display = subDetailsHtml ? 'block' : 'none';
        }
        if (actStateEl) {
          actStateEl.innerHTML = subStateHtml;
          actStateEl.style.display = subStateHtml ? 'block' : 'none';
        }
        if (actExtraEl) actExtraEl.style.display = 'none';

        if (nguyenActName) nguyenActName.innerHTML = mainTitleHtml;
        if (nguyenActDetails) {
          nguyenActDetails.innerHTML = subDetailsHtml;
          nguyenActDetails.style.display = subDetailsHtml ? 'block' : 'none';
        }
        if (nguyenActState) {
          nguyenActState.innerHTML = subStateHtml;
          nguyenActState.style.display = subStateHtml ? 'block' : 'none';
        }

        const largeUrl = resolveDiscordAssetUrl(assets.large_image, appId);
        [largeImgEl, nguyenActLargeImg].forEach((img) => {
          if (!img) return;
          if (largeUrl) {
            img.src = largeUrl;
            img.style.display = 'block';
          } else {
            img.style.display = 'none';
          }
        });

        const smallUrl = resolveDiscordAssetUrl(assets.small_image, appId);
        [smallImgEl, nguyenActSmallImg].forEach((img) => {
          if (!img) return;
          if (smallUrl) {
            img.src = smallUrl;
            img.style.display = 'block';
          } else {
            img.style.display = 'none';
          }
        });

        const hasStart = selectedActivity.timestamps?.start;
        const hasEnd = selectedActivity.timestamps?.end;
        const hasCreatedAt = selectedActivity.created_at;

        if (hasStart && hasEnd && progressWrapper && progressFill && currentTimeEl && totalTimeEl) {
          if (timeEl) timeEl.style.display = 'none';
          progressWrapper.style.display = 'flex';
          const start = hasStart;
          const end = hasEnd;
          const total = Math.max(1, end - start);
          const updateProgressBar = () => {
            const current = Math.max(0, Math.min(Date.now() - start, total));
            const percent = Math.min(100, Math.max(0, (current / total) * 100));
            progressFill.style.width = `${percent}%`;
            currentTimeEl.textContent = formatDuration(current);
            totalTimeEl.textContent = formatDuration(total);
          };
          updateProgressBar();
          discordActivityTimerInterval = setInterval(updateProgressBar, 1000);
        } else if (timeEl && timerSpan && (hasStart || hasEnd || hasCreatedAt)) {
          if (progressWrapper) progressWrapper.style.display = 'none';
          timeEl.style.display = 'flex';
          const updateTimer = () => {
            const now = Date.now();
            if (hasEnd) {
              const rem = hasEnd - now;
              timerSpan.textContent = rem > 0 ? `${formatDuration(rem)} left` : '00:00 left';
            } else {
              const start = hasStart || hasCreatedAt || now;
              timerSpan.textContent = `${formatDuration(now - start)} elapsed`;
            }
          };
          updateTimer();
          discordActivityTimerInterval = setInterval(updateTimer, 1000);
        } else {
          if (timeEl) timeEl.style.display = 'none';
          if (progressWrapper) progressWrapper.style.display = 'none';
        }

        activitySection.style.display = 'flex';
        if (nguyenActivityEl) nguyenActivityEl.style.display = 'block';
      } else {
        if (activitySection) activitySection.style.display = 'none';
        if (nguyenActivityEl) nguyenActivityEl.style.display = 'none';
      }

      if (card) card.style.display = 'flex';
      initialRenderDone = true;
    }

    async function updateBadges(data: LanyardData): Promise<void> {
      const badgesContainer = document.getElementById('discordBadges');
      const nguyenBadgesContainer = document.getElementById('nguyenDiscordBadges');
      if ((!badgesContainer && !nguyenBadgesContainer) || !data.discord_user) return;

      const extProfile = await fetchExtendedProfile();
      const extBadges = extProfile && Array.isArray(extProfile.badges) ? extProfile.badges : [];
      const badgesHtml: string[] = [];

      if (extBadges.length > 0) {
        extBadges.forEach((b) => {
          badgesHtml.push(
            `<div class="discord-badge-wrapper" data-tooltip="${(b.description || '').replace(/"/g, '&quot;')}"><img src="https://cdn.discordapp.com/badge-icons/${b.icon}.png" alt="${b.description || 'Badge'}" class="discord-badge-icon"></div>`
          );
        });
      }

      if (badgesHtml.length === 0) {
        const user = data.discord_user;
        const flags = user.public_flags || 0;
        const badgeMap = [
          { flag: 1 << 0, name: 'Discord Staff', icon: 'https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/staff.png' },
          { flag: 1 << 1, name: 'Partnered Server Owner', icon: 'https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/partner.png' },
          { flag: 1 << 2, name: 'HypeSquad Events', icon: 'https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/hypesquad_events.png' },
          { flag: 1 << 3, name: 'Bug Hunter Level 1', icon: 'https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/bug_hunter_level_1.png' },
          { flag: 1 << 6, name: 'House Bravery', icon: 'https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/hypesquad_bravery.png' },
          { flag: 1 << 7, name: 'House Brilliance', icon: 'https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/hypesquad_brilliance.png' },
          { flag: 1 << 8, name: 'House Balance', icon: 'https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/hypesquad_balance.png' },
          { flag: 1 << 9, name: 'Early Supporter', icon: 'https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/early_supporter.png' },
          { flag: 1 << 14, name: 'Bug Hunter Level 2', icon: 'https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/bug_hunter_level_2.png' },
          { flag: 1 << 17, name: 'Early Verified Bot Developer', icon: 'https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/early_verified_bot_developer.png' },
          { flag: 1 << 18, name: 'Discord Certified Moderator', icon: 'https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/discord_certified_moderator.png' },
          { flag: 1 << 22, name: 'Active Developer', icon: 'https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/active_developer.png' }
        ];
        badgeMap.forEach((b) => {
          if ((flags & b.flag) === b.flag) {
            badgesHtml.push(
              `<div class="discord-badge-wrapper" data-tooltip="${b.name.replace(/"/g, '&quot;')}"><img src="${b.icon}" alt="${b.name}" class="discord-badge-icon"></div>`
            );
          }
        });
        if (user.premium_since) {
          badgesHtml.push(
            `<div class="discord-badge-wrapper" data-tooltip="Nitro"><img src="https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/nitro.png" alt="Nitro" class="discord-badge-icon"></div>`
          );
        }
      }

      const markup = badgesHtml.join('');
      if (badgesContainer) badgesContainer.innerHTML = markup;
      if (nguyenBadgesContainer) nguyenBadgesContainer.innerHTML = markup;
    }

    function initLanyardWebSocket(): void {
      let socket: WebSocket | null = null;
      let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
      let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

      function connect() {
        if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
        try {
          socket = new WebSocket('wss://api.lanyard.rest/socket');
        } catch {
          return;
        }
        socket.onmessage = (event: MessageEvent<string>) => {
          try {
            const message = JSON.parse(event.data) as { op: number; t?: string; d?: LanyardData & { heartbeat_interval?: number } };
            if (message.op === 1) {
              const interval = message.d?.heartbeat_interval || 30000;
              if (heartbeatTimer) clearInterval(heartbeatTimer);
              heartbeatTimer = setInterval(() => {
                if (socket && socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ op: 3 }));
              }, interval);
              socket?.send(JSON.stringify({ op: 2, d: { subscribe_to_id: userId } }));
            } else if (message.op === 0 && (message.t === 'INIT_STATE' || message.t === 'PRESENCE_UPDATE') && message.d) {
              renderPresence(message.d);
            }
          } catch {}
        };
        socket.onclose = () => {
          if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null; }
          if (!reconnectTimer && !document.hidden) reconnectTimer = setTimeout(connect, 5000);
        };
        socket.onerror = () => socket?.close();
      }

      connect();
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && (!socket || socket.readyState === WebSocket.CLOSED)) connect();
      });
    }

    try {
      const res = await fetch(`https://api.lanyard.rest/v1/users/${userId}`);
      if (!res.ok) throw new Error('Failed to fetch Discord status');
      const json = (await res.json()) as { success?: boolean; data?: LanyardData };
      if (!json.success || !json.data) throw new Error('Invalid Lanyard data');
      renderPresence(json.data);
      void updateBadges(json.data);
      initLanyardWebSocket();
      return 'complete';
    } catch {
      if (nameEl) nameEl.textContent = 'Discord Status Unavailable';
      if (bioEl) bioEl.textContent = 'User might not be in Lanyard server';
      card.style.display = 'flex';
      return 'skipped';
    }
  }

  // ---- 7. ANALYTICS & UTILITY BAR ----
  function initAnalyticsTracking(): void {
    try {
      fetch('/api/analytics/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event_type: 'pageview',
          path: window.location.pathname,
          referrer: document.referrer || ''
        })
      }).catch(() => {});

      document.addEventListener('click', (e: MouseEvent) => {
        const target = e.target as HTMLElement | null;
        const link = target?.closest<HTMLAnchorElement>('a[href]');
        if (!link) return;
        const href = link.getAttribute('href');
        if (!href || href.startsWith('#') || href.startsWith('javascript:')) return;
        const trackName = link.dataset.trackName || link.getAttribute('title') || link.innerText.trim() || href;
        fetch('/api/analytics/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            event_type: 'click',
            target: `${trackName} (${href})`,
            path: window.location.pathname,
            referrer: document.referrer || ''
          })
        }).catch(() => {});
      });
    } catch {}
  }

  function initUtilityBar(): void {
    const dtEl = document.getElementById('liveDateTime');
    const copyBtn = document.getElementById('copyProfileUrlBtn');
    const toastEl = document.getElementById('siteToast');

    function updateClock() {
      if (!dtEl) return;
      const now = new Date();
      const dd = String(now.getDate()).padStart(2, '0');
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const yyyy = now.getFullYear();
      const hh = String(now.getHours()).padStart(2, '0');
      const mi = String(now.getMinutes()).padStart(2, '0');
      dtEl.textContent = `${dd}/${mm}/${yyyy} · ${hh}:${mi}`;
    }
    if (dtEl) {
      updateClock();
      setInterval(updateClock, 15000);
    }

    function showSiteToast(msg: string) {
      if (!toastEl) return;
      toastEl.textContent = msg;
      toastEl.classList.add('show');
      setTimeout(() => toastEl.classList.remove('show'), 2200);
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        navigator.clipboard
          .writeText(window.location.href)
          .then(() => showSiteToast('Đã sao chép liên kết!'))
          .catch(() => showSiteToast('Không thể sao chép liên kết'));
      });
    }

    document.addEventListener('keydown', (e: KeyboardEvent) => {
      const active = document.activeElement;
      if (active && ['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName)) return;
      if (active?.getAttribute('role') === 'slider') return;
      const overlay = document.getElementById('welcomeOverlay');
      if (overlay && !overlay.classList.contains('is-done') && !overlay.classList.contains('is-scattering')) {
        return;
      }
      if (e.code === 'Space') {
        const playBtn = document.getElementById('musicToggle');
        if (playBtn) {
          e.preventDefault();
          playBtn.click();
        }
      } else if (e.code === 'ArrowRight') {
        document.getElementById('musicNext')?.click();
      } else if (e.code === 'ArrowLeft') {
        document.getElementById('musicPrev')?.click();
      }
    });
  }

  function initAboutMascot(): void {
    const btn = document.getElementById('nguyenMascotBtn') as HTMLButtonElement | null;
    const video = document.getElementById('nguyenMascotVideo') as HTMLVideoElement | null;
    const soundBadge = document.getElementById('nguyenMascotSound');
    const soundIcon = soundBadge?.querySelector('i');
    const stage = btn?.closest('.nguyen-about-stage') as HTMLElement | null;
    if (!btn || !video || !stage) return;

    const MASCOT_VOLUME = 0.05;
    const STORAGE_KEY = 'nguyen_mascot_x_ratio';
    const PAD = 8;

    video.volume = MASCOT_VOLUME;
    video.muted = true;
    video.play().catch(() => {});

    const syncSoundState = () => {
      const unmuted = !video.muted;
      btn.classList.toggle('is-unmuted', unmuted);
      btn.setAttribute('aria-pressed', String(unmuted));
      btn.setAttribute('aria-label', unmuted ? 'Tắt âm thanh linh vật' : 'Bật âm thanh linh vật');
      btn.setAttribute(
        'title',
        unmuted ? 'Bấm để tắt âm thanh · Kéo ngang để di chuyển' : 'Bấm để bật âm thanh · Kéo ngang để di chuyển'
      );
      if (soundIcon) {
        soundIcon.className = unmuted ? 'fa-solid fa-volume-high' : 'fa-solid fa-volume-xmark';
      }
    };

    let currentRatio: number | null = null;
    const getBounds = () => {
      const stageW = stage.clientWidth;
      const btnW = btn.offsetWidth || 108;
      const minLeft = PAD;
      const maxLeft = Math.max(minLeft, stageW - btnW - PAD);
      return { minLeft, maxLeft };
    };

    const applyRatio = (ratio: number) => {
      const { minLeft, maxLeft } = getBounds();
      const clamped = Math.max(0, Math.min(1, ratio));
      const leftPx = minLeft + clamped * (maxLeft - minLeft);
      btn.style.left = `${leftPx}px`;
      btn.style.right = 'auto';
      currentRatio = clamped;
    };

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw !== null) {
        const parsed = parseFloat(raw);
        if (!Number.isNaN(parsed)) {
          applyRatio(parsed);
        }
      }
    } catch {}

    window.addEventListener('resize', () => {
      if (currentRatio !== null) applyRatio(currentRatio);
    });

    let activePointerId: number | null = null;
    let startX = 0;
    let lastX = 0;
    let startLeft = 0;
    let moved = false;
    let suppressClick = false;
    let tiltResetTimer: ReturnType<typeof setTimeout> | null = null;

    btn.addEventListener('pointerdown', (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      activePointerId = e.pointerId;
      startX = e.clientX;
      lastX = e.clientX;
      moved = false;
      const stageRect = stage.getBoundingClientRect();
      const btnRect = btn.getBoundingClientRect();
      startLeft = btnRect.left - stageRect.left;
      if (btn.setPointerCapture) {
        try { btn.setPointerCapture(e.pointerId); } catch {}
      }
    });

    btn.addEventListener('pointermove', (e: PointerEvent) => {
      if (activePointerId === null || e.pointerId !== activePointerId) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) <= 5) return;

      if (!moved) {
        moved = true;
        btn.classList.add('is-dragging');
      }

      const { minLeft, maxLeft } = getBounds();
      const clampedLeft = Math.max(minLeft, Math.min(maxLeft, startLeft + dx));
      btn.style.left = `${clampedLeft}px`;
      btn.style.right = 'auto';

      const span = maxLeft - minLeft;
      currentRatio = span > 0 ? (clampedLeft - minLeft) / span : 1;

      const vel = Math.max(-7, Math.min(7, (e.clientX - lastX) * 0.45));
      lastX = e.clientX;
      btn.style.setProperty('--mascot-tilt', `${vel.toFixed(2)}deg`);
      if (tiltResetTimer) clearTimeout(tiltResetTimer);
      tiltResetTimer = setTimeout(() => {
        btn.style.setProperty('--mascot-tilt', '0deg');
      }, 90);
    });

    const endDrag = (e: PointerEvent) => {
      if (activePointerId === null || e.pointerId !== activePointerId) return;
      activePointerId = null;
      if (btn.releasePointerCapture) {
        try { btn.releasePointerCapture(e.pointerId); } catch {}
      }
      if (tiltResetTimer) {
        clearTimeout(tiltResetTimer);
        tiltResetTimer = null;
      }
      btn.style.setProperty('--mascot-tilt', '0deg');
      btn.classList.remove('is-dragging');

      if (moved) {
        suppressClick = true;
        setTimeout(() => { suppressClick = false; }, 0);
        if (currentRatio !== null) {
          try { localStorage.setItem(STORAGE_KEY, String(currentRatio)); } catch {}
        }
      }
    };

    btn.addEventListener('pointerup', endDrag);
    btn.addEventListener('pointercancel', endDrag);

    let popTimer: ReturnType<typeof setTimeout> | null = null;
    btn.addEventListener('click', () => {
      if (suppressClick) {
        suppressClick = false;
        return;
      }
      const nextUnmuted = video.muted;
      video.muted = !nextUnmuted;
      if (nextUnmuted) {
        video.volume = MASCOT_VOLUME;
        video.play().catch(() => {});
      }
      syncSoundState();
      btn.classList.add('is-pop');
      if (popTimer) clearTimeout(popTimer);
      popTimer = setTimeout(() => btn.classList.remove('is-pop'), 180);
    });

    syncSoundState();
  }

  document.addEventListener('DOMContentLoaded', () => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);

    const layout = document.body.dataset.layout === 'classic' ? 'classic' : 'nguyen';
    document.documentElement.classList.toggle('layout-nguyen', layout === 'nguyen');

    initAnalyticsTracking();
    aiBuildCtrl = initSwarmCursorsEffect();
    initUtilityBar();
    initNguyenWidgets();
    initAboutMascot();

    if (profile.effects?.particles || profile.background?.particles) {
      initParticles();
    }
    initMusicPlayer();
    initScrollAnimations();
    initGlowEffect();
    initNameEffect();
    initBioEffect();
    initTitleEffect();
    void initDiscordStatus();
    initWelcomeGate();
  });

  window.addEventListener('pageshow', () => {
    if (document.body.classList.contains('awaiting-enter')) {
      window.scrollTo(0, 0);
      window.dispatchEvent(new Event('scroll'));
    }
  });
})();
