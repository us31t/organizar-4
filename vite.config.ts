import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ command }) => ({
	plugins: [
		preact({
			prerender: {
				enabled: command === 'build',
				renderTarget: '#app',
				additionalPrerenderRoutes: ['/404'],
				previewMiddlewareEnabled: command === 'build',
				previewMiddlewareFallback: '/404',
			},
		}),
		VitePWA({
			registerType: 'autoUpdate',
			injectRegister: 'auto',
			manifest: {
				name: 'Organizar',
				short_name: 'Organizar',
				description: 'A simple todo app',
				theme_color: '#007acc',
				background_color: '#ffffff',
				display: 'standalone',
				start_url: '/',
				scope: '/',
				icons: [
					{
						src: '/pwa-192x192.png',
						sizes: '192x192',
						type: 'image/png',
					},
					{
						src: '/pwa-512x512.png',
						sizes: '512x512',
						type: 'image/png',
					},
				],
			},
			workbox: {
				navigateFallbackDenylist: [/^\/api/],
			},
			devOptions: {
				enabled: true,
				navigateFallbackAllowlist: [/^\/$/],
			},
		}),
	],
	server: {
		proxy: {
			'/api': {
				target: 'http://127.0.0.1:8080',
				changeOrigin: true,
			},
		},
	},
	esbuild: {
		include: /\.(tsx?|jsx)$|node_modules\/@preachjs\/datepicker\/.*\.js$/,
		exclude: [],
	},
	optimizeDeps: {
		esbuildOptions: {
			loader: {
				'.js': 'jsx',
			},
			jsx: 'automatic',
			jsxImportSource: 'preact',
		},
	},
}));
