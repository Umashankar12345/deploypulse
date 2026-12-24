const Service = require('../models/Service');

const notFoundError = (id) => {
  const err = new Error(`Service not found with id ${id}`);
  err.statusCode = 404;
  return err;
};

/**
 * GET /api/services
 */
const getServices = async (req, res) => {
  const { status, environment, search } = req.query;
  const filter = {};

  if (status) filter.status = status;
  if (environment) filter.environment = environment;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { owner: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }

  const services = await Service.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, count: services.length, data: services });
};

/**
 * GET /api/services/:id
 */
const getServiceById = async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) {
    throw notFoundError(req.params.id);
  }
  res.json({ success: true, data: service });
};

/**
 * POST /api/services
 */
const createService = async (req, res) => {
  const service = await Service.create(req.body);
  res.status(201).json({ success: true, data: service });
};

/**
 * PUT / PATCH /api/services/:id
 */
const updateService = async (req, res) => {
  const service = await Service.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!service) {
    throw notFoundError(req.params.id);
  }
  res.json({ success: true, data: service });
};

/**
 * DELETE /api/services/:id
 */
const deleteService = async (req, res) => {
  const service = await Service.findByIdAndDelete(req.params.id);
  if (!service) {
    throw notFoundError(req.params.id);
  }
  res.json({ success: true, message: 'Service deleted' });
};

module.exports = {
  getServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
};
