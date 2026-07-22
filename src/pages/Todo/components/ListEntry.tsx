import { useState } from "preact/hooks";
import { taskDb, Todo, type TodoListGroup } from "../taskDb";
import { Dispatch, StateUpdater } from "preact/hooks";

type ListEntryProps = {
	todo: Todo;
	index: number;
	group: TodoListGroup;
	groupIndex: number;
	setGroups: Dispatch<StateUpdater<TodoListGroup[]>>;
};

export default function ListEntry({ todo, index, group, groupIndex, setGroups }: ListEntryProps) {
	const [editMode, setEditMode] = useState(false);

	const handleDeleteOfEntry = async (groupId: number, todoId: number) => {
		try {
			await taskDb.deleteTodoItem(groupId, todoId);
			setGroups(prev => prev.map(g => g.id === groupId ? { ...g, items: g.items.filter(i => i.id !== todoId) } : g));
		} catch (error) {
			console.error("Could not delete entry:", error);
		}
	}

	const updateDoneFor = async (taskId: number) => {
		try {
			await taskDb.updateDoneFor(taskId);
		} catch (error) {
			console.error("Could not update entry:", error);
		}
	}

	const triggerEditMode = async (todo: Todo) => {
		setEditMode(prev => !prev);
	}

	return (
		<li key={todo.id}>
			<section class="task">

				{!editMode ? (
					<div>
						<input 
							id={`task-${todo.id}`}
							type="checkbox"  
							value={`task-${todo.id}`} 
							onClick={() => updateDoneFor(todo.id)}
							checked={todo.done}
						/>
						<label htmlFor={`task-${todo.id}`}>
							<span class="number">#{groupIndex + 1}.{index + 1}</span>
							{todo.text}
						</label>
					</div>
				) : (
					<input type="text" value={todo.text} placeholder={todo.text} />
				)}

				<span class="task-details">
					{!editMode ? (
					<div>
						<span onClick={() => handleDeleteOfEntry(group.id, todo.id)} class="delete-entry">🗑</span>
						<span onClick={() => triggerEditMode(todo)}>🖊</span>
					</div>
				) : (
					<div>
						<span onClick={() => triggerEditMode(todo)}>Cancle</span>
						<span>Save</span>
					</div>
				)}
					
				</span>
			</section>
		</li>
	);
}
