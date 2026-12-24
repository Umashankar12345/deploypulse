const Deployment = require('../models/Deployment');
const Incident = require('../models/Incident');
const { createError, requireObjectId, requireBody, requireEnum } = require('../utils/requestValidation');

const environments = ['development', 'staging', 'production'];
const statuses = ['success', 'failed', 'rolled-back', 'in-progress'];
const fields = ['serviceName', 'version', 'environment', 'status', 'deployedBy', 'notes'];
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const versionPattern = /^v?\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/i;

const validateDeploymentBody = (body) => {
  if (body.version !== undefined && (typeof body.version !== 'string' || !versionPattern.test(body.version.trim()))) {
    throw createError('Version must use a format like v2.4.1');
  }
};

const getDeployments = async (req, res) => {
  const { environment, status, search } = req.query;
  requireEnum(environment, environments, 'environment');
  requireEnum(status, statuses, 'status');
  if (search !== undefined && (typeof search !== 'string' || search.length > 120)) {
    throw createError('Search must be a string of at most 120 characters');
  }

  const filter = {};
  if (environment) filter.environment = environment;
  if (status) filter.status = status;
  if (search?.trim()) {
    const pattern = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = ['serviceName', 'version', 'deployedBy', 'notes'].map((field) => ({
      [field]: pattern,
    }));
  }

  const deployments = await Deployment.find(filter).sort({ createdAt: -1 });
  res.json({ data: deployments });
};

const getDeploymentById = async (req, res) => {
  requireObjectId(req.params.id);
  const deployment = await Deployment.findById(req.params.id);
  if (!deployment) throw createError('Deployment not found', 404);
  res.json({ data: deployment });
};

const createDeployment = async (req, res) => {
  const body = requireBody(req.body, fields);
  validateDeploymentBody(body);
  const deployment = await Deployment.create(body);
  res.status(201).json({ data: deployment });
};

const updateDeployment = async (req, res) => {
  requireObjectId(req.params.id);
  const body = requireBody(req.body, fields);
  validateDeploymentBody(body);
  const deployment = await Deployment.findByIdAndUpdate(req.params.id, body, {
    new: true,
    runValidators: true,
  });
  if (!deployment) throw createError('Deployment not found', 404);
  res.json({ data: deployment });
};

const deleteDeployment = async (req, res) => {
  requireObjectId(req.params.id);
  const deployment = await Deployment.findByIdAndDelete(req.params.id);
  if (!deployment) throw createError('Deployment not found', 404);
  await Incident.deleteMany({ deploymentId: deployment._id });
  res.json({ message: 'Deployment deleted' });
};

module.exports = {
  getDeployments,
  getDeploymentById,
  createDeployment,
  updateDeployment,
  deleteDeployment,
};
