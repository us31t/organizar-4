	import "./style.css";
	import { Dispatch, StateUpdater, useEffect, useState } from "preact/hooks";
	import { taskDb, type Task, type TaskList } from "./taskDb";
	import ListEntryComp from "./components/ListEntryComp";
	import TaskListComp from "./components/TaskListComp";
	import { uuidv7 } from "uuidv7";

	function setTaskListsHook(initialValue: TaskList[]) {
		const [taskLists, setTaskLists] = useState<TaskList[]>(initialValue);

		const setCustomValue: Dispatch<StateUpdater<TaskList[]>> = (valueOrFn) => {
			setTaskLists(valueOrFn);
		};

		return [taskLists, setCustomValue] as const;
	}

	export default function TodoList() {
		
		const [taskLists, setTaskLists] =  useState<TaskList[]>([])
		const [newTaskListName, setTaskListName] = useState("");

		// Load initial tasks from IndexDB (TODO: Later backend?)
		useEffect(() => {
			taskDb.loadLists().then(setTaskLists).catch(console.error);
		}, []);

		function handleListTextUpdate(e:Event) {
			setTaskListName((e.currentTarget as HTMLInputElement).value);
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

			console.log("Updated")
		};




		return (
			<div class="list-page">
				<form class="add-a-list-form" onSubmit={handleCreateList}>
					<label>
						<span>Add a list</span>
						<input value={newTaskListName} onInput={handleListTextUpdate} />
					</label>
					<button type="submit">Create a list</button>
				</form>

				<div class="lists">
					{taskLists.map((taskList, index) => (
						<TaskListComp
							key={taskList.id}
							taskListIndex = {index}
							taskList={taskList}
							setTaskLists={setTaskLists}
						/>
					))}

					{taskLists.length === 0 && <p>(no lists yet)</p>}
				</div>
			</div>
		);
	}
