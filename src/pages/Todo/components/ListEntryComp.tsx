import { useState } from "preact/hooks";
import { taskDb, Task, type TaskList } from "../taskDb";
import { Dispatch, StateUpdater } from "preact/hooks";
import dayjs from "dayjs";

type ListEntryProps = {
	task: Task;
	index: number;
	taskList: TaskList;
	taskListIndex: number;
	setGroups: Dispatch<StateUpdater<TaskList[]>>;
	onDragOver: (e: DragEvent) => void;
	onDragEnter: () => void;
	onDragEnd: () => void;
};

export default function ListEntryComp({ task, index, taskList, taskListIndex, setGroups, onDragOver, 
	onDragEnter, 
	onDragEnd }: ListEntryProps) {

	const [editMode, setEditMode] = useState(false);
	const [editText, setEditText] = useState(task.text);
	const [isDragging, setIsDragging] = useState(false);

	const handleDragStart = (e: DragEvent) => {
		e.stopPropagation();
		setIsDragging(true);

		const metadata = { sourceListIndex: taskListIndex, sourceItemIndex: index };
		window.sessionStorage.setItem("dragged_item_meta", JSON.stringify(metadata));

		if (e.dataTransfer) {
			e.dataTransfer.effectAllowed = "move";
		}
	};

	const handleDragEndInternal = () => {
		setIsDragging(false);
		onDragEnd();
	};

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
		<li draggable={true} 
			key={task.id}
			onDragStart={handleDragStart}
			onDragOver={onDragOver}
			onDragEnter={onDragEnter}
			onDragEnd={handleDragEndInternal}
		>
			<section class="task">

				{!editMode ? (
					<div class="wrapper">
						<div class="info">
							<input 
								id={`task-${task.id}`}
								type="checkbox"  
								onClick={() => updateDoneFor(task.id)}
								checked={task.done}
							/>
							<span class="number">#{taskListIndex + 1}.{index + 1}</span>
						</div>
						<div class="task-meta">
							<label htmlFor={`task-${task.id}`}>
								<strong>{task.text}</strong>
							</label>
							{dayjs(task.dueDate).isValid() ? (
							<div class="meta">{dayjs(task.dueDate).format("DD-MM-YYYY")} - due {dayjs(task.dueDate).fromNow()}</div>
							): (
								<span></span>
							)}
						</div>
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
