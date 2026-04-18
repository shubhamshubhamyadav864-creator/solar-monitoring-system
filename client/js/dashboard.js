// Dashboard JavaScript Module

class DashboardManager {
    constructor() {
        this.baseURL = 'http://localhost:5001/api';
        this.refreshInterval = null;
        this.currentData = null;
        this.previousData = null;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadInitialData();
        this.startAutoRefresh();
    }

    setupEventListeners() {
        // Navigation
        const navItems = document.querySelectorAll('.nav-item');
        navItems.forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const page = item.dataset.page;
                this.navigateToPage(page);
            });
        });

        // Dashboard dummy data button
        const dashboardDummyBtn = document.getElementById('dashboardGenerateDummyData');
        if (dashboardDummyBtn) {
            dashboardDummyBtn.addEventListener('click', () => this.generateDummyData());
        }

        // Metric cards click handlers
        const metricCards = document.querySelectorAll('.metric-card');
        metricCards.forEach(card => {
            card.addEventListener('click', () => {
                this.handleMetricCardClick(card);
            });
        });

        // Mobile menu toggle
        const mobileMenuToggle = document.querySelector('.mobile-menu-toggle');
        if (mobileMenuToggle) {
            mobileMenuToggle.addEventListener('click', () => {
                this.toggleMobileMenu();
            });
        }

        // Sidebar overlay
        const sidebarOverlay = document.querySelector('.sidebar-overlay');
        if (sidebarOverlay) {
            sidebarOverlay.addEventListener('click', () => {
                this.closeMobileMenu();
            });
        }
    }

    navigateToPage(page) {
        // Update navigation active state
        const navItems = document.querySelectorAll('.nav-item');
        navItems.forEach(item => {
            item.classList.remove('active');
            if (item.dataset.page === page) {
                item.classList.add('active');
            }
        });

        // Hide all content sections
        const contentSections = document.querySelectorAll('.content-section');
        contentSections.forEach(section => {
            section.style.display = 'none';
        });

        // Show selected content section
        const targetSection = document.getElementById(`${page}Content`);
        if (targetSection) {
            targetSection.style.display = 'block';
            targetSection.classList.add('fade-in-up');
        }

        // Update page title
        const pageTitle = document.getElementById('pageTitle');
        if (pageTitle) {
            const titles = {
                dashboard: 'Dashboard',
                monitoring: 'Live Monitoring',
                analytics: 'Analytics',
                history: 'Data History',
                alerts: 'Alerts'
            };
            pageTitle.textContent = titles[page] || 'Dashboard';
        }

        // Load page-specific data
        this.loadPageData(page);

        // Close mobile menu
        this.closeMobileMenu();
    }

    loadPageData(page) {
        switch (page) {
            case 'dashboard':
                this.loadDashboardData();
                break;
            case 'monitoring':
                if (window.monitoringManager) {
                    window.monitoringManager.startMonitoring();
                }
                break;
            case 'analytics':
                if (window.analyticsManager) {
                    window.analyticsManager.loadAnalyticsData();
                }
                break;
            case 'history':
                if (window.historyManager) {
                    window.historyManager.loadHistoryData();
                }
                break;
            case 'alerts':
                if (window.alertsManager) {
                    window.alertsManager.loadAlerts();
                }
                break;
        }
    }

    async loadInitialData() {
        await this.loadDashboardData();
        await this.loadAlertCount();
        await this.updateSystemStatus();
    }

    async loadDashboardData() {
        try {
            const response = await window.authManager.authenticatedFetch(`${this.baseURL}/data/live`);
            if (!response) return;

            const data = await response.json();
            
            if (data.success) {
                this.updateDashboardMetrics(data.data);
                this.updateQuickStats(data.data);
                this.currentData = data.data;
                
                // Update last update time
                this.updateLastUpdateTime();
            }
        } catch (error) {
            console.error('Error loading dashboard data:', error);
            window.authManager.showToast('Failed to load dashboard data', 'error');
        }
    }

    updateDashboardMetrics(data) {
        // Store previous data for trend calculation
        this.previousData = this.currentData;
        this.currentData = data;

        // Update metric cards with animation
        this.updateMetricCard('voltage', data.voltage, 'V', this.calculateTrend('voltage'));
        this.updateMetricCard('current', data.current, 'A', this.calculateTrend('current'));
        this.updateMetricCard('power', data.power, 'W', this.calculateTrend('power'));
        this.updateMetricCard('battery', data.battery, '%', null, true); // Battery has progress bar

        // Animate metric cards
        const metricCards = document.querySelectorAll('.metric-card');
        metricCards.forEach((card, index) => {
            setTimeout(() => {
                card.classList.add('updated');
                setTimeout(() => card.classList.remove('updated'), 600);
            }, index * 100);
        });
    }

    updateMetricCard(type, value, unit, trend = null, hasProgress = false) {
        const valueElement = document.getElementById(`${type}Value`);
        const trendElement = document.getElementById(`${type}Trend`);
        const trendTextElement = document.getElementById(`${type}TrendText`);

        if (valueElement) {
            // Animate number change
            this.animateValue(valueElement, parseFloat(valueElement.textContent) || 0, parseFloat(value), 500);
        }

        if (trend && trendElement && trendTextElement) {
            // Update trend indicator
            trendElement.className = 'trend-indicator';
            trendTextElement.textContent = 'Stable';

            if (trend > 0) {
                trendElement.classList.add('up');
                trendElement.textContent = '↑';
                trendTextElement.textContent = 'Increasing';
            } else if (trend < 0) {
                trendElement.classList.add('down');
                trendElement.textContent = '↓';
                trendTextElement.textContent = 'Decreasing';
            } else {
                trendElement.classList.add('stable');
                trendElement.textContent = '→';
                trendTextElement.textContent = 'Stable';
            }
        }

        if (hasProgress && type === 'battery') {
            this.updateBatteryProgress(value);
        }
    }

    updateBatteryProgress(batteryLevel) {
        const progressFill = document.getElementById('batteryProgress');
        if (!progressFill) return;

        // Update progress bar
        setTimeout(() => {
            progressFill.style.width = `${batteryLevel}%`;
            
            // Update color based on level
            progressFill.className = 'progress-fill';
            if (batteryLevel < 20) {
                progressFill.classList.add('low');
            } else if (batteryLevel < 50) {
                progressFill.classList.add('medium');
            }
        }, 100);
    }

    calculateTrend(metric) {
        if (!this.previousData || !this.currentData) return 0;

        const previousValue = this.previousData[metric];
        const currentValue = this.currentData[metric];

        if (previousValue === 0) return currentValue > 0 ? 1 : 0;

        const change = ((currentValue - previousValue) / previousValue) * 100;
        return change;
    }

    animateValue(element, start, end, duration) {
        const startTime = performance.now();
        const difference = end - start;

        function updateValue(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            const currentValue = start + (difference * this.easeOutQuad(progress));
            element.textContent = currentValue.toFixed(1);
            
            element.classList.add('value-updating');
            setTimeout(() => element.classList.remove('value-updating'), 300);

            if (progress < 1) {
                requestAnimationFrame(updateValue.bind(this));
            }
        }

        requestAnimationFrame(updateValue.bind(this));
    }

    easeOutQuad(t) {
        return t * (2 - t);
    }

    async updateQuickStats(data) {
        try {
            // Load today's energy stats
            const today = new Date().toISOString().split('T')[0];
            const statsResponse = await window.authManager.authenticatedFetch(`${this.baseURL}/data/daily-stats?date=${today}`);
            
            if (statsResponse) {
                const statsData = await statsResponse.json();
                if (statsData.success && statsData.data.stats) {
                    const stats = statsData.data.stats;
                    
                    // Update today's energy
                    const todayEnergyElement = document.getElementById('todayEnergy');
                    if (todayEnergyElement) {
                        const energyKWh = (stats.totalEnergy || 0) / 1000; // Convert W to kWh
                        todayEnergyElement.textContent = `${energyKWh.toFixed(2)} kWh`;
                    }

                    // Update system efficiency
                    const systemEfficiencyElement = document.getElementById('systemEfficiency');
                    if (systemEfficiencyElement) {
                        const efficiency = data.efficiency || 85;
                        systemEfficiencyElement.textContent = `${efficiency.toFixed(1)}%`;
                    }
                }
            }

            // Load active alerts count
            const alertsResponse = await window.authManager.authenticatedFetch(`${this.baseURL}/alerts/active`);
            if (alertsResponse) {
                const alertsData = await alertsResponse.json();
                if (alertsData.success) {
                    const activeAlertsElement = document.getElementById('activeAlerts');
                    if (activeAlertsElement) {
                        activeAlertsElement.textContent = alertsData.data.count || 0;
                    }
                }
            }

            // Update system temperature
            const systemTempElement = document.getElementById('systemTemp');
            if (systemTempElement && data.temperature) {
                systemTempElement.textContent = `${data.temperature.toFixed(1)}°C`;
            }

        } catch (error) {
            console.error('Error updating quick stats:', error);
        }
    }

    async updateSystemStatus() {
        try {
            const response = await window.authManager.authenticatedFetch(`${this.baseURL}/data/live`);
            if (!response) return;

            const data = await response.json();
            
            if (data.success) {
                const statusDot = document.getElementById('systemStatus');
                const statusText = document.getElementById('statusText');

                if (statusDot && statusText) {
                    const isOnline = data.data.status === 'online';
                    
                    statusDot.className = 'status-dot';
                    statusText.textContent = isOnline ? 'Online' : 'Offline';
                    
                    if (!isOnline) {
                        statusDot.classList.add('offline');
                        statusText.style.color = 'var(--status-red)';
                    } else {
                        statusText.style.color = 'var(--status-green)';
                    }
                }
            }
        } catch (error) {
            console.error('Error updating system status:', error);
            
            // Show offline status on error
            const statusDot = document.getElementById('systemStatus');
            const statusText = document.getElementById('statusText');
            
            if (statusDot && statusText) {
                statusDot.className = 'status-dot offline';
                statusText.textContent = 'Offline';
                statusText.style.color = 'var(--status-red)';
            }
        }
    }

    async loadAlertCount() {
        try {
            const response = await window.authManager.authenticatedFetch(`${this.baseURL}/alerts/active`);
            if (!response) return;

            const data = await response.json();
            
            if (data.success) {
                const alertCount = document.getElementById('alertCount');
                if (alertCount) {
                    const count = data.data.count || 0;
                    alertCount.textContent = count;
                    alertCount.style.display = count > 0 ? 'inline-block' : 'none';
                }
            }
        } catch (error) {
            console.error('Error loading alert count:', error);
        }
    }

    updateLastUpdateTime() {
        const lastUpdateElement = document.getElementById('lastUpdate');
        if (lastUpdateElement) {
            const now = new Date();
            lastUpdateElement.textContent = this.formatTime(now);
        }
    }

    formatTime(date) {
        return date.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    }

    handleMetricCardClick(card) {
        // Add click animation
        card.style.transform = 'scale(0.98)';
        setTimeout(() => {
            card.style.transform = '';
        }, 150);

        // Navigate to monitoring page for detailed view
        const monitoringNavItem = document.querySelector('[data-page="monitoring"]');
        if (monitoringNavItem) {
            monitoringNavItem.click();
        }
    }

    startAutoRefresh() {
        // Refresh dashboard data every 30 seconds
        this.refreshInterval = setInterval(() => {
            if (document.getElementById('dashboardContent').style.display !== 'none') {
                this.loadDashboardData();
                this.loadAlertCount();
                this.updateSystemStatus();
            }
        }, 30000);
    }

    stopAutoRefresh() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
            this.refreshInterval = null;
        }
    }

    toggleMobileMenu() {
        const sidebar = document.querySelector('.sidebar');
        const overlay = document.querySelector('.sidebar-overlay');
        
        if (sidebar && overlay) {
            sidebar.classList.toggle('open');
            overlay.classList.toggle('show');
        }
    }

    closeMobileMenu() {
        const sidebar = document.querySelector('.sidebar');
        const overlay = document.querySelector('.sidebar-overlay');
        
        if (sidebar && overlay) {
            sidebar.classList.remove('open');
            overlay.classList.remove('show');
        }
    }

    // Generate dummy data for testing
    async generateDummyData() {
        // Show loading state
        const btn = document.getElementById('dashboardGenerateDummyData');
        const originalText = btn.textContent;
        btn.textContent = 'Generating...';
        btn.disabled = true;

        try {
            const response = await window.authManager.authenticatedFetch(`${this.baseURL}/data/simulate`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ count: 12 }) // Generate 12 data points (6 hours of data)
            });

            if (response) {
                const data = await response.json();
                if (data.success) {
                    // Show comprehensive success message
                    const summary = data.data.summary;
                    window.authManager.showToast(
                        `Generated ${summary.totalDataPoints} realistic data points! ` +
                        `${summary.dayTimeData} daytime, ${summary.nightTimeData} nighttime readings. ` +
                        `Max power: ${summary.maxPower}W, Min battery: ${summary.minBattery.toFixed(1)}%`,
                        'success'
                    );
                    
                    // Refresh dashboard data
                    await this.loadInitialData();
                    this.updateMetrics();
                    
                    // Update monitoring if available
                    if (window.monitoringManager) {
                        window.monitoringManager.loadInitialData();
                    }
                    
                    // Update analytics if available
                    if (window.analyticsManager) {
                        window.analyticsManager.loadAnalyticsData();
                    }
                    
                    // Update alerts badge
                    if (window.alertsManager) {
                        window.alertsManager.updateAlertCount();
                    }
                } else {
                    window.authManager.showToast('Failed to generate data', 'error');
                }
            }
        } catch (error) {
            console.error('Error generating dummy data:', error);
            window.authManager.showToast('Failed to generate dummy data', 'error');
        } finally {
            // Restore button state
            btn.textContent = originalText;
            btn.disabled = false;
        }
    }

    // Cleanup method
    destroy() {
        this.stopAutoRefresh();
    }
}

// Initialize dashboard manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Wait for auth manager to be ready
    setTimeout(() => {
        if (window.authManager && window.authManager.isAuthenticated()) {
            window.dashboardManager = new DashboardManager();
        }
    }, 100);
});

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    if (window.dashboardManager) {
        window.dashboardManager.destroy();
    }
});
