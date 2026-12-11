import { ArrowLeft, ArrowRight } from 'lucide-react';
import { EmblemFrame } from './EmblemFrame';

interface AboutViewProps {
  onNavigate: (path: string) => void;
}

const METHODOLOGY_STEPS = [
  {
    index: '01.',
    title: 'Auditing the Popular Consensus',
    body: 'Every document begins with an inherited claim—a classroom truism or textbook summary repeated so often that nobody checks where it originated. We map the popular story clearly before testing it.',
  },
  {
    index: '02.',
    title: 'Primary-Source Cross-Examination',
    body: 'Secondary retellings amplify old errors across generations. Each investigation traces claims back to period manuscripts, archaeological records, letters, and ledgers to see where memory diverged from evidence.',
  },
  {
    index: '03.',
    title: 'Publishing the Unlisted Record',
    body: 'Findings are published in clear, focused prose without academic jargon or sensationalism—restoring the surprising, documented truth behind what everyone thinks they know.',
  },
];

export function AboutView({ onNavigate }: AboutViewProps) {
  return (
    <main className="bg-white">
      <section className="max-w-[1000px] mx-auto px-6 pt-10 pb-14 md:pt-14 md:pb-16 border-b border-[#E8E7E3]">
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6E6D6A] hover:text-[#121212] transition-colors mb-8"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Documents</span>
        </a>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-4">
            <p className="text-xs font-medium text-[#8B1E24]">About Unlisted.Past</p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#121212] leading-[1.08] tracking-[-0.025em]">
              Why History Needs a Second Look.
            </h1>
            <p className="text-base text-[#40403E] leading-[1.75]">
              Unlisted.Past challenges popular historical certainty with one direct premise:{' '}
              <em className="text-[#8B1E24] font-serif">You Know All Wrong.</em>
            </p>
          </div>
          <EmblemFrame size="hero" />
        </div>
      </section>

      {/* Founder Profile */}
      <section className="max-w-[1000px] mx-auto px-6 py-14 md:py-16 border-b border-[#E8E7E3]">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5">
            <p className="text-xs font-medium text-[#8B1E24] mb-1.5">Founder &amp; Researcher</p>
            <h2 className="font-display text-3xl font-semibold text-[#121212] mb-5">Priyam Kesh</h2>

            <dl className="divide-y divide-[#E8E7E3] border-t border-b border-[#E8E7E3] text-sm">
              <div className="py-3 grid grid-cols-3 gap-3">
                <dt className="text-xs text-[#6E6D6A] font-medium">Role</dt>
                <dd className="col-span-2 text-[#121212]">Founder &amp; Lead Researcher</dd>
              </div>
              <div className="py-3 grid grid-cols-3 gap-3">
                <dt className="text-xs text-[#6E6D6A] font-medium">Leadership</dt>
                <dd className="col-span-2 text-[#121212]">
                  Founder &amp; CEO of{' '}
                  <a
                    href="https://polarithweb.github.io/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#8B1E24] underline underline-offset-4 hover:text-[#6D151A] transition-colors"
                  >
                    Polarith Web
                  </a>
                </dd>
              </div>
              <div className="py-3 grid grid-cols-3 gap-3">
                <dt className="text-xs text-[#6E6D6A] font-medium">Profession</dt>
                <dd className="col-span-2 text-[#121212]">Software Developer &amp; Researcher</dd>
              </div>
              <div className="py-3 grid grid-cols-3 gap-3">
                <dt className="text-xs text-[#6E6D6A] font-medium">Thesis</dt>
                <dd className="col-span-2 font-display italic text-[#8B1E24]">You Know All Wrong</dd>
              </div>
            </dl>
          </div>

          <div className="md:col-span-7 space-y-4 font-serif text-[17px] text-[#40403E] leading-[1.82]">
            <p>
              Unlisted.Past is <strong className="text-[#121212]">Created by Priyam Kesh, Founder &amp; CEO of{' '}
              <a
                href="https://polarithweb.github.io/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#8B1E24] underline underline-offset-4 hover:text-[#6D151A] transition-colors"
              >
                Polarith Web
              </a></strong>—a Software Developer and independent historical researcher documenting
              verified historical truths that contradict conventional wisdom.
            </p>
            <p>
              Engineering trains a simple rule: never trust secondhand documentation when you can
              inspect the source yourself. Priyam brings that exact rigor to history—tracing famous
              stories, forgotten inventions, and misremembered empires back to original records.
            </p>
          </div>
        </div>
      </section>

      {/* Methodology */}
      <section className="max-w-[1000px] mx-auto px-6 py-14 md:py-16">
        <p className="text-xs font-medium text-[#8B1E24] mb-1.5">Research Standard</p>
        <h2 className="font-display text-3xl font-semibold text-[#121212] mb-10">
          How Every Document Is Verified
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {METHODOLOGY_STEPS.map((step) => (
            <div key={step.index} className="rounded-lg border border-[#E8E7E3] bg-[#FAF9F7] p-6 space-y-2.5">
              <p className="font-display text-lg font-semibold text-[#8B1E24] tabular-nums">
                {step.index}
              </p>
              <h3 className="font-display text-lg font-semibold text-[#121212]">{step.title}</h3>
              <p className="text-sm text-[#40403E] leading-relaxed">{step.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 flex justify-end">
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium text-white bg-[#121212] hover:bg-[#8B1E24] rounded-md transition-colors"
          >
            <span>Browse Historical Documents</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </section>
    </main>
  );
}
