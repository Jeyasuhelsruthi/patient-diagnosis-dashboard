const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// Serve index.html for all routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// City coordinates for patient locations
const cityCoordinates = {
    'New York': { lat: 40.7128, lng: -74.0060 },
    'Los Angeles': { lat: 34.0522, lng: -118.2437 },
    'Chicago': { lat: 41.8781, lng: -87.6298 },
    'Houston': { lat: 29.7604, lng: -95.3698 },
    'Phoenix': { lat: 33.4484, lng: -112.0740 },
    'Philadelphia': { lat: 39.9526, lng: -75.1652 },
    'San Antonio': { lat: 29.4241, lng: -98.4936 },
    'San Diego': { lat: 32.7157, lng: -117.1611 },
    'Dallas': { lat: 32.7767, lng: -96.7970 },
    'San Jose': { lat: 37.3382, lng: -121.8863 },
    'Miami': { lat: 25.7617, lng: -80.1918 },
    'Seattle': { lat: 47.6062, lng: -122.3321 },
    'Boston': { lat: 42.3601, lng: -71.0589 },
    'Denver': { lat: 39.7392, lng: -104.9903 },
    'Atlanta': { lat: 33.7490, lng: -84.3880 }
};

// Available diagnoses
const availableDiagnoses = [
    'COVID-19', 'Diabetes', 'Hypertension', 'Asthma', 
    'Heart Disease', 'Stroke', 'Cancer', 'Pneumonia',
    'Arthritis', 'Depression', 'Anxiety', 'Bronchitis'
];

// Generate sample patient data
function generatePatientData() {
    const cities = Object.keys(cityCoordinates);
    
    const patients = [];
    for (let i = 1; i <= 50; i++) {
        const city = cities[Math.floor(Math.random() * cities.length)];
        const diagnosis = availableDiagnoses[Math.floor(Math.random() * availableDiagnoses.length)];
        const severity = Math.floor(Math.random() * 100) + 1;
        const status = severity > 70 ? 'Critical' : severity > 40 ? 'Moderate' : 'Stable';
        const coords = cityCoordinates[city];
        
        // Add some random variation to coordinates
        const latVariation = (Math.random() - 0.5) * 2;
        const lngVariation = (Math.random() - 0.5) * 2;
        
        patients.push({
            id: i,
            name: `Patient ${i}`,
            age: Math.floor(Math.random() * 80) + 18,
            diagnosis: diagnosis,
            severity: severity,
            status: status,
            city: city,
            lat: coords.lat + latVariation,
            lng: coords.lng + lngVariation,
            bloodPressure: `${Math.floor(Math.random() * 50) + 100}/${Math.floor(Math.random() * 30) + 60}`,
            heartRate: Math.floor(Math.random() * 60) + 60,
            temperature: (Math.random() * 3) + 36.5,
            admissionDate: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        });
    }
    return patients;
}

// In-memory database (in production, use a real database)
let patientData = generatePatientData();
let nextId = patientData.length + 1;

// Helper function to find patient by ID
function findPatientById(id) {
    return patientData.find(p => p.id === parseInt(id));
}

// Helper function to get next available ID
function getNextId() {
    return nextId++;
}

// API Routes

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        message: 'Patient Dashboard Server is running!',
        timestamp: new Date().toISOString(),
        version: '2.0.0',
        features: ['CRUD Operations', 'Real-time Updates', 'Data Management'],
        patientCount: patientData.length
    });
});

// Get all patients with filtering and pagination
app.get('/api/patients', (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || '';
    const status = req.query.status || '';
    const diagnosis = req.query.diagnosis || '';
    
    let filteredData = [...patientData];
    
    // Apply filters
    if (search) {
        filteredData = filteredData.filter(p => 
            p.name.toLowerCase().includes(search.toLowerCase()) ||
            p.city.toLowerCase().includes(search.toLowerCase())
        );
    }
    
    if (status) {
        filteredData = filteredData.filter(p => p.status === status);
    }
    
    if (diagnosis) {
        filteredData = filteredData.filter(p => p.diagnosis === diagnosis);
    }
    
    // Apply pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const patients = filteredData.slice(startIndex, endIndex);
    
    res.json({
        patients: patients,
        total: filteredData.length,
        page: page,
        totalPages: Math.ceil(filteredData.length / limit),
        hasNext: endIndex < filteredData.length,
        hasPrev: page > 1
    });
});

// Get single patient by ID
app.get('/api/patients/:id', (req, res) => {
    const patient = findPatientById(req.params.id);
    if (!patient) {
        return res.status(404).json({ error: 'Patient not found' });
    }
    res.json(patient);
});

// Create new patient
app.post('/api/patients', (req, res) => {
    const { name, age, diagnosis, severity, status, city, bloodPressure, heartRate, temperature } = req.body;
    
    // Validation
    if (!name || !age || !diagnosis || !severity || !status || !city) {
        return res.status(400).json({ error: 'Missing required fields' });
    }
    
    const coords = cityCoordinates[city];
    if (!coords) {
        return res.status(400).json({ error: 'Invalid city' });
    }
    
    const newPatient = {
        id: getNextId(),
        name,
        age: parseInt(age),
        diagnosis,
        severity: parseInt(severity),
        status,
        city,
        lat: coords.lat + (Math.random() - 0.5) * 2,
        lng: coords.lng + (Math.random() - 0.5) * 2,
        bloodPressure: bloodPressure || `${Math.floor(Math.random() * 50) + 100}/${Math.floor(Math.random() * 30) + 60}`,
        heartRate: parseInt(heartRate) || Math.floor(Math.random() * 60) + 60,
        temperature: parseFloat(temperature) || (Math.random() * 3) + 36.5,
        admissionDate: new Date().toISOString().split('T')[0]
    };
    
    patientData.push(newPatient);
    
    res.status(201).json({
        message: 'Patient created successfully',
        patient: newPatient
    });
});

// Update patient
app.put('/api/patients/:id', (req, res) => {
    const patient = findPatientById(req.params.id);
    if (!patient) {
        return res.status(404).json({ error: 'Patient not found' });
    }
    
    const { name, age, diagnosis, severity, status, city, bloodPressure, heartRate, temperature } = req.body;
    
    // Update fields if provided
    if (name) patient.name = name;
    if (age) patient.age = parseInt(age);
    if (diagnosis) patient.diagnosis = diagnosis;
    if (severity) patient.severity = parseInt(severity);
    if (status) patient.status = status;
    if (city) {
        patient.city = city;
        const coords = cityCoordinates[city];
        if (coords) {
            patient.lat = coords.lat + (Math.random() - 0.5) * 2;
            patient.lng = coords.lng + (Math.random() - 0.5) * 2;
        }
    }
    if (bloodPressure) patient.bloodPressure = bloodPressure;
    if (heartRate) patient.heartRate = parseInt(heartRate);
    if (temperature) patient.temperature = parseFloat(temperature);
    
    res.json({
        message: 'Patient updated successfully',
        patient: patient
    });
});

// Delete patient
app.delete('/api/patients/:id', (req, res) => {
    const patientIndex = patientData.findIndex(p => p.id === parseInt(req.params.id));
    if (patientIndex === -1) {
        return res.status(404).json({ error: 'Patient not found' });
    }
    
    const deletedPatient = patientData.splice(patientIndex, 1)[0];
    
    res.json({
        message: 'Patient deleted successfully',
        patient: deletedPatient
    });
});

// Get statistics
app.get('/api/stats', (req, res) => {
    const total = patientData.length;
    const critical = patientData.filter(p => p.status === 'Critical').length;
    const moderate = patientData.filter(p => p.status === 'Moderate').length;
    const stable = patientData.filter(p => p.status === 'Stable').length;
    
    // Calculate diagnosis counts
    const diagnosisCount = {};
    patientData.forEach(patient => {
        diagnosisCount[patient.diagnosis] = (diagnosisCount[patient.diagnosis] || 0) + 1;
    });
    
    // Calculate city distribution
    const cityDistribution = {};
    patientData.forEach(patient => {
        if (!cityDistribution[patient.city]) {
            cityDistribution[patient.city] = {
                total: 0,
                critical: 0,
                moderate: 0,
                stable: 0
            };
        }
        cityDistribution[patient.city].total++;
        cityDistribution[patient.city][patient.status.toLowerCase()]++;
    });
    
    res.json({
        total: total,
        critical: critical,
        moderate: moderate,
        stable: stable,
        avgSeverity: (patientData.reduce((sum, p) => sum + p.severity, 0) / total).toFixed(2),
        avgHeartRate: (patientData.reduce((sum, p) => sum + p.heartRate, 0) / total).toFixed(2),
        avgTemperature: (patientData.reduce((sum, p) => sum + p.temperature, 0) / total).toFixed(2),
        diagnosisCount: diagnosisCount,
        cityDistribution: cityDistribution
    });
});

// Get regional data
app.get('/api/regional-data', (req, res) => {
    const regional = {};
    
    patientData.forEach(patient => {
        if (!regional[patient.city]) {
            regional[patient.city] = {
                total: 0,
                critical: 0,
                moderate: 0,
                stable: 0
            };
        }
        
        regional[patient.city].total++;
        regional[patient.city][patient.status.toLowerCase()]++;
    });
    
    res.json(regional);
});

// Get available options for forms
app.get('/api/options', (req, res) => {
    res.json({
        cities: Object.keys(cityCoordinates),
        diagnoses: availableDiagnoses,
        statuses: ['Critical', 'Moderate', 'Stable']
    });
});

// Reset to sample data
app.post('/api/reset-data', (req, res) => {
    patientData = generatePatientData();
    nextId = patientData.length + 1;
    
    res.json({
        message: 'Data reset to sample data',
        patientCount: patientData.length
    });
});

// Handle 404 for API routes
app.use('/api/*', (req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
});

// Serve the new dashboard - ADDED THIS ROUTE
app.get('/new-dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/dashboard-new.html'));
});

// Handle all other routes by serving index.html
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Start server
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
    console.log('🎉 ===========================================');
    console.log('🚀 PATIENT DASHBOARD WITH CRUD STARTED!');
    console.log('===========================================');
    console.log(`📍 Port: ${PORT}`);
    console.log(`🌐 Main Dashboard: http://localhost:${PORT}`);
    console.log(`🆕 NEW Dashboard: http://localhost:${PORT}/new-dashboard`);
    console.log(`✅ Features: Add, Edit, Delete Patients`);
    console.log(`📊 Total Sample Patients: ${patientData.length}`);
    console.log('===========================================');
    console.log('✅ OPEN YOUR BROWSER TO: http://localhost:3001/new-dashboard');
    console.log('===========================================');
});