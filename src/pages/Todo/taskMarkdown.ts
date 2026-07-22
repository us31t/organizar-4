import { taskDb, TaskList, Task } from "./taskDb";

/**
 * Exportiert alle Aufgabenlisten aus der Datenbank in einen Markdown-String.
 */
export async function exportToMarkdown(): Promise<string> {
	const lists = await taskDb.loadLists();
	let markdown = "# Meine Aufgaben\n\n";

	for (const group of lists) {
		markdown += `## ${group.name}\n\n`;
		
		if (group.items.length === 0) {
			markdown += "_Keine Aufgaben in dieser Liste_\n\n";
			continue;
		}

		for (const item of group.items) {
			const dateStr = item.dueDate ? ` (Due: ${new Date(item.dueDate).toISOString().split('T')[0]})` : "";
			const statusStr = item.done ? "[x]" : "[ ]";
			markdown += `- ${statusStr} ${item.text}${dateStr}\n`;
		}
		markdown += "\n";
	}

	return markdown.trim();
}

/**
 * Importiert Daten aus einem Markdown-String und speichert sie in der Datenbank.
 * Existierende Listen mit gleichem ID-Hash werden überschrieben.
 */
export async function importFromMarkdown(markdown: string): Promise<void> {
	const lines = markdown.split("\n");
	const groups: TaskList[] = [];
	
	let currentGroup: TaskList | null = null;
	let listCounter = Date.now();  
	let itemCounter = Date.now() + 1000;

	for (const line of lines) {
		const trimmed = line.trim();

		// 1. Suche nach Listen-Überschriften (## Listenname)
		if (trimmed.startsWith("## ")) {
			const name = trimmed.replace("## ", "").trim();
			currentGroup = {
				id: listCounter++,
				name: name,
				items: []
			};
			groups.push(currentGroup);
			continue;
		}

		// 2. Suche nach Aufgaben innerhalb einer Liste (- [ ] Text oder - [x] Text)
		if (currentGroup && (trimmed.startsWith("- [ ]") || trimmed.toLowerCase().startsWith("- [x]"))) {
			// Prüfe, ob die Aufgabe als erledigt markiert ist
			const isDone = trimmed.toLowerCase().startsWith("- [x]");
			
			// Entferne das Markdown-Präfix
			let cleanText = trimmed.replace(/^-\s*\[[ xX]\]\s*/, "").trim();
			let dueDate: Date = new Date();

			const dateRegex = /\(Due:\s*(\d{4}-\d{2}-\d{2})\)$/;
			const match = cleanText.match(dateRegex);

			if (match && match[1]) {
				dueDate = new Date(match[1]);
				cleanText = cleanText.replace(dateRegex, "").trim();
			} else {
				// Standardwert falls kein Datum im Text definiert ist
				dueDate = new Date(); 
			}

			const todo: Task = {
				id: itemCounter++,
				text: cleanText,
				dueDate: dueDate,
				done: isDone
			};

			currentGroup.items.push(todo);
		}
	}

	// Speichere alle parsierten Listen nacheinander in der IndexedDB
	for (const group of groups) {
		await taskDb.upsertGroup(group);
	}
}
