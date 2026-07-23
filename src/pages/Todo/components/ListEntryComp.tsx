import { useState } from "preact/hooks";
import { taskDb, Task, type TaskList } from "../taskDb";
import { Dispatch, StateUpdater } from "preact/hooks";

type ListEntryProps = {
	task: Task;
	index: number;
	taskList: TaskList;
	taskListIndex: number;
	setGroups: Dispatch<StateUpdater<TaskList[]>>;
};

export default function ListEntryComp({ task, index, taskList, taskListIndex, setGroups }: ListEntryProps) {

	const [editMode, setEditMode] = useState(false);
	const [editText, setEditText] = useState(task.text);

	const handleDeleteOfEntry = async (groupId: number, todoId: number) => {
		try {
			await taskDb.deleteListEntry(groupId, todoId);
			setGroups(prev => prev.map(g => g.id === groupId ? { ...g, items: g.items.filter(i => i.id !== todoId) } : g));
		} catch (error) {
			console.error("Could not delete entry:", error);
		}
	}

	const updateDoneFor = async (taskId: number) => {
		try {
			await taskDb.updateDoneFor(taskId);
			// TODO update as well with setGroups?
		} catch (error) {
			console.error("Could not update entry:", error);
		}
	}

	const triggerEditMode = () => {
		setEditText(task.text);
		setEditMode(prev => !prev);
	}

	const handleUpdateTask = async (listId: number, taskId: number) => {
		try {
			await taskDb.updateTask(listId, taskId, { text: editText });

			setGroups(prev => prev.map(g => 
				g.id === listId 
					? { ...g, items: g.items.map(i => i.id === taskId ? { ...i, text: editText } : i) } 
					: g
			));
			
			setEditMode(false);
		} catch (error) {
			console.error("Could not update entry:", error);
		}
	}

	return (
		<li key={task.id}>
			<section class="task">

				{!editMode ? (
					<div>
						<input 
							id={`task-${task.id}`}
							type="checkbox"  
							onClick={() => updateDoneFor(task.id)}
							checked={task.done}
						/>
						<label htmlFor={`task-${task.id}`}>
							<span class="number">#{taskListIndex + 1}.{index + 1}</span>
							{task.text}
						</label>
					</div>
				) : (
					<input 
						type="text" 
						value={editText} 
						onInput={(e) => setEditText((e.target as HTMLInputElement).value)} 
					/>
				)}

				<span class="task-details">
					{!editMode ? (
						<div>
							<span onClick={() => handleDeleteOfEntry(taskList.id, task.id)} class="entry-menu delete-entry">🗑</span>
							<span onClick={triggerEditMode} class="entry-menu">🖊</span>
						</div>
					) : (
						<div>
							<button onClick={triggerEditMode}>Cancel</button>
							<button onClick={() => handleUpdateTask(taskList.id, task.id)}>Save</button>
						</div>
					)}
				</span>
			</section>
		</li>
	);
}
