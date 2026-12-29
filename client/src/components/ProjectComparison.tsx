import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { RemodelProject } from "@/lib/portfolio";

export default function ProjectComparison({ project }: { project: RemodelProject }) {
  const [reveal, setReveal] = useState(50);
  useEffect(() => setReveal(50), [project.id]);

  return <div>
    <figure className="relative mx-auto aspect-square w-full max-w-[620px] touch-pan-y overflow-hidden bg-[#171714] focus-within:ring-2 focus-within:ring-[#b38b4f] focus-within:ring-offset-4">
      <img src={project.before} alt={`${project.label} before remodeling`} className="absolute inset-0 size-full select-none object-cover" draggable={false} />
      <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - reveal}% 0 0)` }}><img src={project.after} alt={`${project.label} after remodeling`} className="absolute inset-0 size-full select-none object-cover" draggable={false} /></div>
      <figcaption className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between p-3 sm:p-5"><span className="bg-[#d8b874] px-3 py-2 text-[.6rem] font-extrabold uppercase tracking-[.16em] text-[#171714]">After</span><span className="bg-[#171714] px-3 py-2 text-[.6rem] font-extrabold uppercase tracking-[.16em] text-white">Before</span></figcaption>
      <div className="pointer-events-none absolute inset-y-0 z-20 w-0.5 -translate-x-1/2 bg-white shadow-lg" style={{ left: `${reveal}%` }} aria-hidden="true"><span className="absolute left-1/2 top-1/2 flex size-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#171714] text-white shadow-xl"><ChevronLeft size={16} /><ChevronRight size={16} /></span></div>
      <input type="range" min="0" max="100" value={reveal} onChange={event => setReveal(Number(event.currentTarget.value))} className="absolute inset-0 z-30 size-full cursor-ew-resize opacity-0" aria-label={`Compare before and after for ${project.label}`} aria-valuetext={`${reveal}% of the after image visible`} />
    </figure>
    <p className="mt-4 text-center text-[.62rem] font-bold uppercase tracking-[.14em] text-[#666158]">Drag the handle, or use arrow keys on the slider, to compare.</p>
  </div>;
}
