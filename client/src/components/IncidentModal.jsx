import React, { useState } from 'react';

const severityNames = { low: 'Low', medium: 'Medium', high: 'High', critical: 'Critical' };
const statusNames = { open: 'Open', investigating: 'Investigating', resolved: 'Resolved' };

export default function IncidentModal({ deployment, incidents, onClose, onCreate, onStatusChange }) {
  const [form, setForm] = useState({ title: '', severity: 'medium', rootCause: '' });
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await onCreate({ ...form, deploymentId: deployment._id });
      setForm({ title: '', severity: 'medium', rootCause: '' });
      setSuccess('Incident created.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (incident, status) => {
    setBusyId(incident._id);
    setError('');
    try {
      await onStatusChange(incident._id, status);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="incident-modal" role="dialog" aria-modal="true" aria-labelledby="incident-title">
        <div className="modal-heading">
          <div><p className="eyebrow">Incident management</p><h2 id="incident-title">Incidents</h2>
            <p className="modal-subtitle">{deployment.serviceName} · {deployment.version} · {deployment.environment}</p>
          </div>
          <button className="close-button" onClick={onClose} aria-label="Close incident dialog">×</button>
        </div>
        {error && <div className="banner error-banner" role="alert">{error}</div>}
        {success && <div className="banner success-banner" role="status">{success}</div>}
        <div className="incident-list">
          <h3>Linked incidents <span className="count-pill">{incidents.length}</span></h3>
          {incidents.length === 0 ? (
            <div className="compact-empty">No incidents linked to this deployment.</div>
          ) : incidents.map((incident) => (
            <article className="incident-item" key={incident._id}>
              <div className={`severity-mark ${incident.severity}`} />
              <div className="incident-copy">
                <strong>{incident.title}</strong>
                <span>{severityNames[incident.severity]} severity · {statusNames[incident.status]}</span>
                {incident.rootCause && <p>{incident.rootCause}</p>}
              </div>
              {incident.status !== 'resolved' && (
                <button className="button button-small button-secondary" disabled={busyId === incident._id} onClick={() => updateStatus(incident, incident.status === 'open' ? 'investigating' : 'resolved')}>
                  {incident.status === 'open' ? 'Investigate' : 'Resolve'}
                </button>
              )}
            </article>
          ))}
        </div>
        <form className="incident-form" onSubmit={submit}>
          <h3>Report an incident</h3>
          <label>Title<input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Short incident summary" required maxLength="160" /></label>
          <label>Severity<select value={form.severity} onChange={(event) => setForm({ ...form, severity: event.target.value })}>
            {Object.entries(severityNames).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </select></label>
          <label>Root cause <span className="optional">(optional)</span><textarea rows="2" value={form.rootCause} onChange={(event) => setForm({ ...form, rootCause: event.target.value })} placeholder="What caused the issue?" maxLength="1000" /></label>
          <button className="button button-primary" type="submit" disabled={loading}>{loading ? <><span className="spinner" /> Creating…</> : '＋  Create incident'}</button>
        </form>
      </section>
    </div>
  );
}
