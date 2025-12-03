import { useState } from 'react';
import '../styles/JobPostingInput.css';

function JobPostingInput({ onSubmit, loading }) {
  const [url, setUrl] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (url.trim()) {
      onSubmit(url);
      setUrl('');
    }
  };

  return (
    <form className="job-posting-input" onSubmit={handleSubmit}>
      <input
        type="url"
        placeholder="Enter job posting URL"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        disabled={loading}
        required
      />
      <button type="submit" disabled={loading}>
        {loading ? 'Fetching...' : 'Fetch Job Posting'}
      </button>
    </form>
  );
}

export default JobPostingInput;
