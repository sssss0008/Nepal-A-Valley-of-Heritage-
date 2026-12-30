interface TitleScreenProps {
  hasSavedProgress: boolean;
  onStart: () => void;
  onNewJourney: () => void;
}

/**
 * Full-viewport Title Screen staged over the live orbiting 3D Nepal Valley.
 * Features a bespoke inline SVG lockup echoing Nepal's double-pennant flag,
 * Himalayan snow peaks, and sacred temple crest over calm negative space.
 */
export function TitleScreen({ hasSavedProgress, onStart, onNewJourney }: TitleScreenProps) {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-8 md:p-12 pointer-events-none">
      {/* Subtle top-to-bottom readability scrim (no blur!) */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(16,12,10,0.52) 0%, rgba(16,12,10,0.08) 42%, rgba(16,12,10,0.72) 100%)',
        }}
      />

      {/* Top left calm heritage crest */}
      <div className="relative z-10 flex items-center gap-3">
        <svg width="26" height="32" viewBox="0 0 26 32" fill="none" aria-hidden="true">
          {/* Stylized crimson & gold double-triangle pennant inspired by Nepal's flag */}
          <path
            d="M3 2L22 12H10L23 24H3V2Z"
            fill="#b4232d"
            stroke="#f2be49"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="9.2" cy="9.4" r="2.2" fill="#f4ede1" />
          <path d="M9.2 16.5L10.3 18.8L12.8 18.9L10.8 20.5L11.5 22.8L9.2 21.4L6.9 22.8L7.6 20.5L5.6 18.9L8.1 18.8L9.2 16.5Z" fill="#f4ede1" />
          <line x1="3" y1="2" x2="3" y2="30" stroke="#f2be49" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <span className="text-xs tracking-[0.22em] text-[#f4ede1]/85 font-medium uppercase">
          Open-World Himalayan Journey
        </span>
      </div>

      {/* Bottom-left Title Lockup & Single Primary CTA keeping central 3D vista wide open */}
      <div className="relative z-10 max-w-2xl pointer-events-auto">
        <svg
          width="320"
          height="28"
          viewBox="0 0 320 28"
          fill="none"
          aria-hidden="true"
          className="mb-2 opacity-90"
        >
          <path
            d="M0 24L34 10L56 20L84 4L114 22L134 14L156 24H0Z"
            fill="rgba(242,190,73,0.18)"
            stroke="#f2be49"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <line x1="164" y1="22" x2="290" y2="22" stroke="rgba(242,190,73,0.55)" strokeWidth="1" />
        </svg>

        <h1
          className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-wide text-[#f4ede1] leading-[1.06]"
          style={{
            fontFamily: 'Cinzel, Georgia, serif',
            textShadow: '0 4px 24px rgba(0,0,0,0.55)',
          }}
        >
          Nepal
          <span className="block text-xl sm:text-2xl md:text-3xl font-semibold tracking-[0.12em] text-[#f2be49] mt-1">
            Valley of Heritage
          </span>
        </h1>

        <p className="mt-3 text-sm md:text-base text-[#f4ede1]/85 max-w-md leading-relaxed">
          Explore Durbar Square, Asan Bazaar, Phewa Lake’s island temple, Chitwan’s rhino grove, Upper Mustang’s sky-cave monastery, and soaring Himalayan peaks.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={onStart}
            className="px-7 py-3 bg-[#b4232d] hover:bg-[#c92a35] text-[#f4ede1] text-sm font-semibold tracking-wide rounded border border-[#f2be49]/50 transition-transform duration-150 active:scale-95 cursor-pointer shadow-lg"
          >
            {hasSavedProgress ? 'Continue Journey' : 'Start Journey'}
          </button>

          {hasSavedProgress && (
            <button
              type="button"
              onClick={onNewJourney}
              className="px-4 py-3 text-xs font-medium text-[#f4ede1]/80 hover:text-[#f4ede1] border-b border-[#f4ede1]/30 hover:border-[#f2be49] transition-colors cursor-pointer"
            >
              Start Fresh
            </button>
          )}
        </div>

        {/* Single flat genre-matched control hint line */}
        <p className="mt-5 text-[11px] font-mono text-[#f4ede1]/70 tracking-wide">
          WASD Move · Hold Space Glide · E Interact/Boat · C 1P/3P · L Lock Look · P Photo · V Weather · T Sky · J Journal
        </p>
      </div>
    </div>
  );
}
