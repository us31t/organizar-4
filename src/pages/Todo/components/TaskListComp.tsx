import { Task, taskDb, type TaskList } from "../taskDb";
import "../style.css";
import { Dispatch, StateUpdater, useState } from "preact/hooks";
import ListEntryComp from "./ListEntryComp";
import { isMemo } from "preact/compat";
import {isEmpty} from "../../../utils"

type Props = {
	groupIndex: number;
	taskList: TaskList;
	draft: string;
	onDraftChange: (e: Event) => void;
	onAddTodo: (task: Task, event: Event) => void;
	setGroups: Dispatch<StateUpdater<TaskList[]>>;
};

export default function TaskListComp({ groupIndex: listIndex, taskList, draft, onDraftChange, onAddTodo, setGroups }: Props) {

	const [isEditModeForCurrList, setEditMode] = useState(false);
	const [currentTaskList, setEditedList] = useState(taskList);

	const handleDeletionOfList = async (listId: string) => {
		try {
			await taskDb.deleteList(listId);
			setGroups((prevGroups) => 
				prevGroups.filter((currList) => currList.id !== listId)
			);
		} catch (error) {
			console.error("Could not delete list:", error);
		}
	}

	const handleUpsertList = async () => {
		try {
			await taskDb.upsertList(currentTaskList);
			setEditMode(false);
			console.info("Saved list with name: " + currentTaskList.name)
		} catch (error) {
			console.error("Could not update list name:", error);
		}
	}

	const triggerEditMode = () => {
		setEditedList(taskList);
		setEditMode(prev => !prev);
	}

	const handleDragOver = (e: DragEvent) => {
		e.preventDefault();
		if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
	};

	const handleDragEnterItem = (targetIndex: number) => {
		const rawData = window.sessionStorage.getItem("dragged_item_meta");
		if (!rawData) return;

		const { sourceListIndex, sourceItemIndex } = JSON.parse(rawData);

		setGroups((prevGroups) => {
			const nextGroups = prevGroups.map(g => ({ ...g, items: [...g.items] }));
			
			const sourceList = nextGroups[sourceListIndex];
			const targetList = nextGroups[listIndex];
			
			if (!sourceList || !targetList) return prevGroups;

			// Extract item from original array index
			const [movedItem] = sourceList.items.splice(sourceItemIndex, 1);
			if (!movedItem) return prevGroups;

			// Inject item into targeted index position
			targetList.items.splice(targetIndex, 0, movedItem);

			// Synchronize temporary storage tracking keys
			window.sessionStorage.setItem(
				"dragged_item_meta", 
				JSON.stringify({ sourceListIndex: listIndex, sourceItemIndex: targetIndex })
			);

			return nextGroups;
		});
	};

	const handleDragEnd = async () => {
		window.sessionStorage.removeItem("dragged_item_meta");
		
		try {
			// Persist the changes directly to your database
			await taskDb.upsertList(taskList);
		} catch (error) {
			console.error("IndexedDB sync operation failure:", error);
		}
	};

	async function handleListNameChanged(name:string) {

		if(isEmpty(name)) {
			console.warn("You can not set the list name to a empty value!");
			// TODO Show error to the user
			return;
		}

		taskList.name = name

		setEditedList(taskList)
	}

	return (
		<div class="tasks" onDragOver={handleDragOver}>
			<div class="group-info">
				<span>#{listIndex + 1}</span>
				<h3>
					{!isEditModeForCurrList ? (
						<span>
							<span>{taskList.name}</span>
						</span>
					) : (
						<input 
							type="text" 
							value={taskList.name} 
							onInput={(e) => handleListNameChanged((e.target as HTMLInputElement).value)} 
						/>
					)}
				</h3>

				<span class="task-list-details">
					{!isEditModeForCurrList ? (
						<span class="task-list-menu">
							<span onClick={triggerEditMode} class="entry-menu">🖊</span>
							<span onClick={() => handleDeletionOfList(taskList.id)} class="delete-group">🗑</span>
						</span>
					) : (
						<div>
							<button onClick={triggerEditMode}>Cancel</button>
							<button onClick={() => handleUpsertList()}>Save</button>
						</div>
					)}
				</span>
			</div>

			{taskList.items.length === 0 ? (
				<p class="empty-placeholder" onDragEnter={() => handleDragEnterItem(0)}>(empty)</p>
			) : (
				<ul>
					{taskList.items.map((task, index) => (
						<ListEntryComp 
							key={task.id}
							task={task}
							index={index}
							taskList={taskList}
							taskListIndex={listIndex}
							setLists={setGroups}
							onDragOver={handleDragOver}
							onDragEnter={() => handleDragEnterItem(index)}
							onDragEnd={handleDragEnd}
						/>
					))}
				</ul>
			)}
			<form class="add-list-entry-form" onSubmit={onAddTodo(e, task)}>
				<label>
					<input 	
						value={draft}
						onInput={onDraftChange}
						placeholder="Type a todo..."
					/>
				</label>
				<button type="submit">+ Add</button>
			</form>
		</div>
	);
}
