import { useState } from "preact/hooks";
import { taskDb, Task, type TaskList } from "../taskDb";
import { Dispatch, StateUpdater } from "preact/hooks";
import dayjs from "dayjs";

type ListEntryProps = {
	task: Task;
	index: number;
	taskList: TaskList;
	taskListIndex: number;
	setLists: Dispatch<StateUpdater<TaskList[]>>;
	onDragOver: (e: DragEvent) => void;
	onDragEnter: () => void;
	onDragEnd: () => void;
};

export default function ListEntryComp({ task, index, taskList, taskListIndex, setLists: setGroups, onDragOver, 
	onDragEnter, 
	onDragEnd }: ListEntryProps) {

	const [editMode, setEditMode] = useState(false);
	const [editText, setEditText] = useState("");
	const [editDueDate, setDueDate] = useState(new Date());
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

	const handleDeleteOfEntry = async (groupId: string, todoId: string) => {
		try {
			await taskDb.deleteTask(todoId);
			setGroups(prev => prev.map(g => g.id === groupId ? { ...g, items: g.items.filter(i => i.id !== todoId) } : g));
		} catch (error) {
			console.error("Could not delete entry:", error);
		}
	}

	const updateDoneFor = async (task: Task) => {
		try {
			task.done = new Date()
			await taskDb.upsertTask(task);
		} catch (error) {
			console.error("Could not update entry:", error);
		}
	}

 
	const triggerEditMode = () => {
		setEditText(task.text);
		setEditMode(prev => !prev);
	}

	const handleUpdateTask = async (task: Task) => {
		try {

			task.text = editText
			task.dueDate = editDueDate

			await taskDb.upsertTask(task);

			console.info("Updated task to text: " + task.text + " Due " + task.dueDate)
 			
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
								onClick={() => updateDoneFor(task)}
								checked={task.done != null}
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
					<div>
						<input 
							type="text" 
							value={editText} 
							onInput={(e) => setEditText((e.target as HTMLInputElement).value)} 
						/>

						<input 
							type="text" 
							value={task.dueDate ? dayjs(task.dueDate).format("DD-MM-YYYY") : ""}
							placeholder="DD-MM-YYYY"
							onInput={(e) =>setDueDate(dayjs((e.target as HTMLInputElement).value).toDate())}
						/>
					</div>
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
							<button onClick={() => handleUpdateTask(task)}>Save</button>
						</div>
					)}
				</span>
			</section>
		</li>
	);
}
