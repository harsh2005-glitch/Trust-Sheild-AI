import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import axiosInstance from '../api/axiosInstance';

const PROVIDER_ICON = { google: '🔵', groq: '⚡', hf: '🤗' };
const PROVIDER_NAME = { google: 'Google AI', groq: 'Groq (LPU)', hf: 'HuggingFace' };

export default function ModelSelector({ selectedModel, onSelect }) {
  const [models, setModels]   = useState([]);
  const [open, setOpen]       = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);
  const [panelPos, setPanelPos] = useState({ top: 0, right: 0 });

  const triggerRef = useRef(null);
  const panelRef   = useRef(null);

  /* ── Fetch model list once ───────────────────────────────────── */
  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      try {
        const { data } = await axiosInstance.get('/calls/models');
        setModels(data.models || []);
        if (!selectedModel && data.models?.length) {
          const rec = data.models.find((m) => m.recommended);
          if (rec) onSelect(rec.id);
        }
      } catch { setError('Could not load models'); }
      finally   { setLoading(false); }
    };
    fetch();
  }, []);

  /* ── Position the portal panel under the trigger button ─────── */
  const updatePos = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    setPanelPos({
      top:   rect.bottom + window.scrollY + 8,
      right: window.innerWidth - rect.right,
    });
  }, []);

  const handleOpen = () => {
    updatePos();
    setOpen((o) => !o);
  };

  /* ── Close on outside click ─────────────────────────────────── */
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (
        panelRef.current   && !panelRef.current.contains(e.target) &&
        triggerRef.current && !triggerRef.current.contains(e.target)
      ) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  /* ── Reposition on scroll / resize ─────────────────────────── */
  useEffect(() => {
    if (!open) return;
    const update = () => updatePos();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [open, updatePos]);

  const current      = models.find((m) => m.id === selectedModel) || models[0];
  const byProvider   = models.reduce((acc, m) => {
    acc[m.provider] = acc[m.provider] || [];
    acc[m.provider].push(m);
    return acc;
  }, {});

  /* ── Portal dropdown panel ───────────────────────────────────── */
  const Panel = (
    <div
      ref={panelRef}
      className="model-selector-panel"
      style={{ top: panelPos.top, right: panelPos.right, position: 'absolute' }}
    >
      <div className="model-selector-panel-header">
        <span>🤖 Choose AI Engine</span>
        <button className="model-selector-close" onClick={() => setOpen(false)}>✕</button>
      </div>

      {loading && <p className="model-selector-loading">Loading models…</p>}
      {error   && <p className="model-selector-error">{error}</p>}

      {Object.entries(byProvider).map(([provider, pModels]) => (
        <div key={provider} className="model-selector-group">
          <div className="model-selector-group-label">
            {PROVIDER_ICON[provider]} {PROVIDER_NAME[provider] || provider}
          </div>
          {pModels.map((m) => (
            <button
              key={m.id}
              className={`model-selector-item ${selectedModel === m.id ? 'selected' : ''} ${!m.available ? 'disabled' : ''}`}
              onClick={() => { if (m.available) { onSelect(m.id); setOpen(false); } }}
              disabled={!m.available}
              title={!m.available ? `Requires ${m.keyName} in .env` : m.description}
            >
              <div className="model-item-top">
                <span className="model-item-name">{m.displayName}</span>
                <span className={`model-item-badge badge-${m.provider}`}>{m.badge}</span>
                {m.recommended && <span className="model-item-rec">⭐ Recommended</span>}
                {selectedModel === m.id && <span className="model-item-active">✓ Active</span>}
              </div>
              <div className="model-item-desc">{m.description}</div>
              {!m.available && (
                <div className="model-item-warn">⚠️ Add {m.keyName} to backend .env to enable</div>
              )}
            </button>
          ))}
        </div>
      ))}

      <div className="model-selector-footer">
        💡 All models are free. Groq needs a free key from{' '}
        <a href="https://console.groq.com" target="_blank" rel="noreferrer">console.groq.com</a>
      </div>
    </div>
  );

  return (
    <div className="model-selector-wrapper">
      {/* Trigger button */}
      <button
        ref={triggerRef}
        className="model-selector-trigger"
        onClick={handleOpen}
        title="Select AI Model"
      >
        <span className="model-selector-icon">
          {current ? PROVIDER_ICON[current.provider] : '🤖'}
        </span>
        <span className="model-selector-name">
          {current ? current.displayName : 'Select Model'}
        </span>
        <span className="model-selector-badge">{current?.badge || ''}</span>
        <span className="model-selector-chevron">{open ? '▲' : '▼'}</span>
      </button>

      {/* Portal — renders at document.body, above ALL page elements */}
      {open && createPortal(Panel, document.body)}
    </div>
  );
}
