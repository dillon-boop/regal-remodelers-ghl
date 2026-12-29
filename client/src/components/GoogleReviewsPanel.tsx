import { ArrowUpRight, Quote, Star } from "lucide-react";

const googleProfileUrl = "https://www.google.com/maps/place/Regal+Remodelers/data=!4m2!3m1!1s0x0:0x4f800e435defd3f4?sa=X&ved=1t:2428&ictx=111";

const reviewHighlights = [
  {
    project: "Kitchen transformation",
    quote: "I waited 25 years for a kitchen renovation, and Regal delivered a beautiful transformation.",
  },
  {
    project: "Primary bathroom remodel",
    quote: "The quality of the work is remarkable, and we are more than delighted with the result.",
  },
  {
    project: "Local homeowner",
    quote: "The team was courteous and worked hard to give us exactly what we wanted.",
  },
];

export default function GoogleReviewsPanel() {
  return (
    <div className="mt-12 overflow-hidden bg-white shadow-[0_24px_60px_rgba(48,39,25,.08)]">
      <div className="grid border-b border-[#ded6ca] lg:grid-cols-[.72fr_1.28fr]">
        <div className="flex flex-col justify-between bg-[#171714] p-7 text-white sm:p-10">
          <div>
            <div className="flex gap-1 text-[#fbbc04]" aria-label="4.7 out of 5 stars">
              {[1, 2, 3, 4, 5].map((star) => <Star key={star} size={18} className="fill-current" />)}
            </div>
            <div className="mt-5 flex items-end gap-3">
              <strong className="font-display text-6xl font-medium leading-none">4.7</strong>
              <span className="pb-1 text-sm text-white/55">out of 5</span>
            </div>
            <p className="mt-3 text-sm font-semibold text-white/72">Based on 41 Google reviews</p>
          </div>
          <a href={googleProfileUrl} target="_blank" rel="noreferrer" className="btn-gold mt-8 self-start">
            Read All Google Reviews <ArrowUpRight size={16} />
          </a>
        </div>

        <div className="grid divide-y divide-[#ded6ca] md:grid-cols-3 md:divide-x md:divide-y-0">
          {reviewHighlights.map((review) => (
            <article key={review.project} className="flex min-h-64 flex-col p-7 sm:p-9">
              <Quote className="text-[#b38b4f]" size={26} strokeWidth={1.5} />
              <blockquote className="mt-7 flex-1 font-display text-2xl leading-[1.28] text-[#25221d]">“{review.quote}”</blockquote>
              <p className="mt-7 text-[.64rem] font-extrabold uppercase tracking-[.18em] text-[#8b6736]">{review.project}</p>
            </article>
          ))}
        </div>
      </div>
      <p className="px-7 py-4 text-[.64rem] leading-5 text-[#777066] sm:px-10">Selected excerpts from the public Google Business Profile; excerpts may be shortened for clarity. Visit Google to read the complete reviews.</p>
    </div>
  );
}
