import { taskDb, type TodoListGroup } from "../taskDb";
import "../style.css";
import { Dispatch, StateUpdater } from "preact/hooks";
import ListEntry from "./ListEntry";

type Props = {
	groupIndex: number;
	group: TodoListGroup;
	draft: string;
	onDraftChange: (e: Event) => void;
	onAddTodo: (e: Event) => void;
	setGroups: Dispatch<StateUpdater<TodoListGroup[]>>;
};

export default function GroupEntry({ groupIndex, group, draft, onDraftChange, onAddTodo, setGroups }: Props) {

	const handleDeleteOfGroup = async (groupId: number) => {
		try {
			await taskDb.deleteGroup(groupId);
			setGroups((prevGroups) => 
				prevGroups.filter((group) => group.id !== groupId)
			);
		} catch (error) {
			console.error("Fehler beim Löschen des Eintrags:", error);
		}
	}

	return (
		<div class="tasks">
			<span>#{groupIndex + 1}</span>
			<h3>
				{group.name}
					<span onClick={() => handleDeleteOfGroup(group.id)} class="delete-group">🗑</span>
			</h3>

			{group.items.length === 0 ? (
				<p>(empty)</p>
			) : (
				<ul>
					{group.items.map((todo, index) => (
						<ListEntry 
							key={todo.id}
							todo={todo}
							index={index}
							group={group}
							groupIndex={groupIndex}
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
