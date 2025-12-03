import { useRef } from 'react';
import '../styles/ResumeUpload.css';

function ResumeUpload({ onUpload, loading }) {
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type === 'application/pdf') {
        onUpload(file);
      } else {
        alert('Please upload a PDF file');
      }
    }
  };

  return (
    <div className="resume-upload">
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf"
        onChange={handleFileChange}
        disabled={loading}
        style={{ display: 'none' }}
      />
      <button
        onClick={() => fileInputRef.current?.click()}
        disabled={loading}
        className="upload-button"
      >
        {loading ? 'Uploading...' : 'Upload PDF Resume'}
      </button>
    </div>
  );
}

export default ResumeUpload;
