import { taskDb, TaskList, Task } from "./taskDb";

/**
 * Exportiert alle Aufgabenlisten aus der Datenbank in einen Markdown-String.
 * (Bleibt unverändert, da loadLists() die Tasks automatisch zusammenführt)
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
 * Übergibt die Listen inkl. Items an die DB, welche die Trennung übernimmt.
 */
export async function importFromMarkdown(markdown: string): Promise<void> {
	const lines = markdown.split("\n");
	const tasksLists: TaskList[] = [];
	
	let currentGroup: TaskList | null = null;
	let listCounter = Date.now();  
	// Multiplikator/Abstand verhindert ID-Kollisionen bei schnellen Imports
	let itemCounter = Date.now() + 1000; 

	for (const line of lines) {
		const trimmed = line.trim();

		if (trimmed.startsWith("## ")) {
			const name = trimmed.replace("## ", "").trim();
			currentGroup = {
				id: listCounter++,
				name: name,
				items: []
			};
			tasksLists.push(currentGroup);
			continue;
		}

		if (currentGroup && (trimmed.startsWith("- [ ]") || trimmed.toLowerCase().startsWith("- [x]"))) {
			const isDone = trimmed.toLowerCase().startsWith("- [x]");
			
			// Entferne das Markdown-Präfix
			let cleanText = trimmed.replace(/^-\s*\[[ xX]\]\s*/, "").trim();
			let dueDate: Date | null = null;

			const dateRegex = /\(Due:\s*(\d{4}-\d{2}-\d{2})\)$/;
			const match = cleanText.match(dateRegex);

			if (match && match[1]) {
				dueDate = new Date(match[1]);
				cleanText = cleanText.replace(dateRegex, "").trim();
			}

			// NEU: listId wird hier direkt gesetzt, um dem Task-Interface zu entsprechen
			const todo: Task = {
				id: itemCounter++,
				listId: currentGroup.id, // Verknüpfung zur aktuellen Liste
				text: cleanText,
				dueDate: dueDate,
				done: isDone
			};

			currentGroup.items.push(todo);
		}
	}

	// upsertList schreibt nun die Liste in 'lists' und alle 'items' separat in 'tasks'
	for (const taskList of tasksLists) {
		await taskDb.upsertList(taskList);
	}
}
