// DompetQu - Finance Management Application
// Main Application Logic

class DompetQu {
    constructor() {
        this.transactions = [];
        this.budgets = [];
        this.categories = [];
        this.currentUser = null;
        this.currentPage = 'dashboard';
        this.init();
    }

    async init() {
        await this.checkAuth();
        if (this.currentUser) {
            await this.loadCategories();
            await dbManager.init(); // Initialize database
            this.setupEventListeners();
            // Initialize managers for default page (dashboard)
            this.initializePageManagers('dashboard');
            await this.loadData(); // Load data after DB init
            this.updateUI();
        }
    }

    async checkAuth() {
        try {
            // For demo purposes, we'll assume user is logged in
            // In a real app, this would check session/cookies
            this.currentUser = { id: 1, username: 'demo', email: 'demo@example.com' };
            this.showMainApp();
        } catch (error) {
            console.error('Auth check failed:', error);
            this.showLoginPrompt();
        }
    }

    showMainApp() {
        const authSection = document.getElementById('authSection');
        const mainApp = document.getElementById('mainApp');
        if (authSection) authSection.style.display = 'none';
        if (mainApp) mainApp.style.display = 'block';
    }

    showLoginPrompt() {
        const mainApp = document.getElementById('mainApp');
        const authSection = document.getElementById('authSection');
        if (mainApp) mainApp.style.display = 'none';
        if (authSection) authSection.style.display = 'block';
    }

    async loadCategories() {
        try {
            // Fallback to mock categories
            this.categories = [
                {'id': 1, 'name': 'Makanan & Minuman', 'icon': 'fas fa-utensils', 'color': '#ef4444', 'type': 'expense'},
                {'id': 2, 'name': 'Transportasi', 'icon': 'fas fa-car', 'color': '#3b82f6', 'type': 'expense'},
                {'id': 3, 'name': 'Belanja', 'icon': 'fas fa-shopping-bag', 'color': '#f59e0b', 'type': 'expense'},
                {'id': 4, 'name': 'Hiburan', 'icon': 'fas fa-gamepad', 'color': '#8b5cf6', 'type': 'expense'},
                {'id': 5, 'name': 'Kesehatan', 'icon': 'fas fa-heartbeat', 'color': '#10b981', 'type': 'expense'},
                {'id': 6, 'name': 'Pendidikan', 'icon': 'fas fa-graduation-cap', 'color': '#2563eb', 'type': 'expense'},
                {'id': 7, 'name': 'Gaji', 'icon': 'fas fa-money-bill-wave', 'color': '#22c55e', 'type': 'income'},
                {'id': 8, 'name': 'Bisnis', 'icon': 'fas fa-briefcase', 'color': '#6366f1', 'type': 'income'},
                {'id': 9, 'name': 'Investasi', 'icon': 'fas fa-chart-line', 'color': '#059669', 'type': 'income'},
                {'id': 10, 'name': 'Lainnya', 'icon': 'fas fa-ellipsis-h', 'color': '#6b7280', 'type': 'expense'}
            ];
        } catch (error) {
            console.error('Failed to load categories:', error);
            this.categories = [];
        }
    }

    setupEventListeners() {
        // Navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = link.dataset.page;
                this.navigateTo(page);
            });
        });

        // Add transaction button
        const addBtn = document.getElementById('addTransactionBtn');
        if (addBtn) addBtn.addEventListener('click', () => {
            this.showAddTransactionModal();
        });

        // Modal close
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeModal();
            }
        });

        // Transaction form
        const form = document.getElementById('transactionForm');
        if (form) form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveTransaction();
        });

        // Budget form handled by budgetManager

        // Filters
        const filter = document.getElementById('transactionFilter');
        if (filter) filter.addEventListener('change', () => {
            this.filterTransactions();
        });

        const dateFilter = document.getElementById('dateFilter');
        if (dateFilter) dateFilter.addEventListener('change', () => {
            this.filterTransactions();
        });

        const categoryFilter = document.getElementById('categoryFilter');
        if (categoryFilter) categoryFilter.addEventListener('change', () => {
            this.filterTransactions();
        });
    }

    navigateTo(page) {
        // Update navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });
        const activeLink = document.querySelector(`[data-page="${page}"]`);
        if (activeLink) activeLink.classList.add('active');

        // Update pages
        document.querySelectorAll('.page').forEach(pageEl => {
            pageEl.classList.remove('active');
        });
        const pageEl = document.getElementById(`${page}Page`);
        if (pageEl) pageEl.classList.add('active');

        this.currentPage = page;

        // Initialize page-specific managers
        this.initializePageManagers(page);

        this.updateUI();
    }

    initializePageManagers(page) {
        // Initialize budget manager for budget page
        if (page === 'budget' && !window.budgetManager) {
            window.budgetManager = new BudgetManager();
        }

        // Initialize chart manager for reports page and dashboard
        if ((page === 'reports' || page === 'dashboard') && !window.chartManager) {
            setTimeout(() => {
                if (!window.chartManager) {
                    window.chartManager = new ChartManager();
                }
            }, 50);
        }
    }

    showAddTransactionModal(transaction = null) {
        const modal = document.getElementById('transactionModal');
        const form = document.getElementById('transactionForm');
        const title = document.getElementById('modalTitle');
        const editIdField = document.getElementById('editTransactionId');

        if (transaction) {
            title.textContent = 'Edit Transaksi';
            if (editIdField) editIdField.value = transaction.id;
            this.populateTransactionForm(transaction);
        } else {
            title.textContent = 'Tambah Transaksi';
            if (form) form.reset();
            if (editIdField) editIdField.value = '';
            const dateField = document.getElementById('transactionDate');
            if (dateField) dateField.value = new Date().toISOString().split('T')[0];
        }

        this.populateCategorySelect();
        if (modal) modal.classList.add('active');
    }

    populateTransactionForm(transaction) {
        document.getElementById('transactionType').value = transaction.type;
        document.getElementById('transactionAmount').value = transaction.amount;
        document.getElementById('transactionCategory').value = transaction.category_id || transaction.category;
        document.getElementById('transactionDate').value = transaction.date;
        document.getElementById('transactionNote').value = transaction.note || '';
    }

    populateCategorySelect() {
        const categorySelect = document.getElementById('transactionCategory');
        const transactionType = document.getElementById('transactionType').value;
        if (categorySelect) categorySelect.innerHTML = '';

        // Filter categories based on transaction type
        const filteredCategories = this.categories.filter(category =>
            transactionType === 'all' || category.type === transactionType
        );

        filteredCategories.forEach(category => {
            const option = document.createElement('option');
            option.value = category.id;
            option.textContent = category.name;
            if (categorySelect) categorySelect.appendChild(option);
        });

        // Update categories when transaction type changes
        const typeSelect = document.getElementById('transactionType');
        if (typeSelect) typeSelect.addEventListener('change', () => {
            this.populateCategorySelect();
        });
    }

    async saveTransaction() {
        const formData = new FormData(document.getElementById('transactionForm'));
        const editId = document.getElementById('editTransactionId').value;
        const transactionData = {
            amount: parseFloat(formData.get('transactionAmount') || document.getElementById('transactionAmount').value),
            category_id: parseInt(formData.get('transactionCategory') || document.getElementById('transactionCategory').value),
            date: formData.get('transactionDate') || document.getElementById('transactionDate').value,
            note: formData.get('transactionNote') || document.getElementById('transactionNote').value,
            username: this.currentUser.username
        };

        if (this.validateTransaction(transactionData)) {
            try {
                let transaction;
                if (editId) {
                    // Edit existing
                    const existingIndex = this.transactions.findIndex(t => t.id == editId);
                    if (existingIndex !== -1) {
                        transaction = { ...this.transactions[existingIndex], ...transactionData };
                        this.transactions[existingIndex] = transaction;
                    } else {
                        throw new Error('Transaction not found');
                    }
                } else {
                    // New transaction
                    transaction = {
                        id: Date.now(), // Simple ID generation
                        ...transactionData,
                        type: this.categories.find(c => c.id === transactionData.category_id)?.type || 'expense'
                    };
                    this.transactions.push(transaction);
                }

                await dbManager.saveTransaction(transaction); // Save to DB

                // Update budget spent if expense (for new or edited)
                if (transaction.type === 'expense') {
                    // For edit, need to adjust spent
                    if (editId) {
                        // Reset spent for this category and recalculate
                        const budget = this.budgets.find(b => b.category_id == transaction.category_id);
                        if (budget) {
                            // Recalculate spent for this category
                            const categoryExpenses = this.transactions.filter(t => t.type === 'expense' && t.category_id == transaction.category_id);
                            budget.spent = categoryExpenses.reduce((sum, t) => sum + t.amount, 0);
                            await dbManager.saveBudget(budget);
                        }
                    } else {
                        await this.updateBudgetSpent(transaction.category_id, transaction.amount);
                    }
                }

                this.closeModal();
                this.updateUI();
                this.showNotification('Transaksi berhasil disimpan!', 'success');
            } catch (error) {
                console.error('Error saving transaction:', error);
                this.showNotification('Terjadi kesalahan saat menyimpan', 'error');
            }
        }
    }

    async saveBudget(budgetData) {
        try {
            const newBudget = {
                id: Date.now(),
                category_id: budgetData.category_id,
                amount: budgetData.amount,
                spent: 0,
                period: budgetData.period || 'monthly'
            };

            await dbManager.saveBudget(newBudget);
            this.budgets.push(newBudget);

            this.updateUI();
            this.showNotification('Budget berhasil disimpan!', 'success');
        } catch (error) {
            console.error('Error saving budget:', error);
            this.showNotification('Terjadi kesalahan saat menyimpan budget', 'error');
        }
    }

    async updateBudgetSpent(categoryId, amount) {
        try {
            const budget = this.budgets.find(b => b.category_id == categoryId);
            if (budget) {
                budget.spent += amount;
                await dbManager.saveBudget(budget);
            }
        } catch (error) {
            console.error('Error updating budget spent:', error);
        }
    }

    async deleteBudget(id) {
        id = parseInt(id);
        try {
            await dbManager.deleteBudget(id);
            this.budgets = this.budgets.filter(b => b.id !== id);

            this.updateUI();
            this.showNotification('Budget berhasil dihapus!', 'success');
        } catch (error) {
            console.error('Error deleting budget:', error);
            this.showNotification('Terjadi kesalahan saat menghapus budget', 'error');
        }
    }

    getTotalBudgetAllocated() {
        return this.budgets.reduce((sum, b) => sum + b.amount, 0);
    }

    getTotalBudgetSpent() {
        return this.budgets.reduce((sum, b) => sum + b.spent, 0);
    }

    getRemainingBudget() {
        return this.budgets.reduce((sum, b) => sum + (b.amount - b.spent), 0);
    }

    validateTransaction(transaction) {
        if (!transaction.amount || transaction.amount <= 0) {
            this.showNotification('Jumlah transaksi harus lebih besar dari 0', 'error');
            return false;
        }
        if (!transaction.category_id) {
            this.showNotification('Pilih kategori transaksi', 'error');
            return false;
        }
        if (!transaction.date) {
            this.showNotification('Pilih tanggal transaksi', 'error');
            return false;
        }
        return true;
    }

    async deleteTransaction(id) {
        id = parseInt(id); // Ensure id is number
        if (confirm('Apakah Anda yakin ingin menghapus transaksi ini?')) {
            try {
                const transaction = this.transactions.find(t => t.id === id);
                await dbManager.deleteTransaction(id); // Delete from DB
                this.transactions = this.transactions.filter(t => t.id !== id); // Remove from memory

                // If it was an expense in a budgeted category, update budget spent
                if (transaction && transaction.type === 'expense') {
                    const budget = this.budgets.find(b => b.category_id == transaction.category_id);
                    if (budget) {
                        budget.spent -= transaction.amount;
                        if (budget.spent < 0) budget.spent = 0; // Prevent negative
                        await dbManager.saveBudget(budget);
                    }
                }

                this.updateUI();
                this.showNotification('Transaksi berhasil dihapus!', 'success');
            } catch (error) {
                console.error('Error deleting transaction:', error);
                this.showNotification('Terjadi kesalahan saat menghapus', 'error');
            }
        }
    }

    filterTransactions() {
        const typeFilter = document.getElementById('transactionFilter').value;
        const dateFilter = document.getElementById('dateFilter').value;
        const categoryFilter = document.getElementById('categoryFilter').value;

        let filtered = this.transactions;

        if (typeFilter !== 'all') {
            filtered = filtered.filter(t => t.type === typeFilter);
        }

        if (dateFilter) {
            filtered = filtered.filter(t => t.date === dateFilter);
        }

        if (categoryFilter) {
            filtered = filtered.filter(t => t.category == categoryFilter);
        }

        this.renderTransactions(filtered);
    }

    closeModal() {
        const modal = document.getElementById('transactionModal');
        if (modal) modal.classList.remove('active');
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `alert alert-${type} animate-slide-up`;
        notification.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        `;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    async loadData() {
        try {
            this.transactions = await dbManager.getAllTransactions(); // Load from DB
            this.budgets = await dbManager.getAllBudgets(); // Load budgets from DB
        } catch (error) {
            console.error('Failed to load data:', error);
            this.transactions = [];
            this.budgets = [];
        }
    }

    async updateUI() {
        await this.loadData();
        this.updateDashboard();
        this.updateTransactionsPage();
        this.updateBudgetPage();
        this.updateReportsPage();

        // Update charts if chartManager exists
        if (window.chartManager) {
            window.chartManager.updateAllCharts();
        }
    }

    async updateDashboard() {
        try {
            const totalIncome = this.getTotalIncome();
            const totalExpense = this.getTotalExpense();
            const totalBudgetAllocated = this.getTotalBudgetAllocated();
            const nonBudgetedExpenses = this.getNonBudgetedExpenses();
            const balance = totalIncome - totalBudgetAllocated - nonBudgetedExpenses;
            const remainingBudget = this.getRemainingBudget();

            const incomeEl = document.getElementById('totalIncome');
            if (incomeEl) incomeEl.textContent = this.formatCurrency(totalIncome);

            const expenseEl = document.getElementById('totalExpense');
            if (expenseEl) expenseEl.textContent = this.formatCurrency(totalExpense);

            const balanceEl = document.getElementById('totalBalance');
            if (balanceEl) balanceEl.textContent = this.formatCurrency(balance);

            const remainingBudgetEl = document.getElementById('remainingBudget');
            if (remainingBudgetEl) remainingBudgetEl.textContent = this.formatCurrency(remainingBudget);

            this.updateRecentTransactions();
        } catch (error) {
            console.error('Failed to load dashboard data:', error);
        }
    }

    updateTransactionsPage() {
        this.populateCategoryFilter();
        this.filterTransactions();
    }

    populateCategoryFilter() {
        const categoryFilter = document.getElementById('categoryFilter');
        if (categoryFilter) categoryFilter.innerHTML = '<option value="">Semua Kategori</option>';

        this.categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category.id;
            option.textContent = category.name;
            if (categoryFilter) categoryFilter.appendChild(option);
        });
    }

    updateBudgetPage() {
        const totalBudget = this.getTotalBudgetAllocated();
        const totalSpent = this.getTotalBudgetSpent();
        const remainingBudget = this.getRemainingBudget();
        const usedPercentage = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;

        // Update total budget
        const totalBudgetEl = document.getElementById('totalBudget');
        if (totalBudgetEl) totalBudgetEl.textContent = this.formatCurrency(totalBudget);

        // Update used budget
        const usedBudgetEl = document.getElementById('usedBudget');
        if (usedBudgetEl) usedBudgetEl.textContent = this.formatCurrency(totalSpent);

        // Update remaining budget
        const remainingBudgetEl = document.getElementById('remainingBudget2');
        if (remainingBudgetEl) remainingBudgetEl.textContent = this.formatCurrency(remainingBudget);

        // Update progress circle
        const progressEl = document.getElementById('budgetProgress');
        if (progressEl) {
            const progressText = progressEl.querySelector('.progress-text');
            if (progressText) progressText.textContent = `${usedPercentage}%`;
            // You can add CSS to style the progress circle based on percentage
        }

        // Update budget categories list
        if (window.budgetManager) {
            // If on budget page, let budgetManager handle rendering with edit/delete buttons
            window.budgetManager.updateBudgetUI();
        } else {
            this.renderBudgetCategories();
        }
    }

    renderBudgetCategories() {
        const categoriesList = document.getElementById('budgetCategoriesList');
        if (!categoriesList) return;

        if (this.budgets.length === 0) {
            categoriesList.innerHTML = `
                <div class="no-data">
                    <i class="fas fa-piggy-bank"></i>
                    <p>Belum ada budget yang ditetapkan</p>
                    <button class="btn btn-outline" onclick="showAddBudgetModal()">
                        <i class="fas fa-plus"></i>
                        Tambah Budget
                    </button>
                </div>
            `;
            return;
        }

        categoriesList.innerHTML = this.budgets.map(budget => {
            const category = this.categories.find(c => c.id == budget.category_id);
            const categoryName = category ? category.name : 'Kategori Tidak Ditemukan';
            const remaining = budget.amount - budget.spent;
            const percentage = budget.amount > 0 ? Math.round((budget.spent / budget.amount) * 100) : 0;

            return `
                <div class="budget-category-item">
                    <div class="budget-category-header">
                        <h4>${categoryName}</h4>
                        <span class="budget-percentage">${percentage}%</span>
                    </div>
                    <div class="budget-category-details">
                        <div class="budget-amount">
                            <span>Terpakai: ${this.formatCurrency(budget.spent)}</span>
                            <span>Sisa: ${this.formatCurrency(remaining)}</span>
                        </div>
                        <div class="budget-progress-bar">
                            <div class="progress-fill" style="width: ${percentage}%"></div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    updateReportsPage() {
        // Implementation will be added in charts.js
    }

    updateRecentTransactions() {
        const recentList = document.getElementById('recentTransactions');
        if (!recentList) return;

        const recentTransactions = this.transactions
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, 5);

        if (recentTransactions.length === 0) {
            recentList.innerHTML = `
                <div class="no-data">
                    <i class="fas fa-inbox"></i>
                    <p>Belum ada transaksi</p>
                    <button class="btn btn-outline" onclick="app.showAddTransactionModal()">
                        Tambah Transaksi Pertama
                    </button>
                </div>
            `;
            return;
        }

        recentList.innerHTML = recentTransactions.map(transaction => `
            <div class="transaction-item animate-fade-in">
                <div class="transaction-icon ${transaction.type}">
                    <i class="${this.getCategoryIcon(transaction.category_id)}"></i>
                </div>
                <div class="transaction-details">
                    <div class="transaction-category">${this.getCategoryName(transaction.category_id)}</div>
                    <div class="transaction-description">${transaction.note || 'Tanpa catatan'}</div>
                    <div class="transaction-date">${this.formatDate(transaction.date)}</div>
                </div>
                <div class="transaction-amount ${transaction.type}">
                    ${transaction.type === 'income' ? '+' : '-'}${this.formatCurrency(transaction.amount)}
                </div>
            </div>
        `).join('');
    }

    renderTransactions(transactions) {
        const transactionsList = document.getElementById('transactionsList');
        if (!transactionsList) return;

        if (transactions.length === 0) {
            transactionsList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-exchange-alt"></i>
                    <h3>Belum ada transaksi</h3>
                    <p>Tambahkan transaksi pertama Anda untuk mulai melacak keuangan</p>
                    <button class="btn btn-primary" onclick="app.showAddTransactionModal()">
                        <i class="fas fa-plus"></i>
                        Tambah Transaksi
                    </button>
                </div>
            `;
            return;
        }

        transactionsList.innerHTML = transactions.map(transaction => `
            <div class="transaction-item animate-fade-in">
                <div class="transaction-icon ${transaction.type}">
                    <i class="${this.getCategoryIcon(transaction.category_id)}"></i>
                </div>
                <div class="transaction-details">
                    <div class="transaction-category">${this.getCategoryName(transaction.category_id)}</div>
                    <div class="transaction-description">${transaction.note || 'Tanpa catatan'}</div>
                    <div class="transaction-date">${this.formatDate(transaction.date)}</div>
                </div>
                <div class="transaction-amount ${transaction.type}">
                    ${transaction.type === 'income' ? '+' : '-'}${this.formatCurrency(transaction.amount)}
                </div>
                <div class="transaction-actions">
                    <button class="btn btn-edit" onclick="app.editTransaction('${transaction.id}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-delete" onclick="app.deleteTransaction('${transaction.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }

    editTransaction(id) {
        id = parseInt(id);
        const transaction = this.transactions.find(t => t.id === id);
        if (transaction) {
            this.showAddTransactionModal(transaction);
        }
    }

    getTotalIncome() {
        return this.transactions
            .filter(t => t.type === 'income')
            .reduce((sum, t) => sum + t.amount, 0);
    }

    getTotalExpense() {
        return this.transactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);
    }

    getNonBudgetedExpenses() {
        return this.transactions
            .filter(t => t.type === 'expense' && !this.budgets.some(b => b.category_id === t.category_id))
            .reduce((sum, t) => sum + t.amount, 0);
    }

    getCategoryIcon(categoryId) {
        const category = this.categories.find(c => c.id == categoryId);
        return category ? category.icon : 'fas fa-ellipsis-h';
    }

    getCategoryName(categoryId) {
        const category = this.categories.find(c => c.id == categoryId);
        return category ? category.name : 'Lainnya';
    }

    formatCurrency(amount) {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(amount);
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return new Intl.DateTimeFormat('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        }).format(date);
    }
}

// Initialize the application
const app = new DompetQu();

// Budget form handled by budgetManager

// Global functions for HTML onclick handlers
function showAddTransactionModal() {
    app.showAddTransactionModal();
}

function closeModal() {
    app.closeModal();
}

