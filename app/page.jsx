'use client';

import { useState, useEffect } from 'react';

export default function FeedbackPage() {
  const [feedbackList, setFeedbackList] = useState([]);
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');
  // FIX #4: The browser no longer decides it is admin. To delete, a user must
  // supply the real admin key, which is verified server-side. With no key,
  // delete is simply unavailable client-side and would be rejected (403) anyway.
  const [adminKey, setAdminKey] = useState('');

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

    // FIX #5: Surface failures to the user instead of always reporting success.
    if (!res.ok) {
      setStatus('Could not submit — please check your input and try again.');
      return;
    }

    setName('');
    setText('');
    setStatus('Submitted!');
    loadFeedback();
  }

  async function handleDelete(id) {
    // FIX #4: Send the admin key as a bearer token; the server enforces authz.
    const res = await fetch('/api/feedback', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminKey}`,
      },
      body: JSON.stringify({ id }),
    });

    if (!res.ok) {
      setStatus(res.status === 403 ? 'Delete forbidden — invalid admin key.' : 'Delete failed.');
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
        {status && <p style={{ color: status.includes('!') ? 'green' : '#c00' }}>{status}</p>}
      </form>

      <div style={{ marginTop: '2rem', maxWidth: '500px' }}>
        <label style={{ fontSize: '0.85rem', color: '#555' }}>
          Admin key (required to delete)
          <input
            type="password"
            placeholder="Leave blank if not an admin"
            value={adminKey}
            onChange={(e) => setAdminKey(e.target.value)}
            style={{ padding: '0.5rem', fontSize: '1rem', width: '100%', marginTop: '0.25rem' }}
          />
        </label>
      </div>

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
              {item.displayTime ?? item.createdAt}
            </span>
            {/* FIX #3: Render user content as plain text — no raw HTML, no XSS. */}
            <p>{item.text}</p>
            {/* FIX #4: Delete is offered only when an admin key has been entered;
                the server is the real gatekeeper regardless. */}
            {adminKey && (
              <button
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
