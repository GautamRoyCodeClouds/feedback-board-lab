'use client';

import { useState, useEffect } from 'react';

export default function FeedbackPage() {
  const [feedbackList, setFeedbackList] = useState([]);
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');
  const [adminKey, setAdminKey] = useState('');
  const [deleteError, setDeleteError] = useState('');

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
    setStatus('Submitting...');
    const res = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, text }),
    });
    if (res.ok) {
      setName('');
      setText('');
      setStatus('Submitted!');
      loadFeedback();
    } else {
      const err = await res.json();
      setStatus(`Error: ${err.error || 'Failed to submit'}`);
    }
  }

  async function handleDelete(id) {
    setDeleteError('');
    // FIX #4: Send credentials in the Authorization header; server validates server-side.
    const res = await fetch('/api/feedback', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminKey}`,
      },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      loadFeedback();
    } else {
      setDeleteError('Delete failed: invalid admin key.');
    }
  }

  return (
    <div>
      {/* FIX #4: Admin key lives server-side; UI asks for it rather than hard-coding isAdmin = true */}
      <details style={{ marginBottom: '1.5rem', maxWidth: '500px' }}>
        <summary style={{ cursor: 'pointer', fontWeight: 'bold' }}>Admin</summary>
        <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <input
            type="password"
            placeholder="Admin key"
            value={adminKey}
            onChange={(e) => setAdminKey(e.target.value)}
            style={{ padding: '0.5rem', fontSize: '1rem' }}
          />
          {deleteError && <p style={{ color: 'red', margin: 0 }}>{deleteError}</p>}
        </div>
      </details>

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
          style={{ padding: '0.5rem', fontSize: '1rem' }}
        />
        <textarea
          placeholder="Your feedback"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          style={{ padding: '0.5rem', fontSize: '1rem' }}
        />
        <button type="submit" style={{ padding: '0.5rem 1rem', cursor: 'pointer' }}>
          Submit
        </button>
        {status && (
          <p style={{ color: status.startsWith('Error') ? 'red' : 'green', margin: 0 }}>
            {status}
          </p>
        )}
      </form>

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
            {/* FIX #3: Render as plain text — never interpret user content as HTML */}
            <p>{item.text}</p>
            {adminKey && (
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
    </div>
  );
}
