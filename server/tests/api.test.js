const assert = require('node:assert/strict');
const { after, before, test } = require('node:test');

process.env.NODE_ENV = 'test';

const app = require('../src/app');
const Deployment = require('../src/models/Deployment');
const Incident = require('../src/models/Incident');

let server;
let baseUrl;

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server?.listening) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test('GET /api/health returns an OK status', async () => {
  const response = await fetch(`${baseUrl}/api/health`);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: 'ok' });
});

test('GET /api/deployments/:id rejects an invalid ObjectId', async () => {
  const response = await fetch(`${baseUrl}/api/deployments/invalid-id`);

  assert.equal(response.status, 400);
  assert.equal(typeof (await response.json()).error, 'string');
});

test('POST /api/deployments rejects missing and empty bodies', async () => {
  const missingBodyResponse = await fetch(`${baseUrl}/api/deployments`, {
    method: 'POST',
  });
  assert.equal(missingBodyResponse.status, 400);
  assert.equal(typeof (await missingBodyResponse.json()).error, 'string');

  const emptyBodyResponse = await fetch(`${baseUrl}/api/deployments`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{}',
  });

  assert.equal(emptyBodyResponse.status, 400);
  assert.equal(typeof (await emptyBodyResponse.json()).error, 'string');
});

test('DELETE /api/deployments/:id deletes linked incidents', async () => {
  const deploymentId = '507f1f77bcf86cd799439011';
  const originalFindByIdAndDelete = Deployment.findByIdAndDelete;
  const originalDeleteMany = Incident.deleteMany;
  let deletedIncidentsFilter;

  Deployment.findByIdAndDelete = async () => ({ _id: deploymentId });
  Incident.deleteMany = async (filter) => {
    deletedIncidentsFilter = filter;
    return { deletedCount: 1 };
  };

  try {
    const response = await fetch(`${baseUrl}/api/deployments/${deploymentId}`, {
      method: 'DELETE',
    });

    assert.equal(response.status, 200);
    assert.deepEqual(deletedIncidentsFilter, { deploymentId });
  } finally {
    Deployment.findByIdAndDelete = originalFindByIdAndDelete;
    Incident.deleteMany = originalDeleteMany;
  }
});
