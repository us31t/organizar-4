export interface Task {
	uuid: string;
	listUuid: string;
	text: string;
	dueDate: Date | null;
	done: Date | null;
	archived: Date | null;
	sortOrder: number;
}

export interface TaskList {
	uuid: string;
	name: string;
	items: Task[];
	archived: Date | null;
	shared: Date | null;
}

const DB_NAME = "organizar";
const DB_VERSION = 5;
const TABLE_LISTS = "lists";
const TABLE_TASKS = "tasks";

// ◄ 1. Tiny helper that turns ANY IDBRequest into a clean Promise
const reqToPromise = <T>(req: IDBRequest<T>): Promise<T> =>
	new Promise((resolve, reject) => {
		req.onsuccess = () => resolve(req.result);
		req.onerror = () => reject(req.error);
	});

const isUuid = (val: unknown): val is string =>
	typeof val === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(val);

function openDb(): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		const req = indexedDB.open(DB_NAME, DB_VERSION);

		req.onupgradeneeded = async (event) => {
			const db = req.result;
			const tx = req.transaction!;

			// Read old data first (if upgrading from v4)
			const oldLists = db.objectStoreNames.contains(TABLE_LISTS)
				? await reqToPromise<any[]>(tx.objectStore(TABLE_LISTS).getAll())
				: [];
			const oldTasks = db.objectStoreNames.contains(TABLE_TASKS)
				? await reqToPromise<any[]>(tx.objectStore(TABLE_TASKS).getAll())
				: [];

			// Rebuild stores with keyPath: "uuid"
			if (db.objectStoreNames.contains(TABLE_LISTS)) db.deleteObjectStore(TABLE_LISTS);
			if (db.objectStoreNames.contains(TABLE_TASKS)) db.deleteObjectStore(TABLE_TASKS);

			const listStore = db.createObjectStore(TABLE_LISTS, { keyPath: "uuid" });
			const taskStore = db.createObjectStore(TABLE_TASKS, { keyPath: "uuid" });
			taskStore.createIndex("listUuid", "listUuid", { unique: false });

			// Migrate lists & keep oldId -> newUuid mapping
			const idMap = new Map<string, string>();
			for (const { id, items, entries, ...rest } of oldLists) {
				const oldId = id ?? rest.uuid;
				const uuid = isUuid(oldId) ? oldId : crypto.randomUUID();
				if (oldId) idMap.set(String(oldId), uuid);
				listStore.put({ shared: null, ...rest, uuid });
			}

			// Migrate tasks & remap listId -> listUuid
			for (const { id, listId, ...rest } of oldTasks) {
				const oldId = id ?? rest.uuid;
				const uuid = isUuid(oldId) ? oldId : crypto.randomUUID();
				const listUuid = idMap.get(String(listId)) ?? (isUuid(listId) ? listId : crypto.randomUUID());
				taskStore.put({ ...rest, uuid, listUuid });
			}
		};

		req.onsuccess = () => resolve(req.result);
		req.onerror = () => reject(req.error);
	});
}

async function withTx<T>(
	stores: string[],
	mode: IDBTransactionMode,
	fn: (tx: IDBTransaction) => Promise<T>
): Promise<T> {
	const db = await openDb();
	try {
		const tx = db.transaction(stores, mode);
		const result = await fn(tx);
		await new Promise<void>((resolve, reject) => {
			tx.oncomplete = () => resolve();
			tx.onerror = () => reject(tx.error);
			tx.onabort = () => reject(tx.error);
		});
		return result;
	} finally {
		db.close();
	}
}

export const taskDb = {
	async loadLists(): Promise<TaskList[]> {
		return withTx([TABLE_LISTS, TABLE_TASKS], "readonly", async (tx) => {
			const [lists, tasks] = await Promise.all([
				reqToPromise<TaskList[]>(tx.objectStore(TABLE_LISTS).getAll()),
				reqToPromise<Task[]>(tx.objectStore(TABLE_TASKS).getAll())
			]);

			return lists.map((list) => ({
				...list,
				shared: list.shared ?? null,
				items: tasks
					.filter((t) => t.listUuid === list.uuid)
					.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
			}));
		});
	},

	async upsertList(list: TaskList): Promise<void> {
		return withTx([TABLE_LISTS, TABLE_TASKS], "readwrite", async (tx) => {
			const { items, ...listData } = list;
			const uuid = list.uuid || crypto.randomUUID();

			tx.objectStore(TABLE_LISTS).put({ ...listData, uuid });

			const taskStore = tx.objectStore(TABLE_TASKS);
			items?.forEach((item, index) => {
				taskStore.put({
					...item,
					uuid: item.uuid || crypto.randomUUID(),
					listUuid: uuid,
					sortOrder: index
				});
			});
		});
	},

	async getTask(taskUuid: string): Promise<Task | null> {
		return withTx([TABLE_TASKS], "readonly", async (tx) => {
			const task = await reqToPromise<Task | undefined>(
				tx.objectStore(TABLE_TASKS).get(taskUuid)
			);
			return task ?? null;
		});
	},

	async upsertTask(task: Task): Promise<void> {
		return withTx([TABLE_TASKS], "readwrite", async (tx) => {
			tx.objectStore(TABLE_TASKS).put({
				...task,
				uuid: task.uuid || crypto.randomUUID()
			});
		});
	},

	async deleteTask(taskUuid: string): Promise<void> {
		return withTx([TABLE_TASKS], "readwrite", async (tx) => {
			tx.objectStore(TABLE_TASKS).delete(taskUuid);
		});
	},

	async deleteList(listUuid: string): Promise<void> {
		return withTx([TABLE_LISTS, TABLE_TASKS], "readwrite", async (tx) => {
			tx.objectStore(TABLE_LISTS).delete(listUuid);

			const taskStore = tx.objectStore(TABLE_TASKS);
			const taskKeys = await reqToPromise(taskStore.index("listUuid").getAllKeys(listUuid));
			taskKeys.forEach((key) => taskStore.delete(key));
		});
	}
};
