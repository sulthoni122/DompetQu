// Enhanced Notification System with Real-time Updates
class NotificationManager {
    constructor() {
        this.notifications = [];
        this.container = null;
        this.autoRefreshIndicator = null;
        this.isOnline = navigator.onLine;
        this.lastUpdate = Date.now();
        this.init();
    }

    init() {
        this.createContainer();
        this.createAutoRefreshIndicator();
        this.setupNetworkListeners();
        this.setupRealTimeUpdates();
    }

    createContainer() {
        this.container = document.createElement('div');
        this.container.className = 'notifications-container';
        document.body.appendChild(this.container);
    }

    createAutoRefreshIndicator() {
        this.autoRefreshIndicator = document.createElement('div');
        this.autoRefreshIndicator.className = 'auto-refresh-indicator';
        this.autoRefreshIndicator.innerHTML = '<i class="fas fa-sync-alt refresh-icon"></i>';
        this.autoRefreshIndicator.title = 'Refresh Data';
        this.autoRefreshIndicator.addEventListener('click', () => this.manualRefresh());
        document.body.appendChild(this.autoRefreshIndicator);
    }

    setupNetworkListeners() {
        window.addEventListener('online', () => {
            this.isOnline = true;
            this.showNotification('Koneksi Internet tersambung kembali', 'success', 'wifi');
            this.updateStatusIndicator();
        });

        window.addEventListener('offline', () => {
            this.isOnline = false;
            this.showNotification('Koneksi Internet terputus', 'warning', 'wifi-slash');
            this.updateStatusIndicator();
        });

        this.updateStatusIndicator();
    }

    setupRealTimeUpdates() {
        // Auto-refresh every 30 seconds when online
        setInterval(() => {
            if (this.isOnline && document.visibilityState === 'visible') {
                this.autoRefresh();
            }
        }, 30000);

        // Refresh when page becomes visible
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible' && this.isOnline) {
                const timeSinceLastUpdate = Date.now() - this.lastUpdate;
                if (timeSinceLastUpdate > 60000) { // 1 minute
                    this.autoRefresh();
                }
            }
        });
    }

    showNotification(message, type = 'info', icon = 'info-circle', duration = 5000, title = '') {
        const notification = {
            id: Date.now() + Math.random(),
            message,
            type,
            icon,
            duration,
            title: title || this.getDefaultTitle(type),
            timestamp: new Date()
        };

        this.notifications.unshift(notification);
        this.renderNotification(notification);

        // Auto-remove after duration
        if (duration > 0) {
            setTimeout(() => {
                this.removeNotification(notification.id);
            }, duration);
        }

        return notification.id;
    }

    getDefaultTitle(type) {
        const titles = {
            success: 'Berhasil',
            error: 'Error',
            warning: 'Peringatan',
            info: 'Informasi'
        };
        return titles[type] || 'Notifikasi';
    }

    renderNotification(notification) {
        const notificationEl = document.createElement('div');
        notificationEl.className = `notification ${notification.type}`;
        notificationEl.setAttribute('data-id', notification.id);

        notificationEl.innerHTML = `
            <div class="notification-icon">
                <i class="fas fa-${notification.icon}"></i>
            </div>
            <div class="notification-content">
                <div class="notification-title">${notification.title}</div>
                <div class="notification-message">${notification.message}</div>
                <div class="notification-actions">
                    <small class="text-muted">${this.formatTime(notification.timestamp)}</small>
                </div>
            </div>
            <button class="notification-close" onclick="notificationManager.removeNotification(${notification.id})">
                <i class="fas fa-times"></i>
            </button>
            ${notification.duration > 0 ? `<div class="notification-progress" style="animation-duration: ${notification.duration}ms;"></div>` : ''}
        `;

        this.container.insertBefore(notificationEl, this.container.firstChild);

        // Trigger animation
        setTimeout(() => {
            notificationEl.classList.add('show');
        }, 10);
    }

    removeNotification(id) {
        const notificationEl = this.container.querySelector(`[data-id="${id}"]`);
        if (notificationEl) {
            notificationEl.classList.remove('show');
            setTimeout(() => {
                if (notificationEl.parentNode) {
                    notificationEl.remove();
                }
            }, 300);
        }

        this.notifications = this.notifications.filter(n => n.id !== id);
    }

    clearAllNotifications() {
        this.notifications.forEach(notification => {
            this.removeNotification(notification.id);
        });
    }

    formatTime(date) {
        return date.toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    updateStatusIndicator() {
        // Update or create status indicator in navigation
        let statusIndicator = document.querySelector('.status-indicator');
        if (!statusIndicator) {
            statusIndicator = document.createElement('div');
            statusIndicator.className = 'status-indicator';
            const navActions = document.querySelector('.nav-actions');
            if (navActions) {
                navActions.insertBefore(statusIndicator, navActions.firstChild);
            }
        }

        const statusClass = this.isOnline ? 'online' : 'offline';
        const statusText = this.isOnline ? 'Online' : 'Offline';
        const statusIcon = this.isOnline ? 'wifi' : 'wifi-slash';

        statusIndicator.className = `status-indicator ${statusClass}`;
        statusIndicator.innerHTML = `
            <span class="status-dot"></span>
            <i class="fas fa-${statusIcon}"></i>
            <span>${statusText}</span>
        `;
    }

    async autoRefresh() {
        if (!this.isOnline) return;

        this.showAutoRefreshIndicator();

        try {
            // Trigger data refresh in all managers
            await this.refreshAllData();

            this.lastUpdate = Date.now();
            this.showNotification('Data berhasil diperbarui', 'success', 'sync', 3000);

        } catch (error) {
            console.error('Auto-refresh failed:', error);
            this.showNotification('Gagal memperbarui data', 'error', 'exclamation-triangle', 5000);
        } finally {
            this.hideAutoRefreshIndicator();
        }
    }

    async manualRefresh() {
        if (!this.isOnline) {
            this.showNotification('Tidak dapat refresh - offline', 'warning', 'wifi-slash');
            return;
        }

        this.autoRefreshIndicator.classList.add('spinning');

        try {
            await this.refreshAllData();
            this.lastUpdate = Date.now();
            this.showNotification('Data berhasil diperbarui secara manual', 'success', 'check-circle', 3000);
        } catch (error) {
            console.error('Manual refresh failed:', error);
            this.showNotification('Gagal memperbarui data', 'error', 'times-circle', 5000);
        } finally {
            this.autoRefreshIndicator.classList.remove('spinning');
        }
    }

    async refreshAllData() {
        const promises = [];

        // Refresh dashboard data
        if (window.dashboardManager) {
            promises.push(window.dashboardManager.refreshData());
        }

        // Refresh transactions
        if (window.transactionManager) {
            promises.push(window.transactionManager.refreshData());
        }

        // Refresh budget data
        if (window.budgetManager) {
            promises.push(window.budgetManager.refreshData());
        }

        // Refresh charts
        if (window.chartManager) {
            promises.push(window.chartManager.refreshData());
        }

        await Promise.all(promises);

        // Add visual feedback to updated elements
        this.addUpdateIndicators();
    }

    addUpdateIndicators() {
        // Add live-update class to key elements
        const elementsToUpdate = [
            '.summary-card',
            '.chart-container',
            '.transactions-list',
            '.budget-overview'
        ];

        elementsToUpdate.forEach(selector => {
            const elements = document.querySelectorAll(selector);
            elements.forEach(element => {
                element.classList.add('live-update');
                setTimeout(() => {
                    element.classList.remove('live-update');
                }, 1000);
            });
        });
    }

    showAutoRefreshIndicator() {
        this.autoRefreshIndicator.classList.add('visible', 'spinning');
    }

    hideAutoRefreshIndicator() {
        this.autoRefreshIndicator.classList.remove('spinning');
        setTimeout(() => {
            this.autoRefreshIndicator.classList.remove('visible');
        }, 1000);
    }

    // Utility methods for other modules
    showSuccess(message, title = '') {
        return this.showNotification(message, 'success', 'check-circle', 4000, title);
    }

    showError(message, title = '') {
        return this.showNotification(message, 'error', 'exclamation-triangle', 6000, title);
    }

    showWarning(message, title = '') {
        return this.showNotification(message, 'warning', 'exclamation-circle', 5000, title);
    }

    showInfo(message, title = '') {
        return this.showNotification(message, 'info', 'info-circle', 4000, title);
    }

    // Loading states
    showLoading(element, text = 'Memuat...') {
        if (typeof element === 'string') {
            element = document.querySelector(element);
        }

        if (!element) return;

        const overlay = document.createElement('div');
        overlay.className = 'loading-overlay';
        overlay.innerHTML = `
            <div class="loading-spinner"></div>
            <span class="loading-text">${text}</span>
        `;

        element.style.position = 'relative';
        element.appendChild(overlay);

        return overlay;
    }

    hideLoading(element) {
        if (typeof element === 'string') {
            element = document.querySelector(element);
        }

        if (!element) return;

        const overlay = element.querySelector('.loading-overlay');
        if (overlay) {
            overlay.remove();
        }
    }

    // Skeleton loading
    showSkeleton(element, type = 'card') {
        if (typeof element === 'string') {
            element = document.querySelector(element);
        }

        if (!element) return;

        element.innerHTML = this.getSkeletonHTML(type);
    }

    getSkeletonHTML(type) {
        switch (type) {
            case 'card':
                return `
                    <div class="skeleton-card">
                        <div class="skeleton-text"></div>
                        <div class="skeleton-text"></div>
                        <div class="skeleton-text"></div>
                    </div>
                `;
            case 'list':
                return Array(3).fill().map(() => `
                    <div class="skeleton-item">
                        <div class="skeleton-text"></div>
                        <div class="skeleton-text" style="width: 60%;"></div>
                    </div>
                `).join('');
            default:
                return '<div class="skeleton-text"></div>';
        }
    }
}

// Initialize notification manager when DOM is ready
let notificationManager;

document.addEventListener('DOMContentLoaded', () => {
    notificationManager = new NotificationManager();

    // Make it globally available
    window.notificationManager = notificationManager;

    // Show welcome notification
    setTimeout(() => {
        notificationManager.showInfo('Selamat datang di DompetQu! Aplikasi siap digunakan.', 'Selamat Datang');
    }, 1000);
});

// Export for ES modules if needed
if (typeof module !== 'undefined' && module.exports) {
    module.exports = NotificationManager;
}
