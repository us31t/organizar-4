import { Dispatch, StateUpdater, useState } from 'preact/hooks';
import ListItemService from '../hooks/taskService'
import { TaskList } from '../pages/GridView/taskDb';


type AddListItemCompnentProps = {
	setActiveTaskList: Dispatch<StateUpdater<TaskList | undefined>>,
	list: TaskList,
}

export function AddListItemCompnent({setActiveTaskList, list }:AddListItemCompnentProps) {
	const [draftTaskName, setDraftTaskName] =  useState<string>("");

	return (
		<form class="add-a-list-item-form" onSubmit={async (e)=>{
			const updatedList = await ListItemService.addItemToList(e,list,draftTaskName,list.items.length);
			setDraftTaskName("");
			setActiveTaskList(updatedList);
		}}>
			<label>
					<input 	
						value={draftTaskName}
						onInput={(e) => setDraftTaskName((e.currentTarget as HTMLInputElement).value)}
						placeholder={"Whats on your mind regarding '" + list.name + "' ?"}
						class="new-item-textfield"
					/>
				</label>
				<button type="submit">+ Add</button>
		</form>
	);
}