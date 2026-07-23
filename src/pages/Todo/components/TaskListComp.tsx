import { taskDb, type TaskList } from "../taskDb";
import "../style.css";
import { Dispatch, StateUpdater, useState } from "preact/hooks";
import ListEntryComp from "./ListEntryComp";

type Props = {
	groupIndex: number;
	taskList: TaskList;
	draft: string;
	onDraftChange: (e: Event) => void;
	onAddTodo: (e: Event) => void;
	setGroups: Dispatch<StateUpdater<TaskList[]>>;
};

export default function TaskListComp({ groupIndex: listIndex, taskList, draft, onDraftChange, onAddTodo, setGroups }: Props) {

	const [editMode, setEditMode] = useState(false);
	const [editText, setEditText] = useState(taskList.name);

	const handleDeleteOfGroup = async (listId: number) => {
		try {
			await taskDb.deleteList(listId);
			setGroups((prevGroups) => 
				prevGroups.filter((group) => group.id !== listId)
			);
		} catch (error) {
			console.error("Could not delete entry:", error);
		}
	}

	const handleUpdateTaskList = async (listId:number ) => {

		try {
			await taskDb.updateListName(listId, editText);

			setGroups(prev => prev.map(group => 
				group.id === listId 
					? { ...group, name: editText } 
					: group
			));

			setEditMode(false);

		} catch (error) {
			console.error("Could not update list name:", error);
		}
	}

	const triggerEditMode = () => {
		setEditText(taskList.name);
		setEditMode(prev => !prev);
	}

	return (
		<div class="tasks">
			<div class="group-info">
				<span>#{listIndex + 1}</span>
				<h3>
					{!editMode ? (
						<span>
							<span>{taskList.name}</span>
							
						</span>
					) : (
						<input 
							type="text" 
							value={taskList.name} 
							onInput={(e) => setEditText((e.target as HTMLInputElement).value)} 
						/>
					)}
				</h3>

				<span class="task-list-details">
					{!editMode ? (
						<span class="task-list-menu">
							<span onClick={triggerEditMode} class="entry-menu">🖊</span>
							<span onClick={() => handleDeleteOfGroup(taskList.id)} class="delete-group">🗑</span>
						</span>
					) : (
						<div>
							<button onClick={triggerEditMode}>Cancel</button>
							<button onClick={() => handleUpdateTaskList(taskList.id)}>Save</button>
						</div>
					)}
				</span>
			</div>


			{taskList.items.length === 0 ? (
				<p>(empty)</p>
			) : (
				<ul>
					{taskList.items.map((task, index) => (
						<ListEntryComp 
							key={task.id}
							task={task}
							index={index}
							taskList={taskList}
							taskListIndex={listIndex}
							setGroups={setGroups}
						/>
					))}
				</ul>
			)}
			<form class="add-list-entry-form" onSubmit={onAddTodo}>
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
