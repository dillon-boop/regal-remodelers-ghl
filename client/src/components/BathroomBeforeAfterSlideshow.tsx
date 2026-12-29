import { type KeyboardEvent, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";

type BathroomProject = {
  id: string;
  label: string;
  before: string;
  after: string;
};

const bathroomProjects: BathroomProject[] = [
  { id: "bathroom-b", label: "Bathroom 01", before: "/assets/media/Bath-B-before_5f77f463_13812614.webp", after: "/assets/media/bath-b-after_0c88fb5f_c6d2a975.webp" },
  { id: "bathroom-c", label: "Bathroom 02", before: "/assets/media/Bath-C-before_615267a1_f39816d2.webp", after: "/assets/media/bath-c-after_0c6349d3_cb4c9dc6.webp" },
  { id: "bathroom-e", label: "Bathroom 03", before: "/assets/media/bath-e-before_a799b8a9_e684d391.webp", after: "/assets/media/bath-e-after_1b07b5a2_b3978f2b.webp" },
  { id: "bathroom-f", label: "Bathroom 04", before: "/assets/media/bath-f-before_f905540a_d27be82c.webp", after: "/assets/media/bath-f-after_91911f22_344dad73.webp" },
];

export default function BathroomBeforeAfterSlideshow({ className = "mt-14" }: { className?: string }) {
  const [index, setIndex] = useState(0);
  const [reveal, setReveal] = useState(50);
  const reduceMotion = useReducedMotion();
  const project = bathroomProjects[index];

  useEffect(() => {
    const neighbors = [
      bathroomProjects[(index + 1) % bathroomProjects.length],
      bathroomProjects[(index - 1 + bathroomProjects.length) % bathroomProjects.length],
    ];
    neighbors.forEach((item) => {
      [item.before, item.after].forEach((src) => {
        const image = new Image();
        image.src = src;
      });
    });
  }, [index]);

  function selectProject(nextIndex: number) {
    setReveal(50);
    setIndex(nextIndex);
  }

  function move(direction: number) {
    selectProject((index + direction + bathroomProjects.length) % bathroomProjects.length);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.target instanceof HTMLInputElement) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    move(event.key === "ArrowLeft" ? -1 : 1);
  }

  return (
    <div
      className={`${className} outline-none focus-visible:ring-2 focus-visible:ring-[#b38b4f] focus-visible:ring-offset-4`}
      role="region"
      aria-roledescription="carousel"
      aria-label="Bathroom before and after project slideshow"
      tabIndex={0}
      onKeyDown={handleKeyDown}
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
          <button type="button" onClick={() => move(-1)} className="grid size-12 place-items-center rounded-full border border-[#cfc4b5] bg-white transition-[background-color,border-color,color,transform] duration-200 hover:border-[#171714] hover:bg-[#171714] hover:text-white active:scale-[.95]" aria-label="Show previous bathroom project"><ChevronLeft size={20} /></button>
          <p className="min-w-28 text-center text-[.68rem] font-extrabold uppercase tracking-[.17em]" aria-live="polite">Project {String(index + 1).padStart(2, "0")} of 04</p>
          <button type="button" onClick={() => move(1)} className="grid size-12 place-items-center rounded-full border border-[#cfc4b5] bg-white transition-[background-color,border-color,color,transform] duration-200 hover:border-[#171714] hover:bg-[#171714] hover:text-white active:scale-[.95]" aria-label="Show next bathroom project"><ChevronRight size={20} /></button>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-end" role="group" aria-label="Choose a bathroom project">
          {bathroomProjects.map((item, itemIndex) => (
            <button
              key={item.id}
              type="button"
              onClick={() => selectProject(itemIndex)}
              className={`size-3 rounded-full border transition-[background-color,border-color,transform] duration-200 hover:scale-125 ${itemIndex === index ? "border-[#b38b4f] bg-[#d8b874]" : "border-[#8f877b] bg-transparent hover:border-[#171714]"}`}
              aria-label={`Show ${item.label.toLowerCase()}`}
              aria-current={itemIndex === index ? "true" : undefined}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
