import ListEntryComp from "./components/ListEntryComp";

export interface Task {
	id: string;
	listId: string; // Verknüpfung zur Liste
	text: string;
	dueDate: Date | null;
	done: boolean;
}

export interface TaskList {
	id: string;
	name: string;
	items: Task[]; 
}

const DB_NAME = "organizar";
const DB_VERSION = 4;  
const TABLE_LISTS = "lists";
const TABLE_TASKS = "tasks";  

function openDb(): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		const req = indexedDB.open(DB_NAME, DB_VERSION);

		req.onupgradeneeded = (event) => {
			const db = req.result;
			const tx = req.transaction!; // Die offizielle Upgrade-Transaktion nutzen

			// 1. Listen-Tabelle anlegen, falls komplett neu
			if (!db.objectStoreNames.contains(TABLE_LISTS)) {
				db.createObjectStore(TABLE_LISTS, { keyPath: "id" });
			}

			// 2. Neue Task-Tabelle und Index anlegen
			let taskStore: IDBObjectStore;
			if (!db.objectStoreNames.contains(TABLE_TASKS)) {
				taskStore = db.createObjectStore(TABLE_TASKS, { keyPath: "id" });
				taskStore.createIndex("listId", "listId", { unique: false });
			} else {
				taskStore = tx.objectStore(TABLE_TASKS);
			}
 
		};

		req.onsuccess = () => resolve(req.result);
		req.onerror = () => reject(req.error);
	});
}
function runMultiTx<T>(
	storeNames: string[],
	mode: IDBTransactionMode,
	fn: (tx: IDBTransaction) => Promise<T>
): Promise<T> {
	return new Promise(async (resolve, reject) => {
		try {
			const db = await openDb();
			const tx = db.transaction(storeNames, mode);
			const result = await fn(tx);

			tx.oncomplete = () => {
				db.close();
				resolve(result);
			};
			tx.onerror = () => {
				db.close();
				reject(tx.error);
			};
			tx.onabort = () => {
				db.close();
				reject(tx.error);
			};
		} catch (e) {
			reject(e);
		}
	});
}

export const taskDb = {
	// Lädt alle Listen und befüllt sie mit den dazugehörigen Tasks
	async loadLists(): Promise<TaskList[]> {
		return runMultiTx<TaskList[]>(
			[TABLE_LISTS, TABLE_TASKS],
			"readonly",
			(tx) =>
				new Promise((resolve, reject) => {
					const listStore = tx.objectStore(TABLE_LISTS);
					const taskStore = tx.objectStore(TABLE_TASKS);
					
					const listReq = listStore.getAll();

					listReq.onsuccess = () => {
						const lists = listReq.result as TaskList[];
						
						// Wenn keine Listen da sind, direkt abbrechen
						if (lists.length === 0) {
							return resolve([]);
						}

						const taskReq = taskStore.getAll();
						
						taskReq.onsuccess = () => {
							const allTasks = taskReq.result as Task[];
							
							// Tasks den jeweiligen Listen anhand der listId zuordnen
							const listsWithTasks = lists.map(list => ({
								...list,
								items: allTasks.filter(task => task.listId === list.id)
							}));
							
							resolve(listsWithTasks);
						};
						taskReq.onerror = () => reject(taskReq.error);
					};
					listReq.onerror = () => reject(listReq.error);
				})
		);
	},

	// Speichert die Liste und alle enthaltenen Aufgaben separat ab
	async upsertList(list: TaskList): Promise<void> {
		return runMultiTx<void>(
			[TABLE_LISTS, TABLE_TASKS],
			"readwrite",
			(tx) =>
				new Promise((resolve, reject) => {
					const listStore = tx.objectStore(TABLE_LISTS);
					const taskStore = tx.objectStore(TABLE_TASKS);

					// 1. Liste ohne die items-Property speichern
					const { items, ...listData } = list;
					const listReq = listStore.put(listData);

					listReq.onsuccess = () => {
						// 2. Bestehende Tasks für diese Liste löschen, um Reste zu vermeiden
						const index = taskStore.index("listId");
						const request = index.openCursor(IDBKeyRange.only(list.id));

						request.onsuccess = (event) => {
							const cursor = (event.target as IDBRequest<IDBCursorWithValue | null>).result;
							if (cursor) {
								cursor.delete();
								cursor.continue();
							} else {
								// 3. Neue/Aktualisierte Tasks speichern
								if (!items || items.length === 0) {
									return resolve();
								}

								let completedSaved = 0;
								items.forEach(task => {
									// Sicherstellen, dass die listId gesetzt ist
									task.listId = list.id; 
									const taskReq = taskStore.put(task);
									
									taskReq.onsuccess = () => {
										completedSaved++;
										if (completedSaved === items.length) {
											resolve();
										}
									};
									taskReq.onerror = () => reject(taskReq.error);
								});
							}
						};
						request.onerror = () => reject(request.error);
					};
					listReq.onerror = () => reject(listReq.error);
				})
		);
	},

	// Löscht eine Liste und alle damit verknüpften Aufgaben
	async deleteList(listId: number): Promise<void> {
		return runMultiTx<void>(
			[TABLE_LISTS, TABLE_TASKS],
			"readwrite",
			(tx) =>
				new Promise((resolve, reject) => {
					const listStore = tx.objectStore(TABLE_LISTS);
					const taskStore = tx.objectStore(TABLE_TASKS);

					const deleteListReq = listStore.delete(listId);

					deleteListReq.onsuccess = () => {
						const index = taskStore.index("listId");
						const cursorReq = index.openCursor(IDBKeyRange.only(listId));

						cursorReq.onsuccess = (event) => {
							const cursor = (event.target as IDBRequest<IDBCursorWithValue | null>).result;
							if (cursor) {
								cursor.delete();
								cursor.continue();
							} else {
								resolve();
							}
						};
						cursorReq.onerror = () => reject(cursorReq.error);
					};
					deleteListReq.onerror = () => reject(deleteListReq.error);
				})
		);
	}
};
