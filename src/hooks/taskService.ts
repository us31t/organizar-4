import { uuidv7 } from "uuidv7";
import { Task, taskDb, TaskList } from "../pages/GridView/taskDb";
import { signal } from "@preact/signals";

const taskLists =  signal<TaskList[]>([])
const newTaskListName = signal("");

function handleListTextUpdate(e: Event) {
	console.log("got here");
  const newValue = (e.currentTarget as HTMLInputElement).value;
  setTaskListName(newValue);
  console.debug("Setting new task list name to ", newValue)
}

const setTaskListName = (updater: string | ((prev: string) => string)) => {
	newTaskListName.value = typeof updater === "function" ? updater(newTaskListName.value) : updater;
	console.debug("new TaskListName now is ", newTaskListName.value);
};
 
const setTaskLists = (
	updater: TaskList[] | ((prev: TaskList[]) => TaskList[])
	) => {
		taskLists.value =
			typeof updater === "function" ? updater(taskLists.value) : updater;
};

const handleCreateList = async (e: Event) => {
	e.preventDefault();

	console.debug("adding list!")

	if(!newTaskListName) {
		console.debug("Can not add list with newTaskListName = ''")
		return;
	}

	const trimmed = newTaskListName.value.trim();
	
	if (!trimmed) {
		console.debug("Can not add list with newTaskListName = ''")
		return;
	}

	const newTaskList: TaskList = {
		uuid: uuidv7(),
		name: trimmed,
		items: [],
		archived: null,
		shared: null
	};

	// updates UI immediately
	setTaskLists((prev) => prev.concat(newTaskList));
	setTaskListName("");

	// Persist
	await taskDb.upsertList(newTaskList);
};

const updateTask = async (uuid: string, text: string, dueDate: Date) => {
	try {

		const task = await taskDb.getTask(uuid)

		if(!task) {
			console.error("Could not find task for uuid:", uuid);
			return;
		}

		task.text = text
		task.dueDate = dueDate

		await taskDb.upsertTask(task);

		setTaskLists((prev) =>
			prev.map((list) =>
				list.uuid === task.listUuid
					? {
							...list,
							items: list.items.map((item) =>
								item.uuid === uuid ? task : item
							),
					  }
					: list
			)
		);

		console.info("Updated task to text: " + task.text + " Due " + task.dueDate)

	} catch (error) {
		console.error("Could not update entry:", error);
	}
}

 


async function addItemToList(event: Event, list:TaskList, draftTaskName:string, sortOrder:number): Promise<TaskList> {

	event.preventDefault();

	if(!draftTaskName || !list) {
		console.warn("Can not save task with empty title or null list ${list}!");
		return list;
	}

	const task: Task = {
		uuid: uuidv7(),
		text: draftTaskName,
		listUuid: list.uuid,
		dueDate: null,
		done: null,
		archived: null,
		sortOrder: sortOrder
	}
	await taskDb.upsertTask(task);

	const updatedItems = list.items.concat(task);
	const updatedList = {
		...list,
		items: updatedItems
	};

	setTaskLists((prev) =>
		prev.map((l) => (l.uuid === list.uuid ? updatedList : l)));


	console.debug("Saved Task!");

	return updatedList;
}
 

const ListItemService = {
	taskLists,
	setTaskLists,
	newTaskListName,
	handleCreateList,
	setTaskListName,
	handleListTextUpdate,
	updateTask, 
	addItemToList
};

export default ListItemService;
