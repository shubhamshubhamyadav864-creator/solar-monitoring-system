const express = require('express');
const SolarData = require('../models/SolarData');
const Alert = require('../models/Alert');
const { authenticate } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const router = express.Router();

/**
 * @route   GET /api/data/live
 * @desc    Get latest solar data
 * @access  Private
 */
router.get('/live', authenticate, asyncHandler(async (req, res) => {
  // Get latest data
  const latestData = await SolarData.getLatest();
  
  if (!latestData) {
    // If no data exists, create initial data
    const initialData = await SolarData.create({});
    return res.status(200).json({
      success: true,
      data: initialData
    });
  }

  res.status(200).json({
    success: true,
    data: latestData
  });
}));

/**
 * @route   POST /api/data/add
 * @desc    Add new solar data reading
 * @access  Private
 */
router.post('/add', authenticate, asyncHandler(async (req, res) => {
  const { voltage, current, power, battery, temperature, status } = req.body;

  // Create new data entry
  const newData = await SolarData.create({
    voltage,
    current,
    power,
    battery,
    temperature,
    status
  });

  // Check for alerts and create them if needed
  const alerts = newData.checkAlerts();
  const createdAlerts = [];

  for (const alertData of alerts) {
    const alert = await Alert.create({
      ...alertData,
      value: alertData.type === 'battery_low' ? battery : 
             alertData.type === 'no_power' ? power :
             alertData.type === 'high_temperature' ? temperature : null,
      threshold: alertData.type === 'battery_low' ? 20 :
                alertData.type === 'high_temperature' ? 70 : null
    });
    createdAlerts.push(alert);
  }

  res.status(201).json({
    success: true,
    message: 'Solar data added successfully',
    data: {
      solarData: newData,
      alerts: createdAlerts
    }
  });
}));

/**
 * @route   GET /api/data/history
 * @desc    Get historical solar data
 * @access  Private
 */
router.get('/history', authenticate, asyncHandler(async (req, res) => {
  const { 
    startDate, 
    endDate, 
    limit = 100, 
    page = 1,
    sortBy = 'timestamp',
    sortOrder = 'desc'
  } = req.query;

  // Build query
  let query = {};
  
  if (startDate || endDate) {
    query.timestamp = {};
    if (startDate) {
      query.timestamp.$gte = new Date(startDate);
    }
    if (endDate) {
      query.timestamp.$lte = new Date(endDate);
    }
  }

  // Parse pagination
  const limitNum = parseInt(limit) || 100;
  const pageNum = parseInt(page) || 1;
  const skip = (pageNum - 1) * limitNum;

  // Parse sort
  const sortOptions = {};
  sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

  // Execute query
  const [data, total] = await Promise.all([
    SolarData.find(query)
      .sort(sortOptions)
      .skip(skip)
      .limit(limitNum),
    SolarData.countDocuments(query)
  ]);

  res.status(200).json({
    success: true,
    data: {
      readings: data,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(total / limitNum),
        totalRecords: total,
        limit: limitNum
      }
    }
  });
}));

/**
 * @route   GET /api/data/daily-stats
 * @desc    Get daily statistics
 * @access  Private
 */
router.get('/daily-stats', authenticate, asyncHandler(async (req, res) => {
  const { date } = req.query;
  
  const targetDate = date ? new Date(date) : new Date();
  
  const stats = await SolarData.getDailyStats(targetDate);
  
  res.status(200).json({
    success: true,
    data: {
      date: targetDate,
      stats: stats[0] || {
        avgPower: 0,
        maxPower: 0,
        minPower: 0,
        totalEnergy: 0,
        avgVoltage: 0,
        avgCurrent: 0,
        avgBattery: 0,
        readings: 0
      }
    }
  });
}));

/**
 * @route   GET /api/data/monthly-stats
 * @desc    Get monthly statistics
 * @access  Private
 */
router.get('/monthly-stats', authenticate, asyncHandler(async (req, res) => {
  const { year, month } = req.query;
  
  const now = new Date();
  const targetYear = year ? parseInt(year) : now.getFullYear();
  const targetMonth = month ? parseInt(month) - 1 : now.getMonth(); // JS months are 0-indexed
  
  const startDate = new Date(targetYear, targetMonth, 1);
  const endDate = new Date(targetYear, targetMonth + 1, 0, 23, 59, 59, 999);
  
  const stats = await SolarData.aggregate([
    {
      $match: {
        timestamp: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: {
          day: { $dayOfMonth: '$timestamp' }
        },
        avgPower: { $avg: '$power' },
        maxPower: { $max: '$power' },
        totalEnergy: { $sum: '$power' },
        avgBattery: { $avg: '$battery' },
        readings: { $sum: 1 }
      }
    },
    {
      $sort: { '_id.day': 1 }
    }
  ]);
  
  res.status(200).json({
    success: true,
    data: {
      year: targetYear,
      month: targetMonth + 1,
      dailyStats: stats
    }
  });
}));

/**
 * @route   GET /api/data/chart-data
 * @desc    Get data formatted for charts
 * @access  Private
 */
router.get('/chart-data', authenticate, asyncHandler(async (req, res) => {
  const { period = '24h', limit = 50 } = req.query;
  
  let startDate = new Date();
  
  switch (period) {
    case '1h':
      startDate.setHours(startDate.getHours() - 1);
      break;
    case '6h':
      startDate.setHours(startDate.getHours() - 6);
      break;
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
  
  const data = await SolarData.find({
    timestamp: { $gte: startDate }
  })
  .sort({ timestamp: 1 })
  .limit(parseInt(limit));
  
  res.status(200).json({
    success: true,
    data: {
      period,
      readings: data
    }
  });
}));

/**
 * @route   POST /api/data/simulate
 * @desc    Generate comprehensive realistic solar data
 * @access  Private
 */
router.post('/simulate', authenticate, asyncHandler(async (req, res) => {
  const { count = 50 } = req.body;
  
  const simulatedData = [];
  const baseTime = new Date();
  
  // Clear existing data to start fresh
  await SolarData.deleteMany({});
  
  for (let i = 0; i < count; i++) {
    // Generate data over the past 24 hours
    const timestamp = new Date(baseTime.getTime() - (i * 30 * 60 * 1000)); // 30 minutes intervals
    
    // Simulate realistic day/night cycle with weather variations
    const hour = timestamp.getHours();
    const isDaytime = hour >= 6 && hour <= 18;
    const peakHour = hour >= 11 && hour <= 15;
    const morningRamp = hour >= 6 && hour <= 10;
    const eveningRamp = hour >= 16 && hour <= 18;
    
    // Generate realistic solar panel values with weather patterns
    let voltage, current, power, battery, temperature, efficiency, status;
    
    if (isDaytime) {
      // Daytime values with realistic patterns
      let sunIntensity;
      if (morningRamp) {
        sunIntensity = 0.3 + (hour - 6) * 0.15; // Gradual morning increase
      } else if (eveningRamp) {
        sunIntensity = 0.9 - (hour - 16) * 0.3; // Gradual evening decrease
      } else if (peakHour) {
        sunIntensity = 0.85 + Math.random() * 0.15; // Peak hours with variation
      } else {
        sunIntensity = 0.7 + Math.random() * 0.2; // Mid-day variation
      }
      
      // Add cloud cover simulation
      const cloudFactor = 0.6 + Math.random() * 0.4;
      const windFactor = 0.9 + Math.random() * 0.1;
      
      // Calculate realistic electrical values
      voltage = parseFloat((20 * sunIntensity * cloudFactor + Math.random() * 3).toFixed(2));
      current = parseFloat((4 * sunIntensity * cloudFactor * windFactor + Math.random() * 1.5).toFixed(2));
      power = parseFloat((voltage * current * 0.95).toFixed(2)); // 95% efficiency factor
      
      // Temperature varies with sun intensity and ambient conditions
      const ambientTemp = 20 + Math.random() * 15;
      temperature = parseFloat((ambientTemp + sunIntensity * 25 + Math.random() * 5).toFixed(1));
      
      // Efficiency based on temperature and conditions
      const tempEfficiency = Math.max(0, 100 - (temperature - 25) * 0.5);
      efficiency = parseFloat((tempEfficiency * cloudFactor * (0.8 + Math.random() * 0.2)).toFixed(2));
      
      status = 'online';
    } else {
      // Nighttime values - system in standby/maintenance
      voltage = parseFloat((0.1 + Math.random() * 0.3).toFixed(2)); // Small standby voltage
      current = 0;
      power = 0;
      temperature = parseFloat((12 + Math.random() * 8).toFixed(1)); // Cool night temperatures
      efficiency = 0;
      status = Math.random() > 0.9 ? 'maintenance' : 'offline';
    }
    
    // Realistic battery management with charge/discharge cycles
    const timeInDay = hour / 24;
    let batteryTarget;
    if (isDaytime) {
      // Battery charges during day
      if (morningRamp) {
        batteryTarget = 25 + timeInDay * 30 + Math.random() * 10;
      } else if (peakHour) {
        batteryTarget = 55 + Math.random() * 25; // Peak charging
      } else {
        batteryTarget = 70 + Math.random() * 15; // High charge
      }
    } else {
      // Battery discharges at night
      batteryTarget = Math.max(15, 80 - (1 - timeInDay) * 40 - Math.random() * 10);
    }
    
    // Add some randomness to make it realistic
    battery = Math.max(10, Math.min(95, batteryTarget + (Math.random() - 0.5) * 5));
    
    // Create the data entry
    const data = await SolarData.create({
      voltage: Math.max(0, voltage),
      current: Math.max(0, current),
      power: Math.max(0, power),
      battery: parseFloat(battery.toFixed(1)),
      temperature: Math.max(-10, Math.min(80, temperature)),
      efficiency: Math.max(0, Math.min(100, efficiency)),
      status,
      timestamp
    });
    
    simulatedData.push(data);
  }
  
  // Create some realistic alerts based on the generated data
  const alerts = [];
  
  // Check for low battery situations
  const lowBatteryData = simulatedData.filter(d => d.battery < 25);
  if (lowBatteryData.length > 0) {
    alerts.push({
      type: 'battery_low',
      message: `Battery level critically low: ${lowBatteryData[0].battery.toFixed(1)}%`,
      severity: 'high',
      value: lowBatteryData[0].battery,
      threshold: 25,
      timestamp: lowBatteryData[0].timestamp
    });
  }
  
  // Check for no power situations
  const noPowerData = simulatedData.filter(d => d.power === 0 && d.status === 'online');
  if (noPowerData.length > 0) {
    alerts.push({
      type: 'no_power',
      message: 'Power generation unexpectedly stopped during daytime',
      severity: 'medium',
      value: 0,
      threshold: 1,
      timestamp: noPowerData[0].timestamp
    });
  }
  
  // Check for high temperature
  const highTempData = simulatedData.filter(d => d.temperature > 65);
  if (highTempData.length > 0) {
    alerts.push({
      type: 'high_temperature',
      message: `High temperature detected: ${highTempData[0].temperature.toFixed(1)}°C`,
      severity: 'medium',
      value: highTempData[0].temperature,
      threshold: 65,
      timestamp: highTempData[0].timestamp
    });
  }
  
  // Store alerts in database
  if (alerts.length > 0) {
    await Alert.insertMany(alerts);
  }
  
  res.status(201).json({
    success: true,
    message: `Generated ${count} comprehensive realistic solar data points with ${alerts.length} alerts`,
    data: {
      readings: simulatedData,
      alerts: alerts,
      summary: {
        totalDataPoints: simulatedData.length,
        dayTimeData: simulatedData.filter(d => d.status === 'online').length,
        nightTimeData: simulatedData.filter(d => d.status !== 'online').length,
        maxPower: Math.max(...simulatedData.map(d => d.power)),
        minBattery: Math.min(...simulatedData.map(d => d.battery)),
        avgTemperature: (simulatedData.reduce((sum, d) => sum + d.temperature, 0) / simulatedData.length).toFixed(1),
        alertsGenerated: alerts.length
      }
    }
  });
}));

module.exports = router;
