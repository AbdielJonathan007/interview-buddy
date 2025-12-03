import { useState } from 'react';
import '../styles/QuestionsDisplay.css';

function QuestionsDisplay({ questions }) {
  const [expandedIdx, setExpandedIdx] = useState(null);

  const toggleExpand = (idx) => {
    setExpandedIdx(expandedIdx === idx ? null : idx);
  };

  return (
    <div className="questions-display">
      {questions.map((q, idx) => (
        <div key={idx} className="question-card">
          <div
            className="question-header"
            onClick={() => toggleExpand(idx)}
          >
            <span className="question-number">Q{idx + 1}</span>
            <span className="question-text">{q.question || q}</span>
            <span className="expand-icon">
              {expandedIdx === idx ? '−' : '+'}
            </span>
          </div>
          {expandedIdx === idx && (
            <div className="question-details">
              {q.hint && <p><strong>Hint:</strong> {q.hint}</p>}
              {q.suggested_answer && (
                <p><strong>Suggested Answer:</strong> {q.suggested_answer}</p>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export default QuestionsDisplay;
