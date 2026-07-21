import { type EventHandler } from "preact/compat";
import { type TodoListGroup } from "../taskDb";
import "../style.css";
import { TimePassed } from '../../../index';

type Props = {
	group: TodoListGroup;
	draft: string;
	onDraftChange: (e: Event) => void;
	onAddTodo: (e: Event) => void;
};

export default function TodoGroup({ group, draft, onDraftChange, onAddTodo }: Props) {
	return (
		<div class="tasks">
			<h3>{group.name}</h3>

			<form onSubmit={onAddTodo}>
				<label>
					<span>Add Todo</span>
					<input
						value={draft}
						onInput={onDraftChange}
						placeholder="Type a todo..."
					/>
				</label>
				<button type="submit">Add</button>
			</form>

			{group.items.length === 0 ? (
				<p>(empty)</p>
			) : (
				<ul>
					{group.items.map((todo, index) => (
						<li key={todo.id}>
							<section class="task">
								<input type="checkbox" id={`task-${todo.id}`} value={`task-${todo.id}`} />
								{/* GEÄNDERT: <p> durch <div> ersetzt, um Hydrierungsfehler zu vermeiden */}
								<div class="task-details">
									<label htmlFor={`task-${todo.id}`}>#{index} - {todo.text}</label>
									<br/><br/>
									Due to: {todo.dueDate instanceof Date ? todo.dueDate.toLocaleDateString() : String(todo.dueDate || '')} - <span class="overdue"><TimePassed timestamp={todo.dueDate}></TimePassed></span>
									<br/><br/>
									<span class="tag">#SomeTag</span>
									<span class="tag">#Important</span>	
								</div>
							</section>
						</li>
					))}
				</ul>
			)}
		</div>
	);
}