import { Task, taskDb, type TaskList } from "../../pages/GridView/taskDb";
import "./style.css";
import { Dispatch, StateUpdater, useEffect, useRef, useState } from "preact/hooks";
import ListEntryComp from "./ListEntryComp";
import { isMemo } from "preact/compat";
import {isEmpty} from "../../utils"
import { uuidv7 } from "uuidv7";
import { TargetedDragEvent } from "preact";
import ListItemService from "../../hooks/taskService";

type Props = {
	taskListIndex: number;
	taskList: TaskList;
	setTaskLists: Dispatch<StateUpdater<TaskList[]>>;
};

/**
 * 
 * The ListGridComp provides CRUD functionality for {@link TaskList}
 *	
 */
export default function ListGridComp({ taskListIndex, taskList, setTaskLists }: Props) {

	const [isEditModeForCurrList, setEditMode] = useState(false);
	const [currentTaskList, setCurrentTaskList] = useState(taskList);
 	const [draftTaskName, setDraftTaskName] = useState<string>("");
	const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
	const [hoveredItemId, setHoveredItemId] =  useState<string | null>(null);
	const [dropIndicator, setDropIndicator] =  useState<string | null>(null);
	const draggedItemRef = useRef<{ sourceListIndex: number; sourceItemIndex: number } | null>(null);
	const dragNode = useRef<HTMLElement | null>(null);

	useEffect(() => {
		setCurrentTaskList(taskList);
	}, [taskList]);

	/**
	 * 
	 * TaskList Operations
	 *  
	 */

	const handleDeletionOfList = async (taskList: TaskList) => {
		try {
			for(const task in taskList.items) {
				await taskDb.deleteTask(task)
			}
			await taskDb.deleteList(taskList.uuid);

			 
			setTaskLists((prevGroups) => 
				prevGroups.filter((currList) => currList.uuid !== taskList.uuid)
			);
			

		} catch (error) {
			console.error("Could not delete list:", error);
		}
	}

	const handleUpsertList = async () => {
		try {
			console.log("saving ", currentTaskList)
			
			setEditMode(false);
			console.log("Saved list with name: " + currentTaskList.name)
			setTaskLists((prevLists) =>
				prevLists.map((list) =>
					list.uuid === currentTaskList.uuid ? currentTaskList : list
				)
			);

			await taskDb.upsertList(currentTaskList);
		} catch (error) {
			console.error("Could not update list name:", error);
		}
	}

	const triggerEditMode = () => {
		setCurrentTaskList(taskList);
		setEditMode(prev => !prev);
	}

	async function handleListNameChanged(name:string) {

		if(isEmpty(name)) {
			console.warn("You can not set the list name to a empty value!");
			// TODO Show error to the user
			return;
		}

		currentTaskList.name = name

		setCurrentTaskList(currentTaskList)
	}



	async function callbackDeletionOfTask(taskId: string) {
	
		await taskDb.deleteTask(taskId);

		const updatedItems = currentTaskList.items.filter((item) => item.id !== taskId);

		const updatedList = {
			...currentTaskList,
			items: updatedItems
		};

		setCurrentTaskList(updatedList);
		setDraftTaskName("");

		console.debug("Deleted Task!");
	}
 
	/**
	 * 
	 * Drag & Drop
	 *  
	 */
	const handleDragLeave = (e: DragEvent) => {
		e.preventDefault;
		e.stopPropagation;
		const element = e.currentTarget as HTMLElement;
		element.classList.remove("drag-over");
	};

	 
	const handleDragEnterItem = (targetIndex: number) => {
		if (!draggedItemRef.current) return;

		const { sourceListIndex, sourceItemIndex } = draggedItemRef.current;

		setTaskLists((prevGroups) => {
			// 1. Deep-Copy des gesamten übergeordneten States erstellen
			const nextGroups = prevGroups.map(g => ({ ...g, items: [...g.entries] }));
			
			const sourceList = nextGroups[sourceListIndex];
			const targetList = nextGroups[taskListIndex];
			
			if (!sourceList || !targetList) return prevGroups;

			// 2. Das Element aus der Quell-Liste entfernen und in die Ziel-Liste einfügen
			const [movedItem] = sourceList.items.splice(sourceItemIndex, 1);
			targetList.items.splice(targetIndex, 0, movedItem);

			// 3. DIREKTEN LOCAL-STATE UPDATE: 
			// Wir aktualisieren currentTaskList für DIESE Komponente sofort mit den neuen Items.
			// Dadurch weiß Preact sofort, dass sich die UI dieser Liste ändern muss.
			if (taskListIndex === sourceListIndex) {
				// Bewegung innerhalb derselben Liste
				setCurrentTaskList({
					...currentTaskList,
					items: targetList.items
				});
			} else if (taskListIndex === draggedItemRef.current?.sourceListIndex) {
				// Bewegung in eine andere Liste (Aktualisierung der Ziel-Liste)
				setCurrentTaskList({
					...currentTaskList,
					items: targetList.items
				});
			}

			// 4. Drag-Referenz für das nächste Hover-Event synchronisieren
			draggedItemRef.current = { sourceListIndex: taskListIndex, sourceItemIndex: targetIndex };

			return nextGroups;
		});
	};

	const handleDragStart = (e:DragEvent, draggedItemId:string, itemIndex: number) => {
		e.stopPropagation();
		setDraggedItemId(draggedItemId);
		draggedItemRef.current = { sourceListIndex: taskListIndex, sourceItemIndex: itemIndex };
		dragNode.current =	e.currentTarget as HTMLElement;

		console.log("Drag started for ", dragNode.current)
		console.log("Dragged Item Ref", draggedItemRef.current);
 
		setTimeout(() => {
			if (dragNode.current) dragNode.current.classList.add('is-dragging');
		}, 0);
	};

	const handleDragOver = (e: TargetedDragEvent<HTMLLIElement>, draggedItemTargetId: string) => {
		e.preventDefault(); // Required to allow dropping
		if (draggedItemId === draggedItemTargetId) return;

		
		
		const currentTarget = e.currentTarget as HTMLElement;
		currentTarget.classList.add("drag-over");

		const rect = currentTarget.getBoundingClientRect();
		const relativeY = e.clientY - rect.top;
		const isTopHalf = relativeY < rect.height / 2;

		setHoveredItemId(draggedItemTargetId);
		setDropIndicator(isTopHalf ? 'before' : 'after');
};
 

	const handleDragEnd = async () => {
		if (dragNode.current) dragNode.current.classList.remove('is-dragging');
		setDraggedItemId(null);
		setHoveredItemId(null);
		setDropIndicator(null);
		draggedItemRef.current = null;

		// TODO how do we persist order anyway? 
		try {
			// Persist the changes directly to your database
			await taskDb.upsertList(currentTaskList);
		} catch (error) {
			console.error("IndexedDB sync operation failure:", error);
		}
	};

	const handleDrop = (e:DragEvent, draggedItemTargetId:string ) => {
		e.preventDefault();
		/*if (draggedItemId === draggedItemTargetId) return;

		const draggedIndex = taskList.items.findIndex(item => item.id === draggedItemId);
		let targetIndex = taskList.items.findIndex(item => item.id === draggedItemTargetId);

		if (dropIndicator === 'after' && draggedIndex > targetIndex) {
			targetIndex += 1;
		} else if (dropIndicator === 'before' && draggedIndex < targetIndex) {
			targetIndex -= 1;
		}

		const updatedItems = [...taskList.items];
		const [removed] = updatedItems.splice(draggedIndex, 1);
		updatedItems.splice(targetIndex, 0, removed);

		setCurrentTaskList(currentTaskList);*/
		handleDragEnd();
	};

	const openOrCloseList = (spanHtml : HTMLInputElement) => {
		if(!spanHtml)
			return

		const htmlOfList = spanHtml.parentElement?.parentElement?.parentElement

		if(!htmlOfList)
			return;

		if(htmlOfList.classList.contains("open"))
			htmlOfList.classList.remove("open")
		else
			htmlOfList.classList.add("open");
	}

	const shareList = async (taskList: TaskList) => {
		if(!taskList)
			return;
		const payload = {
			entries: [{text: "test"}, ],
			timestamp: Date.now()
		};
		console.log("clicked", taskList);
		try {

			const response = await fetch('/api/lists', {
				method: 'POST',
				headers: {
				'Content-Type': 'application/json',
				},
				body: JSON.stringify(taskList),
			});

			// Wichtig: fetch wirft bei HTTP-Fehlern (z.B. 400 oder 500) keinen automatischen Error
			if (!response.ok) {
				throw new Error(`HTTP-Fehler! Status: ${response.status}`);
			}

			const data = await response.json();
			console.log('Erfolgreich gesendet:', data);
			return data;
			
			} catch (err) {
				//setError(err.message);
				console.error('Fehler beim Senden:', err);
			} finally {
				//setLoading(false);
			}
		};

		

	/**
	 * 
	 * HTML Component
	 * 
	 */

	return (
		<div class="lists" >
			<div class="group-info">
				<span>#{taskListIndex + 1}</span>
				<h3>
					{!isEditModeForCurrList ? (
						<span onClick={(e) => openOrCloseList((e.target as HTMLInputElement))}>{taskList.name}</span>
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
						<div class="task-list-menu">
							<span onClick={() => shareList(taskList)}>Share</span>
							<span onClick={triggerEditMode} class="edit-group"></span>
							<span onClick={() => handleDeletionOfList(taskList)} class="delete-group"></span>
						</div>
					) : (
						<div>
							<button onClick={triggerEditMode}>Cancel</button>
							<button onClick={handleUpsertList}>Save</button>
						</div>
					)}
				</span>
			</div>

			{currentTaskList.items.length === 0 ? (
				<p class="empty-placeholder" onDragEnter={() => handleDragEnterItem(0)}>(empty)</p>
			) : (
				<div class="task-list">
					<ul class="dnd-drop-area">
						{currentTaskList.items.map((task, index) => {

							if(task == undefined) {
								return
							}

							console.log("task", task);

							const isDragged = task.uuid === draggedItemId;
							const isHovered = task.uuid === hoveredItemId;

							// Build string of classes dynamically
							let itemClasses = 'dnd-item';
							if (isDragged) itemClasses += ' is-dragging';
							if (isHovered && !isDragged) {
								itemClasses += dropIndicator === 'before' ? ' shift-down' : ' shift-up';
							}

							return (<ListEntryComp 

								key={task.uuid}
								task={task}
								index={index}
								taskList={taskList}
								taskListIndex={taskListIndex}
								callbackDeletionOfTask={callbackDeletionOfTask}
								classNames={itemClasses}
								onDragOver={handleDragOver}
								onDragEnter={() => handleDragEnterItem(index)}
								onDragEnd={handleDragEnd}
								onDragStart={(e) => handleDragStart(e, task.id, index)} 
								onDragLeave={handleDragLeave}
								onDrop={handleDrop}
							/>);
						})}
					</ul>
				</div>
			)}
			<form class="add-list-entry-form" onSubmit={(e) => ListItemService.addItemToList(e, currentTaskList.uuid, draftTaskName, currentTaskList.items.length)}>
				<label>
					<input 	
						value={draftTaskName}
						onInput={(e) => setDraftTaskName((e.currentTarget as HTMLInputElement).value)}
						placeholder={"Whats on your mind regarding '" + currentTaskList.name + "' ?"}
						class="new-item-textfield"
					/>
				</label>
				<button type="submit">+ Add</button>
			</form>
		</div>
	);
}
