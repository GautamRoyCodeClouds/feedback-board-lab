'use client';

import { useState, useEffect } from 'react';

// FIX #4: isAdmin is GONE from the client. The server enforces authorization
// via the Authorization header. The client only holds and forwards the key.

export default function FeedbackPage() {
  const [feedbackList, setFeedbackList] = useState([]);
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');
  const [adminKey, setAdminKey] = useState('');
  const [formError, setFormError] = useState('');

  async function loadFeedback() {
    const res = await fetch('/api/feedback');
    const data = await res.json();
    setFeedbackList(data);
  }

  useEffect(() => {
    loadFeedback();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    setStatus('Submitting...');

    const res = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, text }),
    });

    if (!res.ok) {
      const err = await res.json();
      const msgs = err?.error?.fieldErrors
        ? Object.values(err.error.fieldErrors).flat().join(' ')
        : err?.error ?? 'Submission failed';
      setFormError(msgs);
      setStatus('');
      return;
    }

    setName('');
    setText('');
    setStatus('Submitted!');
    loadFeedback();
  }

  async function handleDelete(id) {
    // FIX #4: Send the admin key in the Authorization header — never in the body.
    const res = await fetch('/api/feedback', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminKey}`,
      },
      body: JSON.stringify({ id }),
    });

    if (!res.ok) {
      const err = await res.json();
      alert(`Delete failed: ${err?.error ?? res.status}`);
      return;
    }

    loadFeedback();
  }

  return (
    <div>
      <h2>Submit Feedback</h2>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxWidth: '500px' }}>
        <input
          id="feedback-name"
          type="text"
          placeholder="Your name (max 100 chars)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={{ padding: '0.5rem', fontSize: '1rem' }}
        />
        <textarea
          id="feedback-text"
          placeholder="Your feedback (max 2000 chars)"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          style={{ padding: '0.5rem', fontSize: '1rem' }}
        />
        <button id="submit-btn" type="submit" style={{ padding: '0.5rem 1rem', cursor: 'pointer' }}>
          Submit
        </button>
        {formError && <p style={{ color: 'red' }}>{formError}</p>}
        {status && <p style={{ color: 'green' }}>{status}</p>}
      </form>

      {/* FIX #4: Admin key entered here — displayed only when admin wants to manage entries */}
      <details style={{ marginTop: '2rem', maxWidth: '500px' }}>
        <summary style={{ cursor: 'pointer', color: '#555', fontSize: '0.9rem' }}>Admin actions</summary>
        <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.5rem' }}>
          <input
            id="admin-key-input"
            type="password"
            placeholder="Admin key"
            value={adminKey}
            onChange={(e) => setAdminKey(e.target.value)}
            style={{ padding: '0.4rem', fontSize: '0.9rem', flex: 1 }}
          />
        </div>
        <p style={{ fontSize: '0.8rem', color: '#888', marginTop: '0.25rem' }}>
          Enter the admin key to reveal Delete buttons. Authorization is enforced server-side.
        </p>
      </details>

      <h2 style={{ marginTop: '2rem' }}>All Feedback</h2>
      {feedbackList.length === 0 && <p>No feedback yet.</p>}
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
              {item.displayTime || item.createdAt}
            </span>
            {/* FIX #3: Renders as plain text — user content is never interpreted as HTML */}
            <p>{item.text}</p>
            {/* FIX #4: Delete button only visible when an admin key is entered */}
            {adminKey && (
              <button
                id={`delete-btn-${item.id}`}
                onClick={() => handleDelete(item.id)}
                style={{ background: '#c00', color: '#fff', border: 'none', padding: '0.25rem 0.75rem', cursor: 'pointer', borderRadius: '3px' }}
              >
                Delete
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
