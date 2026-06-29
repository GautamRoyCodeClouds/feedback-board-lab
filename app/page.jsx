'use client';

import { useState, useEffect } from 'react';

export default function FeedbackPage() {
  const [feedbackList, setFeedbackList] = useState([]);
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [adminToken, setAdminToken] = useState('');
  const [deleteError, setDeleteError] = useState(null); // { id, message }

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
    setFieldErrors({});
    setSubmitError('');
    const res = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, text }),
    });
    if (!res.ok) {
      const data = await res.json();
      setStatus('');
      if (res.status === 400) {
        setFieldErrors(data.errors || {});
      } else {
        setSubmitError(data.error || 'Something went wrong. Please try again.');
      }
      return;
    }
    setName('');
    setText('');
    setStatus('Submitted!');
    loadFeedback();
  }

  async function handleDelete(id) {
    setDeleteError(null);
    const res = await fetch('/api/feedback', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ id }),
    });
    if (!res.ok) {
      const data = await res.json();
      const message = res.status === 403
        ? 'Invalid admin token.'
        : (data.error || 'Something went wrong. Please try again.');
      setDeleteError({ id, message });
      return;
    }
    loadFeedback();
  }

  return (
    <div>
      <h2>Submit Feedback</h2>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxWidth: '500px' }}>
        <input
          type="text"
          placeholder="Your name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={{ padding: '0.5rem', fontSize: '1rem' }}
        />
        {fieldErrors.name && (
          <p style={{ color: '#c00', margin: 0, fontSize: '0.85rem' }}>{fieldErrors.name[0]}</p>
        )}
        <textarea
          placeholder="Your feedback"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          style={{ padding: '0.5rem', fontSize: '1rem' }}
        />
        {fieldErrors.text && (
          <p style={{ color: '#c00', margin: 0, fontSize: '0.85rem' }}>{fieldErrors.text[0]}</p>
        )}
        <button type="submit" style={{ padding: '0.5rem 1rem', cursor: 'pointer' }}>
          Submit
        </button>
        {status && <p style={{ color: 'green' }}>{status}</p>}
        {submitError && <p style={{ color: '#c00', margin: 0, fontSize: '0.85rem' }}>{submitError}</p>}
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
              {item.displayTime}
            </span>
            <p>{item.text}</p>
            <div style={{ marginTop: '0.5rem' }}>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <input
                  type="password"
                  placeholder="Admin token"
                  value={adminToken}
                  onChange={(e) => setAdminToken(e.target.value)}
                  style={{ padding: '0.25rem 0.5rem', fontSize: '0.85rem', width: '160px' }}
                />
                <button
                  onClick={() => handleDelete(item.id)}
                  style={{ background: '#c00', color: '#fff', border: 'none', padding: '0.25rem 0.75rem', cursor: 'pointer', borderRadius: '3px' }}
                >
                  Delete
                </button>
              </div>
              {deleteError?.id === item.id && (
                <p style={{ color: '#c00', margin: '0.25rem 0 0', fontSize: '0.85rem' }}>{deleteError.message}</p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
