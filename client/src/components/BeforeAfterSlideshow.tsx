import {
  type KeyboardEvent,
  type ReactNode,
  type TouchEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { portfolioProjects } from "@/lib/portfolio";

const projects = portfolioProjects;

export default function BeforeAfterSlideshow({ contactForm }: { contactForm?: ReactNode }) {
  const [index, setIndex] = useState(0);
  const [reveal, setReveal] = useState(50);
  const touchStart = useRef<number | null>(null);
  const reduceMotion = useReducedMotion();
  const visibleProjects = projects;
  const project = visibleProjects[index];

  useEffect(() => {
    const neighbors = [
      visibleProjects[(index + 1) % visibleProjects.length],
      visibleProjects[(index - 1 + visibleProjects.length) % visibleProjects.length],
    ];
    neighbors.forEach((item) => {
      [item.before, item.after].forEach((src) => {
        const image = new Image();
        image.src = src;
      });
    });
  }, [index, visibleProjects]);

  function move(direction: number) {
    setReveal(50);
    setIndex((current) => (current + direction + visibleProjects.length) % visibleProjects.length);
  }

  function chooseProject(nextIndex: number) {
    setReveal(50);
    setIndex(nextIndex);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if ((event.target as HTMLElement).tagName === "INPUT") return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    move(event.key === "ArrowLeft" ? -1 : 1);
  }

  function handleTouchStart(event: TouchEvent<HTMLElement>) {
    if ((event.target as HTMLElement).tagName === "INPUT") return;
    touchStart.current = event.changedTouches[0]?.clientX ?? null;
  }

  function handleTouchEnd(event: TouchEvent<HTMLElement>) {
    if (touchStart.current === null || (event.target as HTMLElement).tagName === "INPUT") return;
    const end = event.changedTouches[0]?.clientX ?? touchStart.current;
    const distance = touchStart.current - end;
    touchStart.current = null;
    if (Math.abs(distance) >= 45) move(distance > 0 ? 1 : -1);
  }

  return (
    <section id="transformations" className="section-space scroll-mt-8 overflow-hidden bg-[#efe8dc]" aria-labelledby="transformations-title">
      <div className="container">
        <div>
          <div>
            <div className="mb-5 flex items-center gap-3 text-[.69rem] font-bold uppercase tracking-[.26em] text-[#9a743e]">
              <span className="h-px w-8 bg-current" /> Kitchen & bathroom remodels
            </div>
            <h2 id="transformations-title" className="heading">See Recent <em>Transformations</em></h2>
          </div>
        </div>

        <div className={`mt-12 grid items-start gap-10 ${contactForm ? "lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-12" : ""}`}>
          <div
            id="transformation-slideshow"
            className="min-w-0 scroll-mt-4 touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-[#b38b4f] focus-visible:ring-offset-4"
            role="region"
            aria-roledescription="carousel"
            aria-label="Kitchen and bathroom before and after slideshow"
            tabIndex={0}
            onKeyDown={handleKeyDown}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <div className="mb-4 flex items-center justify-between gap-4">
              <p className="text-[.7rem] font-extrabold uppercase tracking-[.2em]" aria-live="polite">{project.label}</p>
              <span className="rounded-full bg-[#d8b874]/25 px-3 py-1.5 text-[.58rem] font-extrabold uppercase tracking-[.16em]">Drag to compare</span>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.figure
                key={project.id}
                className="group relative mx-auto aspect-square w-full max-w-[900px] touch-pan-y overflow-hidden bg-[#171714] shadow-[0_24px_60px_rgba(35,28,18,.16)] focus-within:ring-2 focus-within:ring-[#b38b4f] focus-within:ring-offset-4"
                initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: .22, ease: [0.23, 1, 0.32, 1] }}
              >
                <img src={project.before} alt={`${project.label} before remodeling`} className="absolute inset-0 size-full select-none object-cover" draggable={false} />
                <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - reveal}% 0 0)` }}>
                  <img src={project.after} alt={`${project.label} after remodeling`} className="absolute inset-0 size-full max-w-none select-none object-cover" draggable={false} />
                </div>
                <figcaption className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between p-3 sm:p-5">
                  <span className="bg-[#d8b874] px-3 py-2 text-[.55rem] font-extrabold uppercase tracking-[.16em] text-[#171714] sm:px-4 sm:text-[.64rem] sm:tracking-[.19em]">After</span>
                  <span className="bg-[#171714] px-3 py-2 text-[.55rem] font-extrabold uppercase tracking-[.16em] text-white sm:px-4 sm:text-[.64rem] sm:tracking-[.19em]">Before</span>
                </figcaption>
                <div className="pointer-events-none absolute inset-y-0 z-20 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_12px_rgba(0,0,0,.35)]" style={{ left: `${reveal}%` }} aria-hidden="true">
                  <span className="absolute left-1/2 top-1/2 flex size-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#171714] text-white shadow-[0_8px_22px_rgba(0,0,0,.35)] sm:size-14">
                    <ChevronLeft size={16} strokeWidth={2.5} />
                    <ChevronRight size={16} strokeWidth={2.5} />
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={reveal}
                  onChange={(event) => setReveal(Number(event.currentTarget.value))}
                  className="absolute inset-0 z-30 size-full cursor-ew-resize opacity-0"
                  aria-label={`Compare before and after for ${project.label}`}
                  aria-valuetext={`${reveal}% of the after image visible`}
                />
              </motion.figure>
            </AnimatePresence>

            <p className="mt-4 text-center text-[.62rem] font-bold uppercase tracking-[.16em] text-[#777066]">Drag the handle to reveal the transformation</p>
            <div className="mt-6 grid items-center gap-5 sm:grid-cols-[auto_1fr]">
              <div className="flex items-center justify-center gap-3 sm:justify-start">
                <button type="button" onClick={() => move(-1)} className="grid size-12 place-items-center rounded-full border border-[#cfc4b5] bg-white transition-[background-color,border-color,color,transform] duration-200 hover:border-[#171714] hover:bg-[#171714] hover:text-white active:scale-[.95]" aria-label="Show previous transformation project"><ChevronLeft size={20} /></button>
                <p className="min-w-28 text-center text-[.68rem] font-extrabold uppercase tracking-[.17em]" aria-live="polite">Project {String(index + 1).padStart(2, "0")} of {String(visibleProjects.length).padStart(2, "0")}</p>
                <button type="button" onClick={() => move(1)} className="grid size-12 place-items-center rounded-full border border-[#cfc4b5] bg-white transition-[background-color,border-color,color,transform] duration-200 hover:border-[#171714] hover:bg-[#171714] hover:text-white active:scale-[.95]" aria-label="Show next transformation project"><ChevronRight size={20} /></button>
              </div>
              <div className="flex max-w-full flex-wrap items-center justify-center gap-2 sm:justify-end" role="group" aria-label="Choose a transformation project">
                {visibleProjects.map((item, itemIndex) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => chooseProject(itemIndex)}
                    className={`size-3 rounded-full border transition-[background-color,border-color,transform] duration-200 hover:scale-125 ${itemIndex === index ? "border-[#b38b4f] bg-[#d8b874]" : "border-[#8f877b] bg-transparent hover:border-[#171714]"}`}
                    aria-label={`Show ${item.label.toLowerCase()}`}
                    aria-current={itemIndex === index ? "true" : undefined}
                  />
                ))}
              </div>
            </div>
          </div>
          {contactForm}
        </div>
      </div>
    </section>
  );
}
