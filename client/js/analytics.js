// Analytics JavaScript Module

class AnalyticsManager {
    constructor() {
        this.baseURL = 'http://localhost:5001/api';
        this.dailyEnergyChart = null;
        this.efficiencyChart = null;
        this.currentPeriod = '24h';
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.initCharts();
    }

    setupEventListeners() {
        // Period selector
        const periodSelector = document.getElementById('analyticsPeriod');
        if (periodSelector) {
            periodSelector.addEventListener('change', (e) => {
                this.currentPeriod = e.target.value;
                this.loadAnalyticsData();
            });
        }

        // Analytics dummy data button
        const analyticsDummyBtn = document.getElementById('analyticsGenerateDummyData');
        if (analyticsDummyBtn) {
            analyticsDummyBtn.addEventListener('click', () => this.generateHistoricalData());
        }

        // Export buttons
        const exportButtons = document.querySelectorAll('.export-btn');
        exportButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const format = e.target.closest('.export-btn').dataset.format;
                this.exportData(format);
            });
        });

        // Comparison buttons
        const comparisonBtns = document.querySelectorAll('.comparison-btn');
        comparisonBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const period = e.target.dataset.period;
                this.selectComparisonPeriod(period);
            });
        });
    }

    initCharts() {
        // Daily Energy Generation Chart
        const dailyEnergyCtx = document.getElementById('dailyEnergyChart');
        if (dailyEnergyCtx) {
            this.dailyEnergyChart = new Chart(dailyEnergyCtx, {
                type: 'bar',
                data: {
                    labels: [],
                    datasets: [{
                        label: 'Energy Generated (kWh)',
                        data: [],
                        backgroundColor: 'rgba(255, 193, 7, 0.6)',
                        borderColor: '#FFC107',
                        borderWidth: 2,
                        borderRadius: 8,
                        hoverBackgroundColor: 'rgba(255, 193, 7, 0.8)'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    interaction: {
                        mode: 'index',
                        intersect: false
                    },
                    plugins: {
                        legend: {
                            display: false
                        },
                        tooltip: {
                            backgroundColor: 'rgba(10, 37, 64, 0.8)',
                            titleColor: '#F4F6F8',
                            bodyColor: '#F4F6F8',
                            borderColor: '#FFC107',
                            borderWidth: 1,
                            padding: 12,
                            callbacks: {
                                label: (context) => `Energy: ${context.parsed.y.toFixed(2)} kWh`
                            }
                        }
                    },
                    scales: {
                        x: {
                            grid: {
                                display: false
                            },
                            ticks: {
                                color: '#9AA0A6'
                            }
                        },
                        y: {
                            beginAtZero: true,
                            grid: {
                                color: 'rgba(255, 255, 255, 0.1)',
                                drawBorder: false
                            },
                            ticks: {
                                color: '#9AA0A6',
                                callback: (value) => `${value} kWh`
                            }
                        }
                    },
                    animation: {
                        duration: 1000,
                        easing: 'easeInOutQuart'
                    }
                }
            });
        }

        // Efficiency Trends Chart
        const efficiencyCtx = document.getElementById('efficiencyChart');
        if (efficiencyCtx) {
            this.efficiencyChart = new Chart(efficiencyCtx, {
                type: 'line',
                data: {
                    labels: [],
                    datasets: [{
                        label: 'System Efficiency (%)',
                        data: [],
                        borderColor: '#2196F3',
                        backgroundColor: 'rgba(33, 150, 243, 0.1)',
                        borderWidth: 3,
                        tension: 0.4,
                        fill: true,
                        pointRadius: 4,
                        pointHoverRadius: 6,
                        pointBackgroundColor: '#2196F3',
                        pointBorderColor: '#fff',
                        pointBorderWidth: 2
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    interaction: {
                        mode: 'index',
                        intersect: false
                    },
                    plugins: {
                        legend: {
                            display: false
                        },
                        tooltip: {
                            backgroundColor: 'rgba(10, 37, 64, 0.8)',
                            titleColor: '#F4F6F8',
                            bodyColor: '#F4F6F8',
                            borderColor: '#FFC107',
                            borderWidth: 1,
                            padding: 12,
                            callbacks: {
                                label: (context) => `Efficiency: ${context.parsed.y.toFixed(1)}%`
                            }
                        }
                    },
                    scales: {
                        x: {
                            grid: {
                                color: 'rgba(255, 255, 255, 0.1)',
                                drawBorder: false
                            },
                            ticks: {
                                color: '#9AA0A6'
                            }
                        },
                        y: {
                            min: 0,
                            max: 100,
                            grid: {
                                color: 'rgba(255, 255, 255, 0.1)',
                                drawBorder: false
                            },
                            ticks: {
                                color: '#9AA0A6',
                                callback: (value) => `${value}%`
                            }
                        }
                    },
                    animation: {
                        duration: 1000,
                        easing: 'easeInOutQuart'
                    }
                }
            });
        }
    }

    async loadAnalyticsData() {
        try {
            await Promise.all([
                this.loadDailyEnergyData(),
                this.loadEfficiencyData(),
                this.loadSummaryStats(),
                this.loadComparisonData()
            ]);
        } catch (error) {
            console.error('Error loading analytics data:', error);
            window.authManager.showToast('Failed to load analytics data', 'error');
        }
    }

    async loadDailyEnergyData() {
        try {
            let url = `${this.baseURL}/data/chart-data?period=${this.currentPeriod}&limit=50`;
            
            const response = await window.authManager.authenticatedFetch(url);
            if (!response) return;

            const data = await response.json();
            
            if (data.success && data.data.readings) {
                const readings = data.data.readings;
                const labels = [];
                const energyData = [];

                // Group data by day and calculate daily energy
                const dailyData = this.groupDataByDay(readings);
                
                Object.keys(dailyData).forEach(date => {
                    labels.push(this.formatDateLabel(date));
                    energyData.push(dailyData[date].totalEnergy / 1000); // Convert to kWh
                });

                this.updateDailyEnergyChart(labels, energyData);
            }
        } catch (error) {
            console.error('Error loading daily energy data:', error);
        }
    }

    async loadEfficiencyData() {
        try {
            let url = `${this.baseURL}/data/chart-data?period=${this.currentPeriod}&limit=50`;
            
            const response = await window.authManager.authenticatedFetch(url);
            if (!response) return;

            const data = await response.json();
            
            if (data.success && data.data.readings) {
                const readings = data.data.readings;
                const labels = [];
                const efficiencyData = [];

                // Sample data points for efficiency chart
                const sampleInterval = Math.ceil(readings.length / 20); // Max 20 data points
                for (let i = 0; i < readings.length; i += sampleInterval) {
                    const reading = readings[i];
                    const timestamp = new Date(reading.timestamp);
                    
                    labels.push(timestamp.toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit'
                    }));
                    efficiencyData.push(reading.efficiency || 85);
                }

                this.updateEfficiencyChart(labels, efficiencyData);
            }
        } catch (error) {
            console.error('Error loading efficiency data:', error);
        }
    }

    async loadSummaryStats() {
        try {
            const endDate = new Date();
            let startDate = new Date();

            // Set start date based on current period
            switch (this.currentPeriod) {
                case '24h':
                    startDate.setDate(startDate.getDate() - 1);
                    break;
                case '7d':
                    startDate.setDate(startDate.getDate() - 7);
                    break;
                case '30d':
                    startDate.setDate(startDate.getDate() - 30);
                    break;
                default:
                    startDate.setDate(startDate.getDate() - 1);
            }

            const response = await window.authManager.authenticatedFetch(
                `${this.baseURL}/data/history?startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}&limit=1000`
            );
            
            if (!response) return;

            const data = await response.json();
            
            if (data.success && data.data.readings) {
                const readings = data.data.readings;
                this.updateSummaryStats(readings);
            }
        } catch (error) {
            console.error('Error loading summary stats:', error);
        }
    }

    async loadComparisonData() {
        try {
            const currentResponse = await this.getComparisonData(this.currentPeriod);
            const previousResponse = await this.getComparisonData(this.getPreviousPeriod());

            if (currentResponse && previousResponse) {
                this.updateComparisonSection(currentResponse, previousResponse);
            }
        } catch (error) {
            console.error('Error loading comparison data:', error);
        }
    }

    async getComparisonData(period) {
        const response = await window.authManager.authenticatedFetch(
            `${this.baseURL}/data/chart-data?period=${period}&limit=100`
        );
        
        if (response) {
            const data = await response.json();
            return data.success ? data.data.readings : [];
        }
        return [];
    }

    groupDataByDay(readings) {
        const dailyData = {};
        
        readings.forEach(reading => {
            const date = new Date(reading.timestamp).toDateString();
            
            if (!dailyData[date]) {
                dailyData[date] = {
                    totalEnergy: 0,
                    readings: []
                };
            }
            
            dailyData[date].totalEnergy += reading.power || 0;
            dailyData[date].readings.push(reading);
        });
        
        return dailyData;
    }

    formatDateLabel(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric'
        });
    }

    updateDailyEnergyChart(labels, data) {
        if (this.dailyEnergyChart) {
            this.dailyEnergyChart.data.labels = labels;
            this.dailyEnergyChart.data.datasets[0].data = data;
            this.dailyEnergyChart.update();
        }
    }

    updateEfficiencyChart(labels, data) {
        if (this.efficiencyChart) {
            this.efficiencyChart.data.labels = labels;
            this.efficiencyChart.data.datasets[0].data = data;
            this.efficiencyChart.update();
        }
    }

    updateSummaryStats(readings) {
        if (readings.length === 0) return;

        // Calculate statistics
        const totalEnergy = readings.reduce((sum, reading) => sum + (reading.power || 0), 0);
        const avgPower = totalEnergy / readings.length;
        const maxPower = Math.max(...readings.map(r => r.power || 0));
        
        // Calculate uptime (percentage of readings with power > 0)
        const activeReadings = readings.filter(r => (r.power || 0) > 0).length;
        const uptime = (activeReadings / readings.length) * 100;

        // Update UI with animation
        this.animateValue('totalEnergy', totalEnergy / 1000, 'kWh');
        this.animateValue('avgPower', avgPower, 'W');
        this.animateValue('peakPower', maxPower, 'W');
        this.animateValue('systemUptime', uptime, '%');
    }

    animateValue(elementId, value, unit) {
        const element = document.getElementById(elementId);
        if (!element) return;

        const startValue = parseFloat(element.textContent) || 0;
        const endValue = value;
        const duration = 1000;
        const startTime = performance.now();

        function updateValue(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            const currentValue = startValue + (endValue - startValue) * this.easeOutQuad(progress);
            element.textContent = `${currentValue.toFixed(unit === '%' ? 1 : 2)} ${unit}`;
            
            element.classList.add('counter', 'counting');
            setTimeout(() => element.classList.remove('counting'), 300);

            if (progress < 1) {
                requestAnimationFrame(updateValue.bind(this));
            }
        }

        requestAnimationFrame(updateValue.bind(this));
    }

    easeOutQuad(t) {
        return t * (2 - t);
    }

    updateComparisonSection(currentData, previousData) {
        const currentTotal = currentData.reduce((sum, r) => sum + (r.power || 0), 0);
        const previousTotal = previousData.reduce((sum, r) => sum + (r.power || 0), 0);
        
        const change = ((currentTotal - previousTotal) / previousTotal) * 100;
        
        // Update comparison display
        const comparisonItems = document.querySelectorAll('.comparison-item');
        comparisonItems.forEach(item => {
            const valueElement = item.querySelector('.comparison-value');
            const changeElement = item.querySelector('.comparison-change');
            
            if (valueElement && changeElement) {
                valueElement.textContent = `${(currentTotal / 1000).toFixed(2)} kWh`;
                
                changeElement.className = 'comparison-change';
                if (change > 0) {
                    changeElement.classList.add('positive');
                    changeElement.textContent = `+${change.toFixed(1)}% vs previous period`;
                } else if (change < 0) {
                    changeElement.classList.add('negative');
                    changeElement.textContent = `${change.toFixed(1)}% vs previous period`;
                } else {
                    changeElement.classList.add('neutral');
                    changeElement.textContent = 'No change vs previous period';
                }
            }
        });
    }

    getPreviousPeriod() {
        switch (this.currentPeriod) {
            case '24h':
                return '48h'; // Previous 24 hours
            case '7d':
                return '14d'; // Previous 7 days
            case '30d':
                return '60d'; // Previous 30 days
            default:
                return '48h';
        }
    }

    selectComparisonPeriod(period) {
        // Update button states
        const comparisonBtns = document.querySelectorAll('.comparison-btn');
        comparisonBtns.forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.period === period) {
                btn.classList.add('active');
            }
        });

        // Reload comparison data
        this.loadComparisonData();
    }

    async exportData(format) {
        try {
            let url = `${this.baseURL}/data/history?limit=1000`;
            
            const response = await window.authManager.authenticatedFetch(url);
            if (!response) return;

            const data = await response.json();
            
            if (data.success && data.data.readings) {
                const readings = data.data.readings;
                
                if (format === 'csv') {
                    this.downloadCSV(readings);
                } else if (format === 'json') {
                    this.downloadJSON(readings);
                }
                
                window.authManager.showToast(`Data exported as ${format.toUpperCase()}`, 'success');
            }
        } catch (error) {
            console.error('Error exporting data:', error);
            window.authManager.showToast('Failed to export data', 'error');
        }
    }

    downloadCSV(readings) {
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
        a.download = `solar_data_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    downloadJSON(readings) {
        const jsonContent = JSON.stringify({
            exportDate: new Date().toISOString(),
            period: this.currentPeriod,
            data: readings
        }, null, 2);

        const blob = new Blob([jsonContent], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `solar_data_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // Generate historical data for testing
    async generateHistoricalData() {
        // Show loading state
        const btn = document.getElementById('analyticsGenerateDummyData');
        const originalText = btn.textContent;
        btn.textContent = 'Generating...';
        btn.disabled = true;

        try {
            // Generate 5 hours of historical data (10 data points)
            const response = await window.authManager.authenticatedFetch(`${this.baseURL}/data/simulate`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ count: 10 }) // Generate 10 data points (5 hours of data)
            });

            if (response) {
                const data = await response.json();
                if (data.success) {
                    // Show comprehensive success message
                    const summary = data.data.summary;
                    window.authManager.showToast(
                        `Generated ${summary.totalDataPoints} historical data points! ` +
                        `Max power: ${summary.maxPower}W, Avg temp: ${summary.avgTemperature}°C`,
                        'success'
                    );
                    
                    // Refresh analytics data
                    await this.loadAnalyticsData();
                    this.updateCharts();
                    
                    // Update dashboard if available
                    if (window.dashboardManager) {
                        window.dashboardManager.updateMetrics();
                    }
                    
                    // Update monitoring if available
                    if (window.monitoringManager) {
                        window.monitoringManager.loadInitialData();
                    }
                    
                    // Update history if available
                    if (window.historyManager) {
                        window.historyManager.loadHistoryData();
                    }
                } else {
                    window.authManager.showToast('Failed to generate historical data', 'error');
                }
            }
        } catch (error) {
            console.error('Error generating historical data:', error);
            window.authManager.showToast('Failed to generate historical data', 'error');
        } finally {
            // Restore button state
            btn.textContent = originalText;
            btn.disabled = false;
        }
    }

    // Cleanup method
    destroy() {
        if (this.dailyEnergyChart) {
            this.dailyEnergyChart.destroy();
            this.dailyEnergyChart = null;
        }
        
        if (this.efficiencyChart) {
            this.efficiencyChart.destroy();
            this.efficiencyChart = null;
        }
    }
}

// Initialize analytics manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        if (window.authManager && window.authManager.isAuthenticated()) {
            window.analyticsManager = new AnalyticsManager();
        }
    }, 100);
});

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    if (window.analyticsManager) {
        window.analyticsManager.destroy();
    }
});
