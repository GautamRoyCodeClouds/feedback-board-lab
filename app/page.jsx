'use client';

import { useState, useEffect } from 'react';

export default function FeedbackPage() {
  const [feedbackList, setFeedbackList]   = useState([]);
  const [name, setName]                   = useState('');
  const [text, setText]                   = useState('');
  const [status, setStatus]               = useState('');
  const [isLoading, setIsLoading]         = useState(true);   // F-16
  const [fetchError, setFetchError]       = useState('');     // F-16
  const [isSubmitting, setIsSubmitting]   = useState(false);  // F-16
  const [adminToken, setAdminToken]       = useState('');     // F-03

  async function loadFeedback() {
    setIsLoading(true);
    setFetchError('');
    try {
      // F-13: check res.ok; catch network errors
      const res = await fetch('/api/feedback');
      if (!res.ok) throw new Error(`Server responded ${res.status}`);
      const data = await res.json();
      setFeedbackList(data);
    } catch {
      setFetchError('Could not load feedback. Please refresh the page.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadFeedback();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setStatus('Submitting...');
    try {
      // F-13: check res.ok
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, text }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const msg = typeof err.error === 'string' ? err.error : 'Validation failed — check your input.';
        setStatus(`Error: ${msg}`);
        return;
      }
      setName('');
      setText('');
      setStatus('Submitted!');
      setTimeout(() => setStatus(''), 3000); // F-16: auto-clear success message
      loadFeedback();
    } catch {
      setStatus('Network error — please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(id) {
    // F-03: token goes in Authorization header; server validates it server-side
    // F-13: check res.ok
    try {
      const res = await fetch('/api/feedback', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error ?? 'Delete failed.');
        return;
      }
      loadFeedback();
    } catch {
      alert('Network error — delete failed.');
    }
  }

  const statusIsError = status.startsWith('Error') || status.startsWith('Network');

  return (
    <div>
      <h2>Submit Feedback</h2>
      <form
        onSubmit={handleSubmit}
        style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxWidth: '500px' }}
      >
        <input
          type="text"
          placeholder="Your name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={100}
          style={{ padding: '0.5rem', fontSize: '1rem' }}
        />
        <textarea
          placeholder="Your feedback"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          maxLength={2000}
          style={{ padding: '0.5rem', fontSize: '1rem' }}
        />
        {/* F-16: disabled during in-flight submission to prevent double-posts */}
        <button
          type="submit"
          disabled={isSubmitting}
          style={{
            padding: '0.5rem 1rem',
            cursor: isSubmitting ? 'not-allowed' : 'pointer',
            opacity: isSubmitting ? 0.6 : 1,
          }}
        >
          {isSubmitting ? 'Submitting…' : 'Submit'}
        </button>
        {status && (
          <p style={{ color: statusIsError ? '#c00' : 'green' }}>{status}</p>
        )}
      </form>

      <h2 style={{ marginTop: '2rem' }}>All Feedback</h2>

      {/* F-16: distinct loading / error / empty states */}
      {isLoading && <p style={{ color: '#888' }}>Loading…</p>}
      {fetchError && <p style={{ color: '#c00' }}>{fetchError}</p>}
      {!isLoading && !fetchError && feedbackList.length === 0 && <p>No feedback yet.</p>}

      <ul style={{ listStyle: 'none', padding: 0 }}>
        {feedbackList.map((item) => (
          <li
            key={item.id}
            style={{
              border: '1px solid #ccc',
              borderRadius: '4px',
              padding: '1rem',
              marginBottom: '1rem',
            }}
          >
            <strong>{item.name}</strong>
            <span style={{ color: '#888', marginLeft: '1rem', fontSize: '0.85rem' }}>
              {item.displayTime ?? item.createdAt}
            </span>
            {/* F-02: plain text rendering — React escapes it, no XSS possible */}
            <p>{item.text}</p>
            {adminToken && (
              <button
                onClick={() => handleDelete(item.id)}
                style={{
                  background: '#c00',
                  color: '#fff',
                  border: 'none',
                  padding: '0.25rem 0.75rem',
                  cursor: 'pointer',
                  borderRadius: '3px',
                }}
              >
                Delete
              </button>
            )}
          </li>
        ))}
      </ul>

      {/* F-03: Admin token input — only renders delete buttons when a token is entered.
          The token is verified server-side on every DELETE request; nothing is trusted
          from the client about whether the user "is admin". */}
      <details style={{ marginTop: '3rem', borderTop: '1px solid #eee', paddingTop: '1rem' }}>
        <summary style={{ cursor: 'pointer', color: '#888', fontSize: '0.85rem' }}>
          Admin
        </summary>
        <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <input
            type="password"
            placeholder="Admin token"
            value={adminToken}
            onChange={(e) => setAdminToken(e.target.value)}
            style={{ padding: '0.4rem', fontSize: '0.9rem', width: '260px' }}
          />
          {adminToken && (
            <span style={{ color: 'green', fontSize: '0.85rem' }}>Delete buttons active</span>
          )}
        </div>
      </details>
    </div>
  );
}
