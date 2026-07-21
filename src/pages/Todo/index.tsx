import "./style.css";
import { useEffect, useState } from "preact/hooks";
import { taskDb, type Todo, type TodoListGroup } from "./taskDb";
import TodoGroup from "./components/TodoGroup";

export default function TodoList() {
	const [groups, setGroups] = useState<TodoListGroup[]>([]);
	const [groupName, setGroupName] = useState("");
	const [todoDrafts, setTodoDrafts] = useState<Record<number, string>>({});

	useEffect(() => {
		taskDb.loadGroups().then(setGroups).catch(console.error);
	}, []);

	const handleGroupInput = (e: Event) => {
		setGroupName((e.currentTarget as HTMLInputElement).value);
	};

	const handleInputTodoDraft = (groupId: number, e: Event) => {
		const v = (e.currentTarget as HTMLInputElement).value;
		setTodoDrafts((prev) => ({ ...prev, [groupId]: v }));
	};

	const handleCreateList = async (e: Event) => {
		e.preventDefault();

		const trimmed = groupName.trim();
		if (!trimmed) return;

		const newGroup: TodoListGroup = {
			id: Date.now(),
			name: trimmed,
			items: [],
		};

		// UI immediately
		setGroups((prev) => prev.concat(newGroup));
		setGroupName("");

		// Persist
		await taskDb.upsertGroup(newGroup);
	};

	const handleAddTodoToGroup = async (groupId: number, e: Event) => {
		e.preventDefault();

		const draft = (todoDrafts[groupId] ?? "").trim();
		if (!draft) return;

		const group = groups.find((g) => g.id === groupId);
		if (!group) return;

		const newTodo: Todo = { id: Date.now(), text: draft, dueDate:new Date("2025-07-05"), };

		const updatedGroup: TodoListGroup = {
			...group,
			items: group.items.concat(newTodo),
		};

		// Update UI immediately
		setGroups((prev) => prev.map((g) => (g.id === groupId ? updatedGroup : g)));

		// Clear draft for that list
		setTodoDrafts((prev) => ({ ...prev, [groupId]: "" }));

		// Persist
		await taskDb.upsertGroup(updatedGroup);
	};

	return (
		<div>
			<form onSubmit={handleCreateList}>
				<label>
					<span>Add List</span>
					<input value={groupName} onInput={handleGroupInput} />
				</label>
				<button type="submit">Create List</button>
			</form>

			<div class="lists">
				{groups.map((group) => (
					<TodoGroup
						key={group.id}
						group={group}
						draft={todoDrafts[group.id] ?? ""}
						onDraftChange={(e) => handleInputTodoDraft(group.id, e)}
						onAddTodo={(e) => handleAddTodoToGroup(group.id, e)}
					/>
				))}

				{groups.length === 0 && <p>(no lists yet)</p>}
			</div>
		</div>
	);
}
