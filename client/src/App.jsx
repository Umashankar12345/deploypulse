import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import DeploymentForm from './components/DeploymentForm.jsx';
import DeploymentTable from './components/DeploymentTable.jsx';
import IncidentModal from './components/IncidentModal.jsx';
import StatsCards from './components/StatsCards.jsx';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || `Request failed (${response.status})`);
  return payload;
}

export default function App() {
  const [deployments, setDeployments] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [apiReachable, setApiReachable] = useState(null);
  const [selectedDeployment, setSelectedDeployment] = useState(null);
  const [toast, setToast] = useState('');
  const toastTimeout = useRef(null);
  const apiStatus = error || apiReachable === false
    ? 'unavailable'
    : loading || apiReachable === null
      ? 'checking'
      : 'ok';

  useEffect(() => () => clearTimeout(toastTimeout.current), []);

  const checkApiHealth = useCallback(async () => {
    try {
      const result = await request('/api/health');
      setApiReachable(result.status === 'ok');
    } catch {
      setApiReachable(false);
    }
  }, []);

  useEffect(() => {
    checkApiHealth();
    const interval = window.setInterval(checkApiHealth, 10000);
    const markOffline = () => setApiReachable(false);
    window.addEventListener('offline', markOffline);
    window.addEventListener('online', checkApiHealth);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('offline', markOffline);
      window.removeEventListener('online', checkApiHealth);
    };
  }, [checkApiHealth]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [deploymentResult, incidentResult] = await Promise.all([
        request('/api/deployments'),
        request('/api/incidents'),
      ]);
      setDeployments(deploymentResult.data);
      setIncidents(incidentResult.data);
      setApiReachable(true);
    } catch (requestError) {
      setError(requestError.message);
      setApiReachable(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  const stats = useMemo(() => {
    const activeIncidents = incidents.filter((incident) => incident.status !== 'resolved').length;
    const successful = deployments.filter((deployment) => deployment.status === 'success').length;
    const successRate = deployments.length ? Math.round((successful / deployments.length) * 100) : 0;
    return { deployments: deployments.length, incidents: activeIncidents, successRate };
  }, [deployments, incidents]);

  const environmentCounts = useMemo(() => deployments.reduce((counts, deployment) => {
    counts[deployment.environment] += 1;
    return counts;
  }, { production: 0, staging: 0, development: 0 }), [deployments]);

  const createDeployment = async (form) => {
    const result = await request('/api/deployments', { method: 'POST', body: JSON.stringify(form) });
    setDeployments((current) => [result.data, ...current]);
  };

  const updateDeploymentStatus = async (id, status) => {
    const result = await request(`/api/deployments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setDeployments((current) => current.map((deployment) => deployment._id === id ? result.data : deployment));
    setToast('Status updated');
    clearTimeout(toastTimeout.current);
    toastTimeout.current = setTimeout(() => setToast(''), 2500);
  };

  const deleteDeployment = async (id) => {
    await request(`/api/deployments/${id}`, { method: 'DELETE' });
    setDeployments((current) => current.filter((deployment) => deployment._id !== id));
    setIncidents((current) => current.filter((incident) => (
      (incident.deploymentId?._id || incident.deploymentId) !== id
    )));
  };

  const createIncident = async (form) => {
    const result = await request('/api/incidents', { method: 'POST', body: JSON.stringify(form) });
    setIncidents((current) => [result.data, ...current]);
  };

  const updateIncidentStatus = async (id, status) => {
    const result = await request(`/api/incidents/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setIncidents((current) => current.map((incident) => incident._id === id ? result.data : incident));
  };

  const linkedIncidents = selectedDeployment
    ? incidents.filter((incident) => (incident.deploymentId?._id || incident.deploymentId) === selectedDeployment._id)
    : [];

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="DeployPulse home">
          <span className="brand-mark"><span /></span>
          <span>deploy<span className="brand-accent">pulse</span></span>
        </a>
        <div className="topbar-right">
          <span className={`system-status system-${apiStatus}`}>
            <span /> {apiStatus === 'checking' ? 'Connecting to API' : apiStatus === 'unavailable' ? 'API unavailable' : 'API connected'}
          </span>
          <span className="topbar-divider" />
          <span className="user-avatar">DP</span>
        </div>
      </header>

      <div className="content">
        <section className="welcome-row">
          <div>
            <p className="eyebrow">Operations overview</p>
            <h1>Good to see you<span className="title-period">.</span></h1>
            <p className="welcome-copy">Track releases, monitor incidents, keep your services moving.</p>
          </div>
          <button className="button button-secondary refresh-button" onClick={loadDashboard} disabled={loading}>
            <span className={loading ? 'refresh-icon spinning' : 'refresh-icon'}>↻</span> Refresh data
          </button>
        </section>

        {error && (
          <div className="banner error-banner page-error" role="alert">
            <span><strong>Unable to reach the DeployPulse API.</strong> {error}</span>
            <button className="text-button" onClick={loadDashboard}>Retry</button>
          </div>
        )}

        <StatsCards stats={stats} loading={loading} />

        <section className="environment-breakdown" aria-label="Deployments by environment">
          <div className="breakdown-heading">
            <span className="breakdown-title">Deployment environments</span>
            <div className="environment-counts">
              <span><i className="environment-key production-key" />Prod: <strong>{loading ? '—' : environmentCounts.production}</strong></span>
              <span><i className="environment-key staging-key" />Staging: <strong>{loading ? '—' : environmentCounts.staging}</strong></span>
              <span><i className="environment-key development-key" />Dev: <strong>{loading ? '—' : environmentCounts.development}</strong></span>
            </div>
          </div>
          <div className="environment-bar" role="img" aria-label={`${environmentCounts.production} production, ${environmentCounts.staging} staging, ${environmentCounts.development} development deployments`}>
            {Object.entries(environmentCounts).map(([environment, count]) => (
              <span key={environment} className={`environment-segment ${environment}`} style={{ width: `${deployments.length ? (count / deployments.length) * 100 : 0}%` }} />
            ))}
          </div>
        </section>

        <div className="dashboard-grid">
          <DeploymentForm onCreate={createDeployment} />
          <aside className="panel quick-panel">
            <div className="section-heading">
              <div><p className="eyebrow">Quick guide</p><h2>Release health</h2></div>
              <span className="heading-mark pulse-mark" aria-hidden="true">⌁</span>
            </div>
            <p className="quick-copy">Keep every change visible. Log each deployment and link incidents to the release that needs attention.</p>
            <div className="health-line"><span className={`health-dot ${apiStatus}`} /><span>API connection</span><strong>{apiStatus === 'checking' ? 'Checking…' : apiStatus === 'unavailable' ? 'Unavailable' : 'Connected'}</strong></div>
            <div className="health-line"><span className={`health-dot ${stats.incidents ? 'attention' : 'ok'}`} /><span>Incident tracking</span><strong>{stats.incidents ? `${stats.incidents} active` : 'Clear'}</strong></div>
            <div className="quick-tip"><span>✦</span><p><strong>Tip</strong> Add a root cause when reporting an incident to keep your team in the loop.</p></div>
          </aside>
        </div>

        <DeploymentTable
          deployments={deployments}
          incidents={incidents}
          loading={loading}
          error={error}
          onRetry={loadDashboard}
          onStatusChange={updateDeploymentStatus}
          onDelete={deleteDeployment}
          onViewIncidents={setSelectedDeployment}
        />
        <footer className="footer"><span className="footer-brand">deploypulse</span><span>Deployment visibility, without the noise.</span><span>© {new Date().getFullYear()} DeployPulse</span></footer>
      </div>

      {toast && <div className="toast" role="status">{toast}</div>}

      {selectedDeployment && (
        <IncidentModal
          deployment={selectedDeployment}
          incidents={linkedIncidents}
          onClose={() => setSelectedDeployment(null)}
          onCreate={createIncident}
          onStatusChange={updateIncidentStatus}
        />
      )}
    </main>
  );
}
