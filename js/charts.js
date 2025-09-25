// Charts and Reports functionality

class ChartManager {
    constructor() {
        this.charts = {};
        this.init();
    }

    init() {
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Monthly report period selector
        document.getElementById('monthlyReportPeriod')?.addEventListener('change', () => {
            this.updateMonthlyReportChart();
        });

        // Chart period selector
        document.getElementById('chartPeriod')?.addEventListener('change', () => {
            this.updateExpenseChart();
        });
    }

    updateAllCharts() {
        this.updateExpenseChart();
        this.updateMonthlyReportChart();
        this.updateCategoryComparisonChart();
    }

    updateExpenseChart() {
        const period = document.getElementById('chartPeriod')?.value || 'month';
        const chartData = this.getExpenseChartData(period);

        const ctx = document.getElementById('expenseChart');
        if (!ctx) return;

        // Destroy any existing chart on this canvas
        const existingChart = Chart.getChart(ctx);
        if (existingChart) {
            existingChart.destroy();
        }

        // Create new chart
        try {
            this.charts.expenseChart = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: chartData.labels,
                    datasets: [{
                        data: chartData.data,
                        backgroundColor: chartData.colors,
                        borderWidth: 1,
                        hoverOffset: 10
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: '70%',
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: {
                                padding: 15,
                                usePointStyle: true,
                                font: {
                                    size: 14,
                                    weight: 'bold'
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
        } catch (error) {
            console.error('Error creating expense chart:', error);
        }
    }

    updateMonthlyReportChart() {
        const period = document.getElementById('monthlyReportPeriod')?.value || '2024-01';
        const chartData = this.getMonthlyReportData(period);

        const ctx = document.getElementById('monthlyReportChart');
        if (!ctx) return;

        // Destroy any existing chart on this canvas
        const existingChart = Chart.getChart(ctx);
        if (existingChart) {
            existingChart.destroy();
        }

        // Create new chart
        this.charts.monthlyReportChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: chartData.labels,
                datasets: [
                    {
                        label: 'Pemasukan',
                        data: chartData.income,
                        backgroundColor: 'rgba(34, 197, 94, 0.8)',
                        borderColor: 'rgba(34, 197, 94, 1)',
                        borderWidth: 1
                    },
                    {
                        label: 'Pengeluaran',
                        data: chartData.expense,
                        backgroundColor: 'rgba(239, 68, 68, 0.8)',
                        borderColor: 'rgba(239, 68, 68, 1)',
                        borderWidth: 1
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: (value) => `Rp ${value.toLocaleString('id-ID')}`
                        }
                    }
                },
                plugins: {
                    legend: {
                        position: 'top'
                    },
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                return `${context.dataset.label}: Rp ${context.parsed.y.toLocaleString('id-ID')}`;
                            }
                        }
                    }
                }
            }
        });
    }

    updateCategoryComparisonChart() {
        const chartData = this.getCategoryComparisonData();

        const ctx = document.getElementById('categoryComparisonChart');
        if (!ctx) return;

        // Destroy any existing chart on this canvas
        const existingChart = Chart.getChart(ctx);
        if (existingChart) {
            existingChart.destroy();
        }

        // Create new chart
        this.charts.categoryComparisonChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: chartData.labels,
                datasets: [{
                    label: 'Total',
                    data: chartData.data,
                    borderColor: 'rgba(37, 99, 235, 1)',
                    backgroundColor: 'rgba(37, 99, 235, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: (value) => `Rp ${value.toLocaleString('id-ID')}`
                        }
                    }
                },
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                return `Total: Rp ${context.parsed.y.toLocaleString('id-ID')}`;
                            }
                        }
                    }
                }
            }
        });
    }

    getExpenseChartData(period) {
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
            categoryTotals[transaction.category_id] = (categoryTotals[transaction.category_id] || 0) + transaction.amount;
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

    getMonthlyReportData(period) {
        const [year, month] = period.split('-');
        const transactions = app.transactions.filter(t => {
            const transactionDate = new Date(t.date);
            return transactionDate.getFullYear() === parseInt(year) &&
                   transactionDate.getMonth() === parseInt(month) - 1;
        });

        // Group by day
        const dailyTotals = {};
        transactions.forEach(transaction => {
            const day = new Date(transaction.date).getDate();
            if (!dailyTotals[day]) {
                dailyTotals[day] = { income: 0, expense: 0 };
            }
            dailyTotals[day][transaction.type] += transaction.amount;
        });

        // Get number of days in month
        const daysInMonth = new Date(parseInt(year), parseInt(month), 0).getDate();
        const labels = [];
        const income = [];
        const expense = [];

        for (let day = 1; day <= daysInMonth; day++) {
            labels.push(day.toString());
            income.push(dailyTotals[day]?.income || 0);
            expense.push(dailyTotals[day]?.expense || 0);
        }

        return { labels, income, expense };
    }

    getCategoryComparisonData() {
        const categories = app.categories;
        const categoryTotals = {};

        // Calculate total for each category
        app.transactions.forEach(transaction => {
            categoryTotals[transaction.category_id] = (categoryTotals[transaction.category_id] || 0) + transaction.amount;
        });

        // Prepare chart data
        const labels = [];
        const data = [];

        categories.forEach(category => {
            labels.push(category.name);
            data.push(categoryTotals[category.id] || 0);
        });

        return { labels, data };
    }

    exportReport(type = 'summary') {
        let reportData = '';
        let filename = '';

        switch (type) {
            case 'summary':
                reportData = this.generateSummaryReport();
                filename = `laporan_ringkasan_${new Date().toISOString().split('T')[0]}.csv`;
                break;
            case 'monthly':
                reportData = this.generateMonthlyReport();
                filename = `laporan_bulanan_${new Date().toISOString().split('T')[0]}.csv`;
                break;
            case 'category':
                reportData = this.generateCategoryReport();
                filename = `laporan_kategori_${new Date().toISOString().split('T')[0]}.csv`;
                break;
        }

        // Download CSV file
        const blob = new Blob([reportData], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        app.showNotification('Laporan berhasil diekspor!', 'success');
    }

    generateSummaryReport() {
        const totalIncome = app.getTotalIncome();
        const totalExpense = app.getTotalExpense();
        const balance = totalIncome - totalExpense;

        return `Laporan Ringkasan Keuangan\n\n` +
               `Total Pemasukan,Rp ${totalIncome.toLocaleString('id-ID')}\n` +
               `Total Pengeluaran,Rp ${totalExpense.toLocaleString('id-ID')}\n` +
               `Saldo,Rp ${balance.toLocaleString('id-ID')}\n` +
               `Jumlah Transaksi,${app.transactions.length}\n` +
               `Tanggal Laporan,${new Date().toLocaleDateString('id-ID')}\n`;
    }

    generateMonthlyReport() {
        const monthlyData = this.getMonthlyReportData('2024-01'); // Current month
        let csv = 'Hari,Pemasukan,Pengeluaran\n';

        monthlyData.labels.forEach((day, index) => {
            csv += `${day},${monthlyData.income[index]},${monthlyData.expense[index]}\n`;
        });

        return csv;
    }

    generateCategoryReport() {
        const categoryTotals = {};
        app.transactions.forEach(transaction => {
            categoryTotals[transaction.category_id] = (categoryTotals[transaction.category_id] || 0) + transaction.amount;
        });

        let csv = 'Kategori,Total\n';
        Object.entries(categoryTotals).forEach(([categoryId, amount]) => {
            csv += `${app.getCategoryName(categoryId)},${amount}\n`;
        });

        return csv;
    }
}

// Initialize chart manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('reportsPage') || document.getElementById('dashboardPage')) {
        window.chartManager = new ChartManager();
    }
});
