// src/taskDb.ts
export interface Todo {
	id: number;
	text: string;
	dueDate: Date;
}

export interface TodoListGroup {
	id: number;
	name: string;
	items: Todo[];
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
	async loadGroups(): Promise<TodoListGroup[]> {
		return runTx<TodoListGroup[]>(
			TABLE_LISTS,
			"readonly",
			(store) =>
				new Promise((resolve, reject) => {
					const req = store.getAll();

					req.onsuccess = () => resolve(req.result as TodoListGroup[]);
					req.onerror = () => reject(req.error);
				})
		);
	},

	async upsertGroup(group: TodoListGroup): Promise<void> {
		return runTx<void>(
			TABLE_LISTS,
			"readwrite",
			(store) =>
				new Promise((resolve, reject) => {
					const req = store.put(group);

					req.onsuccess = () => resolve();
					req.onerror = () => reject(req.error);
				})
		);
	},
};
