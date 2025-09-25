// Budget management functionality

class BudgetManager {
    constructor() {
        this.alertedBudgets = new Set();
        this.init();
    }

    init() {
        this.setupEventListeners();
        // Budgets are loaded by app, wait a bit then update UI
        setTimeout(() => this.updateBudgetUI(), 1000);
    }

    setupEventListeners() {
        // Add budget button
        document.addEventListener('click', (e) => {
            if (e.target.closest('#addBudgetBtn')) {
                this.showAddBudgetModal();
            }
        });

        // Filters and search
        document.getElementById('budgetSearch')?.addEventListener('input', () => this.updateBudgetUI());
        document.getElementById('budgetPeriodFilter')?.addEventListener('change', () => this.updateBudgetUI());
        document.getElementById('budgetSort')?.addEventListener('change', () => this.updateBudgetUI());
    }

    // Removed loadBudgets and saveBudgets, using app.budgets

    updateBudgetUI() {
        this.calculateSpent();
        this.checkBudgetAlerts();
        this.updateBudgetProgress();
        this.renderBudgetCategories();
    }

    calculateSpent() {
        app.budgets.forEach(budget => {
            budget.spent = app.transactions
                .filter(t => t.category_id == budget.category_id && t.type === 'expense')
                .reduce((sum, t) => sum + t.amount, 0);
        });
    }

    checkBudgetAlerts() {
        app.budgets.forEach(budget => {
            const percentage = budget.amount > 0 ? (budget.spent / budget.amount) * 100 : 0;
            const budgetId = budget.id;

            if (percentage >= 100 && !this.alertedBudgets.has(budgetId + '_over')) {
                app.showNotification(`Budget ${app.getCategoryName(budget.category_id)} telah melebihi batas!`, 'warning');
                this.alertedBudgets.add(budgetId + '_over');
            } else if (percentage >= 80 && percentage < 100 && !this.alertedBudgets.has(budgetId + '_warning')) {
                app.showNotification(`Budget ${app.getCategoryName(budget.category_id)} hampir habis (${Math.round(percentage)}%)`, 'info');
                this.alertedBudgets.add(budgetId + '_warning');
            }
        });
    }

    updateBudgetProgress() {
        const totalBudget = app.budgets.reduce((sum, budget) => sum + budget.amount, 0);
        const totalSpent = app.budgets.reduce((sum, budget) => sum + budget.spent, 0);
        const remaining = totalBudget - totalSpent;
        const percentage = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

        document.getElementById('totalBudget').textContent = this.formatCurrency(totalBudget);
        document.getElementById('usedBudget').textContent = this.formatCurrency(totalSpent);
        document.getElementById('remainingBudget2').textContent = this.formatCurrency(remaining);

        const progressCircle = document.getElementById('budgetProgress');
        if (progressCircle) {
            progressCircle.style.setProperty('--percentage', `${percentage}%`);
            document.querySelector('.progress-text').textContent = `${Math.round(percentage)}%`;
        }
    }

    renderBudgetCategories() {
        const container = document.getElementById('budgetCategoriesList');

        // Apply filters and sorting
        let filteredBudgets = app.budgets;

        const search = document.getElementById('budgetSearch')?.value.toLowerCase() || '';
        if (search) {
            filteredBudgets = filteredBudgets.filter(budget =>
                app.getCategoryName(budget.category_id).toLowerCase().includes(search)
            );
        }

        const periodFilter = document.getElementById('budgetPeriodFilter')?.value || 'all';
        if (periodFilter !== 'all') {
            filteredBudgets = filteredBudgets.filter(budget => budget.period === periodFilter);
        }

        const sortBy = document.getElementById('budgetSort')?.value || 'category';
        filteredBudgets.sort((a, b) => {
            if (sortBy === 'category') {
                return app.getCategoryName(a.category_id).localeCompare(app.getCategoryName(b.category_id));
            } else if (sortBy === 'amount') {
                return b.amount - a.amount;
            } else if (sortBy === 'spent') {
                return b.spent - a.spent;
            } else if (sortBy === 'remaining') {
                return (b.amount - b.spent) - (a.amount - a.spent);
            }
            return 0;
        });

        if (filteredBudgets.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-piggy-bank"></i>
                    <h3>Tidak ada budget yang sesuai</h3>
                    <p>Coba ubah filter atau tambah budget baru</p>
                    <button class="btn btn-primary" onclick="budgetManager.showAddBudgetModal()">
                        <i class="fas fa-plus"></i>
                        Tambah Budget
                    </button>
                </div>
            `;
            return;
        }

        container.innerHTML = filteredBudgets.map(budget => {
            const category = app.categories.find(c => c.id === budget.category_id);
            const percentage = budget.amount > 0 ? (budget.spent / budget.amount) * 100 : 0;
            const remaining = budget.amount - budget.spent;

            return `
                <div class="budget-item animate-fade-in">
                    <div class="budget-info">
                        <div class="budget-category">
                            <i class="${category?.icon || 'fas fa-ellipsis-h'}" style="color: ${category?.color || '#6b7280'}"></i>
                            <span>${category?.name || 'Kategori Tidak Ditemukan'}</span>
                        </div>
                        <div class="budget-amounts">
                            <div class="budget-spent">Terpakai: ${this.formatCurrency(budget.spent)}</div>
                            <div class="budget-remaining">Sisa: ${this.formatCurrency(remaining)}</div>
                        </div>
                    </div>
                    <div class="budget-progress">
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${Math.min(percentage, 100)}%"></div>
                        </div>
                        <div class="progress-text">${Math.round(percentage)}%</div>
                    </div>
                    <div class="budget-actions">
                        <button class="btn btn-edit" onclick="budgetManager.editBudget(${budget.id})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-delete" onclick="budgetManager.deleteBudget(${budget.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    showAddBudgetModal(budget = null) {
        const modal = document.getElementById('budgetModal');
        const title = document.getElementById('budgetModalTitle');
        const form = document.getElementById('budgetForm');
        const categorySelect = document.getElementById('budgetCategory');
        const amountInput = document.getElementById('budgetAmount');
        const periodSelect = document.getElementById('budgetPeriod');

        // Set title
        title.textContent = budget ? 'Edit Budget' : 'Tambah Budget';

        // Populate category select
        categorySelect.innerHTML = app.categories.filter(c => c.type === 'expense').map(category =>
            `<option value="${category.id}" ${budget && budget.category_id === category.id ? 'selected' : ''}>${category.name}</option>`
        ).join('');

        // Set form values
        amountInput.value = budget ? budget.amount : '';
        periodSelect.value = budget ? budget.period : 'monthly';

        // Show modal
        modal.classList.add('active');

        // Setup form handler (remove previous listeners)
        form.onsubmit = null;
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveBudget(budget);
        });
    }

    async saveBudget(existingBudget = null) {
        const budgetData = {
            category_id: parseInt(document.getElementById('budgetCategory').value),
            amount: parseFloat(document.getElementById('budgetAmount').value),
            period: document.getElementById('budgetPeriod').value,
            spent: existingBudget ? existingBudget.spent : 0
        };

        if (this.validateBudget(budgetData)) {
            try {
                if (existingBudget) {
                    // Update existing budget
                    const index = app.budgets.findIndex(b => b.id === existingBudget.id);
                    if (index !== -1) {
                        app.budgets[index] = { ...app.budgets[index], ...budgetData };
                    }
                } else {
                    // Add new budget
                    const newBudget = {
                        id: Date.now(),
                        ...budgetData
                    };
                    app.budgets.push(newBudget);
                }

                // Save all budgets to DB
                for (const budget of app.budgets) {
                    await dbManager.saveBudget(budget);
                }

                this.closeModal();
                this.updateBudgetUI();
                app.updateUI(); // Update balance after budget change
                app.showNotification('Budget berhasil disimpan!', 'success');
            } catch (error) {
                app.showNotification('Terjadi kesalahan koneksi', 'error');
            }
        }
    }

    validateBudget(budget) {
        if (!budget.amount || budget.amount <= 0) {
            app.showNotification('Jumlah budget harus lebih besar dari 0', 'error');
            return false;
        }
        if (!budget.category_id) {
            app.showNotification('Pilih kategori budget', 'error');
            return false;
        }
        return true;
    }

    editBudget(id) {
        const budget = app.budgets.find(b => b.id === id);
        if (budget) {
            this.showAddBudgetModal(budget);
        }
    }

    async deleteBudget(id) {
        if (confirm('Apakah Anda yakin ingin menghapus budget ini?')) {
            app.budgets = app.budgets.filter(b => b.id !== id);
            await dbManager.deleteBudget(id);
            this.updateBudgetUI();
            app.updateUI(); // Update balance after budget deletion
            app.showNotification('Budget berhasil dihapus!', 'success');
        }
    }

    syncExpenseWithBudget(expense) {
        const budget = app.budgets.find(b => b.category_id == expense.category_id);
        if (budget) {
            budget.spent += expense.amount;
            // Save budgets to DB
            (async () => {
                for (const b of app.budgets) {
                    await dbManager.saveBudget(b);
                }
            })();
            this.updateBudgetUI();
        }
    }

    closeModal() {
        const modal = document.getElementById('budgetModal');
        if (modal) {
            modal.classList.remove('active');
        }
    }

    formatCurrency(amount) {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(amount);
    }
}

// Initialize budget manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('budgetPage')) {
        window.budgetManager = new BudgetManager();
    }
});

// Global functions for HTML onclick handlers
function showAddBudgetModal() {
    budgetManager.showAddBudgetModal();
}
