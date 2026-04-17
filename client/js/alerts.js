// Alerts JavaScript Module

class AlertsManager {
    constructor() {
        this.baseURL = 'http://localhost:5001/api';
        this.currentFilter = 'all';
        this.selectedAlerts = new Set();
        this.alerts = [];
        this.refreshInterval = null;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadAlerts();
        this.startAutoRefresh();
    }

    setupEventListeners() {
        // Filter dropdown
        const filterSelect = document.getElementById('alertFilter');
        if (filterSelect) {
            filterSelect.addEventListener('change', (e) => {
                this.currentFilter = e.target.value;
                this.filterAlerts();
            });
        }

        // Acknowledge all button
        const acknowledgeAllBtn = document.getElementById('acknowledgeAll');
        if (acknowledgeAllBtn) {
            acknowledgeAllBtn.addEventListener('click', () => this.acknowledgeAllAlerts());
        }

        // Alert actions (delegated)
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('alert-action-btn')) {
                const action = e.target.dataset.action;
                const alertId = e.target.closest('.alert-card').dataset.alertId;
                this.handleAlertAction(action, alertId);
            }

            if (e.target.classList.contains('alert-checkbox')) {
                this.handleAlertSelection(e.target);
            }
        });

        // Bulk action buttons
        const bulkActionBtns = document.querySelectorAll('.bulk-actions-btn');
        bulkActionBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const action = e.target.dataset.action;
                this.handleBulkAction(action);
            });
        });

        // Alert filter options
        const filterCheckboxes = document.querySelectorAll('.filter-checkbox input');
        filterCheckboxes.forEach(checkbox => {
            checkbox.addEventListener('change', () => this.applyAdvancedFilters());
        });

        // Clear filters
        const clearFiltersBtn = document.querySelector('.clear-filters-btn');
        if (clearFiltersBtn) {
            clearFiltersBtn.addEventListener('click', () => this.clearAllFilters());
        }
    }

    async loadAlerts() {
        try {
            const response = await window.authManager.authenticatedFetch(`${this.baseURL}/alerts`);
            if (!response) return;

            const data = await response.json();
            
            if (data.success) {
                this.alerts = data.data.alerts;
                this.renderAlerts();
                this.updateAlertStats();
            }
        } catch (error) {
            console.error('Error loading alerts:', error);
            window.authManager.showToast('Failed to load alerts', 'error');
        }
    }

    renderAlerts() {
        const container = document.getElementById('alertsContainer');
        if (!container) return;

        const filteredAlerts = this.getFilteredAlerts();

        if (filteredAlerts.length === 0) {
            this.showEmptyAlertsState();
            return;
        }

        container.innerHTML = '';

        filteredAlerts.forEach((alert, index) => {
            const alertCard = this.createAlertCard(alert);
            alertCard.style.animation = `slideInRight 0.3s ease ${index * 0.1}s both`;
            container.appendChild(alertCard);
        });
    }

    createAlertCard(alert) {
        const card = document.createElement('div');
        card.className = `alert-card ${alert.severity} ${alert.status}`;
        card.dataset.alertId = alert._id;

        if (this.selectedAlerts.has(alert._id)) {
            card.classList.add('selected');
        }

        const timeAgo = this.getTimeAgo(new Date(alert.timestamp));
        const severityIcon = this.getSeverityIcon(alert.severity);
        const typeIcon = this.getTypeIcon(alert.type);

        card.innerHTML = `
            <div class="alert-checkbox">
                <input type="checkbox" class="alert-checkbox" value="${alert._id}" 
                       ${this.selectedAlerts.has(alert._id) ? 'checked' : ''}>
            </div>
            
            <div class="alert-header">
                <div class="alert-title-section">
                    <div class="alert-type ${alert.severity}">
                        ${typeIcon} ${this.formatAlertType(alert.type)}
                    </div>
                    <h3 class="alert-title">${alert.message}</h3>
                    <div class="alert-timestamp">
                        ${timeAgo} • ${this.formatDateTime(alert.timestamp)}
                    </div>
                </div>
                <div class="alert-actions">
                    ${this.getAlertActions(alert)}
                </div>
            </div>
            
            <div class="alert-content">
                <p class="alert-message">${alert.message}</p>
                <div class="alert-details">
                    ${alert.value !== null ? `
                        <div class="alert-detail">
                            <strong>Value:</strong> ${alert.value}${alert.threshold ? ` / ${alert.threshold}` : ''}
                        </div>
                    ` : ''}
                    <div class="alert-detail">
                        <strong>Severity:</strong> ${alert.severity}
                    </div>
                    <div class="alert-detail">
                        <strong>Status:</strong> ${alert.status}
                    </div>
                </div>
            </div>
            
            <div class="alert-footer">
                <div class="alert-status">
                    <span class="alert-status-dot ${alert.status}"></span>
                    ${alert.status}
                </div>
                ${alert.acknowledgedBy ? `
                    <div class="alert-assignee">
                        Acknowledged by <strong>${alert.acknowledgedBy.name}</strong>
                    </div>
                ` : ''}
            </div>
        `;

        return card;
    }

    getAlertActions(alert) {
        let actions = '';

        if (alert.status === 'active') {
            actions += `
                <button class="alert-action-btn acknowledge" data-action="acknowledge" 
                        title="Acknowledge alert">
                    ✓
                </button>
            `;
        }

        if (alert.status !== 'resolved') {
            actions += `
                <button class="alert-action-btn resolve" data-action="resolve" 
                        title="Resolve alert">
                    ✓✓
                </button>
            `;
        }

        actions += `
            <button class="alert-action-btn delete" data-action="delete" 
                    title="Delete alert">
                🗑
            </button>
        `;

        return actions;
    }

    getSeverityIcon(severity) {
        const icons = {
            'critical': '🔴',
            'high': '🟠',
            'medium': '🟡',
            'low': '🟢'
        };
        return icons[severity] || '⚪';
    }

    getTypeIcon(type) {
        const icons = {
            'battery_low': '🔋',
            'no_power': '⚡',
            'system_offline': '📡',
            'high_temperature': '🌡️',
            'low_efficiency': '📉',
            'maintenance_required': '🔧',
            'power_outage': '💡',
            'battery_full': '🔋'
        };
        return icons[type] || '⚠️';
    }

    formatAlertType(type) {
        const formatted = type.replace(/_/g, ' ');
        return formatted.charAt(0).toUpperCase() + formatted.slice(1);
    }

    formatDateTime(timestamp) {
        return new Date(timestamp).toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    getTimeAgo(date) {
        const seconds = Math.floor((new Date() - date) / 1000);
        
        const intervals = {
            year: 31536000,
            month: 2592000,
            week: 604800,
            day: 86400,
            hour: 3600,
            minute: 60
        };

        for (const [unit, secondsInUnit] of Object.entries(intervals)) {
            const interval = Math.floor(seconds / secondsInUnit);
            if (interval >= 1) {
                return `${interval} ${unit}${interval > 1 ? 's' : ''} ago`;
            }
        }

        return 'Just now';
    }

    getFilteredAlerts() {
        let filtered = [...this.alerts];

        // Apply main filter
        switch (this.currentFilter) {
            case 'active':
                filtered = filtered.filter(alert => alert.status === 'active');
                break;
            case 'high':
                filtered = filtered.filter(alert => alert.severity === 'high' || alert.severity === 'critical');
                break;
            case 'medium':
                filtered = filtered.filter(alert => alert.severity === 'medium');
                break;
            case 'low':
                filtered = filtered.filter(alert => alert.severity === 'low');
                break;
        }

        // Apply advanced filters
        const activeFilters = this.getActiveAdvancedFilters();
        if (activeFilters.length > 0) {
            filtered = filtered.filter(alert => activeFilters.includes(alert.severity));
        }

        return filtered.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    }

    getActiveAdvancedFilters() {
        const filters = [];
        const checkboxes = document.querySelectorAll('.filter-checkbox input:checked');
        
        checkboxes.forEach(checkbox => {
            if (checkbox.dataset.severity) {
                filters.push(checkbox.dataset.severity);
            }
        });

        return filters;
    }

    filterAlerts() {
        this.renderAlerts();
    }

    applyAdvancedFilters() {
        this.filterAlerts();
    }

    clearAllFilters() {
        // Reset main filter
        const filterSelect = document.getElementById('alertFilter');
        if (filterSelect) {
            filterSelect.value = 'all';
            this.currentFilter = 'all';
        }

        // Reset advanced filters
        const checkboxes = document.querySelectorAll('.filter-checkbox input');
        checkboxes.forEach(checkbox => {
            checkbox.checked = false;
        });

        this.filterAlerts();
    }

    async handleAlertAction(action, alertId) {
        try {
            let url = `${this.baseURL}/alerts/${alertId}`;
            let method = 'PUT';

            if (action === 'delete') {
                method = 'DELETE';
            } else {
                url += `/${action}`;
            }

            const response = await window.authManager.authenticatedFetch(url, { method });
            
            if (response) {
                const data = await response.json();
                if (data.success) {
                    window.authManager.showToast(`Alert ${action}d successfully`, 'success');
                    await this.loadAlerts();
                } else {
                    window.authManager.showToast(data.message || `Failed to ${action} alert`, 'error');
                }
            }
        } catch (error) {
            console.error(`Error ${action}ing alert:`, error);
            window.authManager.showToast(`Failed to ${action} alert`, 'error');
        }
    }

    async acknowledgeAllAlerts() {
        const activeAlerts = this.alerts.filter(alert => alert.status === 'active');
        
        if (activeAlerts.length === 0) {
            window.authManager.showToast('No active alerts to acknowledge', 'info');
            return;
        }

        if (!confirm(`Acknowledge ${activeAlerts.length} active alerts?`)) {
            return;
        }

        try {
            const alertIds = activeAlerts.map(alert => alert._id);
            
            const response = await window.authManager.authenticatedFetch(`${this.baseURL}/alerts/bulk-acknowledge`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ alertIds })
            });

            if (response) {
                const data = await response.json();
                if (data.success) {
                    window.authManager.showToast(`${data.data.modifiedCount} alerts acknowledged`, 'success');
                    await this.loadAlerts();
                } else {
                    window.authManager.showToast(data.message || 'Failed to acknowledge alerts', 'error');
                }
            }
        } catch (error) {
            console.error('Error acknowledging alerts:', error);
            window.authManager.showToast('Failed to acknowledge alerts', 'error');
        }
    }

    handleAlertSelection(checkbox) {
        const alertId = checkbox.value;
        const card = checkbox.closest('.alert-card');
        
        if (checkbox.checked) {
            this.selectedAlerts.add(alertId);
            card.classList.add('selected');
        } else {
            this.selectedAlerts.delete(alertId);
            card.classList.remove('selected');
        }

        this.updateBulkActions();
    }

    updateBulkActions() {
        const bulkActions = document.querySelector('.bulk-actions');
        const selectedCount = this.selectedAlerts.size;
        
        if (selectedCount > 0) {
            bulkActions.classList.add('show');
            bulkActions.querySelector('.bulk-actions-text').textContent = 
                `${selectedCount} alert${selectedCount > 1 ? 's' : ''} selected`;
        } else {
            bulkActions.classList.remove('show');
        }
    }

    async handleBulkAction(action) {
        if (this.selectedAlerts.size === 0) return;

        try {
            const alertIds = Array.from(this.selectedAlerts);
            let url = `${this.baseURL}/alerts/bulk-${action}`;
            let method = 'PUT';

            if (action === 'delete') {
                method = 'DELETE';
                url = `${this.baseURL}/alerts/bulk-delete`;
            }

            const response = await window.authManager.authenticatedFetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ alertIds })
            });

            if (response) {
                const data = await response.json();
                if (data.success) {
                    window.authManager.showToast(`${data.data.modifiedCount} alerts ${action}d`, 'success');
                    this.selectedAlerts.clear();
                    this.updateBulkActions();
                    await this.loadAlerts();
                } else {
                    window.authManager.showToast(data.message || `Failed to ${action} alerts`, 'error');
                }
            }
        } catch (error) {
            console.error(`Error bulk ${action}ing alerts:`, error);
            window.authManager.showToast(`Failed to ${action} alerts`, 'error');
        }
    }

    async updateAlertStats() {
        try {
            const response = await window.authManager.authenticatedFetch(`${this.baseURL}/alerts/stats`);
            if (!response) return;

            const data = await response.json();
            
            if (data.success) {
                this.renderAlertStats(data.data.severityStats);
            }
        } catch (error) {
            console.error('Error loading alert stats:', error);
        }
    }

    renderAlertStats(stats) {
        const statsContainer = document.querySelector('.alerts-stats');
        if (!statsContainer) return;

        let totalAlerts = 0;
        let statsHTML = '';

        // Process stats
        const processedStats = {};
        stats.forEach(stat => {
            processedStats[stat._id] = stat.count;
            totalAlerts += stat.count;
        });

        // Add total
        statsHTML += `
            <div class="alert-stat-card total">
                <div class="alert-stat-icon">📊</div>
                <div class="alert-stat-value">${totalAlerts}</div>
                <div class="alert-stat-label">Total Alerts</div>
            </div>
        `;

        // Add severity stats
        ['critical', 'high', 'medium', 'low'].forEach(severity => {
            const count = processedStats[severity] || 0;
            statsHTML += `
                <div class="alert-stat-card ${severity}">
                    <div class="alert-stat-icon">${this.getSeverityIcon(severity)}</div>
                    <div class="alert-stat-value">${count}</div>
                    <div class="alert-stat-label">${severity.charAt(0).toUpperCase() + severity.slice(1)}</div>
                </div>
            `;
        });

        statsContainer.innerHTML = statsHTML;
    }

    showEmptyAlertsState() {
        const container = document.getElementById('alertsContainer');
        if (!container) return;

        container.innerHTML = `
            <div class="alerts-empty">
                <div class="alerts-empty-icon">🎉</div>
                <div class="alerts-empty-title">No Alerts</div>
                <div class="alerts-empty-description">
                    ${this.currentFilter === 'all' ? 
                        'Great! Your system is running smoothly with no active alerts.' :
                        `No ${this.currentFilter} alerts found.`}
                </div>
            </div>
        `;
    }

    startAutoRefresh() {
        // Refresh alerts every 30 seconds
        this.refreshInterval = setInterval(() => {
            if (document.getElementById('alertsContent').style.display !== 'none') {
                this.loadAlerts();
            }
        }, 30000);
    }

    stopAutoRefresh() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
            this.refreshInterval = null;
        }
    }

    // Cleanup method
    destroy() {
        this.stopAutoRefresh();
    }
}

// Initialize alerts manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        if (window.authManager && window.authManager.isAuthenticated()) {
            window.alertsManager = new AlertsManager();
        }
    }, 100);
});

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    if (window.alertsManager) {
        window.alertsManager.destroy();
    }
});
