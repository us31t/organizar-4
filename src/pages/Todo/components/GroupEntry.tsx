import { taskDb, type TaskList } from "../taskDb";
import "../style.css";
import { Dispatch, StateUpdater } from "preact/hooks";
import ListEntry from "./ListEntry";

type Props = {
	groupIndex: number;
	group: TaskList;
	draft: string;
	onDraftChange: (e: Event) => void;
	onAddTodo: (e: Event) => void;
	setGroups: Dispatch<StateUpdater<TaskList[]>>;
};

export default function GroupEntry({ groupIndex: listIndex, group: taskList, draft, onDraftChange, onAddTodo, setGroups }: Props) {

	const handleDeleteOfGroup = async (listId: number) => {
		try {
			await taskDb.deleteList(listId);
			setGroups((prevGroups) => 
				prevGroups.filter((group) => group.id !== listId)
			);
		} catch (error) {
			console.error("Fehler beim Löschen des Eintrags:", error);
		}
	}

	return (
		<div class="tasks">
			<span>#{listIndex + 1}</span>
			<h3>
				{taskList.name}
					<span onClick={() => handleDeleteOfGroup(taskList.id)} class="delete-group">🗑</span>
			</h3>

			{taskList.items.length === 0 ? (
				<p>(empty)</p>
			) : (
				<ul>
					{taskList.items.map((task, index) => (
						<ListEntry 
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
