export type RemodelProject = {
  id: string;
  category: "kitchen" | "bathroom";
  label: string;
  before: string;
  after: string;
};

// Existing user-supplied project photography; Kitchen 07 remains the first project.
export const portfolioProjects: RemodelProject[] = [
  { id: "kitchen-7", category: "kitchen", label: "Kitchen 07", before: "/assets/media/7before_f9cd442e.webp", after: "/assets/media/7after_56dee190.webp" },
  { id: "kitchen-1", category: "kitchen", label: "Kitchen 01", before: "/assets/media/1before_40bb2bbf.webp", after: "/assets/media/1after_539ee655.webp" },
  { id: "bathroom-a", category: "bathroom", label: "Bathroom A", before: "/assets/media/Bath-A-before_a243f524_6d99a080.webp", after: "/assets/media/Bath-A-afterpng_c9a597cb_c0822093.webp" },
  { id: "kitchen-2", category: "kitchen", label: "Kitchen 02", before: "/assets/media/2before_366fb53e.webp", after: "/assets/media/2after_3a35e8dd.webp" },
  { id: "bathroom-b", category: "bathroom", label: "Bathroom B", before: "/assets/media/Bath-B-before_5f77f463_13812614.webp", after: "/assets/media/bath-b-after_0c88fb5f_c6d2a975.webp" },
  { id: "kitchen-3", category: "kitchen", label: "Kitchen 03", before: "/assets/media/3before_e06be35d.webp", after: "/assets/media/3after_10268e2e.webp" },
  { id: "bathroom-c", category: "bathroom", label: "Bathroom C", before: "/assets/media/Bath-C-before_615267a1_f39816d2.webp", after: "/assets/media/bath-c-after_0c6349d3_cb4c9dc6.webp" },
  { id: "kitchen-4", category: "kitchen", label: "Kitchen 04", before: "/assets/media/4before_cd864a98.webp", after: "/assets/media/4after_64fda4fc.webp" },
  { id: "bathroom-e", category: "bathroom", label: "Bathroom E", before: "/assets/media/bath-e-before_a799b8a9_e684d391.webp", after: "/assets/media/bath-e-after_1b07b5a2_b3978f2b.webp" },
  { id: "kitchen-5", category: "kitchen", label: "Kitchen 05", before: "/assets/media/5before_b6f10fe2.webp", after: "/assets/media/5after_02b0e919.webp" },
  { id: "bathroom-f", category: "bathroom", label: "Bathroom F", before: "/assets/media/bath-f-before_f905540a_d27be82c.webp", after: "/assets/media/bath-f-after_91911f22_344dad73.webp" },
  { id: "kitchen-6", category: "kitchen", label: "Kitchen 06", before: "/assets/media/6before_5a600252.webp", after: "/assets/media/6after_9080b3c1.webp" },
];
