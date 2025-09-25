// Dashboard-specific functionality

class Dashboard {
    constructor() {
        this.charts = {};
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.updateCharts();
    }

    setupEventListeners() {
        // Chart period selector
        document.getElementById('chartPeriod').addEventListener('change', () => {
            this.updateCharts();
        });
    }

    updateCharts() {
        this.updateExpenseChart();
    }

    updateExpenseChart() {
        const period = document.getElementById('chartPeriod').value;
        const chartData = this.getChartData(period);

        const ctx = document.getElementById('expenseChart');
        if (!ctx) return;

        // Destroy existing chart
        if (this.charts.expenseChart) {
            this.charts.expenseChart.destroy();
        }

        // Create new chart
        this.charts.expenseChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: chartData.labels,
                datasets: [{
                    data: chartData.data,
                    backgroundColor: chartData.colors,
                    borderWidth: 0,
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true,
                            font: {
                                size: 12
                            }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                const value = context.parsed;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((value / total) * 100).toFixed(1);
                                return `${context.label}: Rp ${value.toLocaleString('id-ID')} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    }

    getChartData(period) {
        const transactions = app.transactions.filter(t => t.type === 'expense');
        const categories = app.categories;

        // Filter by period
        const now = new Date();
        let startDate = new Date();

        switch (period) {
            case 'week':
                startDate.setDate(now.getDate() - 7);
                break;
            case 'month':
                startDate.setMonth(now.getMonth(), 1);
                break;
            case 'year':
                startDate.setFullYear(now.getFullYear(), 0, 1);
                break;
        }

        const filteredTransactions = transactions.filter(t => new Date(t.date) >= startDate);

        // Group by category
        const categoryTotals = {};
        filteredTransactions.forEach(transaction => {
            categoryTotals[transaction.category] = (categoryTotals[transaction.category] || 0) + transaction.amount;
        });

        // Prepare chart data
        const labels = [];
        const data = [];
        const colors = [];

        Object.entries(categoryTotals).forEach(([categoryId, amount]) => {
            const category = categories.find(c => c.id === categoryId);
            if (category) {
                labels.push(category.name);
                data.push(amount);
                colors.push(category.color);
            }
        });

        // If no data, show empty state
        if (data.length === 0) {
            labels.push('Belum ada data');
            data.push(1);
            colors.push('#e5e7eb');
        }

        return { labels, data, colors };
    }

    updateSummaryCards() {
        // This is handled by the main app updateUI method
        // but we can add any dashboard-specific animations here
        this.animateSummaryCards();
    }

    animateSummaryCards() {
        const cards = document.querySelectorAll('.summary-card');
        cards.forEach((card, index) => {
            setTimeout(() => {
                card.style.opacity = '1';
                card.style.transform = 'translateY(0)';
            }, index * 100);
        });
    }

    // Utility methods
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

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('dashboardPage')) {
        window.dashboard = new Dashboard();
    }
});
