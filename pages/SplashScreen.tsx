import React, { useState, useEffect, memo } from 'react';

const line1Text = "AV Admin";

// A component for the typewriter effect for a single string.
const Typewriter: React.FC<{ text: string, delay?: number }> = memo(({ text, delay = 100 }) => {
    const [displayedText, setDisplayedText] = useState('');

    useEffect(() => {
        setDisplayedText(''); // Reset on text change
        if (text) {
            let i = 0;
            const intervalId = setInterval(() => {
                if (i < text.length) {
                    setDisplayedText(prev => prev + text.charAt(i));
                    i++;
                } else {
                    clearInterval(intervalId);
                }
            }, delay);
            return () => clearInterval(intervalId);
        }
    }, [text, delay]);

    return (
        <>
            {displayedText.split('').map((char, index) => (
                <span key={index} className="animate-fade-in-scale">
                    {char}
                </span>
            ))}
        </>
    );
});

const SplashScreen: React.FC = () => {
    return (
        <div className="flex flex-col justify-center items-center h-screen bg-white animate-splash-fade-out">
            <style>{`
                @keyframes fadeInScale {
                    from { opacity: 0; transform: scale(0.95); }
                    to { opacity: 1; transform: scale(1); }
                }
                .animate-fade-in-scale {
                    display: inline-block; /* Needed for transform */
                    animation: fadeInScale 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards;
                }
                @keyframes fadeOut {
                    from { opacity: 1; }
                    to { opacity: 0; visibility: hidden; }
                }
                /* This will fade out the splash screen over 1s, starting after 4s, for a total of 5s */
                .animate-splash-fade-out {
                    animation: fadeOut 1s ease-in-out 4s forwards;
                }
            `}</style>
            <div className="text-center">
                <h1 className="text-4xl font-bold text-gray-800 tracking-tight mb-2 font-sans">
                    <Typewriter text={line1Text} />
                </h1>
            </div>
        </div>
    );
};

export default SplashScreen;
