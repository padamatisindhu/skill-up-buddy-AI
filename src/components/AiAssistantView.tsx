import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, Trash2 } from 'lucide-react';
import type { ChatMessage, StudentProfile } from '../types';

interface AiAssistantViewProps {
  profile: StudentProfile | null;
  targetCareer: string | null;
  messages: ChatMessage[];
  loadingChat: boolean;
  onSendMessage: (message: string) => Promise<void>;
  onClearChat: () => void;
}

const STARTER_QUESTIONS = [
  'Which programming language should I learn first for my goals?',
  'How can I prepare for college internships with no prior experience?',
  'What makes a beginner project stand out to recruiters?',
  'How do I balance skill learning alongside semester exams?',
];

function FormattedMessage({ content }: { content: string }) {
  const lines = content.split('\n');
  return (
    <div className="space-y-1.5 text-sm leading-relaxed">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }
        const isBullet = trimmed.startsWith('- ') || trimmed.startsWith('* ');
        const cleanText = isBullet ? trimmed.slice(2) : trimmed;

        // Parse simple **bold** segments safely without HTML injection
        const parts = cleanText.split(/(\*\*[^*]+\*\*)/g);
        const rendered = parts.map((part, pIdx) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={pIdx} className="font-semibold text-slate-900">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return <React.Fragment key={pIdx}>{part}</React.Fragment>;
        });

        if (isBullet) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
              <span>{rendered}</span>
            </div>
          );
        }
        return <p key={idx}>{rendered}</p>;
      })}
    </div>
  );
}

export function AiAssistantView({
  profile,
  targetCareer,
  messages,
  loadingChat,
  onSendMessage,
  onClearChat,
}: AiAssistantViewProps) {
  const [input, setInput] = useState('');
  const [validationError, setValidationError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loadingChat]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = input.trim();
    if (!clean) {
      setValidationError('Type a question before sending.');
      return;
    }
    if (clean.length > 2000) {
      setValidationError('Keep your question under 2000 characters.');
      return;
    }
    setValidationError('');
    setInput('');
    await onSendMessage(clean);
  }

  return (
    <div className="flex flex-col h-[calc(100vh-9.5rem)] min-h-[520px] bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900">AI Career Assistant</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {profile ? (
              <>
                Personalised for {profile.name} · {profile.branch} ({profile.year})
                {targetCareer ? ` · Goal: ${targetCareer}` : ''}
              </>
            ) : (
              'Ask anything about careers, programming, internships, or study plans'
            )}
          </p>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={onClearChat}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-red-700 bg-slate-50 hover:bg-red-50 border border-slate-200 rounded-lg transition-colors cursor-pointer shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Chat
          </button>
        )}
      </div>

      {/* Message Feed */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/50">
        {messages.length === 0 ? (
          <div className="max-w-xl mx-auto py-8 text-center space-y-5">
            <MessageSquare className="w-9 h-9 text-blue-600 mx-auto" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Ask Your Career Companion Anything
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Unsure what to learn next, how to get an internship, or how to debug a study block? Try one of these prompts:
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
              {STARTER_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={loadingChat}
                  onClick={() => onSendMessage(q)}
                  className="p-3.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 rounded-lg transition-colors text-left cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-xl px-4 py-3 ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white border border-slate-200 text-slate-700'
                }`}
              >
                {msg.role === 'user' ? (
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                ) : (
                  <FormattedMessage content={msg.content} />
                )}
              </div>
            </div>
          ))
        )}

        {loadingChat && (
          <div className="flex justify-start">
            <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-500">
              Thinking through a clear answer...
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Composer */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-slate-200 bg-white space-y-2">
        <div className="flex items-end gap-2">
          <textarea
            rows={2}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (validationError) setValidationError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSubmit(e);
              }
            }}
            placeholder="Ask about career paths, coding roadmaps, internships, or projects..."
            className="flex-1 min-w-0 px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 resize-none focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
          <button
            type="submit"
            disabled={loadingChat}
            className="px-4 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span className="text-red-600">{validationError}</span>
          <span className="font-mono tabular-nums">{input.length}/2000</span>
        </div>
      </form>
    </div>
  );
}
