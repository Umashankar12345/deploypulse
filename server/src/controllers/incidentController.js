const Incident = require('../models/Incident');
const Deployment = require('../models/Deployment');
const deploymentFields = 'serviceName version environment status';
const {
  createError,
  requireObjectId,
  requireBody,
  requireEnum,
} = require('../utils/requestValidation');
const severities = ['low', 'medium', 'high', 'critical'];
const statuses = ['open', 'investigating', 'resolved'];
const fields = ['deploymentId', 'title', 'severity', 'status', 'rootCause'];

/**
 * GET /api/incidents
 */
const getIncidents = async (req, res) => {
  const { deploymentId, severity, status } = req.query;
  if (deploymentId) requireObjectId(deploymentId, 'deploymentId');
  requireEnum(severity, severities, 'severity');
  requireEnum(status, statuses, 'status');
  const filter = {};

  if (deploymentId) filter.deploymentId = deploymentId;
  if (severity) filter.severity = severity;
  if (status) filter.status = status;

  const incidents = await Incident.find(filter)
    .populate('deploymentId', deploymentFields)
    .sort({ createdAt: -1 });

  res.json({ data: incidents });
};

/**
 * GET /api/incidents/:id
 */
const getIncidentById = async (req, res) => {
  requireObjectId(req.params.id);
  const incident = await Incident.findById(req.params.id).populate(
    'deploymentId',
    deploymentFields
  );

  if (!incident) {
    throw createError('Incident not found', 404);
  }
  res.json({ data: incident });
};

/**
 * POST /api/incidents
 */
const createIncident = async (req, res) => {
  const body = requireBody(req.body, fields);
  if (!body.deploymentId) throw createError('Associated deployment is required');
  requireObjectId(body.deploymentId, 'deploymentId');
  requireEnum(body.severity, severities, 'severity');
  requireEnum(body.status, statuses, 'status');
  const deployment = await Deployment.findById(body.deploymentId);
  if (!deployment) {
    throw createError('Deployment not found', 404);
  }

  const incident = await Incident.create(body);
  const populated = await incident.populate({
    path: 'deploymentId',
    select: deploymentFields,
  });

  res.status(201).json({ data: populated });
};

/**
 * PUT / PATCH /api/incidents/:id
 */
const updateIncident = async (req, res) => {
  requireObjectId(req.params.id);
  const payload = requireBody(req.body, fields);
  if (payload.deploymentId) {
    requireObjectId(payload.deploymentId, 'deploymentId');
    const deployment = await Deployment.findById(payload.deploymentId);
    if (!deployment) {
      throw createError('Deployment not found', 404);
    }
  }
  requireEnum(payload.severity, severities, 'severity');
  requireEnum(payload.status, statuses, 'status');

  const incident = await Incident.findByIdAndUpdate(req.params.id, payload, {
    new: true,
    runValidators: true,
  }).populate('deploymentId', deploymentFields);

  if (!incident) {
    throw createError('Incident not found', 404);
  }

  res.json({ data: incident });
};

/**
 * DELETE /api/incidents/:id
 */
const deleteIncident = async (req, res) => {
  requireObjectId(req.params.id);
  const incident = await Incident.findByIdAndDelete(req.params.id);
  if (!incident) {
    throw createError('Incident not found', 404);
  }
  res.json({ message: 'Incident deleted' });
};

module.exports = {
  getIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  deleteIncident,
};
