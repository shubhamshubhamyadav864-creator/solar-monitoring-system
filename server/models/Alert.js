const mongoose = require('mongoose');

/**
 * Alert Schema for storing system alerts and notifications
 */
const AlertSchema = new mongoose.Schema({
  type: {
    type: String,
    required: [true, 'Alert type is required'],
    enum: [
      'battery_low',
      'no_power',
      'system_offline',
      'high_temperature',
      'low_efficiency',
      'maintenance_required',
      'power_outage',
      'battery_full'
    ],
    index: true
  },
  message: {
    type: String,
    required: [true, 'Alert message is required'],
    maxlength: [500, 'Message cannot exceed 500 characters']
  },
  severity: {
    type: String,
    required: [true, 'Severity level is required'],
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
    index: true
  },
  status: {
    type: String,
    required: [true, 'Alert status is required'],
    enum: ['active', 'acknowledged', 'resolved'],
    default: 'active',
    index: true
  },
  value: {
    type: Number,
    // Store the actual value that triggered the alert
    default: null
  },
  threshold: {
    type: Number,
    // Store the threshold that was crossed
    default: null
  },
  acknowledgedAt: {
    type: Date,
    default: null
  },
  acknowledgedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  resolvedAt: {
    type: Date,
    default: null
  },
  resolvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  }
}, {
  timestamps: true
});

/**
 * Static method to get active alerts
 */
AlertSchema.statics.getActive = function() {
  return this.find({ status: 'active' }).sort({ timestamp: -1 });
};

/**
 * Static method to get alerts by severity
 */
AlertSchema.statics.getBySeverity = function(severity) {
  return this.find({ severity, status: 'active' }).sort({ timestamp: -1 });
};

/**
 * Static method to get recent alerts
 */
AlertSchema.statics.getRecent = function(limit = 50) {
  return this.find().sort({ timestamp: -1 }).limit(limit);
};

/**
 * Static method to get alert statistics
 */
AlertSchema.statics.getStats = function() {
  return this.aggregate([
    {
      $group: {
        _id: '$severity',
        count: { $sum: 1 },
        active: {
          $sum: {
            $cond: [{ $eq: ['$status', 'active'] }, 1, 0]
          }
        }
      }
    },
    {
      $sort: { count: -1 }
    }
  ]);
};

/**
 * Instance method to acknowledge alert
 */
AlertSchema.methods.acknowledge = function(userId) {
  this.status = 'acknowledged';
  this.acknowledgedAt = new Date();
  this.acknowledgedBy = userId;
  return this.save();
};

/**
 * Instance method to resolve alert
 */
AlertSchema.methods.resolve = function(userId) {
  this.status = 'resolved';
  this.resolvedAt = new Date();
  this.resolvedBy = userId;
  return this.save();
};

/**
 * Pre-save middleware to ensure proper alert hierarchy
 */
AlertSchema.pre('save', function(next) {
  // If this is a critical alert, resolve similar lower severity alerts
  if (this.severity === 'critical' && this.status === 'active') {
    mongoose.model('Alert').updateMany(
      {
        type: this.type,
        severity: { $in: ['low', 'medium', 'high'] },
        status: 'active'
      },
      {
        status: 'resolved',
        resolvedAt: new Date(),
        resolvedBy: this.acknowledgedBy
      }
    ).exec();
  }
  next();
});

module.exports = mongoose.model('Alert', AlertSchema);
