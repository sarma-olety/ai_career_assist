// ============================================================
// components/LoadingScreen.jsx
// ============================================================
// Animated loading overlay shown during resume analysis.

import React, { useState, useEffect } from 'react';

const STEPS = [
  { icon: '📄', text: 'Extracting text from PDF...', duration: 1500 },
  { icon: '🔍', text: 'Identifying your skills...', duration: 1800 },
  { icon: '🌐', text: 'Fetching live job listings...', duration: 2200 },
  { icon: '📊', text: 'Calculating match scores...', duration: 1600 },
  { icon: '🤖', text: 'Running AI analysis...', duration: 2500 },
  { icon: '✨', text: 'Generating recommendations...', duration: 1000 },
];

export default function LoadingScreen() {
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState([]);

  useEffect(() => {
    let stepIndex = 0;

    const advance = () => {
      if (stepIndex >= STEPS.length - 1) return;

      const delay = STEPS[stepIndex].duration;
      setTimeout(() => {
        setCompletedSteps((prev) => [...prev, stepIndex]);
        stepIndex++;
        setCurrentStep(stepIndex);
        advance();
      }, delay);
    };

    advance();
  }, []);

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 100,
      background: 'rgba(6, 6, 12, 0.92)',
      backdropFilter: 'blur(12px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      animation: 'fadeIn 0.3s ease',
    }}>
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-lg)',
        padding: '40px',
        width: '100%', maxWidth: '420px',
        margin: '0 20px',
        boxShadow: '0 40px 80px rgba(0,0,0,0.6)',
      }}>
        {/* Title */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ fontSize: '40px', marginBottom: '12px' }}>🚀</div>
          <h2 style={{
            fontFamily: "'Syne', sans-serif",
            fontWeight: 800, fontSize: '20px',
            background: 'linear-gradient(90deg, var(--accent), #ffd700)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            marginBottom: '6px',
          }}>
            Analyzing Your Resume
          </h2>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            Running full AI-powered analysis pipeline...
          </p>
        </div>

        {/* Steps */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '28px' }}>
          {STEPS.map((step, i) => {
            const isCompleted = completedSteps.includes(i);
            const isCurrent = currentStep === i;

            return (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', gap: '12px',
                padding: '10px 14px',
                borderRadius: 'var(--radius)',
                background: isCompleted
                  ? 'var(--green-dim)'
                  : isCurrent
                  ? 'var(--accent-glow)'
                  : 'var(--bg-base)',
                border: `1px solid ${
                  isCompleted ? 'rgba(0,229,155,0.2)'
                  : isCurrent ? 'var(--accent-border)'
                  : 'var(--border)'
                }`,
                transition: 'all 0.3s ease',
                opacity: i > currentStep ? 0.4 : 1,
              }}>
                {/* Icon / status */}
                <div style={{
                  width: '28px', height: '28px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '16px', flexShrink: 0,
                }}>
                  {isCompleted ? '✅' : isCurrent ? (
                    <div style={{
                      width: '16px', height: '16px',
                      border: '2px solid var(--accent)',
                      borderTopColor: 'transparent',
                      borderRadius: '50%',
                      animation: 'spin 0.8s linear infinite',
                    }} />
                  ) : step.icon}
                </div>

                {/* Text */}
                <span style={{
                  fontSize: '13px',
                  color: isCompleted
                    ? 'var(--green)'
                    : isCurrent
                    ? 'var(--accent)'
                    : 'var(--text-muted)',
                  fontWeight: isCurrent ? 600 : 400,
                  fontFamily: isCurrent ? "'Syne', sans-serif" : 'inherit',
                }}>
                  {step.text}
                </span>
              </div>
            );
          })}
        </div>

        {/* Progress bar */}
        <div style={{
          height: '4px',
          background: 'rgba(255,255,255,0.06)',
          borderRadius: '2px', overflow: 'hidden',
        }}>
          <div style={{
            height: '100%',
            width: `${((completedSteps.length) / STEPS.length) * 100}%`,
            background: 'linear-gradient(90deg, var(--accent), #ffd700)',
            borderRadius: '2px',
            transition: 'width 0.6s ease',
          }} />
        </div>

        <p style={{
          textAlign: 'center', marginTop: '12px',
          fontSize: '12px', color: 'var(--text-muted)',
          fontFamily: "'JetBrains Mono', monospace",
        }}>
          {Math.round((completedSteps.length / STEPS.length) * 100)}% complete
        </p>
      </div>
    </div>
  );
}
