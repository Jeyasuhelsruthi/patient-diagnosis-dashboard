class PatientDashboard {
    constructor() {
        this.socket = io();
        this.currentPage = 1;
        this.currentFilter = '';
        this.currentStatus = '';
        this.initializeDashboard();
        this.setupEventListeners();
        this.setupSocketListeners();
    }

    initializeDashboard() {
        this.loadSummaryCards();
        this.loadPatientData();
        this.loadCharts();
        this.updateLastUpdateTime();
    }

    setupEventListeners() {
        // Real-time toggle
        $('#realTimeToggle').change((e) => {
            if (e.target.checked) {
                this.socket.connect();
            } else {
                this.socket.disconnect();
            }
        });

        // Search and filter
        $('#searchInput').on('input', (e) => {
            this.currentFilter = e.target.value;
            this.currentPage = 1;
            this.loadPatientData();
        });

        $('#statusFilter').change((e) => {
            this.currentStatus = e.target.value;
            this.currentPage = 1;
            this.loadPatientData();
        });
    }

    setupSocketListeners() {
        this.socket.on('initialData', (data) => {
            this.updateDashboard(data);
        });

        this.socket.on('newPatient', (patient) => {
            this.addNewPatient(patient);
            this.showNotification(`New patient admitted: ${patient.name}`);
        });

        this.socket.on('statsUpdate', (stats) => {
            this.updateSummaryCards(stats);
            this.updateCharts(stats);
        });

        this.socket.on('disconnect', () => {
            console.log('Disconnected from server');
        });
    }

    async loadSummaryCards() {
        try {
            const response = await fetch('/api/stats');
            const stats = await response.json();
            this.updateSummaryCards(stats);
        } catch (error) {
            console.error('Error loading summary cards:', error);
        }
    }

    updateSummaryCards(stats) {
        const cardsHtml = `
            <div class="col-xl-3 col-md-6">
                <div class="card summary-card total">
                    <div class="card-body">
                        <div class="d-flex justify-content-between">
                            <div>
                                <h4 class="card-title">${stats.total}</h4>
                                <p class="card-text">Total Patients</p>
                            </div>
                            <div class="align-self-center">
                                <i class="fas fa-users fa-2x"></i>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="col-xl-3 col-md-6">
                <div class="card summary-card critical">
                    <div class="card-body">
                        <div class="d-flex justify-content-between">
                            <div>
                                <h4 class="card-title">${stats.critical}</h4>
                                <p class="card-text">Critical Cases</p>
                            </div>
                            <div class="align-self-center">
                                <i class="fas fa-exclamation-triangle fa-2x"></i>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="col-xl-3 col-md-6">
                <div class="card summary-card moderate">
                    <div class="card-body">
                        <div class="d-flex justify-content-between">
                            <div>
                                <h4 class="card-title">${stats.moderate}</h4>
                                <p class="card-text">Moderate Cases</p>
                            </div>
                            <div class="align-self-center">
                                <i class="fas fa-thermometer-half fa-2x"></i>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="col-xl-3 col-md-6">
                <div class="card summary-card stable">
                    <div class="card-body">
                        <div class="d-flex justify-content-between">
                            <div>
                                <h4 class="card-title">${stats.stable}</h4>
                                <p class="card-text">Stable Cases</p>
                            </div>
                            <div class="align-self-center">
                                <i class="fas fa-check-circle fa-2x"></i>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        $('#summaryCards').html(cardsHtml);
    }

    async loadPatientData() {
        try {
            const params = new URLSearchParams({
                page: this.currentPage,
                limit: 10,
                diagnosis: this.currentFilter,
                status: this.currentStatus
            });

            const response = await fetch(`/api/patients?${params}`);
            const data = await response.json();
            this.renderPatientTable(data.patients);
            this.renderPagination(data.totalPages);
        } catch (error) {
            console.error('Error loading patient data:', error);
        }
    }

    renderPatientTable(patients) {
        const tableHtml = patients.map(patient => `
            <tr>
                <td>${patient.id}</td>
                <td>${patient.name}</td>
                <td>${patient.age}</td>
                <td>${patient.diagnosis}</td>
                <td>
                    <div class="progress" style="height: 20px;">
                        <div class="progress-bar ${this.getSeverityClass(patient.severity)}" 
                             role="progressbar" 
                             style="width: ${patient.severity}%"
                             aria-valuenow="${patient.severity}" 
                             aria-valuemin="0" 
                             aria-valuemax="100">
                            ${patient.severity}%
                        </div>
                    </div>
                </td>
                <td>
                    <span class="badge status-badge ${this.getStatusClass(patient.status)}">
                        ${patient.status}
                    </span>
                </td>
                <td>${patient.city}</td>
                <td>
                    <small>
                        BP: ${patient.bloodPressure}<br>
                        HR: ${patient.heartRate}<br>
                        Temp: ${patient.temperature.toFixed(1)}°C
                    </small>
                </td>
            </tr>
        `).join('');
        $('#patientTable').html(tableHtml);
    }

    renderPagination(totalPages) {
        let paginationHtml = '';
        
        if (this.currentPage > 1) {
            paginationHtml += `
                <li class="page-item">
                    <a class="page-link" href="#" data-page="${this.currentPage - 1}">Previous</a>
                </li>
            `;
        }

        for (let i = 1; i <= totalPages; i++) {
            paginationHtml += `
                <li class="page-item ${i === this.currentPage ? 'active' : ''}">
                    <a class="page-link" href="#" data-page="${i}">${i}</a>
                </li>
            `;
        }

        if (this.currentPage < totalPages) {
            paginationHtml += `
                <li class="page-item">
                    <a class="page-link" href="#" data-page="${this.currentPage + 1}">Next</a>
                </li>
            `;
        }

        $('#pagination').html(paginationHtml);

        // Add click event listeners
        $('#pagination .page-link').click((e) => {
            e.preventDefault();
            this.currentPage = parseInt($(e.target).data('page'));
            this.loadPatientData();
        });
    }

    loadCharts() {
        this.initializeMap();
        this.initializeGauges();
        this.loadChartData();
    }

    initializeMap() {
        this.mapChart = echarts.init(document.getElementById('patientMap'));
        
        const option = {
            title: {
                text: 'Patient Distribution',
                left: 'center'
            },
            tooltip: {
                trigger: 'item',
                formatter: function (params) {
                    return `${params.name}<br/>Patients: ${params.value[2]}`;
                }
            },
            visualMap: {
                min: 0,
                max: 100,
                calculable: true,
                inRange: {
                    color: ['#4575b4', '#74add1', '#abd9e9', '#e0f3f8', '#fee090', '#fdae61', '#f46d43', '#d73027']
                },
                textStyle: {
                    color: '#000'
                }
            },
            series: [{
                name: 'Patients',
                type: 'scatter',
                coordinateSystem: 'geo',
                data: [],
                symbolSize: function (val) {
                    return val[2] / 2;
                },
                label: {
                    show: false
                },
                itemStyle: {
                    color: '#dd4444'
                },
                emphasis: {
                    label: {
                        show: true
                    }
                }
            }],
            geo: {
                map: 'USA',
                roam: true,
                itemStyle: {
                    areaColor: '#323c48',
                    borderColor: '#111'
                },
                emphasis: {
                    itemStyle: {
                        areaColor: '#2a333d'
                    }
                }
            }
        };

        this.mapChart.setOption(option);
        window.addEventListener('resize', () => this.mapChart.resize());
    }

    initializeGauges() {
        // Severity Gauge
        this.severityGauge = echarts.init(document.getElementById('severityGauge'));
        this.heartRateGauge = echarts.init(document.getElementById('heartRateGauge'));
        this.temperatureGauge = echarts.init(document.getElementById('temperatureGauge'));

        const severityOption = {
            series: [{
                type: 'gauge',
                startAngle: 180,
                endAngle: 0,
                min: 0,
                max: 100,
                splitNumber: 10,
                itemStyle: {
                    color: '#FF6B6B'
                },
                progress: {
                    show: true,
                    roundCap: true,
                    width: 18
                },
                pointer: {
                    icon: 'path://M12.8,0.7l12,40.1H0.7L12.8,0.7z',
                    length: '12%',
                    width: 20,
                    offsetCenter: [0, '-60%']
                },
                axisLine: {
                    roundCap: true,
                    lineStyle: {
                        width: 18
                    }
                },
                axisTick: {
                    splitNumber: 2,
                    lineStyle: {
                        width: 2,
                        color: '#999'
                    }
                },
                splitLine: {
                    length: 12,
                    lineStyle: {
                        width: 3,
                        color: '#999'
                    }
                },
                axisLabel: {
                    distance: -40,
                    color: '#999',
                    fontSize: 12
                },
                title: {
                    show: false
                },
                detail: {
                    backgroundColor: '#fff',
                    borderColor: '#999',
                    borderWidth: 2,
                    width: '60%',
                    lineHeight: 40,
                    height: 40,
                    borderRadius: 8,
                    offsetCenter: [0, '-20%'],
                    valueAnimation: true,
                    formatter: '{value}%',
                    color: 'inherit'
                },
                data: [{
                    value: 0,
                    name: 'Severity'
                }]
            }]
        };

        this.severityGauge.setOption(severityOption);

        // Heart Rate Gauge
        const heartRateOption = {
            series: [{
                type: 'gauge',
                center: ['50%', '60%'],
                radius: '80%',
                min: 40,
                max: 140,
                splitNumber: 5,
                axisLine: {
                    lineStyle: {
                        width: 6,
                        color: [
                            [0.3, '#67e0e3'],
                            [0.7, '#37a2da'],
                            [1, '#fd666d']
                        ]
                    }
                },
                pointer: {
                    icon: 'path://M12.8,0.7l12,40.1H0.7L12.8,0.7z',
                    length: '12%',
                    width: 10,
                    offsetCenter: [0, '-40%']
                },
                progress: {
                    show: true,
                    roundCap: true,
                    width: 6
                },
                detail: {
                    valueAnimation: true,
                    formatter: '{value} BPM',
                    color: 'inherit',
                    fontSize: 14,
                    offsetCenter: [0, '20%']
                },
                title: {
                    offsetCenter: [0, '50%'],
                    fontSize: 12
                },
                data: [{
                    value: 72,
                    name: 'Heart Rate'
                }]
            }]
        };

        this.heartRateGauge.setOption(heartRateOption);

        // Temperature Gauge
        const temperatureOption = {
            series: [{
                type: 'gauge',
                center: ['50%', '60%'],
                radius: '80%',
                min: 35,
                max: 41,
                splitNumber: 6,
                axisLine: {
                    lineStyle: {
                        width: 6,
                        color: [
                            [0.3, '#67e0e3'],
                            [0.7, '#37a2da'],
                            [1, '#fd666d']
                        ]
                    }
                },
                pointer: {
                    icon: 'path://M12.8,0.7l12,40.1H0.7L12.8,0.7z',
                    length: '12%',
                    width: 10,
                    offsetCenter: [0, '-40%']
                },
                progress: {
                    show: true,
                    roundCap: true,
                    width: 6
                },
                detail: {
                    valueAnimation: true,
                    formatter: '{value} °C',
                    color: 'inherit',
                    fontSize: 14,
                    offsetCenter: [0, '20%']
                },
                title: {
                    offsetCenter: [0, '50%'],
                    fontSize: 12
                },
                data: [{
                    value: 36.6,
                    name: 'Temperature'
                }]
            }]
        };

        this.temperatureGauge.setOption(temperatureOption);

        // Add resize listeners
        window.addEventListener('resize', () => {
            this.severityGauge.resize();
            this.heartRateGauge.resize();
            this.temperatureGauge.resize();
        });
    }

    async loadChartData() {
        try {
            const [statsResponse, regionalResponse] = await Promise.all([
                fetch('/api/stats'),
                fetch('/api/regional-data')
            ]);

            const stats = await statsResponse.json();
            const regionalData = await regionalResponse.json();

            this.updateCharts(stats, regionalData);
            this.updateMap(regionalData);
            this.updateGauges(stats);
        } catch (error) {
            console.error('Error loading chart data:', error);
        }
    }

    updateCharts(stats, regionalData) {
        this.updateDiagnosisChart(stats);
        this.updateRegionalChart(regionalData);
    }

    updateDiagnosisChart(stats) {
        if (!this.diagnosisChart) {
            this.diagnosisChart = echarts.init(document.getElementById('diagnosisChart'));
        }

        const diagnosisData = Object.entries(stats.diagnosisCount).map(([name, value]) => ({
            name,
            value
        }));

        const option = {
            tooltip: {
                trigger: 'item',
                formatter: '{a} <br/>{b}: {c} ({d}%)'
            },
            legend: {
                orient: 'vertical',
                left: 'left',
                data: diagnosisData.map(item => item.name)
            },
            series: [{
                name: 'Diagnoses',
                type: 'pie',
                radius: ['40%', '70%'],
                avoidLabelOverlap: false,
                itemStyle: {
                    borderRadius: 10,
                    borderColor: '#fff',
                    borderWidth: 2
                },
                label: {
                    show: false,
                    position: 'center'
                },
                emphasis: {
                    label: {
                        show: true,
                        fontSize: '18',
                        fontWeight: 'bold'
                    }
                },
                labelLine: {
                    show: false
                },
                data: diagnosisData
            }]
        };

        this.diagnosisChart.setOption(option);
    }

    updateRegionalChart(regionalData) {
        if (!this.regionalChart) {
            this.regionalChart = echarts.init(document.getElementById('regionalChart'));
        }

        const regions = Object.keys(regionalData);
        const criticalData = regions.map(region => regionalData[region].critical);
        const moderateData = regions.map(region => regionalData[region].moderate);
        const stableData = regions.map(region => regionalData[region].stable);

        const option = {
            tooltip: {
                trigger: 'axis',
                axisPointer: {
                    type: 'shadow'
                }
            },
            legend: {
                data: ['Critical', 'Moderate', 'Stable']
            },
            grid: {
                left: '3%',
                right: '4%',
                bottom: '3%',
                containLabel: true
            },
            xAxis: {
                type: 'value'
            },
            yAxis: {
                type: 'category',
                data: regions
            },
            series: [
                {
                    name: 'Critical',
                    type: 'bar',
                    stack: 'total',
                    label: {
                        show: true
                    },
                    emphasis: {
                        focus: 'series'
                    },
                    data: criticalData,
                    itemStyle: {
                        color: '#dc3545'
                    }
                },
                {
                    name: 'Moderate',
                    type: 'bar',
                    stack: 'total',
                    label: {
                        show: true
                    },
                    emphasis: {
                        focus: 'series'
                    },
                    data: moderateData,
                    itemStyle: {
                        color: '#ffc107'
                    }
                },
                {
                    name: 'Stable',
                    type: 'bar',
                    stack: 'total',
                    label: {
                        show: true
                    },
                    emphasis: {
                        focus: 'series'
                    },
                    data: stableData,
                    itemStyle: {
                        color: '#28a745'
                    }
                }
            ]
        };

        this.regionalChart.setOption(option);
    }

    updateMap(regionalData) {
        const mapData = [];
        Object.keys(regionalData).forEach(region => {
            regionalData[region].patients.forEach(patient => {
                mapData.push([patient.lng, patient.lat, patient.severity]);
            });
        });

        this.mapChart.setOption({
            series: [{
                data: mapData
            }]
        });
    }

    updateGauges(stats) {
        this.severityGauge.setOption({
            series: [{
                data: [{
                    value: parseFloat(stats.avgSeverity),
                    name: 'Avg Severity'
                }]
            }]
        });

        this.heartRateGauge.setOption({
            series: [{
                data: [{
                    value: parseFloat(stats.avgHeartRate),
                    name: 'Heart Rate'
                }]
            }]
        });

        this.temperatureGauge.setOption({
            series: [{
                data: [{
                    value: parseFloat(stats.avgTemperature),
                    name: 'Temperature'
                }]
            }]
        });
    }

    updateDashboard(data) {
        this.updateSummaryCards(data.stats);
        this.updateCharts(data.stats, data.regional);
        this.updateMap(data.regional);
        this.updateGauges(data.stats);
    }

    addNewPatient(patient) {
        // Add to table if it matches current filters
        if (this.matchesFilters(patient)) {
            this.loadPatientData(); // Reload table
        }
    }

    matchesFilters(patient) {
        const matchesDiagnosis = !this.currentFilter || 
            patient.diagnosis.toLowerCase().includes(this.currentFilter.toLowerCase());
        const matchesStatus = !this.currentStatus || patient.status === this.currentStatus;
        return matchesDiagnosis && matchesStatus;
    }

    getSeverityClass(severity) {
        if (severity >= 70) return 'bg-danger';
        if (severity >= 40) return 'bg-warning';
        return 'bg-success';
    }

    getStatusClass(status) {
        switch (status) {
            case 'Critical': return 'bg-danger';
            case 'Moderate': return 'bg-warning';
            case 'Stable': return 'bg-success';
            default: return 'bg-secondary';
        }
    }

    updateLastUpdateTime() {
        const now = new Date();
        $('#lastUpdate').text(`Last update: ${now.toLocaleTimeString()}`);
    }

    showNotification(message) {
        // Create a simple notification
        const notification = $(`
            <div class="alert alert-info alert-dismissible fade show position-fixed" 
                 style="top: 20px; right: 20px; z-index: 1050;">
                <i class="fas fa-info-circle me-2"></i>${message}
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            </div>
        `);
        $('body').append(notification);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            notification.alert('close');
        }, 5000);
    }
}

// Initialize dashboard when DOM is loaded
$(document).ready(() => {
    new PatientDashboard();
});