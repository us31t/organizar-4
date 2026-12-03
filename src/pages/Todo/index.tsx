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
	function filter() {
		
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

				{taskLists.length === 0 ? (
					<div class="start-info">
						Hi there! With the organizar you can organize your todos and informations.
						The data is only stored in the browser (we do not store any of your data).
						Be careful! Browserdata can be lost, so don`t forget to export your data (top right).
					</div>
				) : (<span></span>)}

				<div class="header">

					<div class="filter">
						<h3>Filter</h3>
						<form class="form-filter-tasks" onSubmit={filter}>
							<button>
								<input id="filter-item-show-due-checkbox" type="checkbox"></input>
								<label for="filter-item-show-due-checkbox">show due tasks</label>
							</button> 
							<input type="date" value={new Date().toLocaleDateString('en-CA')}></input>
							<button>show tasks from date</button>
						</form>

						<form>
							<label for="search-test">Suche</label>
							<input id="search-text" placeholder="Search your data" type="text"></input>
							<button>Search</button>
						</form>
					</div>

					<form class="add-a-list-form" onSubmit={handleCreateList}>
						<label>
							{taskLists.length === 0 ? (
								<span>What is on your mind? Save it to a list!<br/><br/></span>
							) : (<span></span>)}
							<input placeholder={"Enter list name"} value={newTaskListName} onInput={handleListTextUpdate} />
						</label>
						<button type="submit">Create</button>
					</form>
				</div>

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
