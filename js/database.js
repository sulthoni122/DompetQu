// Database Manager using IndexedDB for local web storage

class DatabaseManager {
    constructor() {
        this.dbName = 'DompetQuDB';
        this.version = 1;
        this.db = null;
        this.init();
    }

    async init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.version);

            request.onerror = () => {
                console.error('IndexedDB error:', request.error);
                reject(request.error);
            };

            request.onsuccess = () => {
                this.db = request.result;
                console.log('Database opened successfully');
                resolve();
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;

                // Create transactions store
                if (!db.objectStoreNames.contains('transactions')) {
                    const transactionStore = db.createObjectStore('transactions', { keyPath: 'id' });
                    transactionStore.createIndex('type', 'type', { unique: false });
                    transactionStore.createIndex('category', 'category', { unique: false });
                    transactionStore.createIndex('date', 'date', { unique: false });
                }

                // Create budgets store
                if (!db.objectStoreNames.contains('budgets')) {
                    const budgetStore = db.createObjectStore('budgets', { keyPath: 'id' });
                    budgetStore.createIndex('category_id', 'category_id', { unique: false });
                }

                // Create settings store for app settings
                if (!db.objectStoreNames.contains('settings')) {
                    db.createObjectStore('settings', { keyPath: 'key' });
                }
            };
        });
    }

    // Transactions CRUD
    async saveTransaction(transaction) {
        return new Promise((resolve, reject) => {
            const transaction_db = this.db.transaction(['transactions'], 'readwrite');
            const store = transaction_db.objectStore('transactions');
            const request = store.put(transaction);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getAllTransactions() {
        return new Promise((resolve, reject) => {
            const transaction_db = this.db.transaction(['transactions'], 'readonly');
            const store = transaction_db.objectStore('transactions');
            const request = store.getAll();

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async deleteTransaction(id) {
        return new Promise((resolve, reject) => {
            const transaction_db = this.db.transaction(['transactions'], 'readwrite');
            const store = transaction_db.objectStore('transactions');
            const request = store.delete(id);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    // Budgets CRUD
    async saveBudget(budget) {
        return new Promise((resolve, reject) => {
            const transaction_db = this.db.transaction(['budgets'], 'readwrite');
            const store = transaction_db.objectStore('budgets');
            const request = store.put(budget);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getAllBudgets() {
        return new Promise((resolve, reject) => {
            const transaction_db = this.db.transaction(['budgets'], 'readonly');
            const store = transaction_db.objectStore('budgets');
            const request = store.getAll();

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async deleteBudget(id) {
        return new Promise((resolve, reject) => {
            const transaction_db = this.db.transaction(['budgets'], 'readwrite');
            const store = transaction_db.objectStore('budgets');
            const request = store.delete(id);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    // Settings CRUD
    async saveSetting(key, value) {
        return new Promise((resolve, reject) => {
            const transaction_db = this.db.transaction(['settings'], 'readwrite');
            const store = transaction_db.objectStore('settings');
            const request = store.put({ key, value });

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getSetting(key) {
        return new Promise((resolve, reject) => {
            const transaction_db = this.db.transaction(['settings'], 'readonly');
            const store = transaction_db.objectStore('settings');
            const request = store.get(key);

            request.onsuccess = () => resolve(request.result ? request.result.value : null);
            request.onerror = () => reject(request.error);
        });
    }

    // Utility methods
    async clearAllData() {
        const transaction_db = this.db.transaction(['transactions', 'budgets', 'settings'], 'readwrite');

        return Promise.all([
            new Promise(resolve => {
                const request = transaction_db.objectStore('transactions').clear();
                request.onsuccess = () => resolve();
            }),
            new Promise(resolve => {
                const request = transaction_db.objectStore('budgets').clear();
                request.onsuccess = () => resolve();
            }),
            new Promise(resolve => {
                const request = transaction_db.objectStore('settings').clear();
                request.onsuccess = () => resolve();
            })
        ]);
    }
}

// Initialize database manager
const dbManager = new DatabaseManager();
