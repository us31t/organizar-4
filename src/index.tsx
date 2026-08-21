import { LocationProvider, Router, Route, hydrate, prerender as ssr } from 'preact-iso';
import { h, JSX } from 'preact';
import { Header } from './components/Header.jsx';
import { Home } from './pages/Home/index.jsx';
import {Support} from './pages/Support/index.jsx'
import Todo from './pages/Todo/index.jsx';
import { NotFound } from './pages/_404.jsx';
import './style.css';
import { ThemeProvider } from './components/ThemeToggle.js';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/de';
import 'virtual:pwa-register';
import { InstallPrompt } from './components/InstallPrompt.js';
import { registerSW } from 'virtual:pwa-register';
import customParseFormat from 'dayjs/plugin/customParseFormat' 

export function App() {
	return (
		<ThemeProvider>
			<LocationProvider>
				<Header />
				<main>
					<Router>
						<Route path="/" component={Todo} />
						<Route default component={NotFound} />
						<Route path="/lists" component={Todo} />
						<Route path="/support" component={Support} />
					</Router>
				</main>
			</LocationProvider>
			<section>
				<button
					 
					onClick={(event) => {
						event.preventDefault();
						window.location.reload();
					}}
				>Hard reload</button>

				<InstallPrompt />
			</section>
		</ThemeProvider>
	);
}



 
if (typeof window !== 'undefined') {
    // 1. Hydrate your Preact app
    hydrate(<App />, document.getElementById('app'));

    // 2. Register the Service Worker strictly on the client side
    registerSW({
        immediate: true,
        onNeedRefresh() {
            console.log('New content available, please refresh.');
        },
        onOfflineReady() {
            console.log('App ready to work offline.');
        },
    });
}


dayjs.extend(customParseFormat);
dayjs.extend(relativeTime);
dayjs.locale('en');

interface TimePassedProps {
  timestamp: string | number | Date;
}

export function TimePassed({ timestamp }: TimePassedProps): JSX.Element {

	const timeAgo = dayjs(timestamp).fromNow(); 

	return <span class="time">{timeAgo}</span>;
}

export async function prerender(data) {
	return await ssr(<App {...data} />);
}


