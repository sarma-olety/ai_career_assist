// ============================================================
// App.js - AI Career Assistant Main Application
// ============================================================
// Orchestrates the full app: upload → analyze → display results.
// Sections: Header, Upload, Skills, AI Feedback, Jobs, Chat, Download.

import React, { useState, useRef } from 'react';
import axios from 'axios';

import ResumeUploader from './components/ResumeUploader';
import { CategorizedSkillBadges } from './components/SkillBadges';
import JobCard from './components/JobCard';
import AIFeedbackPanel from './components/AIFeedbackPanel';
import ChatAssistant from './components/ChatAssistant';
import LoadingScreen from './components/LoadingScreen';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

// ── Small reusable section wrapper ───────────────────────────
function Section({ title, subtitle, children, id }) {
  return (
    <section id={id} style={{ marginBottom: '40px', animation: 'fadeInUp 0.5s ease' }}>
      <div style={{ marginBottom: '18px' }}>
        <h2 style={{
          fontFamily: "'Syne', sans-serif",
          fontWeight: 800, fontSize: '20px',
          color: 'var(--text-primary)',
          marginBottom: '4px',
        }}>
          {title}
        </h2>
        {subtitle && (
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{subtitle}</p>
        )}
      </div>
      {children}
    </section>
  );
}

// ── Stat chip ────────────────────────────────────────────────
function StatChip({ label, value, accent }) {
  return (
    <div style={{
      padding: '14px 20px',
      background: 'var(--bg-card)',
      border: `1px solid ${accent}40`,
      borderRadius: 'var(--radius)',
      textAlign: 'center',
      minWidth: '100px',
    }}>
      <div style={{
        fontFamily: "'Syne', sans-serif",
        fontWeight: 800, fontSize: '26px',
        color: accent,
        lineHeight: 1,
      }}>
        {value}
      </div>
      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
        {label}
      </div>
    </div>
  );
}

export default function App() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);
  const [isDownloading, setIsDownloading] = useState(false);
  // Optional: a job description to calculate the ATS score against
  const [jobDescription, setJobDescription] = useState('');
  const resultsRef = useRef(null);

  // ── Handle file selection ──────────────────────────────────
  const handleFileSelect = (file) => {
    setSelectedFile(file);
    setResults(null);
    setError(null);
  };

  // ── Submit resume for analysis ─────────────────────────────
  const handleAnalyze = async () => {
    if (!selectedFile) {
      setError('Please select a PDF resume file first.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setResults(null);

    try {
      const formData = new FormData();
      formData.append('resume', selectedFile);
      if (jobDescription.trim()) {
        formData.append('jobDescription', jobDescription.trim());
      }

      const response = await axios.post(`${API_BASE}/analyze`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 90000, // 90s timeout for AI processing
      });

      setResults(response.data);

      // Scroll to results after a short delay
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 200);
    } catch (err) {
      const message =
        err.response?.data?.error ||
        (err.code === 'ECONNABORTED'
          ? 'Request timed out. The AI analysis takes up to 30 seconds.'
          : 'Failed to connect to the backend. Is the server running on port 5000?');
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  // ── Download analysis report ───────────────────────────────
  const handleDownload = async () => {
    if (!results) return;
    setIsDownloading(true);

    try {
      const response = await axios.post(
        `${API_BASE}/download`,
        {
          resumeSkills: results.resumeSkills,
          topJobs: results.topJobs,
          jobSource: results.jobSource,
          aiFeedback: results.aiFeedback,
          ats: results.ats,
          fileName: results.fileName,
        },
        { responseType: 'blob' }
      );

      // Trigger browser download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `career-analysis-${Date.now()}.txt`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError('Failed to generate download. Please try again.');
    } finally {
      setIsDownloading(false);
    }
  };

  // ── Average match score ────────────────────────────────────
  const avgMatch = results?.topJobs?.length
    ? Math.round(
        results.topJobs.reduce((sum, j) => sum + j.matchScore, 0) /
          results.topJobs.length
      )
    : 0;

  return (
    <div style={{ minHeight: '100vh' }}>
      {/* Loading overlay */}
      {isLoading && <LoadingScreen />}

      {/* ── HEADER ─────────────────────────────────────────── */}
      <header style={{
        borderBottom: '1px solid var(--border)',
        background: 'rgba(6,6,12,0.85)',
        backdropFilter: 'blur(20px)',
        position: 'sticky', top: 0, zIndex: 50,
        padding: '0 24px',
      }}>
        <div style={{
          maxWidth: '1100px', margin: '0 auto',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          height: '60px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '32px', height: '32px', borderRadius: '8px',
              background: 'var(--accent)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '16px',
            }}>
              🎯
            </div>
            <div>
              <span style={{
                fontFamily: "'Syne', sans-serif",
                fontWeight: 800, fontSize: '17px',
                color: 'var(--text-primary)',
              }}>
                CareerAI
              </span>
              <span style={{
                fontSize: '11px', color: 'var(--text-muted)',
                fontFamily: "'JetBrains Mono', monospace",
                marginLeft: '8px',
              }}>
                Resume Intelligence
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <span style={{
              fontSize: '11px', color: 'var(--text-muted)',
              fontFamily: "'JetBrains Mono', monospace",
            }}>
              Powered by Groq + Adzuna
            </span>
          </div>
        </div>
      </header>

      {/* ── HERO / UPLOAD SECTION ───────────────────────────── */}
      <div style={{
        background: 'linear-gradient(180deg, rgba(240,165,0,0.04) 0%, transparent 100%)',
        borderBottom: '1px solid var(--border)',
        padding: '48px 24px',
      }}>
        <div style={{ maxWidth: '680px', margin: '0 auto', textAlign: 'center' }}>
          {/* Hero text */}
          <div style={{
            display: 'inline-block',
            padding: '4px 14px',
            background: 'var(--accent-glow)',
            border: '1px solid var(--accent-border)',
            borderRadius: '20px',
            marginBottom: '20px',
            fontSize: '12px',
            color: 'var(--accent)',
            fontFamily: "'JetBrains Mono', monospace",
            letterSpacing: '0.06em',
          }}>
            ✦ AI-POWERED RESUME INTELLIGENCE
          </div>

          <h1 style={{
            fontFamily: "'Syne', sans-serif",
            fontWeight: 800,
            fontSize: 'clamp(28px, 5vw, 46px)',
            lineHeight: 1.1,
            marginBottom: '16px',
          }}>
            Match Your Resume to{' '}
            <span style={{
              background: 'linear-gradient(90deg, var(--accent), #ffd700)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            }}>
              Dream Jobs
            </span>
          </h1>

          <p style={{
            fontSize: '15px', color: 'var(--text-secondary)',
            lineHeight: 1.7, maxWidth: '500px', margin: '0 auto 32px',
          }}>
            Upload your resume. Get instant skill extraction, real job matches,
            AI-powered feedback, and an ATS score — in under 30 seconds.
          </p>

          {/* Upload card */}
          <div style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-lg)',
            padding: '28px',
            textAlign: 'left',
            boxShadow: 'var(--shadow-card)',
          }}>
            <ResumeUploader
              onFileSelect={handleFileSelect}
              selectedFile={selectedFile}
              isLoading={isLoading}
            />

            {/* Optional job description for the ATS score */}
            <div style={{ marginTop: '18px' }}>
              <label
                htmlFor="job-description"
                style={{
                  display: 'block', marginBottom: '6px',
                  fontSize: '12px', fontFamily: "'JetBrains Mono', monospace",
                  color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em',
                }}
              >
                Job description <span style={{ textTransform: 'none' }}>(optional)</span>
              </label>
              <textarea
                id="job-description"
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                disabled={isLoading}
                rows={4}
                placeholder="Paste a job posting to score your resume against that exact job. Leave empty to score against your top matched jobs."
                style={{
                  width: '100%', boxSizing: 'border-box', resize: 'vertical',
                  padding: '12px 14px', fontSize: '13px', lineHeight: 1.5,
                  fontFamily: 'inherit', color: 'var(--text-primary)',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)',
                  outline: 'none',
                }}
              />
            </div>

            {/* Error message */}
            {error && (
              <div style={{
                marginTop: '16px', padding: '12px 16px',
                background: 'var(--red-dim)',
                border: '1px solid rgba(255,77,109,0.3)',
                borderRadius: 'var(--radius-sm)',
                fontSize: '13px', color: 'var(--red)',
                display: 'flex', gap: '8px', alignItems: 'flex-start',
              }}>
                <span>⚠️</span>
                <span>{error}</span>
              </div>
            )}

            {/* Analyze button */}
            <button
              onClick={handleAnalyze}
              disabled={!selectedFile || isLoading}
              style={{
                width: '100%',
                marginTop: '16px',
                padding: '14px',
                background: selectedFile && !isLoading
                  ? 'linear-gradient(135deg, var(--accent), #c47d00)'
                  : 'rgba(255,255,255,0.06)',
                color: selectedFile && !isLoading ? '#000' : 'var(--text-muted)',
                borderRadius: 'var(--radius)',
                fontFamily: "'Syne', sans-serif",
                fontWeight: 800, fontSize: '15px',
                letterSpacing: '-0.01em',
                cursor: selectedFile && !isLoading ? 'pointer' : 'not-allowed',
                transition: 'all 0.2s',
                border: 'none',
              }}
              onMouseEnter={(e) => {
                if (selectedFile && !isLoading) e.target.style.opacity = '0.9';
              }}
              onMouseLeave={(e) => { e.target.style.opacity = '1'; }}
            >
              {isLoading ? '⏳ Analyzing...' : '🚀 Analyze My Resume'}
            </button>
          </div>

          {/* Feature pills */}
          <div style={{
            display: 'flex', justifyContent: 'center', flexWrap: 'wrap',
            gap: '8px', marginTop: '20px',
          }}>
            {['Skill Extraction', 'Job Matching', 'ATS Score', 'AI Feedback', 'Chat Assistant'].map((f) => (
              <span key={f} style={{
                padding: '4px 12px',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid var(--border)',
                borderRadius: '20px',
                fontSize: '12px', color: 'var(--text-muted)',
              }}>
                {f}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ── RESULTS SECTIONS ────────────────────────────────── */}
      {results && (
        <div ref={resultsRef} style={{ maxWidth: '1100px', margin: '0 auto', padding: '48px 24px' }}>

          {/* ── STATS ROW ───────────────────────────────────── */}
          <div style={{
            display: 'flex', gap: '12px', flexWrap: 'wrap',
            marginBottom: '40px', animation: 'fadeInUp 0.4s ease',
          }}>
            <StatChip label="Skills Found" value={results.resumeSkills.length} accent="var(--accent)" />
            <StatChip label="Jobs Matched" value={results.topJobs.length} accent="var(--cyan)" />
            <StatChip label="Avg Match" value={`${avgMatch}%`} accent="var(--green)" />
            <StatChip label="ATS Score" value={results.aiFeedback?.atsScore ?? 'N/A'} accent="#a78bfa" />

            {/* Download button in stats row */}
            <div style={{ marginLeft: 'auto', alignSelf: 'center' }}>
              <button
                onClick={handleDownload}
                disabled={isDownloading}
                style={{
                  padding: '12px 22px',
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)',
                  color: 'var(--text-primary)',
                  fontFamily: "'Syne', sans-serif",
                  fontWeight: 700, fontSize: '13px',
                  display: 'flex', alignItems: 'center', gap: '8px',
                  cursor: isDownloading ? 'wait' : 'pointer',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--accent-border)';
                  e.currentTarget.style.color = 'var(--accent)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border)';
                  e.currentTarget.style.color = 'var(--text-primary)';
                }}
              >
                <span>{isDownloading ? '⏳' : '⬇️'}</span>
                {isDownloading ? 'Generating...' : 'Download Report'}
              </button>
            </div>
          </div>

          {/* Two-column layout: left = analysis, right = chat */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 420px)',
            gap: '32px',
            alignItems: 'start',
          }}>
            {/* ── LEFT COLUMN ─────────────────────────────── */}
            <div>
              {/* Extracted Skills */}
              <Section
                id="skills"
                title="📌 Extracted Skills"
                subtitle={`Found ${results.resumeSkills.length} technical skills in your resume`}
              >
                <div style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '20px',
                }}>
                  <CategorizedSkillBadges skills={results.resumeSkills} />
                </div>
              </Section>

              {/* AI Feedback */}
              <Section
                id="ai-feedback"
                title="🤖 AI Resume Analysis"
                subtitle="Expert HR recruiter feedback powered by Groq"
              >
                <AIFeedbackPanel feedback={results.aiFeedback} ats={results.ats} />
              </Section>

              {/* Job Matches */}
              <Section
                id="jobs"
                title="💼 Top Job Matches"
                subtitle={
                  results.searchedRoles?.length && results.jobSource !== 'mock'
                    ? `${results.topJobs.length} jobs across the roles your resume points to: ${results.searchedRoles.map((r) => r.label).join(' · ')}`
                    : `${results.topJobs.length} roles ranked by compatibility with your skill set`
                }
              >
                {results.jobSource === 'mock' && (
                  <div style={{
                    marginBottom: '16px',
                    padding: '12px 16px',
                    background: 'rgba(240,165,0,0.08)',
                    border: '1px solid var(--accent-border)',
                    borderRadius: 'var(--radius)',
                    color: 'var(--text-secondary)',
                    fontSize: '13px',
                    lineHeight: 1.6,
                  }}>
                    ⚠️ These are <strong>sample jobs</strong>, not live listings
                    {results.jobSourceReason ? ` (${results.jobSourceReason.toLowerCase()})` : ''}.
                    Match scores are still calculated against your real skills.
                  </div>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {results.topJobs.map((job, i) => (
                    <JobCard key={job.id} job={job} rank={i + 1} />
                  ))}
                </div>
              </Section>
            </div>

            {/* ── RIGHT COLUMN: CHAT (sticky) ─────────────── */}
            <div style={{ position: 'sticky', top: '76px' }}>
              <Section
                id="chat"
                title="💬 Career Chat"
                subtitle="Ask anything about your resume, job search, or career goals"
              >
                <ChatAssistant analysis={results} />
              </Section>

              {/* Analyze another button */}
              <button
                onClick={() => {
                  setResults(null);
                  setSelectedFile(null);
                  setError(null);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                style={{
                  width: '100%',
                  padding: '12px',
                  background: 'transparent',
                  border: '1px dashed var(--border-hover)',
                  borderRadius: 'var(--radius)',
                  color: 'var(--text-muted)',
                  fontFamily: "'Syne', sans-serif",
                  fontWeight: 600, fontSize: '13px',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--accent-border)';
                  e.currentTarget.style.color = 'var(--accent)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border-hover)';
                  e.currentTarget.style.color = 'var(--text-muted)';
                }}
              >
                ↑ Analyze Another Resume
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── FOOTER ──────────────────────────────────────────── */}
      <footer style={{
        borderTop: '1px solid var(--border)',
        padding: '24px',
        textAlign: 'center',
        marginTop: results ? '0' : '80px',
      }}>
        <p style={{
          fontSize: '12px', color: 'var(--text-muted)',
          fontFamily: "'JetBrains Mono', monospace",
        }}>
          CareerAI · Built with React + Node.js + Groq · Job data from Adzuna API
        </p>
      </footer>
    </div>
  );
}
