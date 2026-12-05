import { useState } from 'react';
import { GamepadIcon, RocketGraphic, CuteCreatureGraphic } from './Icons';

export const EasiestWaySection = ({ onStartLearning }) => {
  const [isRocketLaunching, setIsRocketLaunching] = useState(false);
  const [isCreatureCelebrating, setIsCreatureCelebrating] = useState(false);
  const [creatureSpeech, setCreatureSpeech] = useState(null);
  const [rocketSpeech, setRocketSpeech] = useState(null);
  const [floatingStars, setFloatingStars] = useState([]);

  const titleText = "The easiest way to learn";

  const speechOptions = [
    "You're doing great!",
    'Learning gap: closed.',
    'Streak +1. Keep it up!',
    '+500 XP unlocked!',
    "Let's learn something new today.",
  ];

  const handleRocketClick = (e) => {
    e.stopPropagation();
    if (isRocketLaunching) return;

    setIsRocketLaunching(true);
    setRocketSpeech('3... 2... 1... Liftoff!');

    setTimeout(() => {
      setRocketSpeech(null);
    }, 2800);

    setTimeout(() => {
      setIsRocketLaunching(false);
    }, 3200);
  };

  const handleCreatureClick = (e) => {
    e.stopPropagation();
    setIsCreatureCelebrating(true);
    const randomSpeech = speechOptions[Math.floor(Math.random() * speechOptions.length)];
    setCreatureSpeech(randomSpeech);

    setTimeout(() => {
      setIsCreatureCelebrating(false);
    }, 2500);

    setTimeout(() => {
      setCreatureSpeech(null);
    }, 3500);
  };

  const handleCardClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const newStar = {
      id: Date.now() + Math.random(),
      x,
      y,
    };

    setFloatingStars((prev) => [...prev.slice(-8), newStar]);

    setTimeout(() => {
      setFloatingStars((prev) => prev.filter((s) => s.id !== newStar.id));
    }, 1200);
  };

  return (
    <section className="kasalig-easiest-way-section">
      <div className="kasalig-container">
        {/* Interactive Space Card with 3D elements */}
        <div 
          className="space-portal-card"
          onClick={handleCardClick}
          title="Click around the cosmos for starry sparks!"
        >
          {/* Moving pixel starfield: two drifting layers, twinkling stars and a shooting star */}
          <div className="space-starfield" aria-hidden="true">
            <div className="starfield-layer layer-far"></div>
            <div className="starfield-layer layer-near"></div>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <span key={n} className={`pixel-twinkle twinkle-${n}`}></span>
            ))}
            <span className="shooting-star"></span>
          </div>

          {/* User clicked sparks */}
          {floatingStars.map((star) => (
            <span
              key={star.id}
              className="user-cosmic-sparkle"
              style={{ left: star.x, top: star.y }}
              aria-hidden="true"
            >
              <svg width="20" height="20" viewBox="0 0 24 24">
                <path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" fill="#ffd27a" />
              </svg>
            </span>
          ))}

          {/* Left: 3D Animated Rocket */}
          <div className="space-actor-left">
            {rocketSpeech && (
              <div className="speech-bubble rocket-bubble">
                {rocketSpeech}
              </div>
            )}
            <RocketGraphic 
              isLaunching={isRocketLaunching} 
              onClick={handleRocketClick} 
            />
          </div>

          {/* Center: Wavy Animated Headline & Primary CTA */}
          <div className="space-content-center">
            <h2 className="space-main-heading wavy-title" aria-label={titleText}>
              {titleText.split(' ').map((word, w, words) => {
                // Letters wave one after another; words stay whole so lines never break mid-word.
                const start = words.slice(0, w).join(' ').length + (w ? 1 : 0);
                return (
                  <span key={w} className="wavy-word" aria-hidden="true">
                    {word.split('').map((char, i) => (
                      <span
                        key={i}
                        className="wavy-char"
                        style={{ animationDelay: `${(start + i) * 0.08}s` }}
                      >
                        {char}
                      </span>
                    ))}
                  </span>
                );
              })}
            </h2>

            <p className="space-sub-heading">
              Every improvement starts with understanding where you stand.
            </p>

            <button
              type="button"
              className="space-btn-start"
              onClick={onStartLearning}
            >
              <GamepadIcon size={22} color="#152232" />
              <span>Start learning</span>
            </button>
          </div>

          {/* Right: 3D Cute Purple Creature Emoji */}
          <div className="space-actor-right">
            {creatureSpeech && (
              <div className="speech-bubble creature-bubble">
                {creatureSpeech}
              </div>
            )}
            <CuteCreatureGraphic 
              isHappy={isCreatureCelebrating} 
              onClick={handleCreatureClick} 
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default EasiestWaySection;
