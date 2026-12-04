// ============================================================
// components/JobCard.jsx
// ============================================================
// Displays a single job match with score, missing skills, and suggestions.

import React, { useState } from 'react';
import SkillBadges from './SkillBadges';

// Circular score ring component
function ScoreRing({ score }) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  const color =
    score >= 75 ? 'var(--green)' :
    score >= 50 ? 'var(--accent)' :
    score >= 30 ? 'var(--orange)' :
    'var(--red)';

  return (
    <div style={{ position: 'relative', width: '72px', height: '72px', flexShrink: 0 }}>
      <svg width="72" height="72" viewBox="0 0 72 72">
        {/* Background circle */}
        <circle cx="36" cy="36" r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="5" />
        {/* Score arc */}
        <circle
          cx="36" cy="36" r={radius}
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          transform="rotate(-90 36 36)"
          style={{ transition: 'stroke-dashoffset 1s ease' }}
        />
      </svg>
      <div style={{
        position: 'absolute', inset: 0,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
      }}>
        <span style={{
          fontFamily: "'Syne', sans-serif",
          fontWeight: 800, fontSize: '16px', color,
          lineHeight: 1,
        }}>{score}%</span>
        <span style={{ fontSize: '9px', color: 'var(--text-muted)', marginTop: '2px' }}>match</span>
      </div>
    </div>
  );
}

export default function JobCard({ job, rank }) {
  const [expanded, setExpanded] = useState(false);

  const rankColors = ['var(--accent)', 'var(--cyan)', '#a78bfa'];
  const rankColor = rankColors[rank - 1] || 'var(--text-secondary)';

  return (
    <div
      style={{
        background: 'var(--bg-card)',
        border: `1px solid var(--border)`,
        borderRadius: 'var(--radius-lg)',
        padding: '20px',
        transition: 'all 0.2s ease',
        animation: `fadeInUp 0.4s ease ${rank * 0.08}s both`,
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.border = `1px solid var(--border-hover)`;
        e.currentTarget.style.background = 'var(--bg-card-hover)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.border = `1px solid var(--border)`;
        e.currentTarget.style.background = 'var(--bg-card)';
      }}
    >
      {/* Header row */}
      <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
        {/* Rank badge */}
        <div style={{
          width: '28px', height: '28px', borderRadius: '6px',
          background: `${rankColor}20`,
          border: `1px solid ${rankColor}50`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: "'Syne', sans-serif",
          fontWeight: 800, fontSize: '13px', color: rankColor,
          flexShrink: 0,
        }}>
          #{rank}
        </div>

        {/* Job info */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <h3 style={{
            fontFamily: "'Syne', sans-serif",
            fontWeight: 700, fontSize: '16px',
            color: 'var(--text-primary)',
            marginBottom: '4px',
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>
            {job.title}
          </h3>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
            {job.roleLabel && (
              <span style={{
                fontSize: '11px', fontFamily: "'JetBrains Mono', monospace",
                color: 'var(--cyan)', background: 'var(--cyan-dim)',
                border: '1px solid var(--cyan-border)',
                padding: '2px 8px', borderRadius: '999px',
              }}>
                🎯 {job.roleLabel}
              </span>
            )}
            <span style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
              🏢 {job.company}
            </span>
            <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
              📍 {job.location}
            </span>
            {job.salary && job.salary !== 'Not disclosed' && (
              <span style={{
                color: 'var(--green)', fontSize: '12px',
                fontFamily: "'JetBrains Mono', monospace",
              }}>
                💰 {job.salary}
              </span>
            )}
          </div>
        </div>

        {/* Score ring */}
        <ScoreRing score={job.matchScore} />
      </div>

      {/* Skills row */}
      <div style={{ marginTop: '14px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        {job.jobSkills?.length > 0 && (
          <SkillBadges
            skills={job.jobSkills.slice(0, 6)}
          />
        )}
      </div>

      {/* Missing skills */}
      {job.missingSkills?.length > 0 && (
        <div style={{
          marginTop: '12px',
          padding: '10px 14px',
          background: 'var(--red-dim)',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid rgba(255,77,109,0.2)',
        }}>
          <p style={{
            fontSize: '11px', fontFamily: "'JetBrains Mono', monospace",
            color: 'var(--red)', marginBottom: '6px',
            textTransform: 'uppercase', letterSpacing: '0.08em',
          }}>
            ⚡ Missing Skills ({job.missingSkills.length})
          </p>
          <SkillBadges skills={job.missingSkills} missingSkills={job.missingSkills} />
        </div>
      )}

      {/* Expandable suggestions */}
      {job.suggestions?.length > 0 && (
        <div style={{ marginTop: '12px' }}>
          <button
            onClick={() => setExpanded(!expanded)}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              color: 'var(--accent)', fontSize: '13px',
              fontFamily: "'Syne', sans-serif", fontWeight: 600,
              padding: '6px 0',
              transition: 'opacity 0.15s',
            }}
            onMouseEnter={(e) => e.target.style.opacity = '0.7'}
            onMouseLeave={(e) => e.target.style.opacity = '1'}
          >
            <span style={{
              display: 'inline-block',
              transform: expanded ? 'rotate(90deg)' : 'rotate(0deg)',
              transition: 'transform 0.2s',
            }}>▶</span>
            {expanded ? 'Hide' : 'Show'} Suggestions
          </button>

          {expanded && (
            <div style={{
              marginTop: '8px',
              padding: '12px 16px',
              background: 'var(--accent-glow)',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--accent-border)',
              animation: 'fadeIn 0.2s ease',
            }}>
              {job.suggestions.map((s, i) => (
                <p key={i} style={{
                  fontSize: '13px', color: 'var(--text-secondary)',
                  marginBottom: i < job.suggestions.length - 1 ? '8px' : 0,
                  lineHeight: 1.5,
                }}>
                  {s}
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Apply link */}
      {job.url && job.url !== '#' && (
        <div style={{ marginTop: '14px', textAlign: 'right' }}>
          <a
            href={job.url}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '6px',
              padding: '8px 16px',
              background: 'var(--accent)',
              color: '#000',
              borderRadius: '8px',
              fontFamily: "'Syne', sans-serif",
              fontWeight: 700, fontSize: '13px',
              textDecoration: 'none',
              transition: 'opacity 0.15s',
            }}
            onMouseEnter={(e) => e.currentTarget.style.opacity = '0.85'}
            onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
          >
            Apply Now →
          </a>
        </div>
      )}
    </div>
  );
}
