import ListEntryComp from "./components/ListEntryComp";
 

export interface Task {
	id: number;
	text: string;
	dueDate: Date | null;
	done: boolean | false;
}

export interface TaskList {
	id: number;
	name: string;
	items: Task[];
}

const DB_NAME = "my-tasks";
const DB_VERSION = 2;
const TABLE_LISTS = "task_lists";

function openDb(): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		const req = indexedDB.open(DB_NAME, DB_VERSION);

		req.onupgradeneeded = () => {
			const db = req.result;

			if (!db.objectStoreNames.contains(TABLE_LISTS)) {
				db.createObjectStore(TABLE_LISTS, { keyPath: "id" });
			}
		};

		req.onsuccess = () => resolve(req.result);
		req.onerror = () => reject(req.error);
	});
}

function runTx<T>(
	storeName: string,
	mode: IDBTransactionMode,
	fn: (store: IDBObjectStore) => Promise<T>
): Promise<T> {
	return new Promise(async (resolve, reject) => {
		const db = await openDb();

		const tx = db.transaction(storeName, mode);
		const store = tx.objectStore(storeName);

		try {
			const result = await fn(store);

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
			db.close();
			reject(e);
		}
	});
}

export const taskDb = {
	async loadLists(): Promise<TaskList[]> {
		return runTx<TaskList[]>(
			TABLE_LISTS,
			"readonly",
			(store) =>
				new Promise((resolve, reject) => {
					const req = store.getAll();

					req.onsuccess = () => resolve(req.result as TaskList[]);
					req.onerror = () => reject(req.error);
				})
		);
	},

	async upsertList(list: TaskList): Promise<void> {
		return runTx<void>(
			TABLE_LISTS,
			"readwrite",
			(store) =>
				new Promise((resolve, reject) => {
					const req = store.put(list);

					req.onsuccess = () => resolve();
					req.onerror = () => reject(req.error);
				})
		);
	},

	async deleteList(listId: number): Promise<void> {
		return runTx<void>(
			TABLE_LISTS,
			"readwrite",
			(store) =>
				new Promise((resolve, reject) => {
					const req = store.delete(listId);
					req.onsuccess = () => resolve();
					req.onerror = () => reject(req.error);
				})
		);
	},

	async updateDoneFor(entryId: number): Promise<void> {
		return runTx<void>(
			TABLE_LISTS,
			"readwrite",
			(store) =>
				new Promise((resolve, reject) => {
					const getReq = store.getAll();

					getReq.onsuccess = () => {
						const lists = getReq.result as TaskList[];
						let targetList: TaskList | undefined;
						let targetEntry: Task | undefined;

						for (const list of lists) {
							const entry = list.items.find((item) => item.id === entryId);
							if (entry) {
								targetList = list;
								targetEntry = entry;
								break;
							}
						}

						if (!targetList || !targetEntry) {
							reject(new Error(`Eintrag mit ID ${entryId} wurde nicht gefunden.`));
							return;
						}

						targetEntry.done = !targetEntry.done;

						const putReq = store.put(targetList);
						putReq.onsuccess = () => resolve();
						putReq.onerror = () => reject(putReq.error);
					};

					getReq.onerror = () => reject(getReq.error);
				})
		);
	},

	async deleteListEntry(listId: number, entryId: number): Promise<void> {
		return runTx<void>(
			TABLE_LISTS,
			"readwrite",
			(store) =>
				new Promise((resolve, reject) => {
					const getReq = store.get(listId);

					getReq.onsuccess = () => {
						const list = getReq.result as TaskList | undefined;
						
						if (!list) {
							reject(new Error(`Liste mit ID ${listId} nicht gefunden.`));
							return;
						}

						list.items = list.items.filter((item) => item.id !== entryId);

						const putReq = store.put(list);
						putReq.onsuccess = () => resolve();
						putReq.onerror = () => reject(putReq.error);
					};

					getReq.onerror = () => reject(getReq.error);
				})
		);
	},

	async toggleEntryDone(listId: number, entryId: number, done: boolean): Promise<void> {
		return runTx<void>(
			TABLE_LISTS,
			"readwrite",
			(store) =>
				new Promise((resolve, reject) => {
					const getReq = store.get(listId);

					getReq.onsuccess = () => {
						const list = getReq.result as TaskList | undefined;
						
						if (!list) {
							reject(new Error(`Liste mit ID ${listId} nicht gefunden.`));
							return;
						}

						const entry = list.items.find((item) => item.id === entryId);
						if (!entry) {
							reject(new Error(`Eintrag mit ID ${entryId} nicht gefunden.`));
							return;
						}

						entry.done = done;

						const putReq = store.put(list);
						putReq.onsuccess = () => resolve();
						putReq.onerror = () => reject(putReq.error);
					};

					getReq.onerror = () => reject(getReq.error);
				})
		);
	},

	async updateTask(listId: number, taskId: number, updatedFields: Partial<Omit<Task, "id">>): Promise<void> {
		return runTx<void>(
			TABLE_LISTS,
			"readwrite",
			(store) =>
				new Promise((resolve, reject) => {
					// Wichtig: Sicherstellen, dass die ID ein echtes Number-Objekt ist
					const getReq = store.get(Number(listId));

					getReq.onsuccess = () => {
						const list = getReq.result as TaskList | undefined;
						
						if (!list) {
							reject(new Error(`Liste mit ID ${listId} wurde in IndexedDB nicht gefunden.`));
							return;
						}

						// Index der Aufgabe finden
						const taskIndex = list.items.findIndex((item) => item.id === Number(taskId));
						if (taskIndex === -1) {
							reject(new Error(`Aufgabe mit ID ${taskId} nicht in der Liste ${listId} gefunden.`));
							return;
						}

						// Datums-Korrektur: Falls ein String für das Datum übergeben wurde
						if (updatedFields.dueDate && !(updatedFields.dueDate instanceof Date)) {
							updatedFields.dueDate = new Date(updatedFields.dueDate);
						}

						// Erstellt ein komplett neues Objekt für saubere Reaktivität
						list.items[taskIndex] = {
							...list.items[taskIndex],
							...updatedFields
						};

						const putReq = store.put(list);
						putReq.onsuccess = () => resolve();
						putReq.onerror = () => reject(putReq.error);
					};

					getReq.onerror = () => reject(getReq.error);
				})
		);
	},

	async updateListName(listId: number, newName: string): Promise<void> {
		return runTx<void>(
			TABLE_LISTS,
			"readwrite",
			(store) =>
				new Promise((resolve, reject) => {
					const getReq = store.get(Number(listId));

					getReq.onsuccess = () => {
						const list = getReq.result as TaskList | undefined;
						
						if (!list) {
							reject(new Error(`Liste mit ID ${listId} wurde nicht gefunden.`));
							return;
						}

						// Update only the name field
						list.name = newName;

						const putReq = store.put(list);
						putReq.onsuccess = () => resolve();
						putReq.onerror = () => reject(putReq.error);
					};

					getReq.onerror = () => reject(getReq.error);
				})
		);
	},


};
