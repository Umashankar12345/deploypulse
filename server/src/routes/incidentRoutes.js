const express = require('express');
const {
  getIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  deleteIncident,
} = require('../controllers/incidentController');

const router = express.Router();

router.route('/').get(getIncidents).post(createIncident);
router.route('/:id').get(getIncidentById).put(updateIncident).patch(updateIncident).delete(deleteIncident);

module.exports = router;
