import preactLogo from '../../assets/preact.svg';
import { InstallPrompt } from '../../components/InstallPrompt';
import './style.css';

export function Home() {
	return (
		<div class="home">
			<section class="info">
				<h1>
					organizar.io
				</h1>
				<h2>The privacy-first, Markdown-native task manager - for the Age of AI</h2>
				<p>
					Import your files, manage tasks via a minimalist, efficient GUI, and export back to clean Markdown. **Local-only. Zero tracking. Zero cloud.**
					<br/>
					<br/><strong>Pure Privacy:</strong> No backend, no login, no telemetry. Your data never leaves your machine.
					<br/><strong>AI-Ready Workflow:</strong> Markdown is a native language of LLMs. Seamlessly import lists, tweak them via the UI, and pipe the updated text back into your AI pipeline.
					<br/><strong>Markdown Native:</strong> Import and export lists in standard markdown format. Zero vendor lock-in.
					<br/><strong>Infinite Namespaces:</strong> Structure infinite nested lists for tasks, notes, and life organization without artificial constraints.
					<br/><strong>Metadata-Rich:</strong> Bind tags and strict due dates to list items without workflow friction.
					<br/><br/>
					Inspired by LISP - build with <span class="love">❤</span>
				</p>
			</section>
			<section>
				<a href="#" class="resource">
					<h1><s>Register or Login</s></h1>
					<p><s>Get started now!</s> We are working on a cloud sync!</p>
				</a>
				<Resource
					title="Docs and Examples"
					description="If you have any Questions, let us know!"
					href="/docs"
				/>
				<Resource
					title="Supporters & Support"
					description="Help us stay online!"
					href="/support"
				/>
			</section>
		</div>
	);
}

function Resource(props) {
	return (
		<a href={props.href} class="resource">
			<h1>{props.title}</h1>
			<p>{props.description}</p>
		</a>
	);
}


