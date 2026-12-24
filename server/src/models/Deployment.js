const mongoose = require('mongoose');

const deploymentSchema = new mongoose.Schema(
  {
    serviceName: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
    },
    version: {
      type: String,
      required: [true, 'Deployment version is required'],
      trim: true,
    },
    environment: {
      type: String,
      enum: ['development', 'staging', 'production'],
      required: [true, 'Environment is required'],
    },
    status: {
      type: String,
      enum: ['success', 'failed', 'rolled-back', 'in-progress'],
      default: 'in-progress',
    },
    deployedBy: {
      type: String,
      required: [true, 'Deployed by is required'],
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Deployment', deploymentSchema);
