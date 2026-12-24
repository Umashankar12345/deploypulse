const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const deploymentRoutes = require('./routes/deploymentRoutes');
const incidentRoutes = require('./routes/incidentRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Service and release routes are scaffolded for future multi-service release grouping and intentionally left unmounted.
app.use('/api/deployments', deploymentRoutes);
app.use('/api/incidents', incidentRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
