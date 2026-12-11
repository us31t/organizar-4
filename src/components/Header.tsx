import { useLocation } from 'preact-iso';
import { useTheme } from './ThemeToggle';
import { exportToMarkdown, importFromMarkdown } from '../pages/GridView/taskMarkdown';

export function Header() {
	const { url } = useLocation();
	const { isDark, toggleTheme } = useTheme();

	// Exportiert die Daten und stößt einen Browser-Download an
	const handleExport = async () => {
		try {
			const markdown = await exportToMarkdown();
			const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8;' });
			const url = URL.createObjectURL(blob);
			
			const link = document.createElement('a');
			link.href = url;
			link.download = `aufgaben-export-${new Date().toISOString().split('T')[0]}.md`;
			
			document.body.appendChild(link);
			link.click();
			
			document.body.removeChild(link);
			URL.revokeObjectURL(url);
		} catch (error) {
			console.error('Export fehlgeschlagen:', error);
			alert('Fehler beim Exportieren der Daten.');
		}
	};

	// Öffnet den Dateidialog, liest die Markdown-Datei und importiert sie
	const handleImport = async () => {
		try {
			// Erstellt ein verstecktes File-Input-Element für maximale Browser-Kompatibilität
			const input = document.createElement('input');
			input.type = 'file';
			input.accept = '.md,.txt';

			input.onchange = async (e) => {
				const file = (e.target as HTMLInputElement).files?.[0];
				if (!file) return;

				const reader = new FileReader();
				reader.onload = async (evt) => {
					const text = evt.target?.result;
					if (typeof text === 'string') {
						await importFromMarkdown(text);
						alert('Import erfolgreich abgeschlossen! Bitte lade die Seite neu.');
						// Optional: window.location.reload(); um die UI direkt zu aktualisieren
					}
				};
				reader.readAsText(file);
			};

			input.click();
		} catch (error) {
			console.error('Import fehlgeschlagen:', error);
			alert('Fehler beim Importieren der Datei.');
		}
	};

	const handleHardReload = async () => {
		// 1. Clear browser Cache Storage (if using Service Workers / PWA)
		if ("caches" in window) {
			const cacheNames = await caches.keys();
			await Promise.all(cacheNames.map((name) => caches.delete(name)));
		}

		// 2. Navigate with a unique timestamp to bypass HTTP cache
		const url = new URL(window.location.href);
		url.searchParams.set("reload", Date.now().toString());
		window.location.replace(url.toString());
	};
	

	return (
		<header>
			<nav>
				<a href="/swipe-test">SwipeTest</a>
				<a href="/" onClick={handleHardReload}>Reload</a>
				{/*
					<a href="/" class={url == '/' && 'active'}>
					About
				</a>
				*/}
				<a href="/lists" class={url == '/lists' && 'active'}>
					Lists
				</a>
				{/*
				<a href="/support" class={url == '/support' && 'active'}>
					Support
				</a>
				<a href="/docs" class={url == '/docs' && 'active'}>
					Documentation
				</a>
				*/}
				<a onClick={handleExport} title="Als Markdown exportieren" aria-label="Export Markdown">
					Export to MD
				</a>

				<a onClick={handleImport} title="Markdown importieren" aria-label="Import Markdown">
					Import from MD
				</a>

				<button onClick={toggleTheme} class="theme-toggle" aria-label="Toggle dark mode">
					{isDark ? '☀️' : '🌙'}
				</button>
			</nav>
		</header>
	);
}
