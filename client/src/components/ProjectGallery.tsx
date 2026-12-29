import { useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Expand } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { portfolioProjects, type RemodelProject } from "@/lib/portfolio";
import ProjectComparison from "./ProjectComparison";

type Category = "all" | RemodelProject["category"];

export default function ProjectGallery() {
  const [category, setCategory] = useState<Category>("all");
  const [selected, setSelected] = useState(portfolioProjects[0]);
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const visible = portfolioProjects.filter(project => category === "all" || project.category === category);

  function move(direction: number) {
    const index = visible.findIndex(project => project.id === selected.id);
    setSelected(visible[(index + direction + visible.length) % visible.length]);
  }

  return <Dialog open={open} onOpenChange={setOpen}>
    <div className="mb-9 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter remodeling projects">
        {([['all', 'All Remodels'], ['kitchen', 'Kitchens'], ['bathroom', 'Bathrooms']] as const).map(([value, label]) => <button key={value} type="button" aria-pressed={category === value} onClick={() => setCategory(value)} className={`min-h-11 rounded-full border px-5 py-2.5 text-xs font-bold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#866232] ${category === value ? "border-[#11110f] bg-[#11110f] text-white" : "border-[#cfc4b5] bg-transparent text-[#37332c] hover:border-[#11110f]"}`}>{label}</button>)}
      </div>
      <p className="text-xs font-bold uppercase tracking-[.15em] text-[#666158]" role="status">{visible.length} {visible.length === 1 ? "project" : "projects"}</p>
    </div>
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {visible.map(project => <button key={project.id} type="button" data-project-id={project.id} onClick={event => { triggerRef.current = event.currentTarget; setSelected(project); setOpen(true); }} className="group min-w-0 overflow-hidden bg-white text-left shadow-[0_16px_40px_rgba(35,28,18,.06)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#866232]" aria-label={`View ${project.label} before and after`}>
        <div className="relative aspect-square overflow-hidden bg-[#e6ddce]"><img src={project.after} alt={`${project.label} completed remodel`} loading="lazy" decoding="async" width="900" height="900" className="size-full object-cover motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-[1.025]" /><span className="absolute left-4 top-4 bg-white/95 px-3 py-2 text-[.6rem] font-extrabold uppercase tracking-[.16em] text-[#37332c]">{project.category === "kitchen" ? "Kitchen remodeling" : "Bathroom remodeling"}</span><span className="absolute bottom-4 right-4 grid size-11 place-items-center rounded-full bg-[#11110f]/90 text-white" aria-hidden="true"><Expand size={17} /></span></div>
        <div className="flex items-center justify-between gap-3 p-6"><span><span className="block font-display text-3xl">{project.label}</span><span className="mt-2 block text-[.62rem] font-extrabold uppercase tracking-[.14em] text-[#866232]">View Before &amp; After</span></span><ArrowRight size={18} className="shrink-0 text-[#866232]" /></div>
      </button>)}
    </div>
    <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-sm bg-[#f8f5ef] p-5 text-[#1c1c19] sm:max-w-[740px] sm:p-8" onCloseAutoFocus={event => { event.preventDefault(); triggerRef.current?.focus({ preventScroll: true }); }}>
      <DialogTitle className="pr-8 font-display text-3xl sm:text-4xl">{selected.label}</DialogTitle>
      <DialogDescription className="text-[#666158]">A real {selected.category} transformation by Regal Remodelers.</DialogDescription>
      <ProjectComparison key={selected.id} project={selected} />
      <div className="mt-1 flex items-center justify-center gap-5"><button type="button" onClick={() => move(-1)} className="grid size-11 place-items-center rounded-full border border-[#cfc4b5] hover:bg-[#efe8dc]" aria-label="Show previous gallery project"><ChevronLeft size={19} /></button><p className="text-xs font-semibold" aria-live="polite">{visible.findIndex(project => project.id === selected.id) + 1} of {visible.length}</p><button type="button" onClick={() => move(1)} className="grid size-11 place-items-center rounded-full border border-[#cfc4b5] hover:bg-[#efe8dc]" aria-label="Show next gallery project"><ChevronRight size={19} /></button></div>
      <DialogClose asChild><a href="#contact-form" onClick={() => window.setTimeout(() => document.getElementById("contact-form")?.scrollIntoView({ behavior: "auto", block: "start" }), 120)} className="btn-dark btn-large mt-3">Get Started on Your Remodel <ArrowRight size={17} /></a></DialogClose>
    </DialogContent>
  </Dialog>;
}
