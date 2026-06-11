export interface Channel {
  id: string;
  name: string;
  url: string;
  logo: string;
  category: string;
}

export type PlaybackState = 'idle' | 'loading' | 'playing' | 'error';

export interface ThemeColors {
  bg: string;
  text: string;
  primary: string;
  primaryHover: string;
  surface: string;
  surfaceMuted: string;
  glow: string;
  border: string;
}
