import { useEffect, useState } from 'preact/hooks';
import { useSwipe } from '../../hooks/useSwipe';
import { taskDb, type Task, type TaskList } from "../GridView/taskDb";
import "./style.css";
import ListItemService from "../../hooks/taskService";
import { AddListCompnent } from '../../components/AddListComponent';
import { EditListItemComponent } from '../../components/EditListItemComponent';
import { AddListItemCompnent } from '../../components/AddListItemComponent';
export function SwipeTest() {

	const [lastAction, setLastAction] = useState<string>('None yet');
	const [activeIndex, setActiveIndex] = useState(0);
	const [activeTaskLists, setActiveTaskList] =	useState<TaskList>()
	const [activeTask, setActiveTask] =	useState<Task | null>()

	useEffect(() => {
		taskDb.loadLists().then(ListItemService.setTaskLists).catch(console.error);
	}, []);

	const totalPages = 3;

	const goNext = (source: string) => {
		setLastAction(source);
		setActiveIndex((prev) => Math.min(prev + 1, totalPages - 1));
	};

	const goPrev = (source: string) => {
		setLastAction(source);
		setActiveIndex((prev) => Math.max(prev - 1, 0))
	};

	const swipeHandlers = useSwipe({
		onSwipeLeft: () => goNext('Swiped Left'),
		onSwipeRight: () => goPrev('Swiped Right'),
		threshold: 60,
	});

	const arrowButtonStyle = (disabled: boolean) => ({
		padding: '10px 16px',
		fontSize: '1.2rem',
		cursor: disabled ? 'not-allowed' : 'pointer',
		opacity: disabled ? 0.3 : 1,
		border: '1px solid rgba(0,0,0,0.2)',
		borderRadius: '8px',
		background: 'black',
	});
	
	const getSlideStyle = (index: number) => ({
		flex: '0 0 100%',
		width: '100%',
		boxSizing: 'border-box' as const,
		height: activeIndex === index ? 'auto' : '0px',
		overflow: activeIndex === index ? 'visible' : 'hidden',
	});


	return (
		<div
		class="paged-view"
			{...swipeHandlers}
			style={{
				overflow: 'hidden', // Clips the off-screen slides
				width: '100%',
				display: 'flex',
				flexDirection: 'column',
			}}
		>
			{/* Status Header */}
			<div style={{ padding: '16px 24px 0' }}>
				<p style={{ fontSize: '0.9rem', opacity: 0.7, margin: 0 }}>
					Last action: <strong>{lastAction}</strong> - current index	'{activeIndex}''
				</p>
			</div>

			{/* Sliding Track  */}
			<div
				style={{
					display: 'flex',
					alignItems: 'flex-start',
					width: '100%',
					transition: 'transform 0.3s ease-out',
					transform: `translateX(-${activeIndex * 100}%)`,
				}}
			>
				{/*
				
					Slide 1  - Lists

				*/}
				<div 
					class="list-page"
					style={getSlideStyle(0)}
				>
						<h1>Lists</h1>
						<p>You have {ListItemService.taskLists.value?.length ?? 0} lists.</p>
						<AddListCompnent></AddListCompnent>
						<div class="lists-as-list list">
								{ListItemService.taskLists.value.map((list, index) => (
								<div	class="list item">
										<div class="name" style="min-width: 80%" onClick={() => {
											setActiveTaskList(list);
											goNext("Was on task lists bevore");
										}}>
											{list.name}
										</div>
										<div class="menu">:::</div>
								</div>
							))}
						</div>
						
				</div>

				{/*
				
					Slide 2 List Items
				
				*/}
				<div
					style={getSlideStyle(1)}
				>
					<h1>{activeTaskLists?.name}</h1>
					<p>Your list hast {activeTaskLists?.items.length ?? 0} items.</p>
					{activeTaskLists && (<AddListItemCompnent setActiveTaskList={setActiveTaskList} list={activeTaskLists}></AddListItemCompnent>)}
					<div class="tasks list">
						{activeTaskLists?.items.map((item, index) => (
							<div	class="task item">
								<div class="text"onClick={() => {
									setActiveTask(item);
									goNext("Was on task " + item.text + " bevore");
								}}>{item.text}</div>
								<div class="menu">
									<span class="header-item delete-entry">
									<span class="delete"></span>
									</span>
									<span 
										class="header-item">
										<span class="edit"></span>
									</span>
									<span>:::</span>
								</div>
						</div>
						))}
					</div>
				</div>


				{/* 
				
					slide 3 - Edit List Item 
					
				*/}
				<div style={getSlideStyle(2)}>
					<h1>Edit Task</h1>
					{activeTask && (<EditListItemComponent task={activeTask}></EditListItemComponent>)}
				</div>

			</div>

			{/* Arrow Controls */}
			<div
				style={{
					display: 'flex',
					gap: '12px',
					justifyContent: 'center',
					padding: '16px',
				}}
			>
				<button
					type="button"
					onClick={() => goPrev('Clicked Left Arrow')}
					disabled={(activeIndex == 0)}
					style={arrowButtonStyle(activeIndex === 0)}
					aria-label="Previous view"
				>
					&larr; Prev
				</button>

				<button
					type="button"
					onClick={() => goNext('Clicked Right Arrow')}
					disabled={(activeIndex == totalPages - 1)}
					style={arrowButtonStyle(activeIndex === 2)}
					aria-label="Next view"
				>
					Next &rarr;
				</button>
			</div>
		</div>
	);
}
