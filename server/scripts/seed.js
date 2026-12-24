require('dotenv').config();

const mongoose = require('mongoose');
const Deployment = require('../src/models/Deployment');
const Incident = require('../src/models/Incident');

const deployments = [
  {
    serviceName: 'auth-api',
    version: 'v2.4.1',
    environment: 'production',
    status: 'success',
    deployedBy: 'Maya Chen',
    notes: 'Rotated signing keys and reduced token refresh latency.',
  },
  {
    serviceName: 'payment-gateway',
    version: 'v1.8.0',
    environment: 'production',
    status: 'failed',
    deployedBy: 'Jordan Lee',
    notes: 'New payment provider adapter failed its production health checks.',
  },
  {
    serviceName: 'billing-worker',
    version: 'v3.1.2',
    environment: 'staging',
    status: 'in-progress',
    deployedBy: 'Sam Rivera',
    notes: 'Validating the batch retry and invoice reconciliation changes.',
  },
  {
    serviceName: 'frontend-web',
    version: 'v4.0.0',
    environment: 'production',
    status: 'rolled-back',
    deployedBy: 'Alex Morgan',
    notes: 'Rolled back after elevated client-side errors in the new navigation.',
  },
  {
    serviceName: 'notification-service',
    version: 'v1.6.3',
    environment: 'staging',
    status: 'success',
    deployedBy: 'Taylor Brooks',
    notes: 'Added delivery metrics and exponential retry backoff.',
  },
  {
    serviceName: 'catalog-api',
    version: 'v2.2.0',
    environment: 'development',
    status: 'success',
    deployedBy: 'Riley Patel',
    notes: 'Introduced cursor pagination for product search.',
  },
];

const incidents = [
  {
    deploymentName: 'payment-gateway',
    title: 'Provider health checks failing after release',
    severity: 'high',
    status: 'open',
    rootCause: 'The provider adapter returns an unexpected response for the production region.',
  },
  {
    deploymentName: 'frontend-web',
    title: 'Navigation errors resolved by rollback',
    severity: 'medium',
    status: 'resolved',
    rootCause: 'A route configuration mismatch caused client-side navigation errors.',
  },
];

const seed = async () => {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required to seed sample data');
  await mongoose.connect(process.env.MONGO_URI);

  const legacyDeployment = await Deployment.findOne({ serviceName: 'productiondevelopment' });
  const authDeployment = deployments[0];
  const existingAuthDeployment = await Deployment.findOne({
    serviceName: authDeployment.serviceName,
    version: authDeployment.version,
    environment: authDeployment.environment,
  });

  if (legacyDeployment && !existingAuthDeployment) {
    await Deployment.updateOne({ _id: legacyDeployment._id }, { $set: authDeployment });
  }

  const seededDeployments = new Map();
  for (const deployment of deployments) {
    const saved = await Deployment.findOneAndUpdate(
      {
        serviceName: deployment.serviceName,
        version: deployment.version,
        environment: deployment.environment,
      },
      { $set: deployment },
      { returnDocument: 'after', upsert: true, runValidators: true },
    );
    seededDeployments.set(deployment.serviceName, saved);
  }

  for (const incident of incidents) {
    const deployment = seededDeployments.get(incident.deploymentName);
    const { deploymentName, ...incidentFields } = incident;
    await Incident.findOneAndUpdate(
      { deploymentId: deployment._id, title: incident.title },
      { $set: { ...incidentFields, deploymentId: deployment._id } },
      { returnDocument: 'after', upsert: true, runValidators: true },
    );
  }

  console.log(`Seeded ${deployments.length} deployments and ${incidents.length} linked incidents.`);
};

seed()
  .catch((error) => {
    console.error('Failed to seed DeployPulse sample data:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
