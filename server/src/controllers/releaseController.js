const Release = require('../models/Release');
const Service = require('../models/Service');
const { createError } = require('../utils/requestValidation');

const notFoundError = (message) => {
  const err = new Error(message);
  err.statusCode = 404;
  return err;
};

/**
 * GET /api/releases
 */
const getReleases = async (req, res) => {
  const { service, environment, status } = req.query;
  const filter = {};

  if (service) filter.service = service;
  if (environment) filter.environment = environment;
  if (status) filter.status = status;

  const releases = await Release.find(filter)
    .populate('service', 'name slug environment status')
    .sort({ deployedAt: -1, createdAt: -1 });

  res.json({ success: true, count: releases.length, data: releases });
};

/**
 * GET /api/releases/:id
 */
const getReleaseById = async (req, res) => {
  const release = await Release.findById(req.params.id).populate(
    'service',
    'name slug environment status'
  );
  if (!release) {
    throw notFoundError(`Release not found with id ${req.params.id}`);
  }
  res.json({ success: true, data: release });
};

/**
 * POST /api/releases
 */
const createRelease = async (req, res) => {
  if (!req.body || !req.body.service) {
    throw createError('Service reference is required');
  }

  const service = await Service.findById(req.body.service);
  if (!service) {
    throw notFoundError(`Service not found with id ${req.body.service}`);
  }

  const release = await Release.create(req.body);

  if (release.status === 'deployed' && release.version) {
    service.currentVersion = release.version;
    await service.save();
  }

  const populated = await release.populate('service', 'name slug environment status');
  res.status(201).json({ success: true, data: populated });
};

/**
 * PUT / PATCH /api/releases/:id
 */
const updateRelease = async (req, res) => {
  const release = await Release.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  }).populate('service', 'name slug environment status');

  if (!release) {
    throw notFoundError(`Release not found with id ${req.params.id}`);
  }

  if (release.status === 'deployed' && release.service && release.version) {
    await Service.findByIdAndUpdate(release.service._id, {
      currentVersion: release.version,
    });
  }

  res.json({ success: true, data: release });
};

/**
 * DELETE /api/releases/:id
 */
const deleteRelease = async (req, res) => {
  const release = await Release.findByIdAndDelete(req.params.id);
  if (!release) {
    throw notFoundError(`Release not found with id ${req.params.id}`);
  }
  res.json({ success: true, message: 'Release deleted' });
};

module.exports = {
  getReleases,
  getReleaseById,
  createRelease,
  updateRelease,
  deleteRelease,
};
