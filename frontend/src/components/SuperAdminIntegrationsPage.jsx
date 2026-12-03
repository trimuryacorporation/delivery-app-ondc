import React, { useEffect, useState } from 'react';
import { Activity, Check, KeyRound, Map, RefreshCw, Save, Trash2 } from 'lucide-react';
import { api } from '../services/api.js';

const emptyONDC = { environment: 'sandbox', subscriberId: '', subscriberUrl: '', registryUrl: '' };

export default function SuperAdminIntegrationsPage() {
  const [maps, setMaps] = useState({ enabled: false, configured: false, apiKey: '' });
  const [ondc, setONDC] = useState(emptyONDC);
  const [signingKeyConfigured, setSigningKeyConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/superadmin/integrations');
      setMaps({ ...data.data.googleMaps, apiKey: '' });
      setONDC({
        environment: data.data.ondc.environment || 'sandbox',
        subscriberId: data.data.ondc.subscriberId || '',
        subscriberUrl: data.data.ondc.subscriberUrl || '',
        registryUrl: data.data.ondc.registryUrl || '',
      });
      setSigningKeyConfigured(data.data.ondc.signingKeyConfigured);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load integration settings.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function saveMaps(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const { data } = await api.put('/superadmin/integrations/google-maps', {
        enabled: maps.enabled,
        apiKey: maps.apiKey,
      });
      setMaps({ ...data.data, apiKey: '' });
      setMessage('Google Maps settings saved. Riders will use the updated key when they next open the demand map.');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save Google Maps settings.');
    } finally {
      setBusy(false);
    }
  }

  async function saveONDC(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await api.put('/superadmin/integrations/ondc', { ...ondc, enabled: false });
      setMessage('ONDC settings saved. Network traffic remains disabled until authentication and transport are verified.');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save ONDC settings.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(provider, label) {
    if (!window.confirm(`Remove saved ${label} settings?`)) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await api.delete(`/superadmin/integrations/${provider}`);
      setMessage(`${label} settings removed.`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || `Could not remove ${label} settings.`);
    } finally {
      setBusy(false);
    }
  }

  return <section className="content integration-settings">
    <div className="page-heading">
      <div>
        <div className="eyebrow">SUPERADMIN / SYSTEM</div>
        <h1>API & integrations</h1>
        <p>Manage supported API connections. Changes apply immediately; secrets are never displayed back.</p>
      </div>
      <button className="secondary-btn" onClick={load} disabled={loading || busy}><RefreshCw size={14} className={loading ? 'refreshing' : ''}/> Refresh</button>
    </div>
    {error && <div className="error-box">{error}</div>}
    {message && <div className="integration-success"><Check size={15}/>{message}</div>}
    <article className="panel integration-card">
      <div className="integration-card-heading">
        <div className="integration-icon"><Map size={19}/></div>
        <div><h2>Google Maps</h2><p>Rider demand map · Browser key (restrict by referrer and enabled APIs)</p></div>
        <span className={`integration-status ${maps.enabled ? 'on' : ''}`}>{maps.enabled ? 'ACTIVE' : maps.configured ? 'DISABLED' : 'NOT CONFIGURED'}</span>
      </div>
      <form className="integration-form" onSubmit={saveMaps}>
        <label>Google Maps API key
          <input type="password" autoComplete="new-password" value={maps.apiKey} onChange={event => setMaps(current => ({ ...current, apiKey: event.target.value }))} placeholder={maps.configured ? 'Saved key is hidden; leave blank to keep it' : 'Paste a restricted browser API key'} />
        </label>
        <label className="integration-toggle"><input type="checkbox" checked={maps.enabled} onChange={event => setMaps(current => ({ ...current, enabled: event.target.checked }))}/> Enable for rider demand map</label>
        <div className="integration-actions">
          <button className="primary-btn" disabled={busy || loading}><Save size={14}/> Save / add</button>
          <button type="button" className="danger-btn" disabled={busy || loading || !maps.configured} onClick={() => remove('google-maps', 'Google Maps')}><Trash2 size={14}/> Remove</button>
        </div>
      </form>
    </article>
    <article className="panel integration-card">
      <div className="integration-card-heading">
        <div className="integration-icon ondc"><Activity size={19}/></div>
        <div><h2>ONDC network</h2><p>Participant configuration · private signing key remains in backend environment</p></div>
        <span className="integration-status locked">LOCKED</span>
      </div>
      <form className="integration-form" onSubmit={saveONDC}>
        <label>Environment
          <select value={ondc.environment} onChange={event => setONDC(current => ({ ...current, environment: event.target.value }))}><option value="sandbox">Sandbox</option><option value="production">Production</option></select>
        </label>
        <label>Subscriber ID<input value={ondc.subscriberId} onChange={event => setONDC(current => ({ ...current, subscriberId: event.target.value }))} maxLength={200}/></label>
        <label>Subscriber URL<input type="url" value={ondc.subscriberUrl} onChange={event => setONDC(current => ({ ...current, subscriberUrl: event.target.value }))} placeholder="https://participant.example/callback"/></label>
        <label>Registry URL<input type="url" value={ondc.registryUrl} onChange={event => setONDC(current => ({ ...current, registryUrl: event.target.value }))} placeholder="https://registry.example"/></label>
        <div className="integration-lock-note"><KeyRound size={15}/><span>{signingKeyConfigured ? 'Signing key is configured in the backend environment.' : 'Signing key is not configured in the backend environment.'} ONDC callbacks and outbound requests stay disabled until participant authentication and protocol handling are verified.</span></div>
        <div className="integration-actions">
          <button className="primary-btn" disabled={busy || loading}><Save size={14}/> Save settings</button>
          <button type="button" className="danger-btn" disabled={busy || loading} onClick={() => remove('ondc', 'ONDC')}><Trash2 size={14}/> Remove saved overrides</button>
        </div>
      </form>
    </article>
    <article className="panel integration-card core-api-card">
      <div className="integration-card-heading">
        <div className="integration-icon core"><Activity size={19}/></div>
        <div><h2>Trimurya core API</h2><p>Application API base URL · managed by deployment configuration</p></div>
        <span className="integration-status read-only">READ ONLY</span>
      </div>
      <code>{api.defaults.baseURL}</code>
      <p className="integration-note">Core API URL changes require a frontend deployment. Arbitrary APIs cannot be added as active connectors until a supported integration adapter exists.</p>
    </article>
  </section>;
}
