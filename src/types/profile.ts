export interface SongItem {
  title: string;
  artist: string;
  src: string;
  avatar: string;
  lyrics?: string;
  lyricsOffset?: number;
}

export interface SocialItem {
  name: string;
  url: string;
  icon: string;
  color?: string;
}

export interface LinkItem {
  title: string;
  url: string;
  icon?: string;
  color?: string;
}

export interface FakeActivityConfig {
  enabled?: boolean;
  name?: string;
  applicationId?: string;
  details?: string;
  state?: string;
  largeImage?: string;
  largeText?: string;
  smallImage?: string;
  smallText?: string;
}

export interface DiscordConfig {
  userId?: string;
  enabled?: boolean;
  syncAvatar?: boolean;
  replaceHeader?: boolean;
  showActivity?: boolean;
  fakeActivity?: FakeActivityConfig;
}

export interface BackgroundConfig {
  type?: 'video' | 'image' | 'gradient' | string;
  src?: string;
  overlay?: boolean;
  overlayOpacity?: number;
  blur?: number;
  particles?: boolean;
  animatedGradient?: boolean;
}

export interface MusicConfig {
  enabled?: boolean;
  autoplay?: boolean;
  volume?: number;
  src?: string;
  title?: string;
  artist?: string;
  lyrics?: string;
  playlist?: SongItem[];
}

export interface SeoConfig {
  title?: string;
  description?: string;
  keywords?: string;
  siteUrl?: string;
  ogName?: string;
  embedColor?: string;
  ogBackground?: string;
}

export interface WelcomeScreenConfig {
  enabled?: boolean;
  title?: string;
  subtitle?: string;
}

export interface TextEffectsConfig {
  nameEffect?: string;
  nameFont?: string;
  bioEffect?: string;
  titleEffect?: string;
}

export interface EffectsConfig {
  snowfall?: boolean;
  particles?: boolean;
  glowEffect?: boolean;
  matrixRain?: boolean;
  animatedGradient?: boolean;
}

export interface NguyenCoupleConfig {
  enabled?: boolean;
  since?: string;
  leftName?: string;
  leftHandle?: string;
  leftAvatar?: string;
  rightName?: string;
  rightHandle?: string;
  rightAvatar?: string;
  quote?: string;
}

export interface NguyenSkillsConfig {
  frontend?: string[];
  backend?: string[];
  tools?: string[];
}

export interface NguyenThemeConfig {
  city?: string;
  tagline?: string;
  githubUsername?: string;
  couple?: NguyenCoupleConfig;
  skills?: NguyenSkillsConfig;
}

export interface ThemeConfig {
  layout?: 'classic' | 'nguyen';
  style?: string;
  animation?: boolean;
  fontFamily?: string;
  accentColor?: string;
  borderRadius?: number;
  primaryColor?: string;
  secondaryColor?: string;
}

export interface ProfileData {
  name?: string;
  username?: string;
  bio?: string;
  quote?: string;
  avatar?: string;
  avatarDecor?: string;
  banner?: string;
  socials?: SocialItem[];
  links?: LinkItem[];
  discord?: DiscordConfig;
  background?: BackgroundConfig;
  music?: MusicConfig;
  theme?: ThemeConfig;
  effects?: EffectsConfig;
  textEffects?: TextEffectsConfig;
  seo?: SeoConfig;
  welcomeScreen?: WelcomeScreenConfig;
  nguyen?: NguyenThemeConfig;
}
