import { uuidv7 } from "uuidv7";
import { taskDb, TaskList, Task } from "./taskDb";

/**
 * Exportiert alle Aufgabenlisten aus der Datenbank in einen Markdown-String.
 * (Bleibt unverändert, da loadLists() die Tasks automatisch zusammenführt)
 */
export async function exportToMarkdown(): Promise<string> {
	const lists = await taskDb.loadLists();
	let exportMarkdown = "# Task Export\n\n";

	for (const list of lists) {
		const listArchivedStr = list.archived ? ` (Archived at: ${new Date(list.archived).toISOString().split('T')[0]})` : "";
		exportMarkdown += `## ${list.name} || ${listArchivedStr}\n\n`;

		if (list.items.length === 0) {
			exportMarkdown += "_No Entries_\n\n";
			continue;
		}

		for (const item of list.items) {
			const dateStr = item.dueDate ? ` (Due: ${new Date(item.dueDate).toISOString().split('T')[0]})` : "Due: -";
			const archivedStr = item.archived ? ` (Archived at: ${new Date(item.archived).toISOString().split('T')[0]})` : "";
			const statusStr = item.done ? "[x]" : "[ ]";
			exportMarkdown += `- ${statusStr} ${item.text} || ${dateStr}, ${archivedStr}\n`;
		}

		exportMarkdown += "\n";
	}

	return exportMarkdown.trim();
}

 
export async function importFromMarkdown(markdown: string): Promise<void> {
	const lines = markdown.split("\n");
	const tasksLists: TaskList[] = [];
	const archivedRegex = /\(Archived:\s*(\d{4}-\d{2}-\d{2})\)$/;
	let taskList: TaskList | null = null;

	for (const line of lines) {
		let modifiedCurrentLine = line.trim();
		let taskListArchivedAt: Date | null = null;
		const foundArchivedList = modifiedCurrentLine.match(archivedRegex);
		
		if (foundArchivedList && foundArchivedList[1]) {
			taskListArchivedAt = new Date(foundArchivedList[1]);
			modifiedCurrentLine = modifiedCurrentLine.replace(archivedRegex, "").trim();
		}

		if (modifiedCurrentLine.startsWith("## ")) {

			const name = modifiedCurrentLine.replace("## ", "").trim();

			taskList = {
				uuid: uuidv7(),
				name: name,
				items: [],
				archived: taskListArchivedAt,
				shared: null
			};

			tasksLists.push(taskList);

			continue;
		}

		if (taskList && (modifiedCurrentLine.startsWith("- [ ]") || modifiedCurrentLine.toLowerCase().startsWith("- [x]"))) {
			const isDone = modifiedCurrentLine.toLowerCase().startsWith("- [x]");

			let cleanText = modifiedCurrentLine.replace(/^-\s*\[[ xX]\]\s*/, "").trim();
			let dueDate: Date | null = null;
			let archivedAt: Date | null = null;

			const dateRegex = /\(Due:\s*(\d{4}-\d{2}-\d{2})\)$/;
			
			const foundDueDate = cleanText.match(dateRegex);
			const foundArchived = cleanText.match(archivedRegex);

			if (foundDueDate && foundDueDate[1]) {
				dueDate = new Date(foundDueDate[1]);
				cleanText = cleanText.replace(dateRegex, "").trim();
			}

			if (foundArchived && foundArchived[1]) {
				archivedAt = new Date(foundArchived[1]);
				cleanText = cleanText.replace(archivedRegex, "").trim();
			}

			const todo: Task = {
				uuid: uuidv7(),
				listUuid: taskList.uuid,
				text: cleanText,
				dueDate: dueDate,
				done: new Date(),
				sortOrder: 0,
				archived: archivedAt
			};

			taskList.items.push(todo);
		}
	}

	for (const taskList of tasksLists) {
		await taskDb.upsertList(taskList);
	}
}
