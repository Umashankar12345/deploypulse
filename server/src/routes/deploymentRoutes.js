const express = require('express');
const {
  getDeployments,
  getDeploymentById,
  createDeployment,
  updateDeployment,
  deleteDeployment,
} = require('../controllers/deploymentController');

const router = express.Router();

router.route('/').get(getDeployments).post(createDeployment);
router.route('/:id').get(getDeploymentById).put(updateDeployment).patch(updateDeployment).delete(deleteDeployment);

module.exports = router;
