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

export default function ListEntry({ task: task, index, taskList: taskList, taskListIndex: taskListIndex, setGroups }: ListEntryProps) {
	const [editMode, setEditMode] = useState(false);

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
		} catch (error) {
			console.error("Could not update entry:", error);
		}
	}

	const triggerEditMode = async (task: Task) => {
		setEditMode(prev => !prev);
	}

	return (
		<li key={task.id}>
			<section class="task">

				{!editMode ? (
					<div>
						<input 
							id={`task-${task.id}`}
							type="checkbox"  
							value={`task-${task.id}`} 
							onClick={() => updateDoneFor(task.id)}
							checked={task.done}
						/>
						<label htmlFor={`task-${task.id}`}>
							<span class="number">#{taskListIndex + 1}.{index + 1}</span>
							{task.text}
						</label>
					</div>
				) : (
					<input type="text" value={task.text} placeholder={task.text} />
				)}

				<span class="task-details">
					{!editMode ? (
					<div>
						<span onClick={() => handleDeleteOfEntry(taskList.id, task.id)} class="delete-entry">🗑</span>
						<span onClick={() => triggerEditMode(task)}>🖊</span>
					</div>
				) : (
					<div>
						<span onClick={() => triggerEditMode(task)}>Cancle</span>
						<span>Save</span>
					</div>
				)}
				</span>
			</section>
		</li>
	);
}
