/** @type {import('tailwindcss').Config} */
export default {
	content: ['./index.html', './src/**/*.{js,jsx}'],
	theme: {
		extend: {
			colors: {
				accent: {
					DEFAULT: '#6C5CE7',
					light: '#a29bfe',
					dark: '#4a3fb5',
					glow: 'rgba(108, 92, 231, 0.15)',
				},
				surface: {
					DEFAULT: '#1a1a2e',
					card: '#222240',
					hover: '#2a2a4a',
					border: '#333360',
				},
				text: {
					primary: '#F5F5F0',
					secondary: '#9B9BB0',
					muted: '#6B6B80',
				},
			},
			fontFamily: {
				sans: ['Inter', 'system-ui', 'sans-serif'],
				mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
			},
			borderRadius: {
				'2xl': '1rem',
				'3xl': '1.5rem',
			},
			boxShadow: {
				card: '0 2px 8px rgba(0,0,0,0.3)',
				'card-hover': '0 8px 24px rgba(0,0,0,0.4)',
				glow: '0 0 20px rgba(108, 92, 231, 0.2)',
			},
		},
	},
	plugins: [],
}
