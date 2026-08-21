import { useState } from "preact/hooks";
import { taskDb, Task, type TaskList } from "../taskDb";
import { Dispatch, StateUpdater } from "preact/hooks";
import dayjs from "dayjs";
import { TargetedDragEvent } from "preact";

type ListEntryProps = {
	task: Task;
	index: number;
	taskList: TaskList;
	taskListIndex: number;
	classNames: string;
	callbackDeletionOfTask: (taskId: string) => void;
	onDragOver: (e: TargetedDragEvent<HTMLLIElement>, draggedItemTargetId: string) => void;
	onDragEnter: () => void;
	onDragEnd: () => void;
	onDragStart: (e:DragEvent, draggedItemId:string) => void;
	onDragLeave: (e: DragEvent) => void;
	onDrop: (e:DragEvent, draggedItemTargetId:string ) => void;
};

export default function ListEntryComp({ task, index, taskList, taskListIndex, callbackDeletionOfTask, onDragOver, 
	onDragEnter, 
	onDragEnd, onDragStart, onDragLeave, onDrop, classNames }: ListEntryProps) {

	const [editMode, setEditMode] = useState(false);
	const [editText, setEditText] = useState("");
	const [editDueDate, setDueDate] = useState(new Date());
	const [isDragging, setIsDragging] = useState(false);
	const DATEFORMAT = "DD-MM-YYYY"

	const handleDragEndInternal = () => {
		setIsDragging(false);
		onDragEnd();
	};

	 

	const updateDoneFor = async (task: Task) => {
		try {
			if(task.done) {
				task.done = null
			} else {
				task.done = new Date()
			}
				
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

	const validateDate = (input: HTMLInputElement) => {

		var date = dayjs(input.value, DATEFORMAT)
		
		console.log("Called validDate " + input.value, date);

		if(date.isValid()) {
			setDueDate(date.toDate())
			console.log("Date is valid!");
		}
	}

	return (
		<li draggable={!editMode} 
			key={task.id}
			onDragStart={(e) => onDragStart(e, task.id)}
			onDragOver={(e) => onDragOver(e, task.id)}
			onDragEnter={onDragEnter}
			onDragEnd={handleDragEndInternal}
			onDragLeave={(e) => onDragLeave(e)}
			onDrop={(e) => onDrop(e, task.id)}
			className={classNames}
		>
			<section class="task">

				{!editMode ? (
					<div class="wrapper">
						<div class="info">
							<input 
								id={`task-${task.id}`}
								type="checkbox"  
								onClick={() => updateDoneFor(task)}
								checked={task.done != null || task.done == true}
							/>
							<span class="number">#{taskListIndex + 1}.{index + 1}</span>
						</div>
						<div class="task-meta">
							<label htmlFor={`task-${task.id}`}>
								<strong>{task.text}</strong>
							</label>
							<div className="dnd-grab-handle">
								☰
							</div>
							
							{dayjs(task.dueDate).isValid() ? (
								<div class="meta">
									{dayjs(task.dueDate).format(DATEFORMAT)} - due {dayjs(task.dueDate).fromNow()}
								</div>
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
							value = {editDueDate ? dayjs(editDueDate).format(DATEFORMAT) : ""}
							placeholder="DD-MM-YYYY>"
							onInput={(e) =>validateDate((e.target as HTMLInputElement))} 
						/>
					</div>
				)}

				<span class="task-details">
					{!editMode ? (
						<div>
							<span 
								onClick={() => callbackDeletionOfTask(task.id)} 
								class="entry-menu delete-entry">
									🗑
							</span>
							<span 
								onClick={triggerEditMode} 
								class="entry-menu">
									🖊
							</span>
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
