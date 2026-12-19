import { BRAND, CHAPTERS, type ChapterMarker } from '../data/campaign';

interface HudNavProps {
  activeChapter: ChapterMarker['code'];
  onSelectChapter: (chapter: ChapterMarker) => void;
}

export function HudNav({
  activeChapter,
  onSelectChapter,
}: HudNavProps) {
  return (
    <header className="hud-nav" role="banner">
      <div className="hud-nav__inner">
        <button
          type="button"
          className="hud-nav__brand"
          onClick={() => onSelectChapter(CHAPTERS[0])}
          aria-label="Return to SOLEN"
        >
          {BRAND.name}
        </button>

        <nav className="hud-nav__chapters" aria-label="Chapters">
          {CHAPTERS.map((chapter) => {
            const isActive = chapter.code === activeChapter;
            return (
              <button
                key={chapter.code}
                type="button"
                className={`hud-nav__item${isActive ? ' hud-nav__item--active' : ''}`}
                onClick={() => onSelectChapter(chapter)}
                aria-current={isActive ? 'step' : undefined}
              >
                {chapter.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
