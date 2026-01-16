'use client';

import { useEffect, useState } from 'react';

interface CountdownProps {
    onComplete: () => void;
}

export default function Countdown({ onComplete }: CountdownProps) {
    const [count, setCount] = useState(3);
    const [isVisible, setIsVisible] = useState(true);

    useEffect(() => {
        if (count > 0) {
            const timer = setTimeout(() => {
                setIsVisible(false);
                setTimeout(() => {
                    setCount(count - 1);
                    setIsVisible(true);
                }, 200);
            }, 800);
            return () => clearTimeout(timer);
        } else {
            const timer = setTimeout(() => {
                onComplete();
            }, 500);
            return () => clearTimeout(timer);
        }
    }, [count, onComplete]);

    return (
        <div className="fixed inset-0 bg-black flex items-center justify-center z-50">
            <div
                className={`text-white font-bold transition-all duration-200 ${isVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-150'
                    }`}
                style={{ fontSize: 'clamp(120px, 30vw, 300px)' }}
            >
                {count > 0 ? count : 'GO!'}
            </div>
        </div>
    );
}
