import { useState } from "preact/hooks";
import { taskDb, Task, type TaskList } from "../../pages/GridView/taskDb";
import dayjs from "dayjs";
import { TargetedDragEvent } from "preact";
import ListItemService from "../../hooks/taskService";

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
	const [editDueDate, setDueDate] = useState(task.dueDate ?? new Date());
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




	const validateDate = (input: HTMLInputElement) => {

		var date = dayjs(input.value, DATEFORMAT)
		
		console.log("Called validDate " + input.value, date);

		if(date.isValid()) {
			setDueDate(date.toDate())
		}
	}


	function formatDateInput(date:Date) {
		if (!date) 
			return ''

		const year = date.getFullYear()
		const month = String(date.getMonth() + 1).padStart(2, '0')
		const day = String(date.getDate()).padStart(2, '0')

		return `${year}-${month}-${day}`
	}


	function parseDateInput(value:string) : Date | null {
	
		if (!value) 
			return null

		const [year, month, day] = value.split('-').map(Number)
		return new Date(year, month - 1, day)
	}

	/**
	 * RENDERs HTML
	 */
	return (
		<li draggable={!editMode} 
			key={task.uuid}
			onDragStart={(e) => onDragStart(e, task.uuid)}
			onDragOver={(e) => onDragOver(e, task.uuid)}
			onDragEnter={onDragEnter}
			onDragEnd={handleDragEndInternal}
			onDragLeave={(e) => onDragLeave(e)}
			onDrop={(e) => onDrop(e, task.uuid)}
			className={classNames}
		>
			<section class="task">

					<div class="wrapper">
						<div class="entry-header">
							<div class="task-details">
								{dayjs(task.dueDate).isValid() ? (
									<div class="meta">
										{dayjs(task.dueDate).format(DATEFORMAT)} - due {dayjs(task.dueDate).fromNow()}
									</div>
								): (
									<span></span>
								)}
							</div>
								<div>
									<span 
										onClick={() => callbackDeletionOfTask(task.uuid)} 
										class="header-item delete-entry">
											<span class="delete"></span>
									</span>
									<span 
										onClick={triggerEditMode} 
										class="header-item">
											<span class="edit"></span>
									</span>
									
								</div>
						</div>
						
						<div 
							class="content" 
							onClick={() => updateDoneFor(task)}
						>

							{!editMode ? (

								<div class="info">
									<input 
										id={`task-${task.uuid}`}
										type="checkbox"
										onClick={() => updateDoneFor(task)}
										checked={task.done != null || task.done == true}
									/>
									<span class="number">#{taskListIndex + 1}.{index + 1}</span>

									<div class="task-meta">
									<label htmlFor={`task-${task.uuid}`}>
										<strong>{task.text}</strong>
									</label>
								</div>
								</div>
							) : (
								
								<div class="info">
									<label for="edit-text">Text</label>
									<input 
										type="text" 
										value={editText} 
										onInput={(e) => setEditText((e.target as HTMLInputElement).value)} 
										id="edit-text"
									/>

									<label for="edit-due-date">Datum</label>

											<input
												name="min"
												type="date"
												value={formatDateInput(editDueDate ?? new Date())}
												onChange={e => {
													const parsed = parseDateInput((e.target as HTMLInputElement).value);
													if (parsed !== null) 
														setDueDate(parsed);
												}}
											/>
									<div class="edit-actions">
										<button onClick={triggerEditMode}>Cancel</button>
										<button onClick={() => ListItemService.updateTask(task.uuid, editText, editDueDate)}>Save</button>
									</div>
								</div>
							)}
						</div>
						<div class="footer"></div>
					</div>
			</section>
		</li>
	);
}
