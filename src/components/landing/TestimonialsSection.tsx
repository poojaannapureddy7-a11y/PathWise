import React from 'react';
import { Star } from 'lucide-react';

const SAMPLE_TESTIMONIALS = [
  {
    name: 'Ananya Rao',
    category: 'Daily Commuter',
    initials: 'AR',
    avatarBg: 'bg-blue-100 text-blue-800 border-blue-200',
    rating: 5,
    quote:
      'I like having the ability to compare routes based on what matters most to me instead of simply choosing the default route.',
  },
  {
    name: 'Karthik Menon',
    category: 'Tech Park Commuter',
    initials: 'KM',
    avatarBg: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    rating: 5,
    quote:
      'The preference-based approach makes navigation more flexible and gives users more control over their journeys.',
  },
  {
    name: 'Deepika Nair',
    category: 'Urban Cyclist & Student',
    initials: 'DN',
    avatarBg: 'bg-slate-200 text-slate-800 border-slate-300',
    rating: 5,
    quote:
      'A promising concept for everyday travel in Bengaluru, especially when different people have different travel priorities.',
  },
];

export const TestimonialsSection: React.FC = () => {
  return (
    <section id="reviews" className="py-20 lg:py-24 bg-white text-slate-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#2563EB] tracking-wide">
              Sample User Feedback
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 text-balance">
              What Users Say About PathWise.
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Sample / demo testimonials illustrating traveler perspectives
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          {SAMPLE_TESTIMONIALS.map(item => (
            <article
              key={item.name}
              className="rounded-2xl bg-[#F8FAFC] border border-slate-200 p-7 flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg hover:shadow-slate-900/5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5 text-amber-500" aria-label={`${item.rating} out of 5 stars`}>
                    {Array.from({ length: item.rating }).map((_, idx) => (
                      <Star key={idx} className="w-4 h-4 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <span className="text-xs text-slate-500">Sample Review</span>
                </div>

                <p className="mt-5 text-sm sm:text-base text-slate-700 leading-relaxed">
                  &ldquo;{item.quote}&rdquo;
                </p>
              </div>

              <div className="mt-7 pt-5 border-t border-slate-200 flex items-center gap-3">
                <div
                  aria-hidden="true"
                  className={`w-10 h-10 rounded-full border flex items-center justify-center text-xs font-bold shrink-0 ${item.avatarBg}`}
                >
                  {item.initials}
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">{item.name}</div>
                  <div className="text-xs text-slate-500">{item.category}</div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
