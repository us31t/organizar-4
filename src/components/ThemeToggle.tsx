import { createContext } from 'preact';
import { useContext, useState, useEffect } from 'preact/hooks';

const ThemeContext = createContext();

export function ThemeProvider({ children }) {
	const [isDark, setIsDark] = useState(false);
	const [mounted, setMounted] = useState(false);

	useEffect(() => {
		// Only run on client after mount
		const saved = localStorage.getItem('theme');
		const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
		const shouldBeDark = saved ? saved === 'dark' : prefersDark;
		
		setIsDark(shouldBeDark);
		document.documentElement.classList.toggle('dark', shouldBeDark);
		setMounted(true);
	}, []);

	useEffect(() => {
		if (mounted) {
			localStorage.setItem('theme', isDark ? 'dark' : 'light');
			
			// Toggle both classes so the manual override works flawlessly
			document.documentElement.classList.toggle('dark', isDark);
			document.documentElement.classList.toggle('light', !isDark);
		}
	}, [isDark, mounted]);


	const toggleTheme = () => setIsDark(!isDark);

	return (
		<ThemeContext.Provider value={{ isDark, toggleTheme }}>
			{children}
		</ThemeContext.Provider>
	);
}

export function useTheme() {
	const context = useContext(ThemeContext);
	if (!context) {
		throw new Error('useTheme must be used within a ThemeProvider');
	}
	return context;
}
