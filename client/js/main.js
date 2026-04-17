// Main Application JavaScript

class SolarMonitoringApp {
    constructor() {
        this.isInitialized = false;
        this.currentPage = 'dashboard';
        this.notificationSound = null;
        this.init();
    }

    async init() {
        // Wait for DOM to be ready
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.startApp());
        } else {
            this.startApp();
        }
    }

    async startApp() {
        try {
            // Show loading screen
            this.showLoadingScreen();

            // Initialize audio for notifications
            this.initializeAudio();

            // Setup global event listeners
            this.setupGlobalEventListeners();

            // Setup keyboard shortcuts
            this.setupKeyboardShortcuts();

            // Setup service worker for offline support (optional)
            // this.setupServiceWorker();

            // Hide loading screen after initialization
            setTimeout(() => {
                this.hideLoadingScreen();
                this.isInitialized = true;
                console.log('🌞 Solar Monitoring System initialized successfully');
            }, 2000);

        } catch (error) {
            console.error('Error initializing app:', error);
            this.showErrorState();
        }
    }

    showLoadingScreen() {
        const loadingScreen = document.getElementById('loadingScreen');
        if (loadingScreen) {
            loadingScreen.classList.remove('hidden');
        }
    }

    hideLoadingScreen() {
        const loadingScreen = document.getElementById('loadingScreen');
        if (loadingScreen) {
            loadingScreen.classList.add('hidden');
        }
    }

    showErrorState() {
        this.hideLoadingScreen();
        
        // Create error overlay
        const errorOverlay = document.createElement('div');
        errorOverlay.className = 'error-overlay';
        errorOverlay.innerHTML = `
            <div class="error-content">
                <h2>⚠️ Initialization Error</h2>
                <p>Failed to initialize the Solar Monitoring System.</p>
                <p>Please check your connection and refresh the page.</p>
                <button onclick="window.location.reload()" class="btn-primary">Refresh</button>
            </div>
        `;
        
        document.body.appendChild(errorOverlay);
    }

    initializeAudio() {
        try {
            // Create audio context for notification sounds
            this.notificationSound = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBTGH0fPTgjMGHm7A7+OZURE');
            this.notificationSound.volume = 0.3;
        } catch (error) {
            console.log('Audio initialization failed:', error);
        }
    }

    setupGlobalEventListeners() {
        // Handle online/offline status
        window.addEventListener('online', () => {
            this.showNetworkStatus('online');
            window.authManager?.showToast('Connection restored', 'success');
        });

        window.addEventListener('offline', () => {
            this.showNetworkStatus('offline');
            window.authManager?.showToast('Connection lost', 'error');
        });

        // Handle visibility change (pause/resume data updates)
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.pauseDataUpdates();
            } else {
                this.resumeDataUpdates();
            }
        });

        // Handle window resize
        let resizeTimeout;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(() => {
                this.handleWindowResize();
            }, 250);
        });

        // Handle beforeunload (cleanup)
        window.addEventListener('beforeunload', () => {
            this.cleanup();
        });

        // Handle error events
        window.addEventListener('error', (e) => {
            console.error('Global error:', e.error);
        });

        // Handle unhandled promise rejections
        window.addEventListener('unhandledrejection', (e) => {
            console.error('Unhandled promise rejection:', e.reason);
        });
    }

    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Only handle shortcuts when not typing in input fields
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
                return;
            }

            // Ctrl/Cmd + K for quick search
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                this.openQuickSearch();
            }

            // Ctrl/Cmd + / for keyboard shortcuts help
            if ((e.ctrlKey || e.metaKey) && e.key === '/') {
                e.preventDefault();
                this.showKeyboardShortcuts();
            }

            // Alt + D for dashboard
            if (e.altKey && e.key === 'd') {
                e.preventDefault();
                this.navigateToPage('dashboard');
            }

            // Alt + M for monitoring
            if (e.altKey && e.key === 'm') {
                e.preventDefault();
                this.navigateToPage('monitoring');
            }

            // Alt + A for analytics
            if (e.altKey && e.key === 'a') {
                e.preventDefault();
                this.navigateToPage('analytics');
            }

            // Alt + H for history
            if (e.altKey && e.key === 'h') {
                e.preventDefault();
                this.navigateToPage('history');
            }

            // Alt + L for alerts
            if (e.altKey && e.key === 'l') {
                e.preventDefault();
                this.navigateToPage('alerts');
            }

            // Escape to close modals/dropdowns
            if (e.key === 'Escape') {
                this.closeAllModals();
            }
        });
    }

    // setupServiceWorker() {
    //     if ('serviceWorker' in navigator) {
    //         // navigator.serviceWorker.register('/sw.js')
    //             .then(registration => {
    //                 console.log('ServiceWorker registration successful');
    //             })
    //             .catch(error => {
    //                 console.log('ServiceWorker registration failed:', error);
    //             });
    //     }
    // }

    showNetworkStatus(status) {
        const statusIndicator = document.getElementById('systemStatus');
        const statusText = document.getElementById('statusText');
        
        if (statusIndicator && statusText) {
            if (status === 'online') {
                statusIndicator.className = 'status-dot';
                statusText.textContent = 'Online';
                statusText.style.color = 'var(--status-green)';
            } else {
                statusIndicator.className = 'status-dot offline';
                statusText.textContent = 'Offline';
                statusText.style.color = 'var(--status-red)';
            }
        }
    }

    pauseDataUpdates() {
        // Pause monitoring if active
        if (window.monitoringManager) {
            window.monitoringManager.stopMonitoring();
        }

        // Stop dashboard auto-refresh
        if (window.dashboardManager) {
            window.dashboardManager.stopAutoRefresh();
        }
    }

    resumeDataUpdates() {
        // Resume monitoring if on monitoring page
        if (this.currentPage === 'monitoring' && window.monitoringManager) {
            window.monitoringManager.startMonitoring();
        }

        // Resume dashboard auto-refresh if on dashboard page
        if (this.currentPage === 'dashboard' && window.dashboardManager) {
            window.dashboardManager.startAutoRefresh();
        }
    }

    handleWindowResize() {
        // Handle responsive layout changes
        if (window.innerWidth <= 1024) {
            // Mobile layout
            document.body.classList.add('mobile-layout');
        } else {
            // Desktop layout
            document.body.classList.remove('mobile-layout');
        }

        // Redraw charts if they exist
        if (window.monitoringManager) {
            window.monitoringManager.updateCharts();
        }
        
        if (window.analyticsManager) {
            window.analyticsManager.updateCharts();
        }
    }

    navigateToPage(page) {
        if (window.dashboardManager) {
            window.dashboardManager.navigateToPage(page);
        }
        this.currentPage = page;
    }

    openQuickSearch() {
        // Create quick search modal
        const modal = document.createElement('div');
        modal.className = 'quick-search-modal';
        modal.innerHTML = `
            <div class="quick-search-content">
                <div class="quick-search-header">
                    <h3>Quick Search</h3>
                    <button class="close-btn" onclick="this.closest('.quick-search-modal').remove()">×</button>
                </div>
                <input type="text" class="quick-search-input" placeholder="Search for anything..." autofocus>
                <div class="quick-search-results">
                    <div class="search-result-item" data-page="dashboard">
                        <span class="result-icon">📊</span>
                        <span class="result-text">Dashboard</span>
                    </div>
                    <div class="search-result-item" data-page="monitoring">
                        <span class="result-icon">📈</span>
                        <span class="result-text">Live Monitoring</span>
                    </div>
                    <div class="search-result-item" data-page="analytics">
                        <span class="result-icon">📉</span>
                        <span class="result-text">Analytics</span>
                    </div>
                    <div class="search-result-item" data-page="history">
                        <span class="result-icon">📋</span>
                        <span class="result-text">Data History</span>
                    </div>
                    <div class="search-result-item" data-page="alerts">
                        <span class="result-icon">🚨</span>
                        <span class="result-text">Alerts</span>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Setup search functionality
        const input = modal.querySelector('.quick-search-input');
        const results = modal.querySelectorAll('.search-result-item');

        input.addEventListener('input', (e) => {
            const query = e.target.value.toLowerCase();
            
            results.forEach(result => {
                const text = result.querySelector('.result-text').textContent.toLowerCase();
                result.style.display = text.includes(query) ? 'flex' : 'none';
            });
        });

        results.forEach(result => {
            result.addEventListener('click', () => {
                this.navigateToPage(result.dataset.page);
                modal.remove();
            });
        });

        // Close on escape
        modal.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                modal.remove();
            }
        });

        // Focus input
        setTimeout(() => input.focus(), 100);
    }

    showKeyboardShortcuts() {
        const modal = document.createElement('div');
        modal.className = 'keyboard-shortcuts-modal';
        modal.innerHTML = `
            <div class="shortcuts-content">
                <div class="shortcuts-header">
                    <h3>Keyboard Shortcuts</h3>
                    <button class="close-btn" onclick="this.closest('.keyboard-shortcuts-modal').remove()">×</button>
                </div>
                <div class="shortcuts-list">
                    <div class="shortcut-item">
                        <kbd>Ctrl</kbd> + <kbd>K</kbd>
                        <span>Quick Search</span>
                    </div>
                    <div class="shortcut-item">
                        <kbd>Alt</kbd> + <kbd>D</kbd>
                        <span>Dashboard</span>
                    </div>
                    <div class="shortcut-item">
                        <kbd>Alt</kbd> + <kbd>M</kbd>
                        <span>Live Monitoring</span>
                    </div>
                    <div class="shortcut-item">
                        <kbd>Alt</kbd> + <kbd>A</kbd>
                        <span>Analytics</span>
                    </div>
                    <div class="shortcut-item">
                        <kbd>Alt</kbd> + <kbd>H</kbd>
                        <span>Data History</span>
                    </div>
                    <div class="shortcut-item">
                        <kbd>Alt</kbd> + <kbd>L</kbd>
                        <span>Alerts</span>
                    </div>
                    <div class="shortcut-item">
                        <kbd>Esc</kbd>
                        <span>Close Modals</span>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Close on escape or outside click
        modal.addEventListener('click', (e) => {
            if (e.target === modal || e.key === 'Escape') {
                modal.remove();
            }
        });
    }

    closeAllModals() {
        const modals = document.querySelectorAll('.quick-search-modal, .keyboard-shortcuts-modal, .column-toggle-dropdown');
        modals.forEach(modal => modal.remove());
    }

    playNotificationSound() {
        if (this.notificationSound) {
            this.notificationSound.play().catch(error => {
                console.log('Failed to play notification sound:', error);
            });
        }
    }

    showNotification(title, message, type = 'info') {
        // Request notification permission
        if ('Notification' in navigator && Notification.permission === 'granted') {
            new Notification(title, {
                body: message,
                icon: '/assets/favicon.ico',
                badge: '/assets/favicon.ico'
            });

            // Play sound
            this.playNotificationSound();
        }
    }

    async requestNotificationPermission() {
        if ('Notification' in navigator && Notification.permission === 'default') {
            const permission = await Notification.requestPermission();
            if (permission === 'granted') {
                window.authManager?.showToast('Notifications enabled', 'success');
            }
        }
    }

    cleanup() {
        // Cleanup all managers
        if (window.dashboardManager) {
            window.dashboardManager.destroy();
        }
        
        if (window.monitoringManager) {
            window.monitoringManager.destroy();
        }
        
        if (window.analyticsManager) {
            window.analyticsManager.destroy();
        }
        
        if (window.alertsManager) {
            window.alertsManager.destroy();
        }
        
        if (window.historyManager) {
            // History manager doesn't have destroy method
        }

        console.log('🧹 App cleanup completed');
    }

    // Utility methods
    formatBytes(bytes, decimals = 2) {
        if (bytes === 0) return '0 Bytes';
        
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
        
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    }

    formatDuration(milliseconds) {
        const seconds = Math.floor(milliseconds / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);

        if (days > 0) {
            return `${days}d ${hours % 24}h ${minutes % 60}m`;
        } else if (hours > 0) {
            return `${hours}h ${minutes % 60}m`;
        } else if (minutes > 0) {
            return `${minutes}m ${seconds % 60}s`;
        } else {
            return `${seconds}s`;
        }
    }

    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    throttle(func, limit) {
        let inThrottle;
        return function(...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }
}

// Initialize the app
window.app = new SolarMonitoringApp();

// Request notification permission on user interaction
document.addEventListener('click', () => {
    window.app.requestNotificationPermission();
}, { once: true });

// Global error handler
window.addEventListener('error', (e) => {
    console.error('Global error caught:', e.error);
});

// Global unhandled promise rejection handler
window.addEventListener('unhandledrejection', (e) => {
    console.error('Unhandled promise rejection:', e.reason);
});

// Export for use in other modules
window.SolarMonitoringApp = SolarMonitoringApp;
