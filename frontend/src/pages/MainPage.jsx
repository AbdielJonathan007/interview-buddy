import { useState, useEffect } from 'react';
import { useUnifiedAuth } from '../auth/useUnifiedAuth';
import ResumeUpload from '../components/ResumeUpload';
import JobPostingInput from '../components/JobPostingInput';
import QuestionsDisplay from '../components/QuestionsDisplay';
import '../styles/MainPage.css';

const API_ENDPOINT = import.meta.env.VITE_API_ENDPOINT || '/api';

function MainPage() {
  const auth = useUnifiedAuth();

  const [resume, setResume] = useState(null);
  const [resumeText, setResumeText] = useState('');
  const [jobUrl, setJobUrl] = useState('');
  const [jobText, setJobText] = useState('');
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Token derived from auth.user
  const token = auth.user?.id_token || null;

  const handleResumeUpload = async (file) => {
    setResume(file);
    setError('');
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(`${API_ENDPOINT}/analyze-resume`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to analyze resume');
      }

      const data = await response.json();
      setResumeText(data.text);
    } catch (err) {
      setError('Error uploading resume: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleJobUrlSubmit = async (url) => {
    setJobUrl(url);
    setError('');
    setLoading(true);

    try {
      const response = await fetch(`${API_ENDPOINT}/analyze-url`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ url }),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch job posting');
      }

      const data = await response.json();
      setJobText(data.text);
    } catch (err) {
      setError('Error fetching job posting: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateQuestions = async () => {
    if (!resumeText || !jobText) {
      setError('Please upload resume and job posting first');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const response = await fetch(`${API_ENDPOINT}/generate-questions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          resumeText,
          jobText,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate questions');
      }

      const data = await response.json();
      setQuestions(data.questions);
    } catch (err) {
      setError('Error generating questions: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadPreviousQuestions = async () => {
    setError('');
    setLoading(true);

    try {
      const response = await fetch(`${API_ENDPOINT}/questions`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to load questions');
      }

      const data = await response.json();
      setQuestions(data.questions);
    } catch (err) {
      setError('Error loading questions: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = () => {
    // Use react-oidc-context's built-in signoutRedirect for proper OIDC logout
    auth.signoutRedirect();
  };

  if (auth.isLoading) {
    return <div className="main-page"><p>Loading...</p></div>;
  }

  if (auth.error) {
    return <div className="main-page"><p>Error: {auth.error.message}</p></div>;
  }

  if (!auth.isAuthenticated) {
    return (
      <div className="main-page">
        <div className="login-prompt">
          <h1>Please sign in</h1>
          <button onClick={() => auth.signinRedirect()}>Sign In</button>
          <button onClick={() => auth.signinRedirect({ extraQueryParams: { identity_provider: 'Google' } })}>
            Sign In with Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="main-page">
      <header className="header">
        <h1>Interview Buddy</h1>
        <div className="user-section">
          <span className="user-email">{auth.user?.profile.email}</span>
          <button className="logout-btn" onClick={handleSignOut}>Logout</button>
        </div>
      </header>

      <main className="main-content">
        <div className="input-section">
          <div className="input-panel">
            <h2>1. Upload Resume</h2>
            <ResumeUpload onUpload={handleResumeUpload} loading={loading} />
            {resumeText && <p className="success">✓ Resume processed</p>}
          </div>

          <div className="input-panel">
            <h2>2. Job Posting</h2>
            <JobPostingInput onSubmit={handleJobUrlSubmit} loading={loading} />
            {jobText && <p className="success">✓ Job posting fetched</p>}
          </div>

          <div className="input-panel action-panel">
            <button
              className="generate-btn"
              onClick={handleGenerateQuestions}
              disabled={loading || !resumeText || !jobText}
            >
              {loading ? 'Generating...' : 'Generate Interview Questions'}
            </button>
            <button
              className="history-btn"
              onClick={handleLoadPreviousQuestions}
              disabled={loading}
            >
              {loading ? 'Loading...' : 'Load Previous Questions'}
            </button>
          </div>
        </div>

        {error && <div className="error-message">{error}</div>}

        {questions.length > 0 && (
          <div className="output-section">
            <h2>Generated Questions</h2>
            <QuestionsDisplay questions={questions} />
          </div>
        )}
      </main>
    </div>
  );
}

export default MainPage;
