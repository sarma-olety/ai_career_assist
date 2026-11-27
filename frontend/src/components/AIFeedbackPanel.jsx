// ============================================================
// components/AIFeedbackPanel.jsx
// ============================================================
// Displays the Groq-generated resume analysis: ATS score,
// strengths, weaknesses, improved bullets, and career outlook.

import React, { useState } from 'react';

// ATS Score gauge
function ATSGauge({ score }) {
  const color =
    score >= 80 ? 'var(--green)' :
    score >= 60 ? 'var(--accent)' :
    score >= 40 ? 'var(--orange)' :
    'var(--red)';

  const label =
    score >= 80 ? 'Excellent' :
    score >= 60 ? 'Good' :
    score >= 40 ? 'Fair' :
    'Needs Work';

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      padding: '24px',
      background: 'var(--bg-base)',
      borderRadius: 'var(--radius-lg)',
      border: `1px solid ${color}40`,
      minWidth: '160px',
    }}>
      {/* Score number */}
      <div style={{
        fontFamily: "'Syne', sans-serif",
        fontWeight: 800,
        fontSize: '52px',
        color,
        lineHeight: 1,
        marginBottom: '4px',
      }}>
        {score}
      </div>
      <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: "'JetBrains Mono', monospace", marginBottom: '8px' }}>
        / 100
      </div>
      {/* Bar */}
      <div style={{
        width: '100%', height: '6px',
        background: 'rgba(255,255,255,0.08)',
        borderRadius: '3px', overflow: 'hidden',
        marginBottom: '8px',
      }}>
        <div style={{
          width: `${score}%`, height: '100%',
          background: color,
          borderRadius: '3px',
          transition: 'width 1.2s ease',
        }} />
      </div>
      <span style={{
        fontFamily: "'Syne', sans-serif",
        fontWeight: 700, fontSize: '13px',
        color,
      }}>{label}</span>
      <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>ATS Score</span>
    </div>
  );
}

// A section card (strengths / weaknesses / bullets)
function FeedbackSection({ title, icon, items = [], accent = 'var(--text-secondary)', bgColor }) {
  return (
    <div style={{
      padding: '18px',
      background: bgColor || 'var(--bg-base)',
      borderRadius: 'var(--radius)',
      border: '1px solid var(--border)',
    }}>
      <p style={{
        fontFamily: "'Syne', sans-serif",
        fontWeight: 700, fontSize: '14px',
        color: accent,
        marginBottom: '12px',
        display: 'flex', alignItems: 'center', gap: '8px',
      }}>
        <span>{icon}</span> {title}
      </p>
      <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {items.map((item, i) => (
          <li key={i} style={{
            fontSize: '13px', color: 'var(--text-secondary)',
            lineHeight: 1.55,
            display: 'flex', gap: '8px', alignItems: 'flex-start',
          }}>
            <span style={{ color: accent, flexShrink: 0, marginTop: '1px' }}>›</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AIFeedbackPanel({ feedback }) {
  const [activeTab, setActiveTab] = useState('overview');

  if (!feedback) return null;

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'bullets', label: 'Resume Bullets' },
    { id: 'outlook', label: 'Career Outlook' },
  ];

  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius-lg)',
      overflow: 'hidden',
      animation: 'fadeInUp 0.4s ease',
    }}>
      {/* Header */}
      <div style={{
        padding: '18px 22px',
        borderBottom: '1px solid var(--border)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        background: 'linear-gradient(135deg, rgba(240,165,0,0.05), transparent)',
      }}>
        <div>
          <h2 style={{
            fontFamily: "'Syne', sans-serif",
            fontWeight: 800, fontSize: '18px',
            background: 'linear-gradient(90deg, var(--accent), #ffd700)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          }}>
            🤖 AI Resume Analysis
          </h2>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
            Powered by Groq · Expert HR recruiter perspective
          </p>
        </div>
      </div>

      {/* Tab navigation */}
      <div style={{
        display: 'flex', borderBottom: '1px solid var(--border)',
        padding: '0 22px',
      }}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '12px 16px',
              fontFamily: "'Syne', sans-serif",
              fontWeight: 600, fontSize: '13px',
              color: activeTab === tab.id ? 'var(--accent)' : 'var(--text-muted)',
              borderBottom: activeTab === tab.id ? '2px solid var(--accent)' : '2px solid transparent',
              transition: 'all 0.2s',
              marginBottom: '-1px',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div style={{ padding: '22px' }}>
        {activeTab === 'overview' && (
          <div style={{ animation: 'fadeIn 0.25s ease' }}>
            {/* ATS + summary row */}
            <div style={{ display: 'flex', gap: '20px', marginBottom: '20px', flexWrap: 'wrap' }}>
              <ATSGauge score={feedback.atsScore} />
              <div style={{ flex: 1, minWidth: '200px' }}>
                <p style={{
                  fontSize: '11px', fontFamily: "'JetBrains Mono', monospace",
                  color: 'var(--text-muted)', textTransform: 'uppercase',
                  letterSpacing: '0.1em', marginBottom: '8px',
                }}>
                  ATS Analysis
                </p>
                <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  {feedback.atsSummary}
                </p>

                {feedback.topRecommendation && (
                  <div style={{
                    marginTop: '14px', padding: '12px 16px',
                    background: 'var(--accent-glow)',
                    borderRadius: 'var(--radius-sm)',
                    borderLeft: '3px solid var(--accent)',
                  }}>
                    <p style={{
                      fontSize: '11px', fontFamily: "'JetBrains Mono', monospace",
                      color: 'var(--accent)', textTransform: 'uppercase',
                      letterSpacing: '0.08em', marginBottom: '6px',
                    }}>
                      Top Recommendation
                    </p>
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      {feedback.topRecommendation}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Strengths + Weaknesses grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
              <FeedbackSection
                title="Strengths"
                icon="✅"
                items={feedback.strengths}
                accent="var(--green)"
                bgColor="var(--green-dim)"
              />
              <FeedbackSection
                title="Areas to Improve"
                icon="⚠️"
                items={feedback.weaknesses}
                accent="var(--orange)"
                bgColor="rgba(255,140,66,0.06)"
              />
            </div>

            {/* Missing skills explanation */}
            {feedback.missingSkillsExplained && (
              <div style={{
                marginTop: '14px', padding: '16px',
                background: 'var(--red-dim)',
                borderRadius: 'var(--radius)',
                border: '1px solid rgba(255,77,109,0.2)',
              }}>
                <p style={{
                  fontSize: '11px', fontFamily: "'JetBrains Mono', monospace",
                  color: 'var(--red)', textTransform: 'uppercase',
                  letterSpacing: '0.08em', marginBottom: '8px',
                }}>
                  🔍 Missing Skills Deep Dive
                </p>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  {feedback.missingSkillsExplained}
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'bullets' && (
          <div style={{ animation: 'fadeIn 0.25s ease' }}>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
              These AI-improved bullet points are more impactful, quantified, and ATS-optimized.
              Copy and adapt them for your resume.
            </p>
            {(feedback.improvedBullets || []).length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
                No improved bullets generated.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {feedback.improvedBullets.map((bullet, i) => (
                  <div key={i} style={{
                    padding: '14px 16px',
                    background: 'var(--bg-base)',
                    borderRadius: 'var(--radius)',
                    border: '1px solid var(--border)',
                    borderLeft: '3px solid var(--cyan)',
                    display: 'flex', gap: '12px', alignItems: 'flex-start',
                  }}>
                    <span style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      color: 'var(--cyan)', fontSize: '11px', flexShrink: 0, marginTop: '2px',
                    }}>
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <p style={{ fontSize: '14px', color: 'var(--text-primary)', lineHeight: 1.55 }}>
                      {bullet}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'outlook' && (
          <div style={{ animation: 'fadeIn 0.25s ease' }}>
            {feedback.careerOutlook ? (
              <div style={{
                padding: '24px',
                background: 'var(--bg-base)',
                borderRadius: 'var(--radius-lg)',
                border: '1px solid var(--cyan-border)',
                position: 'relative', overflow: 'hidden',
              }}>
                <div style={{
                  position: 'absolute', top: '-30px', right: '-30px',
                  width: '120px', height: '120px',
                  background: 'var(--cyan-dim)',
                  borderRadius: '50%', filter: 'blur(40px)',
                }} />
                <p style={{
                  fontSize: '11px', fontFamily: "'JetBrains Mono', monospace",
                  color: 'var(--cyan)', textTransform: 'uppercase',
                  letterSpacing: '0.1em', marginBottom: '12px',
                }}>
                  🔭 Career Trajectory
                </p>
                <p style={{
                  fontSize: '15px', color: 'var(--text-primary)',
                  lineHeight: 1.7, position: 'relative',
                }}>
                  {feedback.careerOutlook}
                </p>
              </div>
            ) : (
              <p style={{ color: 'var(--text-muted)' }}>Career outlook unavailable.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
