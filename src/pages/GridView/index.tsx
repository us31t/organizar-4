import "./style.css";
import { Dispatch, StateUpdater, useEffect, useState } from "preact/hooks";
import { taskDb, type Task, type TaskList } from "./taskDb";
import ListGridComp from "../../components/TaskList/ListGridComp";
import ListItemService from "../../hooks/taskService";
import { AddListCompnent } from "../../components/AddListComponent";

function setTaskListsHook(initialValue: TaskList[]) {
	const [taskLists, setTaskLists] = useState<TaskList[]>(initialValue);

	const setCustomValue: Dispatch<StateUpdater<TaskList[]>> = (valueOrFn) => {
		setTaskLists(valueOrFn);
	};

	return [taskLists, setCustomValue] as const;
}

function filter() {
	
}
export default function TodoList( ) {

	const [searchInput, setSearchInput] = useState('');
	const [activeSearch, setActiveSearch] = useState('');
	const [showOnlyDue, setShowOnlyDue] = useState(false);
	const [dateInput, setDateInput] = useState(new Date().toLocaleDateString("en-CA"));
	const [activeDateFilter, setActiveDateFilter] = useState("");

	// Load initial tasks from IndexDB (TODO: Later backend?)
	useEffect(() => {
		taskDb.loadLists().then(ListItemService.setTaskLists).catch(console.error);
	}, []);



	// 2. Function called when the search form is submitted
	const handleSearch = (e: Event) => {
		e.preventDefault();
		setActiveSearch(searchInput.trim().toLowerCase());
	};

	const hasActiveFilters = activeSearch || showOnlyDue || activeDateFilter;

	const filteredTaskLists = hasActiveFilters
	? ListItemService.taskLists.value
		.map((list) => {
			const matchingItems = list.items.filter((item: Task) => {
			// 1. Text search check
			const matchesText =
				!activeSearch ||
				(item.text || "").toLowerCase().includes(activeSearch);

			// 2. "Show due tasks" checkbox check (has a due date and is not done)
			const matchesDueOnly =
				!showOnlyDue || (item.dueDate !== null && !item.done);

			// 3. Specific date check (compares YYYY-MM-DD strings)
			const itemDateStr = item.dueDate
				? new Date(item.dueDate).toLocaleDateString("en-CA")
				: "";
			const matchesDate =
				!activeDateFilter || itemDateStr === activeDateFilter;

			return matchesText && matchesDueOnly && matchesDate;
			});

			return matchingItems.length > 0
			? { ...list, items: matchingItems }
			: null;
		})
		.filter((list): list is TaskList => list !== null)
	: ListItemService.taskLists.value;

	const handleDateFilter = (e: Event) => {
		e.preventDefault();
		setActiveDateFilter(dateInput);
	};

	return (
		<div class="list-page">

			{ListItemService.taskLists.value.length === 0 ? (
				<div class="start-info">
					Hi there! With the organizar you can organize your information / strings e.g. todos.
					The data is only stored in the browser (we do not store any of your data).
					Be careful! Browserdata can be lost, so don`t forget to export your data (click "Export to MD" in the top right).
				</div>
			) : (<span></span>)}

			<div class="header">

				<div class="filter">
					<form class="form-filter-tasks" onSubmit={handleDateFilter}>
						<h3>Filter</h3>
						<span>
							<input
							id="filter-item-show-due-checkbox"
							type="checkbox"
							checked={showOnlyDue}
							onChange={(e) => setShowOnlyDue((e.currentTarget as HTMLInputElement).checked)}
							/>
							<label for="filter-item-show-due-checkbox">show due tasks</label>
						</span>
						<br/>
						<input
							type="date"
							value={dateInput}
							onInput={(e) => setDateInput((e.currentTarget as HTMLInputElement).value)}
						/>
						<button type="submit">show</button>

						{activeDateFilter && (
							<button
							type="button"
							onClick={() => {
								setActiveDateFilter("")
								setDateInput("");
							}}
							>
							Clear date
							</button>
						)}
					</form>

					<form onSubmit={handleSearch}>
						<label for="search-test"><h3>Suche</h3></label>
						<input
							id="search-text"
							placeholder="Search your data"
							type="text"
							value={searchInput}
							onInput={(e) => setSearchInput((e.currentTarget as HTMLInputElement).value)}
						/>

						<button type="submit">Search</button>
						{activeSearch && (
							<button
								type="button"
								onClick={() => {
								setSearchInput('');
								setActiveSearch('');
								}}
							>
								Clear
							</button>
							)}
					</form>
				</div>

				<AddListCompnent></AddListCompnent>


				<form class="add-a-list-form"  >
					<label for="input-from-hash">
						Import shared List
					</label>
					<input id="import-from-hash" type="text" placeholder={"Enter hash"}  />
					<button type="submit">Import</button>
				</form>
			</div>

			<div class="grid-lists">
				{filteredTaskLists.map((list, index) => (
					<ListGridComp
						key={list.uuid}
						taskListIndex = {index}
						taskList={list}
						setTaskLists={ListItemService.setTaskLists}
					/>
				))}

				{ListItemService.taskLists.value.length === 0 && <p>(no lists yet)</p>}
			</div>
		</div>
	);
}
