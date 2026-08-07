import "./style.css";
import { useEffect, useState } from "preact/hooks";
import { taskDb, type Task, type TaskList } from "./taskDb";
import ListEntryComp from "./components/ListEntryComp";
import TaskListComp from "./components/TaskListComp";
import { uuidv7 } from "uuidv7";

export default function TodoList() {
	const [taskLists, setTaskLists] = useState<TaskList[]>([]);
	const [taskListName, setTaskListName] = useState("");
	const [todoDrafts, setTodoDrafts] = useState<Record<string, string>>({});

	useEffect(() => {
		taskDb.loadLists().then(setTaskLists).catch(console.error);
	}, []);

	const handleGroupInput = (e: Event) => {
		setTaskListName((e.currentTarget as HTMLInputElement).value);
	};

	const handleInputTodoDraft = (groupId: string, e: Event) => {
		const v = (e.currentTarget as HTMLInputElement).value;
		setTodoDrafts((prev) => ({ ...prev, [groupId]: v }));
	};

	const handleCreateList = async (e: Event) => {
		e.preventDefault();

		const trimmed = taskListName.trim();
		if (!trimmed) return;

		const newTaskList: TaskList = {
			id: uuidv7(),
			name: trimmed,
			items: [],
		};

		// UI immediately
		setTaskLists((prev) => prev.concat(newTaskList));
		setTaskListName("");

		// Persist
		await taskDb.upsertList(newTaskList);
	};


	const handleAddTodoToGroup = async (groupId: string, e: Event) => {
		e.preventDefault();

		const draft = (todoDrafts[groupId] ?? "").trim();
		if (!draft) return;

		const group = taskLists.find((g) => g.id === groupId);
		if (!group) return;

		const newTask: Task = { id:  uuidv7(), text: draft, dueDate:null, done:false, listId: group.id};

		const updatedTaskList: TaskList = {
			...group,
			items: group.items.concat(newTask),
		};

		// Update UI immediately
		setTaskLists((prev) => prev.map((g) => (g.id === groupId ? updatedTaskList : g)));

		// Clear draft for that list
		setTodoDrafts((prev) => ({ ...prev, [groupId]: "" }));

		// Persist
		await taskDb.upsertList(updatedTaskList);
	};


	return (
		<div class="list-page">
			<form class="add-a-list-form" onSubmit={handleCreateList}>
				<label>
					<span>Add a list</span>
					<input value={taskListName} onInput={handleGroupInput} />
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
						onAddTodo={(e) => handleAddTodoToGroup(group.id, e)}
						setGroups={setTaskLists}
					/>
				))}

				{taskLists.length === 0 && <p>(no lists yet)</p>}
			</div>
		</div>
	);
}
