import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
	plugins: [
		preact({
			prerender: {
				enabled: true,
				renderTarget: '#app',
				additionalPrerenderRoutes: ['/404'],
				previewMiddlewareEnabled: true,
				previewMiddlewareFallback: '/404',
			},
		}),
		VitePWA({
			registerType: 'autoUpdate',
			injectRegister: 'auto', // Allows Vite to handle the lifecycle injection automatically
			manifest: {
				name: 'My Preact PWA App',
				short_name: 'PreactPWA',
				description: 'Testing my Preact PWA integration',
				theme_color: '#007acc',
				background_color: '#ffffff',
				display: 'standalone',
				start_url: '/lists', // Standard absolute root
				scope: '/',		 // Standard absolute root
				icons: [
					{
						src: '/pwa-192x192.png', // Add leading slashes to prevent path nesting issues
						sizes: '192x192',
						type: 'image/png'
					},
					{
						src: '/pwa-512x512.png',
						sizes: '512x512',
						type: 'image/png'
					}
				]
			},
			devOptions: {
				enabled: true // Keeps the service worker active even during local testing
			}
		})
	],
esbuild: {
    // Schließt normale TS/TSX/JSX-Dateien UND das datepicker-Paket ein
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
});
