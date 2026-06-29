'use client';

import { useState, useEffect } from 'react';

export default function FeedbackPage() {
  const [feedbackList, setFeedbackList] = useState([]);
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');
  const [isError, setIsError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function report(message, error = false) {
    setStatus(message);
    setIsError(error);
  }

  async function loadFeedback() {
    try {
      const res = await fetch('/api/feedback');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setFeedbackList(Array.isArray(data) ? data : []);
    } catch (err) {
      report(`Could not load feedback: ${err.message}`, true);
    }
  }

  useEffect(() => {
    loadFeedback();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    if (!name.trim() || !text.trim()) {
      report('Name and feedback are both required.', true);
      return;
    }
    setSubmitting(true);
    report('Submitting...');
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, text }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setName('');
      setText('');
      report('Submitted!');
      await loadFeedback();
    } catch (err) {
      report(`Submission failed: ${err.message}`, true);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    // Authorization is enforced server-side; the admin supplies the key here.
    const key = window.prompt('Enter the admin key to delete this feedback:');
    if (!key) return;
    try {
      const res = await fetch('/api/feedback', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({ id }),
      });
      if (res.status === 403) {
        report('Delete failed: invalid admin key.', true);
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      report('Feedback deleted.');
      await loadFeedback();
    } catch (err) {
      report(`Delete failed: ${err.message}`, true);
    }
  }

  return (
    <div>
      <h2>Submit Feedback</h2>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxWidth: '500px' }}>
        <label htmlFor="fb-name">Your name</label>
        <input
          id="fb-name"
          type="text"
          placeholder="Your name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={100}
          style={{ padding: '0.5rem', fontSize: '1rem' }}
        />
        <label htmlFor="fb-text">Your feedback</label>
        <textarea
          id="fb-text"
          placeholder="Your feedback"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          maxLength={2000}
          style={{ padding: '0.5rem', fontSize: '1rem' }}
        />
        <button type="submit" disabled={submitting} style={{ padding: '0.5rem 1rem', cursor: 'pointer' }}>
          {submitting ? 'Submitting...' : 'Submit'}
        </button>
        {status && (
          <p role="status" aria-live="polite" style={{ color: isError ? '#c00' : 'green' }}>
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
            {/* Rendered as plain text — never as raw HTML. */}
            <p>{item.text}</p>
            <button
              onClick={() => handleDelete(item.id)}
              style={{ background: '#c00', color: '#fff', border: 'none', padding: '0.25rem 0.75rem', cursor: 'pointer', borderRadius: '3px' }}
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
