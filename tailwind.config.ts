import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        bg: 'var(--color-bg)',
        card: 'var(--color-card)',
        ink: 'var(--color-ink)',
        muted: 'var(--color-muted)',
        glow: 'var(--color-glow)',
        'silver-green': 'var(--color-silver-green)',
        'emerald-accent': 'var(--color-emerald-accent)',
        border: 'var(--color-border)',
      },
      fontFamily: {
        sans: ['var(--font-space-grotesk)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-jetbrains-mono)', 'ui-monospace', 'monospace'],
      },
      animation: {
        'flicker-27': 'flicker27 4.2s infinite',
        'pulse-glow': 'pulseGlow 3s ease-in-out infinite',
      },
      keyframes: {
        flicker27: {
          '0%, 19%, 21%, 23%, 25%, 54%, 56%, 100%': {
            opacity: '1',
            textShadow: '0 0 14px rgba(57,255,136,0.7), 0 0 32px rgba(57,255,136,0.35)',
          },
          '20%, 24%, 55%': {
            opacity: '0.45',
            textShadow: 'none',
          },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 12px rgba(57,255,136,0.22)' },
          '50%': { boxShadow: '0 0 26px rgba(57,255,136,0.45)' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
