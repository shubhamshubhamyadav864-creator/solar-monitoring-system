const express = require('express');
const Alert = require('../models/Alert');
const { authenticate } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const router = express.Router();

/**
 * @route   GET /api/alerts
 * @desc    Get all alerts with optional filtering
 * @access  Private
 */
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const { 
    status, 
    severity, 
    type, 
    limit = 50, 
    page = 1,
    sortBy = 'timestamp',
    sortOrder = 'desc'
  } = req.query;

  // Build query
  let query = {};
  
  if (status) {
    query.status = status;
  }
  
  if (severity) {
    query.severity = severity;
  }
  
  if (type) {
    query.type = type;
  }

  // Parse pagination
  const limitNum = parseInt(limit) || 50;
  const pageNum = parseInt(page) || 1;
  const skip = (pageNum - 1) * limitNum;

  // Parse sort
  const sortOptions = {};
  sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

  // Execute query
  const [alerts, total] = await Promise.all([
    Alert.find(query)
      .sort(sortOptions)
      .skip(skip)
      .limit(limitNum)
      .populate('acknowledgedBy', 'name')
      .populate('resolvedBy', 'name'),
    Alert.countDocuments(query)
  ]);

  res.status(200).json({
    success: true,
    data: {
      alerts,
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
 * @route   GET /api/alerts/active
 * @desc    Get all active alerts
 * @access  Private
 */
router.get('/active', authenticate, asyncHandler(async (req, res) => {
  const activeAlerts = await Alert.getActive()
    .populate('acknowledgedBy', 'name')
    .populate('resolvedBy', 'name');

  res.status(200).json({
    success: true,
    data: {
      alerts: activeAlerts,
      count: activeAlerts.length
    }
  });
}));

/**
 * @route   GET /api/alerts/stats
 * @desc    Get alert statistics
 * @access  Private
 */
router.get('/stats', authenticate, asyncHandler(async (req, res) => {
  const [severityStats, recentAlerts, activeCount] = await Promise.all([
    Alert.getStats(),
    Alert.getRecent(10),
    Alert.countDocuments({ status: 'active' })
  ]);

  res.status(200).json({
    success: true,
    data: {
      severityStats,
      recentAlerts,
      activeCount
    }
  });
}));

/**
 * @route   POST /api/alerts
 * @desc    Create a new alert
 * @access  Private
 */
router.post('/', authenticate, asyncHandler(async (req, res) => {
  const { type, message, severity, value, threshold } = req.body;

  // Validate required fields
  if (!type || !message || !severity) {
    return res.status(400).json({
      success: false,
      message: 'Type, message, and severity are required'
    });
  }

  // Validate severity
  const validSeverities = ['low', 'medium', 'high', 'critical'];
  if (!validSeverities.includes(severity)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid severity level'
    });
  }

  const alert = await Alert.create({
    type,
    message,
    severity,
    value,
    threshold
  });

  res.status(201).json({
    success: true,
    message: 'Alert created successfully',
    data: alert
  });
}));

/**
 * @route   PUT /api/alerts/:id/acknowledge
 * @desc    Acknowledge an alert
 * @access  Private
 */
router.put('/:id/acknowledge', authenticate, asyncHandler(async (req, res) => {
  const alert = await Alert.findById(req.params.id);

  if (!alert) {
    return res.status(404).json({
      success: false,
      message: 'Alert not found'
    });
  }

  if (alert.status !== 'active') {
    return res.status(400).json({
      success: false,
      message: 'Alert cannot be acknowledged'
    });
  }

  await alert.acknowledge(req.user._id);

  res.status(200).json({
    success: true,
    message: 'Alert acknowledged successfully',
    data: alert
  });
}));

/**
 * @route   PUT /api/alerts/:id/resolve
 * @desc    Resolve an alert
 * @access  Private
 */
router.put('/:id/resolve', authenticate, asyncHandler(async (req, res) => {
  const alert = await Alert.findById(req.params.id);

  if (!alert) {
    return res.status(404).json({
      success: false,
      message: 'Alert not found'
    });
  }

  if (alert.status === 'resolved') {
    return res.status(400).json({
      success: false,
      message: 'Alert is already resolved'
    });
  }

  await alert.resolve(req.user._id);

  res.status(200).json({
    success: true,
    message: 'Alert resolved successfully',
    data: alert
  });
}));

/**
 * @route   DELETE /api/alerts/:id
 * @desc    Delete an alert
 * @access  Private
 */
router.delete('/:id', authenticate, asyncHandler(async (req, res) => {
  const alert = await Alert.findById(req.params.id);

  if (!alert) {
    return res.status(404).json({
      success: false,
      message: 'Alert not found'
    });
  }

  await alert.remove();

  res.status(200).json({
    success: true,
    message: 'Alert deleted successfully'
  });
}));

/**
 * @route   PUT /api/alerts/bulk-acknowledge
 * @desc    Acknowledge multiple alerts
 * @access  Private
 */
router.put('/bulk-acknowledge', authenticate, asyncHandler(async (req, res) => {
  const { alertIds } = req.body;

  if (!alertIds || !Array.isArray(alertIds) || alertIds.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Valid alert IDs array is required'
    });
  }

  const result = await Alert.updateMany(
    {
      _id: { $in: alertIds },
      status: 'active'
    },
    {
      status: 'acknowledged',
      acknowledgedAt: new Date(),
      acknowledgedBy: req.user._id
    }
  );

  res.status(200).json({
    success: true,
    message: `${result.modifiedCount} alerts acknowledged successfully`,
    data: {
      modifiedCount: result.modifiedCount,
      matchedCount: result.matchedCount
    }
  });
}));

/**
 * @route   PUT /api/alerts/bulk-resolve
 * @desc    Resolve multiple alerts
 * @access  Private
 */
router.put('/bulk-resolve', authenticate, asyncHandler(async (req, res) => {
  const { alertIds } = req.body;

  if (!alertIds || !Array.isArray(alertIds) || alertIds.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Valid alert IDs array is required'
    });
  }

  const result = await Alert.updateMany(
    {
      _id: { $in: alertIds },
      status: { $in: ['active', 'acknowledged'] }
    },
    {
      status: 'resolved',
      resolvedAt: new Date(),
      resolvedBy: req.user._id
    }
  );

  res.status(200).json({
    success: true,
    message: `${result.modifiedCount} alerts resolved successfully`,
    data: {
      modifiedCount: result.modifiedCount,
      matchedCount: result.matchedCount
    }
  });
}));

module.exports = router;
