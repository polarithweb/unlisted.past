import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AppRoute } from '../hooks/useHashRoute';
import { EmblemFrame } from './EmblemFrame';

interface SiteHeaderProps {
  route: AppRoute;
  onNavigate: (path: string) => void;
  onJumpToArchive: () => void;
}

export function SiteHeader({ route, onNavigate, onJumpToArchive }: SiteHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (path: string) => {
    setMobileOpen(false);
    onNavigate(path);
  };

  const handleDocumentsClick = () => {
    setMobileOpen(false);
    if (route.page !== 'home') {
      onNavigate('/');
      setTimeout(() => onJumpToArchive(), 80);
    } else {
      onJumpToArchive();
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E8E7E3]">
      <div className="max-w-[1140px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Crisp emblem + wordmark */}
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('/');
          }}
          className="inline-flex items-center gap-2.5 text-[#121212] hover:text-[#8B1E24] transition-colors whitespace-nowrap shrink-0"
        >
          <EmblemFrame size="nav" />
          <span className="font-display text-xl font-semibold tracking-[-0.025em]">
            Unlisted.Past
          </span>
        </a>

        {/* Zone 2: Clean single-line navigation links (no public admin link) */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6E6D6A]"
        >
          <button
            type="button"
            onClick={handleDocumentsClick}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#121212] cursor-pointer ${
              route.page === 'home' ? 'text-[#121212]' : ''
            }`}
          >
            Documents
          </button>
          <a
            href="#/about"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('/about');
            }}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#121212] ${
              route.page === 'about' ? 'text-[#121212]' : ''
            }`}
          >
            About &amp; Method
          </a>
        </nav>

        {/* Zone 3: Single crisp primary action */}
        <div className="hidden md:flex items-center shrink-0">
          {route.page === 'home' ? (
            <button
              type="button"
              onClick={handleDocumentsClick}
              className="px-4 py-2 text-xs font-medium text-white bg-[#121212] hover:bg-[#8B1E24] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Read Documents
            </button>
          ) : (
            <a
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick('/');
              }}
              className="px-4 py-2 text-xs font-medium text-white bg-[#121212] hover:bg-[#8B1E24] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              All Documents
            </a>
          )}
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden p-2 -mr-2 text-[#121212] hover:text-[#8B1E24] transition-colors cursor-pointer"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#E8E7E3] bg-white px-6 py-4 space-y-2">
          <button
            type="button"
            onClick={handleDocumentsClick}
            className="block w-full text-left py-2 text-sm font-medium text-[#121212]"
          >
            Documents
          </button>
          <a
            href="#/about"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('/about');
            }}
            className="block py-2 text-sm font-medium text-[#6E6D6A]"
          >
            About &amp; Method
          </a>
        </div>
      )}
    </header>
  );
}
