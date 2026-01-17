'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import Countdown from './components/Countdown';
import WordReader from './components/WordReader';

type AppState = 'input' | 'loading' | 'countdown' | 'reading' | 'complete';

export default function Home() {
  const [question, setQuestion] = useState('');
  const [wpm, setWpm] = useState(200);
  const [isIncremental, setIsIncremental] = useState(false);
  const [state, setState] = useState<AppState>('input');
  const [words, setWords] = useState<string[]>([]);
  const [fullAnswer, setFullAnswer] = useState('');
  const [error, setError] = useState('');
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Initialize audio on mount
  useEffect(() => {
    audioRef.current = new Audio('/ReelAudio-11524.mp3');
    audioRef.current.loop = true;
    audioRef.current.volume = 0.3;
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  // Start music when countdown begins
  useEffect(() => {
    if (state === 'countdown' && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(console.error);
    }
  }, [state]);

  // Stop music when complete or reset
  const stopMusic = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;

    setError('');
    setState('loading');

    try {
      const response = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: question.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to get response');
      }

      const answerText = typeof data.answer === 'string' ? data.answer : String(data.answer);
      const answerWords = answerText.split(/\s+/).filter((w: string) => w.length > 0);
      setWords(answerWords);
      setFullAnswer(answerText);
      setState('countdown');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setState('input');
    }
  };

  const handleCountdownComplete = useCallback(() => {
    setState('reading');
  }, []);

  const handleReadingComplete = useCallback(() => {
    stopMusic();
    setState('complete');
  }, [stopMusic]);

  const handleReset = () => {
    stopMusic();
    setQuestion('');
    setWords([]);
    setFullAnswer('');
    setError('');
    setState('input');
  };

  // Countdown screen
  if (state === 'countdown') {
    return <Countdown onComplete={handleCountdownComplete} />;
  }

  // Reading screen
  if (state === 'reading') {
    return <WordReader words={words} wpm={wpm} isIncremental={isIncremental} onComplete={handleReadingComplete} />;
  }

  // Complete screen
  if (state === 'complete') {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center p-8">
        <div className="text-green-500 text-6xl mb-4">✓</div>
        <h1 className="text-white text-3xl font-bold mb-2">Reading Complete!</h1>
        <p className="text-white/60 mb-8">
          You read {words.length} words at {wpm} WPM
        </p>

        <div className="w-full max-w-2xl bg-white/5 rounded-2xl p-6 mb-8 border border-white/10 max-h-[60vh] overflow-y-auto">
          <h2 className="text-white/40 text-sm font-medium uppercase tracking-wider mb-4">Full Answer</h2>
          <p className="text-white text-lg leading-relaxed whitespace-pre-wrap">
            {fullAnswer}
          </p>
        </div>

        <button
          onClick={handleReset}
          className="px-8 py-4 bg-white text-black font-semibold rounded-full hover:bg-white/90 transition-colors"
        >
          Try Another Question
        </button>
      </div>
    );
  }

  // Input/Loading screen
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-white mb-4">
            Speed <span className="text-red-500">Reader</span>
          </h1>
          <p className="text-white/60 text-lg">
            Test your reading speed with AI-generated answers
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Question Input */}
          <div>
            <label className="block text-white/80 text-sm font-medium mb-3">
              Your Question
            </label>
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="What are the benefits of open-source models?"
              className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white placeholder-white/30 focus:outline-none focus:border-white/30 focus:bg-white/10 transition-all resize-none"
              rows={3}
              disabled={state === 'loading'}
            />
          </div>

          {/* WPM Slider */}
          <div>
            <div className="flex justify-between items-center mb-3">
              <label className="text-white/80 text-sm font-medium">
                Words Per Minute
              </label>
              <span className="text-white font-bold text-2xl">{wpm}</span>
            </div>
            <input
              type="range"
              min="50"
              max="600"
              step="10"
              value={wpm}
              onChange={(e) => setWpm(Number(e.target.value))}
              className="w-full h-2 bg-white/10 rounded-full appearance-none cursor-pointer accent-red-500"
              disabled={state === 'loading'}
            />
            <div className="flex justify-between text-white/40 text-xs mt-2">
              <span>50 (Slow)</span>
              <span>300 (Average)</span>
              <span>600 (Fast)</span>
            </div>

            <div className="mt-6 flex items-center gap-3">
              <div className="relative flex items-center">
                <input
                  type="checkbox"
                  id="incremental"
                  checked={isIncremental}
                  onChange={(e) => setIsIncremental(e.target.checked)}
                  className="peer h-5 w-5 cursor-pointer appearance-none rounded-md border border-white/10 bg-white/5 transition-all checked:border-red-500 checked:bg-red-500 hover:border-white/30"
                />
                <svg
                  className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white opacity-0 transition-opacity peer-checked:opacity-100"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  width="12"
                  height="12"
                >
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              </div>
              <label htmlFor="incremental" className="cursor-pointer select-none text-sm font-medium text-white/80 transition-colors hover:text-white">
                Incremental Mode
                <span className="ml-2 text-xs text-white/40 font-normal group-hover:text-white/60">
                  (+5 WPM every second)
                </span>
              </label>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400">
              {error}
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={state === 'loading' || !question.trim()}
            className="w-full py-5 bg-gradient-to-r from-red-500 to-red-600 text-white font-bold text-lg rounded-2xl hover:from-red-600 hover:to-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-[1.02] active:scale-[0.98]"
          >
            {state === 'loading' ? (
              <span className="flex items-center justify-center gap-3">
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Getting AI Response...
              </span>
            ) : (
              'Start Reading'
            )}
          </button>
        </form>

        {/* Info */}
        <div className="mt-12 text-center text-white/40 text-sm">
          <p>
            <span className="text-red-500">●</span> First word &nbsp;|&nbsp;
            <span className="text-white">●</span> Middle words &nbsp;|&nbsp;
            <span className="text-red-500">●</span> Last word
          </p>
        </div>
      </div>
    </div>
  );
}
