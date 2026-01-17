'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';

interface WordReaderProps {
    words: string[];
    wpm: number;
    isIncremental?: boolean;
    onComplete: () => void;
}

export default function WordReader({ words, wpm: initialWpm, isIncremental = false, onComplete }: WordReaderProps) {
    const [wpm, setWpm] = useState(initialWpm);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [animationPhase, setAnimationPhase] = useState<'enter' | 'display' | 'exit'>('enter');

    const msPerWord = (60 / wpm) * 1000;

    // Calculate display time and animation time
    const animationTime = Math.min(150, msPerWord * 0.15); // 15% of display time, max 150ms
    const displayTime = msPerWord - (animationTime * 2);

    const getWordColor = useCallback((index: number) => {
        if (index === 0 || index === words.length - 1) {
            return '#ef4444'; // Red for first and last word
        }
        return '#ffffff'; // White for other words
    }, [words.length]);

    // Find the ORP (Optimal Recognition Point) - usually around 1/3 into the word
    const getORPIndex = useCallback((word: string) => {
        const len = word.length;
        if (len <= 1) return 0;
        if (len <= 3) return 1;
        return Math.floor(len / 3);
    }, []);

    const currentWord = words[currentIndex] || '';
    const orpIndex = useMemo(() => getORPIndex(currentWord), [currentWord, getORPIndex]);

    // Handle Incremental Mode
    useEffect(() => {
        if (!isIncremental || isPaused) return;

        const interval = setInterval(() => {
            setWpm(prev => prev + 5);
        }, 1000);

        return () => clearInterval(interval);
    }, [isIncremental, isPaused]);

    // Main Reading Loop
    useEffect(() => {
        if (currentIndex >= words.length) {
            onComplete();
            return;
        }

        if (isPaused) return;

        // Animation sequence: enter -> display -> exit -> next word
        if (animationPhase === 'enter') {
            const timer = setTimeout(() => {
                setAnimationPhase('display');
            }, animationTime);
            return () => clearTimeout(timer);
        }

        if (animationPhase === 'display') {
            const timer = setTimeout(() => {
                setAnimationPhase('exit');
            }, displayTime);
            return () => clearTimeout(timer);
        }

        if (animationPhase === 'exit') {
            const timer = setTimeout(() => {
                setCurrentIndex((prev) => prev + 1);
                setAnimationPhase('enter');
            }, animationTime);
            return () => clearTimeout(timer);
        }
    }, [currentIndex, animationPhase, animationTime, displayTime, words.length, onComplete, isPaused]);

    if (currentIndex >= words.length) {
        return (
            <div className="fixed inset-0 bg-black flex flex-col items-center justify-center z-50">
                <div
                    className="text-green-500 font-bold text-center animate-pulse"
                    style={{ fontSize: 'clamp(32px, 8vw, 72px)' }}
                >
                    ✓ Complete!
                </div>
                <p className="text-white/60 mt-4 text-lg">
                    {words.length} words at {wpm} WPM
                </p>
            </div>
        );
    }

    // Get animation styles based on phase
    const getAnimationStyles = () => {
        switch (animationPhase) {
            case 'enter':
                return 'opacity-0 blur-sm scale-110';
            case 'display':
                return 'opacity-100 blur-0 scale-100';
            case 'exit':
                return 'opacity-0 blur-sm scale-90';
        }
    };

    // Render word with ORP highlight (the focus letter)
    const renderWord = () => {
        const before = currentWord.slice(0, orpIndex);
        const focus = currentWord[orpIndex] || '';
        const after = currentWord.slice(orpIndex + 1);
        const wordColor = getWordColor(currentIndex);

        return (
            <span className="relative inline-flex items-center">
                <span style={{ color: wordColor, opacity: 0.7 }}>{before}</span>
                <span
                    style={{ color: wordColor }}
                    className="relative"
                >
                    {focus}
                    {/* Focus indicator line under the ORP letter */}
                    <span
                        className="absolute -bottom-2 left-0 right-0 h-1 rounded-full"
                        style={{ backgroundColor: wordColor, opacity: 0.6 }}
                    />
                </span>
                <span style={{ color: wordColor, opacity: 0.7 }}>{after}</span>
            </span>
        );
    };

    return (
        <div className="fixed inset-0 bg-black flex flex-col items-center justify-center z-50">
            {/* Subtle vignette effect */}
            <div
                className="absolute inset-0 pointer-events-none"
                style={{
                    background: 'radial-gradient(ellipse at center, transparent 0%, transparent 50%, rgba(0,0,0,0.5) 100%)'
                }}
            />

            {/* Progress indicator - minimal */}
            <div className="absolute top-6 left-6 right-6">
                <div className="h-0.5 bg-white/10 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-gradient-to-r from-red-500 to-white/60 transition-all duration-300 ease-out"
                        style={{ width: `${((currentIndex + 1) / words.length) * 100}%` }}
                    />
                </div>
                <div className="flex justify-between mt-2 text-white/30 text-xs font-mono">
                    <span>{currentIndex + 1}/{words.length}</span>
                    <span>{wpm} wpm</span>
                </div>
            </div>

            {/* Focus guide lines */}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
                <div className="absolute -top-24 left-1/2 w-px h-16 bg-gradient-to-b from-transparent to-white/20" />
                <div className="absolute -bottom-24 left-1/2 w-px h-16 bg-gradient-to-t from-transparent to-white/20" />
            </div>

            {/* Word display */}
            <div
                className={`font-bold text-center px-8 transition-all w-full max-w-full break-words ${getAnimationStyles()}`}
                style={{
                    fontSize: 'clamp(32px, 14vw, 140px)',
                    transitionDuration: `${animationTime}ms`,
                    transitionTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)',
                    letterSpacing: '0.02em',
                    fontFamily: 'var(--font-geist-sans), system-ui, sans-serif',
                }}
            >
                {renderWord()}
            </div>

            {/* Pause Button */}
            <button
                onClick={() => setIsPaused(!isPaused)}
                className="absolute bottom-20 left-1/2 -translate-x-1/2 z-50 p-4 rounded-full bg-white/10 hover:bg-white/20 transition-all border border-white/10 group focus:outline-none"
                aria-label={isPaused ? "Resume" : "Pause"}
            >
                {isPaused ? (
                    <svg className="w-8 h-8 text-white fill-white" viewBox="0 0 24 24">
                        <path d="M8 5v14l11-7z" />
                    </svg>
                ) : (
                    <svg className="w-8 h-8 text-white fill-white" viewBox="0 0 24 24">
                        <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                    </svg>
                )}
            </button>

            {/* Word type indicator */}
            <div className="absolute bottom-8 text-center">
                {currentIndex === 0 && (
                    <span className="text-red-500/60 text-sm font-medium tracking-wider uppercase">
                        ▸ Start
                    </span>
                )}
                {currentIndex === words.length - 1 && (
                    <span className="text-red-500/60 text-sm font-medium tracking-wider uppercase">
                        ▸ Final word
                    </span>
                )}
            </div>
        </div>
    );
}
