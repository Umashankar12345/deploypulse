import React, { useMemo, useState } from 'react';

const statusLabels = {
  success: 'Success',
  failed: 'Failed',
  'rolled-back': 'Rolled back',
  'in-progress': 'In progress',
};

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

export default function DeploymentTable({
  deployments,
  incidents,
  loading,
  error,
  onRetry,
  onStatusChange,
  onDelete,
  onViewIncidents,
}) {
  const [environment, setEnvironment] = useState('all');
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState('');
  const [actionError, setActionError] = useState('');

  const visibleDeployments = useMemo(() => {
    const query = search.trim().toLowerCase();
    return deployments.filter((deployment) => (
      (environment === 'all' || deployment.environment === environment)
      && (status === 'all' || deployment.status === status)
      && (!query || [deployment.serviceName, deployment.version, deployment.deployedBy, deployment.notes]
        .some((value) => value?.toLowerCase().includes(query)))
    ));
  }, [deployments, environment, status, search]);

  const runAction = async (deployment, action) => {
    setBusyId(deployment._id);
    setActionError('');
    try {
      await action();
    } catch (requestError) {
      setActionError(requestError.message);
    } finally {
      setBusyId('');
    }
  };

  return (
    <section className="panel table-panel">
      <div className="section-heading table-heading">
        <div>
          <p className="eyebrow">Activity</p>
          <h2>Recent deployments <span className="count-pill">{deployments.length}</span></h2>
        </div>
        <div className="table-filters">
          <input aria-label="Search deployments" placeholder="Search deployments…" value={search} onChange={(event) => setSearch(event.target.value)} />
          <select aria-label="Filter by environment" value={environment} onChange={(event) => setEnvironment(event.target.value)}>
            <option value="all">All environments</option>
            <option value="development">Development</option>
            <option value="staging">Staging</option>
            <option value="production">Production</option>
          </select>
          <select aria-label="Filter by status" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="all">All statuses</option>
            {Object.entries(statusLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </select>
        </div>
      </div>

      {actionError && <div className="banner error-banner" role="alert">{actionError}</div>}
      {error ? (
        <div className="state-box">
          <span className="state-icon">!</span>
          <h3>Couldn’t load deployments</h3>
          <p>{error}</p>
          <button className="button button-secondary" onClick={onRetry}>Try again</button>
        </div>
      ) : loading ? (
        <div className="state-box"><span className="spinner large-spinner" /><p>Loading deployments…</p></div>
      ) : visibleDeployments.length === 0 ? (
        <div className="state-box">
          <span className="state-icon">↗</span>
          <h3>{deployments.length ? 'No deployments match these filters' : 'No deployments yet'}</h3>
          <p>{deployments.length ? 'Try adjusting your search or filters.' : 'Log your first release to start tracking activity.'}</p>
        </div>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr><th>Service</th><th>Notes</th><th>Environment</th><th>Status</th><th>Deployed by</th><th>When</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {visibleDeployments.map((deployment) => (
                <tr key={deployment._id}>
                  <td>
                    <div className="service-cell"><span className="service-avatar">{deployment.serviceName?.slice(0, 1).toUpperCase()}</span>
                      <span><strong>{deployment.serviceName}</strong><small>{deployment.version}</small></span>
                    </div>
                  </td>
                  <td className="notes-cell">
                    {deployment.notes
                      ? <span title={deployment.notes}>{deployment.notes}</span>
                      : <span className="notes-empty">—</span>}
                  </td>
                  <td><span className={`environment-pill ${deployment.environment}`}>{deployment.environment}</span></td>
                  <td><span className={`status-badge ${deployment.status}`}><span className="status-dot" />{statusLabels[deployment.status] || deployment.status}</span></td>
                  <td>{deployment.deployedBy}</td>
                  <td className="date-cell">{formatDate(deployment.createdAt)}</td>
                  <td>
                    <div className="row-actions">
                      <select
                        aria-label={`Update status for ${deployment.serviceName}`}
                        value={deployment.status}
                        disabled={busyId === deployment._id}
                        onChange={(event) => runAction(deployment, () => onStatusChange(deployment._id, event.target.value))}
                      >
                        {Object.entries(statusLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
                      </select>
                      <button className="icon-button incident-action" title="View linked incidents" aria-label={`View linked incidents for ${deployment.serviceName}`} onClick={() => onViewIncidents(deployment)}>
                        Incidents <span>{incidents.filter((incident) => (incident.deploymentId?._id || incident.deploymentId) === deployment._id).length}</span>
                      </button>
                      <button className="icon-button delete-action" disabled={busyId === deployment._id} title="Delete deployment" onClick={() => {
                        if (window.confirm(`Delete the deployment for ${deployment.serviceName}?`)) {
                          runAction(deployment, () => onDelete(deployment._id));
                        }
                      }}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!error && !loading && visibleDeployments.length > 0 && (
        <div className="table-footer">Showing {visibleDeployments.length} of {deployments.length} deployments</div>
      )}
    </section>
  );
}
