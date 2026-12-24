import React, { useState } from 'react';

const VERSION_PATTERN = /^v?\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/i;
const initialForm = {
  serviceName: '',
  version: '',
  environment: 'development',
  deployedBy: '',
  notes: '',
};

export default function DeploymentForm({ onCreate }) {
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [success, setSuccess] = useState('');

  const update = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setFieldErrors((current) => ({ ...current, [event.target.name]: '' }));
    setError('');
    setSuccess('');
  };

  const submit = async (event) => {
    event.preventDefault();
    const validationErrors = {};
    if (!form.serviceName.trim()) validationErrors.serviceName = 'Enter a service name.';
    if (!VERSION_PATTERN.test(form.version.trim())) validationErrors.version = 'Use a version like v2.4.1.';
    if (!form.deployedBy.trim()) validationErrors.deployedBy = 'Enter who deployed this release.';
    if (Object.keys(validationErrors).length) {
      setFieldErrors(validationErrors);
      setError('');
      setSuccess('');
      return;
    }

    setLoading(true);
    setError('');
    setFieldErrors({});
    setSuccess('');
    try {
      await onCreate({ ...form, serviceName: form.serviceName.trim(), version: form.version.trim(), deployedBy: form.deployedBy.trim() });
      setForm(initialForm);
      setSuccess('Deployment logged successfully.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="panel form-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Release management</p>
          <h2>Log a deployment</h2>
        </div>
        <span className="heading-mark" aria-hidden="true">＋</span>
      </div>
      {error && <div className="banner error-banner" role="alert">{error}</div>}
      {success && <div className="banner success-banner" role="status">{success}</div>}
      <form className="deployment-form" onSubmit={submit} noValidate>
        <label>
          Service name
          <input name="serviceName" value={form.serviceName} onChange={update} placeholder="e.g. payments-api" required maxLength="100" aria-invalid={Boolean(fieldErrors.serviceName)} aria-describedby={fieldErrors.serviceName ? 'service-name-error' : undefined} />
          {fieldErrors.serviceName && <span className="field-error" id="service-name-error">{fieldErrors.serviceName}</span>}
        </label>
        <label>
          Version
          <input name="version" value={form.version} onChange={update} placeholder="e.g. v2.4.1" required maxLength="50" aria-invalid={Boolean(fieldErrors.version)} aria-describedby={fieldErrors.version ? 'version-error' : undefined} />
          {fieldErrors.version && <span className="field-error" id="version-error">{fieldErrors.version}</span>}
        </label>
        <label>
          Environment
          <select name="environment" value={form.environment} onChange={update}>
            <option value="development">Development</option>
            <option value="staging">Staging</option>
            <option value="production">Production</option>
          </select>
        </label>
        <label>
          Deployed by
          <input name="deployedBy" value={form.deployedBy} onChange={update} placeholder="Your name" required maxLength="100" aria-invalid={Boolean(fieldErrors.deployedBy)} aria-describedby={fieldErrors.deployedBy ? 'deployed-by-error' : undefined} />
          {fieldErrors.deployedBy && <span className="field-error" id="deployed-by-error">{fieldErrors.deployedBy}</span>}
        </label>
        <label className="field-wide">
          <span>Notes <span className="optional">(optional)</span></span>
          <textarea name="notes" value={form.notes} onChange={update} placeholder="What changed in this release?" rows="2" maxLength="1000" />
        </label>
        <button className="button button-primary field-wide" type="submit" disabled={loading}>
          {loading ? <><span className="spinner" /> Logging deployment…</> : '＋  Log deployment'}
        </button>
      </form>
    </section>
  );
}
