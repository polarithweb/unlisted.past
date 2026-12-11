interface SiteFooterProps {
  onNavigate: (path: string) => void;
}

export function SiteFooter({ onNavigate }: SiteFooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-white border-t border-[#E8E7E3]">
      <div className="max-w-[1140px] mx-auto px-6 py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#6E6D6A]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="font-display text-base font-semibold text-[#121212] hover:text-[#8B1E24] transition-colors"
          >
            Unlisted.Past
          </a>
          <span aria-hidden="true">·</span>
          <span>
            Created by Priyam Kesh, Founder &amp; CEO of{' '}
            <a
              href="https://polarithweb.github.io/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#121212] hover:text-[#8B1E24] underline underline-offset-4 decoration-[#D6D4CE] transition-colors"
            >
              Polarith Web
            </a>
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">&copy; {year}</span>
        </div>

        <div className="flex items-center gap-6">
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="hover:text-[#121212] transition-colors"
          >
            Documents
          </a>
          <a
            href="#/about"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/about');
            }}
            className="hover:text-[#121212] transition-colors"
          >
            About &amp; Methodology
          </a>
        </div>
      </div>
    </footer>
  );
}
