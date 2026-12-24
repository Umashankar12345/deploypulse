const mongoose = require('mongoose');

const releaseSchema = new mongoose.Schema(
  {
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: [true, 'Associated service is required'],
    },
    version: {
      type: String,
      required: [true, 'Release version is required'],
      trim: true,
    },
    environment: {
      type: String,
      enum: ['production', 'staging', 'development'],
      default: 'production',
    },
    status: {
      type: String,
      enum: ['pending', 'deploying', 'deployed', 'failed', 'rolled_back'],
      default: 'pending',
    },
    deployedBy: {
      type: String,
      required: [true, 'Deployed by is required'],
      trim: true,
    },
    commitSha: {
      type: String,
      trim: true,
      default: '',
    },
    changelog: {
      type: String,
      trim: true,
      default: '',
    },
    deployedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

releaseSchema.index({ service: 1, deployedAt: -1 });

module.exports = mongoose.model('Release', releaseSchema);
