import { useState } from "preact/hooks";
import { Task } from "../pages/GridView/taskDb";
import ListItemService from "../hooks/taskService";
import { TargetedEvent } from "preact";

type EditListItemComponentProps = {
	task: Task | null;
}

export function EditListItemComponent({task}:EditListItemComponentProps) {

	const [editedText, setEditedText] = useState<string>(task?.text??"");
	const [editedDate, setEditedDate] = useState<Date>(task?.dueDate ?? new Date());

	function formatDateToString(date:Date) {

		if (!date) {
			return ''
		}

		const year = date.getFullYear();
		const month = String(date.getMonth() + 1).padStart(2, '0');
		const day = String(date.getDate()).padStart(2, '0');

		return `${year}-${month}-${day}`;
	}

	function parseStrintToDate(value:string) : Date | null {
	
		if (!value) {
			return null;
		}

		const [year, month, day] = value.split('-').map(Number);

		return new Date(year, month - 1, day)
	}

	function updateEditedDate(  e: TargetedEvent<HTMLInputElement>) {
		console.log("Updating date", e.target);
		const parsed = parseStrintToDate((e.target as HTMLInputElement).value);
		if (parsed !== null) 
			setEditedDate(parsed);
	}

	return (
		<div class="task-edit">
			<label for="edit-text">Text</label>
			<input 
				type="text" 
				value={editedText} 
				onInput={(e) => setEditedText((e.target as HTMLInputElement).value)} 
				id="edit-text"
			/>

			<label for="edit-due-date">Datum</label>

			<input
				name="min"
				type="date"
				value={formatDateToString(editedDate ?? new Date())}
				onChange={updateEditedDate}
			/>
			<div class="edit-actions">
				<button onClick={() => ListItemService.updateTask(task?.uuid ?? "", editedText, editedDate)}>Save</button>
			</div>
		</div>
	)
}