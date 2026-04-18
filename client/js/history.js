// Data History JavaScript Module

class HistoryManager {
    constructor() {
        this.baseURL = 'http://localhost:5001/api';
        this.currentPage = 1;
        this.itemsPerPage = 20;
        this.totalRecords = 0;
        this.sortField = 'timestamp';
        this.sortOrder = 'desc';
        this.filters = {
            startDate: null,
            endDate: null,
            search: ''
        };
        this.selectedRows = new Set();
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.setDefaultDateRange();
        this.loadHistoryData();
    }

    setupEventListeners() {
        // History dummy data button
        const historyDummyBtn = document.getElementById('historyGenerateDummyData');
        if (historyDummyBtn) {
            historyDummyBtn.addEventListener('click', () => this.generateDummyData());
        }

        // Filter controls
        const filterBtn = document.getElementById('filterHistory');
        if (filterBtn) {
            filterBtn.addEventListener('click', () => this.applyFilters());
        }

        const exportBtn = document.getElementById('exportData');
        if (exportBtn) {
            exportBtn.addEventListener('click', () => this.exportData());
        }

        // Date inputs
        const startDateInput = document.getElementById('historyStartDate');
        const endDateInput = document.getElementById('historyEndDate');
        
        if (startDateInput) {
            startDateInput.addEventListener('change', () => this.handleDateChange());
        }
        
        if (endDateInput) {
            endDateInput.addEventListener('change', () => this.handleDateChange());
        }

        // Search
        const searchInput = document.querySelector('.search-input');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.filters.search = e.target.value;
                clearTimeout(this.searchTimeout);
                this.searchTimeout = setTimeout(() => this.applyFilters(), 500);
            });
        }

        // Column sorting
        const sortableHeaders = document.querySelectorAll('.sortable');
        sortableHeaders.forEach(header => {
            header.addEventListener('click', () => {
                const field = header.dataset.field;
                this.handleSort(field);
            });
        });

        // Column visibility toggle
        const columnToggleBtn = document.querySelector('.column-toggle-btn');
        if (columnToggleBtn) {
            columnToggleBtn.addEventListener('click', () => this.toggleColumnDropdown());
        }

        // Column checkboxes
        const columnCheckboxes = document.querySelectorAll('.column-option input');
        columnCheckboxes.forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                this.toggleColumnVisibility(e.target.dataset.column, e.target.checked);
            });
        });

        // Row selection
        document.addEventListener('change', (e) => {
            if (e.target.classList.contains('row-select')) {
                this.handleRowSelection(e.target);
            }
        });

        // Select all checkbox
        const selectAllCheckbox = document.getElementById('selectAll');
        if (selectAllCheckbox) {
            selectAllCheckbox.addEventListener('change', (e) => this.handleSelectAll(e.target.checked));
        }

        // Bulk actions
        const bulkActionBtns = document.querySelectorAll('.bulk-actions-btn');
        bulkActionBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const action = e.target.dataset.action;
                this.handleBulkAction(action);
            });
        });

        // Close dropdowns when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.column-toggle')) {
                this.closeColumnDropdown();
            }
        });
    }

    setDefaultDateRange() {
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - 7); // Default to last 7 days

        const startDateInput = document.getElementById('historyStartDate');
        const endDateInput = document.getElementById('historyEndDate');

        if (startDateInput && endDateInput) {
            startDateInput.value = startDate.toISOString().split('T')[0];
            endDateInput.value = endDate.toISOString().split('T')[0];
            
            this.filters.startDate = startDate.toISOString();
            this.filters.endDate = endDate.toISOString();
        }
    }

    handleDateChange() {
        const startDateInput = document.getElementById('historyStartDate');
        const endDateInput = document.getElementById('historyEndDate');

        if (startDateInput && endDateInput) {
            this.filters.startDate = startDateInput.value ? new Date(startDateInput.value).toISOString() : null;
            this.filters.endDate = endDateInput.value ? new Date(endDateInput.value).toISOString() : null;
        }
    }

    async loadHistoryData() {
        try {
            this.showTableLoading(true);

            const params = new URLSearchParams({
                page: this.currentPage,
                limit: this.itemsPerPage,
                sortBy: this.sortField,
                sortOrder: this.sortOrder
            });

            if (this.filters.startDate) {
                params.append('startDate', this.filters.startDate);
            }

            if (this.filters.endDate) {
                params.append('endDate', this.filters.endDate);
            }

            const response = await window.authManager.authenticatedFetch(`${this.baseURL}/data/history?${params}`);
            if (!response) return;

            const data = await response.json();
            
            if (data.success) {
                this.totalRecords = data.data.pagination.totalRecords;
                this.populateTable(data.data.readings);
                this.updatePagination(data.data.pagination);
                this.updateFilterSummary();
            } else {
                this.showEmptyState('Failed to load data');
            }
        } catch (error) {
            console.error('Error loading history data:', error);
            this.showEmptyState('Error loading data');
        } finally {
            this.showTableLoading(false);
        }
    }

    populateTable(readings) {
        const tbody = document.getElementById('historyTableBody');
        if (!tbody) return;

        if (readings.length === 0) {
            this.showEmptyState('No data found for the selected criteria');
            return;
        }

        tbody.innerHTML = '';

        readings.forEach((reading, index) => {
            const row = document.createElement('tr');
            row.dataset.id = reading._id;
            
            if (this.selectedRows.has(reading._id)) {
                row.classList.add('selected');
            }

            row.innerHTML = `
                <td>
                    <input type="checkbox" class="row-select" value="${reading._id}" 
                           ${this.selectedRows.has(reading._id) ? 'checked' : ''}>
                </td>
                <td>${this.formatDateTime(reading.timestamp)}</td>
                <td class="voltage">${(reading.voltage || 0).toFixed(2)}</td>
                <td class="current">${(reading.current || 0).toFixed(2)}</td>
                <td class="power">${(reading.power || 0).toFixed(1)}</td>
                <td class="battery">${(reading.battery || 0).toFixed(1)}</td>
                <td class="temperature">${(reading.temperature || 0).toFixed(1)}</td>
                <td>
                    <span class="status-cell ${reading.status || 'unknown'}">
                        <span class="status-dot"></span>
                        ${this.formatStatus(reading.status)}
                    </span>
                </td>
            `;

            // Add animation
            row.style.animation = `fadeInUp 0.3s ease ${index * 0.05}s both`;
            
            tbody.appendChild(row);
        });
    }

    formatDateTime(timestamp) {
        const date = new Date(timestamp);
        return date.toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    formatStatus(status) {
        const statusMap = {
            'online': 'Online',
            'offline': 'Offline',
            'maintenance': 'Maintenance',
            'error': 'Error'
        };
        return statusMap[status] || 'Unknown';
    }

    updatePagination(pagination) {
        const paginationContainer = document.getElementById('historyPagination');
        if (!paginationContainer) return;

        const { currentPage, totalPages, totalRecords } = pagination;

        let paginationHTML = `
            <div class="pagination-info">
                Showing ${((currentPage - 1) * this.itemsPerPage) + 1} to 
                ${Math.min(currentPage * this.itemsPerPage, totalRecords)} 
                of ${totalRecords} entries
            </div>
            <div class="pagination-controls">
        `;

        // Previous button
        paginationHTML += `
            <button class="pagination-btn" ${currentPage === 1 ? 'disabled' : ''} 
                    onclick="window.historyManager.goToPage(${currentPage - 1})">
                Previous
            </button>
        `;

        // Page numbers
        const startPage = Math.max(1, currentPage - 2);
        const endPage = Math.min(totalPages, currentPage + 2);

        if (startPage > 1) {
            paginationHTML += `<button class="pagination-btn" onclick="window.historyManager.goToPage(1)">1</button>`;
            if (startPage > 2) {
                paginationHTML += `<span class="pagination-ellipsis">...</span>`;
            }
        }

        for (let i = startPage; i <= endPage; i++) {
            paginationHTML += `
                <button class="pagination-btn ${i === currentPage ? 'active' : ''}" 
                        onclick="window.historyManager.goToPage(${i})">
                    ${i}
                </button>
            `;
        }

        if (endPage < totalPages) {
            if (endPage < totalPages - 1) {
                paginationHTML += `<span class="pagination-ellipsis">...</span>`;
            }
            paginationHTML += `<button class="pagination-btn" onclick="window.historyManager.goToPage(${totalPages})">${totalPages}</button>`;
        }

        // Next button
        paginationHTML += `
            <button class="pagination-btn" ${currentPage === totalPages ? 'disabled' : ''} 
                    onclick="window.historyManager.goToPage(${currentPage + 1})">
                Next
            </button>
        `;

        paginationHTML += '</div>';
        paginationContainer.innerHTML = paginationHTML;
    }

    goToPage(page) {
        this.currentPage = page;
        this.loadHistoryData();
    }

    handleSort(field) {
        if (this.sortField === field) {
            this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc';
        } else {
            this.sortField = field;
            this.sortOrder = 'desc';
        }

        this.updateSortHeaders();
        this.loadHistoryData();
    }

    updateSortHeaders() {
        const headers = document.querySelectorAll('.sortable');
        headers.forEach(header => {
            header.classList.remove('sort-asc', 'sort-desc');
            
            if (header.dataset.field === this.sortField) {
                header.classList.add(`sort-${this.sortOrder}`);
            }
        });
    }

    applyFilters() {
        this.currentPage = 1;
        this.loadHistoryData();
    }

    updateFilterSummary() {
        const summaryElement = document.querySelector('.filter-summary');
        if (!summaryElement) return;

        const hasFilters = this.filters.startDate || this.filters.endDate || this.filters.search;
        
        if (hasFilters) {
            summaryElement.style.display = 'flex';
            
            let summaryText = 'Filters applied: ';
            const filters = [];
            
            if (this.filters.startDate && this.filters.endDate) {
                filters.push(`${this.formatDate(this.filters.startDate)} - ${this.formatDate(this.filters.endDate)}`);
            }
            
            if (this.filters.search) {
                filters.push(`Search: "${this.filters.search}"`);
            }
            
            summaryElement.querySelector('.filter-summary-text').textContent = summaryText + filters.join(', ');
        } else {
            summaryElement.style.display = 'none';
        }
    }

    formatDate(dateString) {
        return new Date(dateString).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    }

    toggleColumnDropdown() {
        const dropdown = document.querySelector('.column-toggle-dropdown');
        if (dropdown) {
            dropdown.classList.toggle('show');
        }
    }

    closeColumnDropdown() {
        const dropdown = document.querySelector('.column-toggle-dropdown');
        if (dropdown) {
            dropdown.classList.remove('show');
        }
    }

    toggleColumnVisibility(column, visible) {
        const columnIndex = this.getColumnIndex(column);
        const table = document.querySelector('.history-table');
        
        if (table && columnIndex !== -1) {
            const rows = table.querySelectorAll('tr');
            rows.forEach(row => {
                const cell = row.cells[columnIndex];
                if (cell) {
                    cell.style.display = visible ? '' : 'none';
                }
            });
        }
    }

    getColumnIndex(column) {
        const columnMap = {
            'timestamp': 1,
            'voltage': 2,
            'current': 3,
            'power': 4,
            'battery': 5,
            'temperature': 6,
            'status': 7
        };
        return columnMap[column] || -1;
    }

    handleRowSelection(checkbox) {
        const rowId = checkbox.value;
        const row = checkbox.closest('tr');
        
        if (checkbox.checked) {
            this.selectedRows.add(rowId);
            row.classList.add('selected');
        } else {
            this.selectedRows.delete(rowId);
            row.classList.remove('selected');
        }

        this.updateBulkActions();
    }

    handleSelectAll(checked) {
        const checkboxes = document.querySelectorAll('.row-select');
        
        checkboxes.forEach(checkbox => {
            checkbox.checked = checked;
            const rowId = checkbox.value;
            const row = checkbox.closest('tr');
            
            if (checked) {
                this.selectedRows.add(rowId);
                row.classList.add('selected');
            } else {
                this.selectedRows.delete(rowId);
                row.classList.remove('selected');
            }
        });

        this.updateBulkActions();
    }

    updateBulkActions() {
        const bulkActions = document.querySelector('.bulk-actions');
        const selectedCount = this.selectedRows.size;
        
        if (selectedCount > 0) {
            bulkActions.classList.add('show');
            bulkActions.querySelector('.bulk-actions-text').textContent = 
                `${selectedCount} item${selectedCount > 1 ? 's' : ''} selected`;
        } else {
            bulkActions.classList.remove('show');
        }
    }

    async handleBulkAction(action) {
        if (action === 'export') {
            this.exportSelectedData();
        } else if (action === 'delete') {
            if (confirm(`Are you sure you want to delete ${this.selectedRows.size} selected items?`)) {
                await this.deleteSelectedData();
            }
        }
    }

    async exportSelectedData() {
        try {
            const selectedIds = Array.from(this.selectedRows);
            const params = new URLSearchParams();
            selectedIds.forEach(id => params.append('ids', id));

            const response = await window.authManager.authenticatedFetch(`${this.baseURL}/data/export?${params}`);
            if (!response) return;

            const data = await response.json();
            
            if (data.success) {
                this.downloadCSV(data.data.readings, 'selected_data.csv');
                window.authManager.showToast('Selected data exported successfully', 'success');
            }
        } catch (error) {
            console.error('Error exporting selected data:', error);
            window.authManager.showToast('Failed to export selected data', 'error');
        }
    }

    async deleteSelectedData() {
        try {
            const selectedIds = Array.from(this.selectedRows);
            
            // This would need to be implemented on the backend
            const response = await window.authManager.authenticatedFetch(`${this.baseURL}/data/bulk-delete`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ ids: selectedIds })
            });

            if (response) {
                const data = await response.json();
                if (data.success) {
                    window.authManager.showToast('Selected data deleted successfully', 'success');
                    this.selectedRows.clear();
                    this.updateBulkActions();
                    this.loadHistoryData();
                }
            }
        } catch (error) {
            console.error('Error deleting selected data:', error);
            window.authManager.showToast('Failed to delete selected data', 'error');
        }
    }

    async exportData() {
        try {
            const params = new URLSearchParams({
                startDate: this.filters.startDate || '',
                endDate: this.filters.endDate || '',
                search: this.filters.search || ''
            });

            const response = await window.authManager.authenticatedFetch(`${this.baseURL}/data/export?${params}`);
            if (!response) return;

            const data = await response.json();
            
            if (data.success) {
                this.downloadCSV(data.data.readings, `solar_history_${new Date().toISOString().split('T')[0]}.csv`);
                window.authManager.showToast('Data exported successfully', 'success');
            }
        } catch (error) {
            console.error('Error exporting data:', error);
            window.authManager.showToast('Failed to export data', 'error');
        }
    }

    downloadCSV(readings, filename) {
        const headers = ['Timestamp', 'Voltage (V)', 'Current (A)', 'Power (W)', 'Battery (%)', 'Temperature (°C)', 'Status'];
        const csvContent = [
            headers.join(','),
            ...readings.map(reading => [
                new Date(reading.timestamp).toISOString(),
                reading.voltage || 0,
                reading.current || 0,
                reading.power || 0,
                reading.battery || 0,
                reading.temperature || 0,
                reading.status || 'unknown'
            ].join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    showTableLoading(show) {
        const tbody = document.getElementById('historyTableBody');
        if (!tbody) return;

        if (show) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" class="table-loading">
                        <div class="table-loading-spinner"></div>
                        Loading data...
                    </td>
                </tr>
            `;
        }
    }

    showEmptyState(message) {
        const tbody = document.getElementById('historyTableBody');
        if (!tbody) return;

        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="table-empty">
                    <div class="table-empty-icon">?</div>
                    <div class="table-empty-title">No Data Found</div>
                    <div class="table-empty-description">${message}</div>
                </td>
            </tr>
        `;
    }

    // Generate dummy data for testing
    async generateDummyData() {
        // Show loading state
        const btn = document.getElementById('historyGenerateDummyData');
        const originalText = btn.textContent;
        btn.textContent = 'Generating...';
        btn.disabled = true;

        try {
            // Generate 50 data points for better history view
            const response = await window.authManager.authenticatedFetch(`${this.baseURL}/data/simulate`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ count: 50 }) // Generate 50 data points
            });

            if (response) {
                const data = await response.json();
                if (data.success) {
                    // Show comprehensive success message
                    const summary = data.data.summary;
                    window.authManager.showToast(
                        `Generated ${summary.totalDataPoints} historical data points! ` +
                        `${summary.dayTimeData} daytime, ${summary.nightTimeData} nighttime readings. ` +
                        `Max power: ${summary.maxPower}W, Min battery: ${summary.minBattery.toFixed(1)}%`,
                        'success'
                    );
                    
                    // Refresh history data
                    await this.loadHistoryData();
                    
                    // Update dashboard if available
                    if (window.dashboardManager) {
                        window.dashboardManager.updateMetrics();
                    }
                    
                    // Update monitoring if available
                    if (window.monitoringManager) {
                        window.monitoringManager.loadInitialData();
                    }
                    
                    // Update analytics if available
                    if (window.analyticsManager) {
                        window.analyticsManager.loadAnalyticsData();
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
}

// Initialize history manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        if (window.authManager && window.authManager.isAuthenticated()) {
            window.historyManager = new HistoryManager();
        }
    }, 100);
});
