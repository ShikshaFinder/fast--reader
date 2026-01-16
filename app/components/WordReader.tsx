'use client';

import { useEffect, useState, useCallback } from 'react';

interface WordReaderProps {
    words: string[];
    wpm: number;
    onComplete: () => void;
}

export default function WordReader({ words, wpm, onComplete }: WordReaderProps) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isVisible, setIsVisible] = useState(true);

    const msPerWord = (60 / wpm) * 1000;

    const getWordColor = useCallback((index: number) => {
        if (index === 0 || index === words.length - 1) {
            return '#ef4444'; // Red for first and last word
        }
        return '#ffffff'; // White for other words
    }, [words.length]);

    useEffect(() => {
        if (currentIndex >= words.length) {
            onComplete();
            return;
        }

        const timer = setTimeout(() => {
            setIsVisible(false);
            setTimeout(() => {
                setCurrentIndex((prev) => prev + 1);
                setIsVisible(true);
            }, 100);
        }, msPerWord - 100);

        return () => clearTimeout(timer);
    }, [currentIndex, msPerWord, words.length, onComplete]);

    if (currentIndex >= words.length) {
        return (
            <div className="fixed inset-0 bg-black flex flex-col items-center justify-center z-50">
                <div
                    className="text-green-500 font-bold text-center"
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

    return (
        <div className="fixed inset-0 bg-black flex flex-col items-center justify-center z-50">
            {/* Progress indicator */}
            <div className="absolute top-8 left-0 right-0 px-8">
                <div className="h-1 bg-white/20 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-white/60 transition-all duration-100"
                        style={{ width: `${((currentIndex + 1) / words.length) * 100}%` }}
                    />
                </div>
                <div className="flex justify-between mt-2 text-white/40 text-sm">
                    <span>{currentIndex + 1} / {words.length}</span>
                    <span>{wpm} WPM</span>
                </div>
            </div>

            {/* Word display */}
            <div
                className={`font-bold text-center px-4 transition-all duration-100 ${isVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
                    }`}
                style={{
                    fontSize: 'clamp(48px, 12vw, 120px)',
                    color: getWordColor(currentIndex)
                }}
            >
                {words[currentIndex]}
            </div>

            {/* Hint for first/last word */}
            <div className="absolute bottom-8 text-white/40 text-sm">
                {currentIndex === 0 && '↑ First word'}
                {currentIndex === words.length - 1 && '↑ Last word'}
            </div>
        </div>
    );
}
