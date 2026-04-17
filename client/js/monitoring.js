// Live Monitoring JavaScript Module

class MonitoringManager {
    constructor() {
        this.baseURL = 'http://localhost:5001/api';
        this.monitoringInterval = null;
        this.isPaused = false;
        this.powerChart = null;
        this.batteryChart = null;
        this.chartData = {
            labels: [],
            power: [],
            battery: []
        };
        this.maxDataPoints = 50;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.initCharts();
    }

    setupEventListeners() {
        // Pause/Resume button
        const pauseBtn = document.getElementById('pauseMonitoring');
        if (pauseBtn) {
            pauseBtn.addEventListener('click', () => this.toggleMonitoring());
        }

        // Refresh button
        const refreshBtn = document.getElementById('refreshData');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => this.forceRefresh());
        }

        // Dummy Data button
        const dummyDataBtn = document.getElementById('generateDummyData');
        if (dummyDataBtn) {
            dummyDataBtn.addEventListener('click', () => this.generateDummyData());
        }

        // Period selector
        const periodSelector = document.getElementById('monitoringPeriod');
        if (periodSelector) {
            periodSelector.addEventListener('change', (e) => this.changePeriod(e.target.value));
        }
    }

    initCharts() {
        // Power Generation Chart
        const powerCtx = document.getElementById('powerChart');
        if (powerCtx) {
            this.powerChart = new Chart(powerCtx, {
                type: 'line',
                data: {
                    labels: [],
                    datasets: [{
                        label: 'Power (W)',
                        data: [],
                        borderColor: '#4CAF50',
                        backgroundColor: 'rgba(76, 175, 80, 0.1)',
                        borderWidth: 2,
                        tension: 0.4,
                        fill: true,
                        pointRadius: 3,
                        pointHoverRadius: 6,
                        pointBackgroundColor: '#4CAF50',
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
                            displayColors: false,
                            callbacks: {
                                label: (context) => `Power: ${context.parsed.y.toFixed(1)} W`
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
                                color: '#9AA0A6',
                                maxRotation: 45,
                                minRotation: 45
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
                                callback: (value) => `${value} W`
                            }
                        }
                    },
                    animation: {
                        duration: 750,
                        easing: 'easeInOutQuart'
                    }
                }
            });
        }

        // Battery Level Chart
        const batteryCtx = document.getElementById('batteryChart');
        if (batteryCtx) {
            this.batteryChart = new Chart(batteryCtx, {
                type: 'line',
                data: {
                    labels: [],
                    datasets: [{
                        label: 'Battery (%)',
                        data: [],
                        borderColor: '#9C27B0',
                        backgroundColor: 'rgba(156, 39, 176, 0.1)',
                        borderWidth: 2,
                        tension: 0.4,
                        fill: true,
                        pointRadius: 3,
                        pointHoverRadius: 6,
                        pointBackgroundColor: '#9C27B0',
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
                            displayColors: false,
                            callbacks: {
                                label: (context) => `Battery: ${context.parsed.y.toFixed(1)}%`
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
                                color: '#9AA0A6',
                                maxRotation: 45,
                                minRotation: 45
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
                        duration: 750,
                        easing: 'easeInOutQuart'
                    }
                }
            });
        }
    }

    async startMonitoring() {
        this.isPaused = false;
        await this.loadInitialData();
        this.startDataPolling();
        this.updateConnectionStatus(true);
    }

    stopMonitoring() {
        this.isPaused = true;
        if (this.monitoringInterval) {
            clearInterval(this.monitoringInterval);
            this.monitoringInterval = null;
        }
        this.updateConnectionStatus(false);
    }

    toggleMonitoring() {
        const pauseBtn = document.getElementById('pauseMonitoring');
        
        if (this.isPaused) {
            this.startMonitoring();
            pauseBtn.textContent = 'Pause';
            pauseBtn.classList.remove('btn-paused');
        } else {
            this.stopMonitoring();
            pauseBtn.textContent = 'Resume';
            pauseBtn.classList.add('btn-paused');
        }
    }

    async forceRefresh() {
        const refreshBtn = document.getElementById('refreshData');
        const originalText = refreshBtn.textContent;
        
        refreshBtn.textContent = 'Refreshing...';
        refreshBtn.disabled = true;

        try {
            await this.loadCurrentData();
            window.authManager.showToast('Data refreshed successfully', 'success');
        } catch (error) {
            window.authManager.showToast('Failed to refresh data', 'error');
        } finally {
            refreshBtn.textContent = originalText;
            refreshBtn.disabled = false;
        }
    }

    async loadInitialData() {
        try {
            // Load historical data for charts
            const response = await window.authManager.authenticatedFetch(`${this.baseURL}/data/chart-data?period=1h&limit=${this.maxDataPoints}`);
            if (!response) return;

            const data = await response.json();
            
            if (data.success && data.data.readings) {
                this.chartData = {
                    labels: [],
                    power: [],
                    battery: []
                };

                data.data.readings.forEach(reading => {
                    const timestamp = new Date(reading.timestamp);
                    const timeLabel = timestamp.toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit'
                    });

                    this.chartData.labels.push(timeLabel);
                    this.chartData.power.push(reading.power);
                    this.chartData.battery.push(reading.battery);
                });

                this.updateCharts();
            }

            // Load current data
            await this.loadCurrentData();
        } catch (error) {
            console.error('Error loading initial monitoring data:', error);
            window.authManager.showToast('Failed to load monitoring data', 'error');
        }
    }

    async loadCurrentData() {
        try {
            const response = await window.authManager.authenticatedFetch(`${this.baseURL}/data/live`);
            if (!response) return;

            const data = await response.json();
            
            if (data.success) {
                this.updateLiveData(data.data);
                this.addChartDataPoint(data.data);
                this.updateConnectionStatus(true);
            } else {
                this.updateConnectionStatus(false);
            }
        } catch (error) {
            console.error('Error loading current data:', error);
            this.updateConnectionStatus(false);
        }
    }

    updateLiveData(data) {
        // Update live readings with animation
        this.updateLiveReading('liveVoltage', data.voltage, 'V');
        this.updateLiveReading('liveCurrent', data.current, 'A');
        this.updateLiveReading('livePower', data.power, 'W');
        this.updateLiveReading('liveBattery', data.battery, '%');
        this.updateLiveReading('liveTemp', data.temperature, '°C');
        this.updateLiveReading('liveEfficiency', data.efficiency, '%');

        // Update status indicator
        this.updateSystemStatus(data.status);
    }

    updateLiveReading(elementId, value, unit) {
        const element = document.getElementById(elementId);
        if (element) {
            const currentValue = parseFloat(element.textContent) || 0;
            const newValue = parseFloat(value);
            
            // Add animation class based on change
            if (newValue > currentValue) {
                element.classList.add('value-increasing');
            } else if (newValue < currentValue) {
                element.classList.add('value-decreasing');
            } else {
                element.classList.add('value-updating');
            }

            // Update value
            element.textContent = `${newValue.toFixed(unit === '%' ? 1 : 2)} ${unit}`;

            // Remove animation class after completion
            setTimeout(() => {
                element.classList.remove('value-increasing', 'value-decreasing', 'value-updating');
            }, 500);
        }
    }

    addChartDataPoint(data) {
        const timestamp = new Date();
        const timeLabel = timestamp.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });

        // Add new data point
        this.chartData.labels.push(timeLabel);
        this.chartData.power.push(data.power);
        this.chartData.battery.push(data.battery);

        // Remove old data points if we exceed the limit
        if (this.chartData.labels.length > this.maxDataPoints) {
            this.chartData.labels.shift();
            this.chartData.power.shift();
            this.chartData.battery.shift();
        }

        this.updateCharts();
    }

    updateCharts() {
        if (this.powerChart) {
            this.powerChart.data.labels = [...this.chartData.labels];
            this.powerChart.data.datasets[0].data = [...this.chartData.power];
            this.powerChart.update('none'); // Update without animation for real-time feel
        }

        if (this.batteryChart) {
            this.batteryChart.data.labels = [...this.chartData.labels];
            this.batteryChart.data.datasets[0].data = [...this.chartData.battery];
            this.batteryChart.update('none');
        }
    }

    updateSystemStatus(status) {
        const statusIndicators = document.querySelectorAll('.status-indicator-large');
        statusIndicators.forEach(indicator => {
            indicator.className = 'status-indicator-large';
            
            if (status === 'online') {
                indicator.classList.add('online');
                indicator.querySelector('.status-dot-large').className = 'status-dot-large online';
                indicator.querySelector('span:last-child').textContent = 'Online';
            } else {
                indicator.classList.add('offline');
                indicator.querySelector('.status-dot-large').className = 'status-dot-large offline';
                indicator.querySelector('span:last-child').textContent = 'Offline';
            }
        });
    }

    updateConnectionStatus(isConnected) {
        const connectionBanner = document.querySelector('.connection-banner');
        if (!connectionBanner) return;

        connectionBanner.className = 'connection-banner';
        
        if (isConnected) {
            connectionBanner.classList.add('connected');
            connectionBanner.querySelector('.connection-status').textContent = 'Connected';
            connectionBanner.querySelector('.connection-details').textContent = 
                'Real-time data streaming active';
        } else {
            connectionBanner.classList.add('disconnected');
            connectionBanner.querySelector('.connection-status').textContent = 'Disconnected';
            connectionBanner.querySelector('.connection-details').textContent = 
                'Attempting to reconnect...';
        }
    }

    startDataPolling() {
        // Poll for new data every 5 seconds
        this.monitoringInterval = setInterval(() => {
            if (!this.isPaused) {
                this.loadCurrentData();
            }
        }, 5000);
    }

    changePeriod(period) {
        // Reset and reload data for new period
        this.chartData = {
            labels: [],
            power: [],
            battery: []
        };

        // Adjust max data points based on period
        switch (period) {
            case '1h':
                this.maxDataPoints = 72; // 5-second intervals for 1 hour
                break;
            case '6h':
                this.maxDataPoints = 72; // 5-minute intervals for 6 hours
                break;
            case '24h':
                this.maxDataPoints = 96; // 15-minute intervals for 24 hours
                break;
            case '7d':
                this.maxDataPoints = 168; // 1-hour intervals for 7 days
                break;
            case '30d':
                this.maxDataPoints = 60; // 12-hour intervals for 30 days
                break;
            default:
                this.maxDataPoints = 50;
        }

        this.loadInitialData();
    }

    // Generate dummy data for testing
    async generateDummyData() {
        // Show loading state
        const btn = document.getElementById('generateDummyData');
        const originalText = btn.textContent;
        btn.textContent = 'Generating...';
        btn.disabled = true;

        try {
            const response = await window.authManager.authenticatedFetch(`${this.baseURL}/data/simulate`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ count: 15 }) // Generate 15 data points (7.5 hours of data)
            });

            if (response) {
                const data = await response.json();
                if (data.success) {
                    // Show comprehensive success message
                    const summary = data.data.summary;
                    window.authManager.showToast(
                        `Generated ${summary.totalDataPoints} realistic data points! ` +
                        `Max power: ${summary.maxPower}W, Alerts: ${summary.alertsGenerated}`,
                        'success'
                    );
                    
                    // Refresh charts and live data
                    await this.loadInitialData();
                    this.forceRefresh();
                    
                    // Update dashboard if available
                    if (window.dashboardManager) {
                        window.dashboardManager.updateMetrics();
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

    // Generate simulated data for testing
    async generateSimulatedData() {
        try {
            const response = await window.authManager.authenticatedFetch(`${this.baseURL}/data/simulate`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ count: 20 })
            });

            if (response) {
                const data = await response.json();
                if (data.success) {
                    window.authManager.showToast('Simulated data generated', 'success');
                    await this.loadInitialData();
                }
            }
        } catch (error) {
            console.error('Error generating simulated data:', error);
            window.authManager.showToast('Failed to generate simulated data', 'error');
        }
    }

    // Cleanup method
    destroy() {
        this.stopMonitoring();
        
        if (this.powerChart) {
            this.powerChart.destroy();
            this.powerChart = null;
        }
        
        if (this.batteryChart) {
            this.batteryChart.destroy();
            this.batteryChart = null;
        }
    }
}

// Initialize monitoring manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        if (window.authManager && window.authManager.isAuthenticated()) {
            window.monitoringManager = new MonitoringManager();
        }
    }, 100);
});

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    if (window.monitoringManager) {
        window.monitoringManager.destroy();
    }
});
