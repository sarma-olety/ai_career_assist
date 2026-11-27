// ============================================================
// components/SkillBadges.jsx
// ============================================================
// Displays extracted resume skills as styled badges.

import React from 'react';

// Color per skill category
const CATEGORY_COLORS = {
  'Programming Languages': { bg: 'rgba(240,165,0,0.12)', border: 'rgba(240,165,0,0.35)', text: '#f0a500' },
  'Web Frontend': { bg: 'rgba(0,212,255,0.1)', border: 'rgba(0,212,255,0.3)', text: '#00d4ff' },
  'Web Backend': { bg: 'rgba(139,92,246,0.12)', border: 'rgba(139,92,246,0.3)', text: '#a78bfa' },
  'Databases': { bg: 'rgba(251,146,60,0.1)', border: 'rgba(251,146,60,0.3)', text: '#fb923c' },
  'Cloud & DevOps': { bg: 'rgba(34,197,94,0.1)', border: 'rgba(34,197,94,0.3)', text: '#4ade80' },
  'AI & Machine Learning': { bg: 'rgba(236,72,153,0.1)', border: 'rgba(236,72,153,0.3)', text: '#f472b6' },
  'Mobile': { bg: 'rgba(251,191,36,0.1)', border: 'rgba(251,191,36,0.3)', text: '#fbbf24' },
  'Tools & Practices': { bg: 'rgba(148,163,184,0.1)', border: 'rgba(148,163,184,0.3)', text: '#94a3b8' },
  'Data & Analytics': { bg: 'rgba(99,102,241,0.1)', border: 'rgba(99,102,241,0.3)', text: '#818cf8' },
  'Security': { bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.3)', text: '#f87171' },
  'default': { bg: 'rgba(255,255,255,0.06)', border: 'rgba(255,255,255,0.14)', text: '#8888aa' },
};

export default function SkillBadges({ skills, missingSkills = [], label = 'Skills' }) {
  if (!skills || skills.length === 0) return null;

  const isMissing = missingSkills.length > 0;

  return (
    <div>
      {label && (
        <p style={{
          fontSize: '11px',
          fontFamily: "'JetBrains Mono', monospace",
          color: 'var(--text-muted)',
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
          marginBottom: '10px'
        }}>
          {label}
        </p>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
        {skills.map((skill, i) => {
          const colors = isMissing
            ? { bg: 'var(--red-dim)', border: 'rgba(255,77,109,0.3)', text: 'var(--red)' }
            : CATEGORY_COLORS['default'];

          return (
            <span
              key={i}
              style={{
                padding: '3px 10px',
                borderRadius: '20px',
                fontSize: '12px',
                fontFamily: "'JetBrains Mono', monospace",
                fontWeight: 500,
                background: colors.bg,
                border: `1px solid ${colors.border}`,
                color: colors.text,
                whiteSpace: 'nowrap',
              }}
            >
              {isMissing ? '✗ ' : ''}{skill}
            </span>
          );
        })}
      </div>
    </div>
  );
}

// Variant with category-colored badges (for resume skills overview)
export function CategorizedSkillBadges({ skills }) {
  if (!skills || skills.length === 0) return null;

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
      {skills.map((skill, i) => {
        const colors = CATEGORY_COLORS['default'];
        return (
          <span
            key={i}
            style={{
              padding: '4px 12px',
              borderRadius: '20px',
              fontSize: '12px',
              fontFamily: "'JetBrains Mono', monospace",
              fontWeight: 500,
              background: colors.bg,
              border: `1px solid ${colors.border}`,
              color: colors.text,
              animation: `fadeIn 0.3s ease ${Math.min(i * 0.03, 0.8)}s both`,
            }}
          >
            {skill}
          </span>
        );
      })}
    </div>
  );
}
