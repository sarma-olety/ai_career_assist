// ============================================================
// components/ChatAssistant.jsx
// ============================================================
// AI career chat assistant with conversation history.

import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

// Starter prompts for new users
const GENERAL_PROMPTS = [
  'How do I optimize my resume for ATS?',
  'What skills should I learn for a backend role?',
  'How do I negotiate a better salary?',
  'Tips for a great technical interview?',
];

// Shown instead when a resume has been analyzed
const RESUME_PROMPTS = [
  'What should I fix first in my resume?',
  'Which of my matched jobs suits me best?',
  'What should I learn next to close my skill gaps?',
  'How do I raise my ATS score?',
];

// Max prior messages sent to the backend with each question
const MAX_HISTORY = 6;

/**
 * Builds a compact summary of the analysis so the assistant can give
 * advice about THIS resume. Kept small to save tokens.
 */
function buildResumeContext(analysis) {
  if (!analysis) return null;
  const fb = analysis.aiFeedback || {};
  return {
    skills: (analysis.resumeSkills || []).slice(0, 40),
    atsScore: typeof fb.atsScore === 'number' ? fb.atsScore : null,
    atsSummary: fb.atsSummary || '',
    weaknesses: (fb.weaknesses || []).slice(0, 3),
    topJobs: (analysis.topJobs || []).slice(0, 3).map((j) => ({
      title: j.title,
      company: j.company,
      matchScore: j.matchScore,
      missingSkills: (j.missingSkills || []).slice(0, 6),
    })),
  };
}

export default function ChatAssistant({ analysis = null }) {
  const resumeContext = buildResumeContext(analysis);
  const STARTER_PROMPTS = resumeContext ? RESUME_PROMPTS : GENERAL_PROMPTS;
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "👋 Hi! I'm **CareerAI**, your personal career coach.\n\nI can help you with resume tips, job search strategies, interview prep, skill recommendations, and more.\n\nWhat would you like to know?",
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  // eslint-disable-next-line no-unused-vars
  const [error, setError] = useState(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (text) => {
    const message = (text || inputValue).trim();
    if (!message || isLoading) return;

    setInputValue('');
    setError(null);

    // Add user message
    const userMsg = { role: 'user', content: message };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setIsLoading(true);

    try {
      // Prior conversation: skip the greeting, error bubbles and the current
      // message, then keep the last MAX_HISTORY messages
      const history = messages
        .slice(1)
        .filter((m) => !m.isError)
        .slice(-MAX_HISTORY)
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await axios.post(`${API_BASE}/chat`, {
        message,
        history,
        resumeContext, // null if no resume has been analyzed yet
      });

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: res.data.reply },
      ]);
    } catch (err) {
      const errorMsg =
        err.response?.data?.error ||
        'Sorry, I could not connect to the AI assistant. Is the backend running and GROQ_API_KEY set?';
      setError(errorMsg);
      // Still show an error message in chat
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: `⚠️ ${errorMsg}`, isError: true },
      ]);
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Simple markdown-like rendering (bold, bullets)
  const renderContent = (content) => {
    return content
      .split('\n')
      .map((line, i) => {
        // Bold (**text**)
        const parts = line.split(/\*\*(.*?)\*\*/g);
        const rendered = parts.map((part, j) =>
          j % 2 === 1
            ? <strong key={j} style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{part}</strong>
            : part
        );
        return (
          <span key={i}>
            {rendered}
            {i < content.split('\n').length - 1 && <br />}
          </span>
        );
      });
  };

  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius-lg)',
      display: 'flex',
      flexDirection: 'column',
      height: '520px',
      overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        padding: '16px 20px',
        borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', gap: '12px',
        background: 'linear-gradient(135deg, rgba(0,212,255,0.05), transparent)',
        flexShrink: 0,
      }}>
        <div style={{
          width: '36px', height: '36px', borderRadius: '10px',
          background: 'var(--cyan-dim)',
          border: '1px solid var(--cyan-border)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '18px',
        }}>
          🤖
        </div>
        <div>
          <h3 style={{
            fontFamily: "'Syne', sans-serif",
            fontWeight: 700, fontSize: '15px',
            color: 'var(--text-primary)',
          }}>
            CareerAI Chat
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <div style={{
              width: '6px', height: '6px', borderRadius: '50%',
              background: 'var(--green)',
              animation: 'pulse 2s infinite',
            }} />
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{resumeContext ? 'Online · knows your resume' : 'Online · Groq powered'}</span>
          </div>
        </div>
      </div>

      {/* Messages area */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '16px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}>
        {messages.map((msg, i) => (
          <div
            key={i}
            style={{
              display: 'flex',
              justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
              animation: i === messages.length - 1 ? 'fadeInUp 0.3s ease' : 'none',
            }}
          >
            {msg.role === 'assistant' && (
              <div style={{
                width: '28px', height: '28px', borderRadius: '8px',
                background: 'var(--cyan-dim)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '14px', flexShrink: 0, marginRight: '8px', alignSelf: 'flex-start',
              }}>
                🤖
              </div>
            )}
            <div style={{
              maxWidth: '80%',
              padding: '10px 14px',
              borderRadius: msg.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
              background: msg.role === 'user'
                ? 'linear-gradient(135deg, var(--accent), #c47d00)'
                : msg.isError
                ? 'var(--red-dim)'
                : 'var(--bg-surface)',
              border: msg.role === 'user'
                ? 'none'
                : `1px solid ${msg.isError ? 'rgba(255,77,109,0.3)' : 'var(--border)'}`,
              color: msg.role === 'user' ? '#000' : 'var(--text-secondary)',
              fontSize: '13px',
              lineHeight: 1.6,
            }}>
              {renderContent(msg.content)}
            </div>
          </div>
        ))}

        {/* Loading indicator */}
        {isLoading && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{
              width: '28px', height: '28px', borderRadius: '8px',
              background: 'var(--cyan-dim)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '14px',
            }}>🤖</div>
            <div style={{
              padding: '10px 16px',
              background: 'var(--bg-surface)',
              borderRadius: '16px 16px 16px 4px',
              border: '1px solid var(--border)',
              display: 'flex', gap: '4px', alignItems: 'center',
            }}>
              {[0, 1, 2].map((i) => (
                <div key={i} style={{
                  width: '6px', height: '6px', borderRadius: '50%',
                  background: 'var(--cyan)',
                  animation: `pulse 1.2s ${i * 0.2}s infinite`,
                }} />
              ))}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Starter prompts (shown when only the greeting exists) */}
      {messages.length === 1 && (
        <div style={{
          padding: '0 20px 12px',
          display: 'flex', flexWrap: 'wrap', gap: '6px', flexShrink: 0,
        }}>
          {STARTER_PROMPTS.map((prompt, i) => (
            <button
              key={i}
              onClick={() => sendMessage(prompt)}
              style={{
                padding: '5px 12px',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                borderRadius: '20px',
                color: 'var(--text-secondary)',
                fontSize: '12px',
                transition: 'all 0.15s',
              }}
              onMouseEnter={(e) => {
                e.target.style.borderColor = 'var(--cyan-border)';
                e.target.style.color = 'var(--cyan)';
              }}
              onMouseLeave={(e) => {
                e.target.style.borderColor = 'var(--border)';
                e.target.style.color = 'var(--text-secondary)';
              }}
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Input area */}
      <div style={{
        padding: '12px 20px 16px',
        borderTop: '1px solid var(--border)',
        display: 'flex', gap: '10px', alignItems: 'flex-end',
        flexShrink: 0,
      }}>
        <textarea
          ref={inputRef}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask about resume tips, job strategies, skills..."
          disabled={isLoading}
          rows={1}
          style={{
            flex: 1,
            padding: '10px 14px',
            background: 'var(--bg-input)',
            border: '1px solid var(--border)',
            borderRadius: '12px',
            color: 'var(--text-primary)',
            fontSize: '13px',
            fontFamily: 'inherit',
            resize: 'none',
            outline: 'none',
            transition: 'border-color 0.2s',
            lineHeight: 1.5,
            maxHeight: '100px',
            overflowY: 'auto',
          }}
          onFocus={(e) => e.target.style.borderColor = 'var(--cyan-border)'}
          onBlur={(e) => e.target.style.borderColor = 'var(--border)'}
        />
        <button
          onClick={() => sendMessage()}
          disabled={isLoading || !inputValue.trim()}
          style={{
            width: '42px', height: '42px', borderRadius: '12px',
            background: inputValue.trim() ? 'var(--cyan)' : 'var(--bg-surface)',
            border: `1px solid ${inputValue.trim() ? 'transparent' : 'var(--border)'}`,
            color: inputValue.trim() ? '#000' : 'var(--text-muted)',
            fontSize: '18px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'all 0.2s',
            flexShrink: 0,
          }}
        >
          {isLoading ? '⏳' : '➤'}
        </button>
      </div>
    </div>
  );
}
