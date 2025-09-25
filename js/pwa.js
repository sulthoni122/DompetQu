// PWA Registration and Management
class PWAManager {
    constructor() {
        this.deferredPrompt = null;
        this.isOnline = navigator.onLine;
        this.init();
    }

    init() {
        this.registerServiceWorker();
        this.setupInstallPrompt();
        this.setupNetworkListeners();
        this.setupPWAFeatures();
    }

    async registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            try {
                const registration = await navigator.serviceWorker.register('/sw.js', {
                    scope: '/'
                });

                console.log('[PWA] Service Worker registered:', registration.scope);

                // Handle updates
                registration.addEventListener('updatefound', () => {
                    const newWorker = registration.installing;
                    if (newWorker) {
                        newWorker.addEventListener('statechange', () => {
                            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                                this.showUpdateNotification();
                            }
                        });
                    }
                });

                // Handle controller change (new SW activated)
                navigator.serviceWorker.addEventListener('controllerchange', () => {
                    console.log('[PWA] Service Worker updated, reloading page');
                    window.location.reload();
                });

            } catch (error) {
                console.error('[PWA] Service Worker registration failed:', error);
            }
        } else {
            console.warn('[PWA] Service Worker not supported');
        }
    }

    setupInstallPrompt() {
        // Listen for the beforeinstallprompt event
        window.addEventListener('beforeinstallprompt', (e) => {
            console.log('[PWA] Install prompt triggered');
            e.preventDefault();
            this.deferredPrompt = e;

            // Show install button after a delay
            setTimeout(() => {
                this.showInstallPrompt();
            }, 3000);
        });

        // Listen for successful installation
        window.addEventListener('appinstalled', (e) => {
            console.log('[PWA] App installed successfully');
            this.hideInstallPrompt();

            if (window.notificationManager) {
                window.notificationManager.showSuccess(
                    'DompetQu berhasil diinstall! Aplikasi sekarang dapat digunakan offline.',
                    'PWA Installed'
                );
            }
        });
    }

    setupNetworkListeners() {
        window.addEventListener('online', () => {
            this.isOnline = true;
            console.log('[PWA] Back online');

            if (window.notificationManager) {
                window.notificationManager.showSuccess(
                    'Koneksi internet tersambung kembali',
                    'Online'
                );
            }

            // Sync any pending data
            this.syncPendingData();
        });

        window.addEventListener('offline', () => {
            this.isOnline = false;
            console.log('[PWA] Gone offline');

            if (window.notificationManager) {
                window.notificationManager.showWarning(
                    'Koneksi internet terputus. Beberapa fitur mungkin terbatas.',
                    'Offline Mode'
                );
            }
        });
    }

    setupPWAFeatures() {
        // Add PWA-specific classes to body
        document.documentElement.classList.add('pwa-capable');

        // Check if running as PWA
        if (window.matchMedia('(display-mode: standalone)').matches ||
            window.navigator.standalone === true) {
            document.documentElement.classList.add('pwa-mode');
            console.log('[PWA] Running in standalone mode');
        }

        // Handle visibility changes for background sync
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible' && this.isOnline) {
                this.syncPendingData();
            }
        });
    }

    showInstallPrompt() {
        if (!this.deferredPrompt) return;

        // Create install banner
        const installBanner = document.createElement('div');
        installBanner.className = 'install-banner';
        installBanner.innerHTML = `
            <div class="install-content">
                <div class="install-icon">
                    <i class="fas fa-mobile-alt"></i>
                </div>
                <div class="install-text">
                    <strong>Install DompetQu</strong>
                    <span>Install aplikasi untuk pengalaman terbaik dan akses offline</span>
                </div>
                <div class="install-actions">
                    <button class="btn btn-primary btn-sm" onclick="pwaManager.installApp()">
                        <i class="fas fa-download"></i>
                        Install
                    </button>
                    <button class="btn btn-outline btn-sm" onclick="pwaManager.dismissInstall()">
                        <i class="fas fa-times"></i>
                        Nanti
                    </button>
                </div>
            </div>
        `;

        document.body.insertBefore(installBanner, document.body.firstChild);

        // Animate in
        setTimeout(() => {
            installBanner.classList.add('visible');
        }, 100);
    }

    hideInstallPrompt() {
        const banner = document.querySelector('.install-banner');
        if (banner) {
            banner.classList.remove('visible');
            setTimeout(() => {
                banner.remove();
            }, 300);
        }
    }

    async installApp() {
        if (!this.deferredPrompt) return;

        this.deferredPrompt.prompt();
        const { outcome } = await this.deferredPrompt.userChoice;

        console.log('[PWA] Install outcome:', outcome);
        this.deferredPrompt = null;
        this.hideInstallPrompt();
    }

    dismissInstall() {
        this.hideInstallPrompt();
        // Don't show again for 24 hours
        localStorage.setItem('pwa-install-dismissed', Date.now().toString());
    }

    showUpdateNotification() {
        if (window.notificationManager) {
            window.notificationManager.showInfo(
                'Versi baru tersedia! Refresh untuk update.',
                'Update Available'
            ).then(notificationId => {
                // Add update button to notification
                setTimeout(() => {
                    if (confirm('Versi baru DompetQu tersedia. Update sekarang?')) {
                        window.location.reload();
                    }
                }, 1000);
            });
        }
    }

    async syncPendingData() {
        if (!this.isOnline) return;

        try {
            // Register background sync if supported
            if ('serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype) {
                const registration = await navigator.serviceWorker.ready;
                await registration.sync.register('sync-transactions');
                await registration.sync.register('sync-budget');
                console.log('[PWA] Background sync registered');
            }
        } catch (error) {
            console.log('[PWA] Background sync not supported or failed:', error);
        }
    }

    // Utility methods
    isInstalled() {
        return window.matchMedia('(display-mode: standalone)').matches ||
               window.navigator.standalone === true;
    }

    isOnline() {
        return this.isOnline;
    }

    // Request notification permission
    async requestNotificationPermission() {
        if ('Notification' in window) {
            const permission = await Notification.requestPermission();
            return permission === 'granted';
        }
        return false;
    }

    // Send test notification
    async sendTestNotification() {
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('DompetQu', {
                body: 'Test notification berhasil!',
                icon: '/icons/icon-192x192.png',
                badge: '/icons/icon-72x72.png'
            });
        }
    }
}

// Initialize PWA manager when DOM is ready
let pwaManager;

document.addEventListener('DOMContentLoaded', () => {
    pwaManager = new PWAManager();

    // Make it globally available
    window.pwaManager = pwaManager;

    console.log('[PWA] PWA Manager initialized');
});

// Export for ES modules if needed
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PWAManager;
}
