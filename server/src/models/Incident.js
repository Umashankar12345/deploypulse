const mongoose = require('mongoose');

const incidentSchema = new mongoose.Schema(
  {
    deploymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Deployment',
      required: [true, 'Associated deployment is required'],
    },
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
    },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
    },
    status: {
      type: String,
      enum: ['open', 'investigating', 'resolved'],
      default: 'open',
    },
    rootCause: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

incidentSchema.index({ deploymentId: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('Incident', incidentSchema);
