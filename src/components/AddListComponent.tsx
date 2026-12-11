import ListItemService from '../hooks/taskService'

export function AddListCompnent() {

	return (
		<form class="add-a-list-form" onSubmit={ListItemService.handleCreateList}>
			<label>
				{ListItemService.taskLists.value.length === 0 ? (
					<span>What is on your mind? Save it to a list!<br/><br/></span>
				) : (<span></span>)}
				<input 
					placeholder={"Enter list name"} 
					value={ListItemService.newTaskListName.value} 
					onInput={ListItemService.handleListTextUpdate} />
			</label>
			<button type="submit">Create</button>
		</form>
	);
}