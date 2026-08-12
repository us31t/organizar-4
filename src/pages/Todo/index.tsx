import "./style.css";
import { useEffect, useState } from "preact/hooks";
import { taskDb, type Task, type TaskList } from "./taskDb";
import ListEntryComp from "./components/ListEntryComp";
import TaskListComp from "./components/TaskListComp";
import { uuidv7 } from "uuidv7";

export default function TodoList() {
	
	const [taskLists, setTaskLists] = useState<TaskList[]>([]);
	const [newTaskListName, setTaskListName] = useState("");
	const [todoDrafts, setTodoDrafts] = useState<Record<string, string>>({});

	// Load initial tasks from IndexDB (TODO: Later backend?)
	useEffect(() => {
		taskDb.loadLists().then(setTaskLists).catch(console.error);
	}, []);

	function handleGroupInput(e:Event) {
		setTaskListName((e.currentTarget as HTMLInputElement).value);
	};

	const handleInputTodoDraft = (groupId: string, e: Event) => {
		const v = (e.currentTarget as HTMLInputElement).value;
		setTodoDrafts((prev) => ({ ...prev, [groupId]: v }));
	};

	const handleCreateList = async (e: Event) => {
		e.preventDefault();

		const trimmed = newTaskListName.trim();
		if (!trimmed) return;

		const newTaskList: TaskList = {
			id: uuidv7(),
			name: trimmed,
			items: [],
			archived: null,
		};

		// UI immediately
		setTaskLists((prev) => prev.concat(newTaskList));
		setTaskListName("");

		// Persist
		await taskDb.upsertList(newTaskList);
	};


	/**
	 * 
	 * WHY: We need to add list items to a list, this is a callback we pass to the {@link ListEntryComp} to enable it to do so
	 * 
	 * @param listIdToAddEntry - the id of the list the item should be added
	 * @param event - the form event
	 * 
	 */
	const handleAddTodoToGroup = async (task: Task, event: Event) => {
		event.preventDefault();

	 
		const foundList = taskLists.find((currentTaskList) => currentTaskList.id === task.listId);

		if (!foundList) {
			console.warn("No list found for: " + task.listId);

			return;
		}

		const newTask: Task = { id:  uuidv7(), text: task.text, dueDate:null, done:null, listId: foundList.id, archived:null};

		const updatedTaskList: TaskList = {
			...foundList,
			items: foundList.items.concat(newTask),
		};

		// Update UI immediately
		setTaskLists((prev) => prev.map((g) => (g.id === task.listId ? updatedTaskList : g)));

		// Clear draft for that list
		setTodoDrafts((prev) => ({ ...prev, [task.listId]: "" }));

		// Persist
		await taskDb.upsertList(updatedTaskList);
	};


	return (
		<div class="list-page">
			<form class="add-a-list-form" onSubmit={handleCreateList}>
				<label>
					<span>Add a list</span>
					<input value={newTaskListName} onInput={handleGroupInput} />
				</label>
				<button type="submit">Create a list</button>
			</form>

			<div class="lists">
				{taskLists.map((group, index) => (
					<TaskListComp
						groupIndex = {index}
						key={group.id}
						taskList={group}
						draft={todoDrafts[group.id] ?? ""}
						onDraftChange={(e) => handleInputTodoDraft(group.id, e)}
						onAddTodo={handleAddTodoToGroup}
						setGroups={setTaskLists}
					/>
				))}

				{taskLists.length === 0 && <p>(no lists yet)</p>}
			</div>
		</div>
	);
}
