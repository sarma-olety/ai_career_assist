// ============================================================
// components/ResumeUploader.jsx
// ============================================================
// Drag-and-drop + click-to-browse PDF upload component.

import React, { useRef, useState } from 'react';

export default function ResumeUploader({ onFileSelect, selectedFile, isLoading }) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  // Handle drag events
  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type === 'application/pdf') {
      onFileSelect(file);
    } else {
      alert('Please drop a PDF file.');
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) onFileSelect(file);
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div style={{ width: '100%' }}>
      {/* Drop zone */}
      <div
        onClick={() => !isLoading && inputRef.current?.click()}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        style={{
          border: `2px dashed ${isDragging ? 'var(--accent)' : selectedFile ? 'var(--green)' : 'var(--border-hover)'}`,
          borderRadius: 'var(--radius-lg)',
          padding: '40px 24px',
          textAlign: 'center',
          cursor: isLoading ? 'not-allowed' : 'pointer',
          transition: 'all 0.25s ease',
          background: isDragging
            ? 'var(--accent-glow)'
            : selectedFile
            ? 'var(--green-dim)'
            : 'var(--bg-input)',
          transform: isDragging ? 'scale(1.01)' : 'scale(1)',
          opacity: isLoading ? 0.6 : 1,
        }}
      >
        {/* Icon */}
        <div style={{ fontSize: '42px', marginBottom: '12px' }}>
          {selectedFile ? '✅' : isDragging ? '📂' : '📄'}
        </div>

        {selectedFile ? (
          <>
            <p style={{
              fontFamily: "'Syne', sans-serif",
              fontWeight: 700,
              fontSize: '16px',
              color: 'var(--green)',
              marginBottom: '4px'
            }}>
              {selectedFile.name}
            </p>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
              {formatSize(selectedFile.size)} · PDF · Click to change
            </p>
          </>
        ) : (
          <>
            <p style={{
              fontFamily: "'Syne', sans-serif",
              fontWeight: 700,
              fontSize: '17px',
              marginBottom: '6px',
              color: isDragging ? 'var(--accent)' : 'var(--text-primary)'
            }}>
              {isDragging ? 'Drop your resume here' : 'Upload Your Resume'}
            </p>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
              Drag & drop or click to browse · PDF only · Max 5MB
            </p>
          </>
        )}
      </div>

      {/* Hidden file input */}
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        style={{ display: 'none' }}
        onChange={handleFileChange}
        disabled={isLoading}
      />
    </div>
  );
}
