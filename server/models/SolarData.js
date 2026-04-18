const mongoose = require('mongoose');

/**
 * Solar Data Schema for storing solar panel monitoring data
 */
const SolarDataSchema = new mongoose.Schema({
  voltage: {
    type: Number,
    required: [true, 'Voltage is required'],
    min: 0,
    max: 100,
    default: function() {
      // Generate realistic voltage between 18-24V for solar panels
      return parseFloat((18 + Math.random() * 6).toFixed(2));
    }
  },
  current: {
    type: Number,
    required: [true, 'Current is required'],
    min: 0,
    max: 50,
    default: function() {
      // Generate realistic current between 2-8A
      return parseFloat((2 + Math.random() * 6).toFixed(2));
    }
  },
  power: {
    type: Number,
    required: [true, 'Power is required'],
    min: 0,
    max: 1000,
    default: function() {
      // Calculate power from voltage and current
      const voltage = this.voltage || (18 + Math.random() * 6);
      const current = this.current || (2 + Math.random() * 6);
      return parseFloat((voltage * current).toFixed(2));
    }
  },
  battery: {
    type: Number,
    required: [true, 'Battery level is required'],
    min: 0,
    max: 100,
    default: function() {
      // Generate battery level between 20-95%
      return parseFloat((20 + Math.random() * 75).toFixed(1));
    }
  },
  temperature: {
    type: Number,
    min: -20,
    max: 80,
    default: function() {
      // Generate realistic panel temperature
      return parseFloat((25 + Math.random() * 30).toFixed(1));
    }
  },
  efficiency: {
    type: Number,
    min: 0,
    max: 100,
    default: function() {
      // Calculate efficiency based on conditions
      const baseEfficiency = 85;
      const tempFactor = this.temperature ? Math.max(0, 100 - (this.temperature - 25) * 0.5) : 100;
      return parseFloat((baseEfficiency * (tempFactor / 100) * (0.8 + Math.random() * 0.2)).toFixed(2));
    }
  },
  status: {
    type: String,
    enum: ['online', 'offline', 'maintenance', 'error'],
    default: 'online'
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true // Index for faster queries
  }
}, {
  timestamps: true
});

/**
 * Static method to get latest data
 */
SolarDataSchema.statics.getLatest = function() {
  return this.findOne().sort({ timestamp: -1 });
};

/**
 * Static method to get data within date range
 */
SolarDataSchema.statics.getByDateRange = function(startDate, endDate) {
  return this.find({
    timestamp: {
      $gte: startDate,
      $lte: endDate
    }
  }).sort({ timestamp: -1 });
};

/**
 * Static method to get daily statistics
 */
SolarDataSchema.statics.getDailyStats = function(date) {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);

  return this.aggregate([
    {
      $match: {
        timestamp: { $gte: startOfDay, $lte: endOfDay }
      }
    },
    {
      $group: {
        _id: null,
        avgPower: { $avg: '$power' },
        maxPower: { $max: '$power' },
        minPower: { $min: '$power' },
        totalEnergy: { $sum: '$power' },
        avgVoltage: { $avg: '$voltage' },
        avgCurrent: { $avg: '$current' },
        avgBattery: { $avg: '$battery' },
        readings: { $sum: 1 }
      }
    }
  ]);
};

/**
 * Instance method to check for alerts
 */
SolarDataSchema.methods.checkAlerts = function() {
  const alerts = [];
  
  if (this.battery < 20) {
    alerts.push({
      type: 'battery_low',
      message: `Battery level critically low: ${this.battery}%`,
      severity: 'high'
    });
  }
  
  if (this.power === 0) {
    alerts.push({
      type: 'no_power',
      message: 'No power generation detected',
      severity: 'medium'
    });
  }
  
  if (this.status === 'offline') {
    alerts.push({
      type: 'system_offline',
      message: 'Solar system is offline',
      severity: 'high'
    });
  }
  
  if (this.temperature > 70) {
    alerts.push({
      type: 'high_temperature',
      message: `High temperature detected: ${this.temperature}°C`,
      severity: 'medium'
    });
  }
  
  return alerts;
};

module.exports = mongoose.model('SolarData', SolarDataSchema);
