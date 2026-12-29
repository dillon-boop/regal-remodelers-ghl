import { beforeEach, describe, expect, it, vi } from "vitest";
import { isValidElement, type ReactElement, type ReactNode } from "react";

const state = vi.hoisted(() => ({ values: [0, 50] as unknown[], cursor: 0, touch: { current: null as number | null } }));
vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useState: () => {
      const index = state.cursor++;
      return [state.values[index], (next: unknown) => {
        state.values[index] = typeof next === "function" ? (next as (value: unknown) => unknown)(state.values[index]) : next;
      }];
    },
    useRef: () => state.touch,
    useEffect: () => {},
  };
});
vi.mock("framer-motion", () => ({
  motion: { figure: "figure" },
  AnimatePresence: ({ children }: { children: ReactNode }) => children,
  useReducedMotion: () => false,
}));

import BeforeAfterSlideshow from "./BeforeAfterSlideshow";

type TestElement = ReactElement<Record<string, any>>;
function elements(node: ReactNode): TestElement[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!isValidElement(node)) return [];
  const element = node as TestElement;
  return [element, ...elements(element.props.children)];
}
function render() {
  state.cursor = 0;
  return elements(BeforeAfterSlideshow({ contactForm: <div id="contact-form">Sample form</div> }));
}
function find(nodes: TestElement[], predicate: (node: TestElement) => boolean) {
  const result = nodes.find(predicate);
  if (!result) throw new Error("Expected comparison element was not found");
  return result;
}
function changeReveal(value: number) {
  find(render(), node => node.type === "input" && node.props.type === "range").props.onChange({ currentTarget: { value: String(value) } });
}

beforeEach(() => {
  state.values = [0, 50];
  state.cursor = 0;
  state.touch.current = null;
});

describe("BeforeAfterSlideshow", () => {
  it("uses a beige section and square comparison beside the form without category filters", () => {
    const nodes = render();
    expect(find(nodes, node => node.type === "section").props.className).toContain("bg-[#efe8dc]");
    const grid = find(nodes, node => node.props.className?.includes("lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]"));
    const children = grid.props.children.filter(isValidElement) as TestElement[];
    expect(children[0].props.id).toBe("transformation-slideshow");
    expect(children[1].props.id).toBe("contact-form");
    expect(find(nodes, node => node.type === "figure").props.className).toContain("aspect-square");
    expect(nodes.some(node => node.props["aria-label"] === "Filter transformation projects")).toBe(false);
    expect(nodes.some(node => node.props.children === "All Projects")).toBe(false);
    expect(nodes.some(node => node.type === "a")).toBe(false);
  });

  it("removes the introduction paragraph without removing slideshow guidance or live project labels", () => {
    const nodes = render();
    const paragraphs = nodes.filter(node => node.type === "p");
    expect(paragraphs.some(node => String(node.props.children).includes("Compare twelve completed"))).toBe(false);
    expect(nodes.some(node => node.props.className?.includes("lg:grid-cols-[.8fr_1.2fr]"))).toBe(false);
    expect(find(nodes, node => node.type === "h2").props.id).toBe("transformations-title");
    expect(paragraphs.some(node => node.props.children === "Drag the handle to reveal the transformation")).toBe(true);
    expect(paragraphs.filter(node => node.props["aria-live"] === "polite")).toHaveLength(2);
    expect(nodes.some(node => node.props.id === "contact-form")).toBe(true);
  });

  it("shows the supplied Kitchen 07 before/after pair first", () => {
    const nodes = render();
    expect(nodes.filter(node => node.type === "img").map(node => node.props.src)).toEqual([
      "/assets/media/7before_f9cd442e.webp",
      "/assets/media/7after_56dee190.webp",
    ]);
    expect(find(nodes, node => node.type === "input").props["aria-label"]).toBe("Compare before and after for Kitchen 07");
    const dots = find(nodes, node => node.props["aria-label"] === "Choose a transformation project").props.children;
    expect(dots[0].props["aria-label"]).toBe("Show kitchen 07");
    expect(dots[0].props["aria-current"]).toBe("true");
  });

  it("reveals more of the After image when the divider moves right", () => {
    changeReveal(80);
    const nodes = render();
    const layer = find(nodes, node => node.props.style?.clipPath);
    expect(layer.props.style.clipPath).toBe("inset(0 20% 0 0)");
    expect(elements(layer.props.children).find(node => node.type === "img")?.props.alt).toBe("Kitchen 07 after remodeling");
    const range = find(nodes, node => node.type === "input" && node.props.type === "range");
    expect(range.props.value).toBe(80);
    expect(range.props["aria-valuetext"]).toBe("80% of the after image visible");
    expect(find(nodes, node => node.props.style?.left).props.style.left).toBe("80%");
  });

  it("keeps all twelve pairs and resets the divider on project navigation", () => {
    const sources = new Set<string>();
    for (let index = 0; index < 12; index++) {
      const nodes = render();
      for (const image of nodes.filter(node => node.type === "img")) sources.add(image.props.src);
      changeReveal(75);
      find(render(), node => node.props["aria-label"] === "Show next transformation project").props.onClick();
      expect(state.values[1]).toBe(50);
    }
    expect(sources.size).toBe(24);
    expect(state.values[0]).toBe(0);
    find(render(), node => node.props["aria-label"] === "Show previous transformation project").props.onClick();
    expect(state.values[0]).toBe(11);
  });

  it("keeps all project dots and resets the divider when a dot is selected", () => {
    changeReveal(25);
    const nodes = render();
    const dots = find(nodes, node => node.props["aria-label"] === "Choose a transformation project").props.children;
    expect(dots).toHaveLength(12);
    const dot = find(nodes, node => node.props["aria-label"] === "Show bathroom f");
    dot.props.onClick();
    expect(state.values).toEqual([10, 50]);
    expect(find(render(), node => node.type === "input").props["aria-label"]).toBe("Compare before and after for Bathroom F");
  });

  it("keeps comparison-range keyboard and touch events separate from project navigation", () => {
    const carousel = find(render(), node => node.props.id === "transformation-slideshow");
    const preventDefault = vi.fn();
    carousel.props.onKeyDown({ target: { tagName: "INPUT" }, key: "ArrowRight", preventDefault });
    expect(state.values[0]).toBe(0);
    expect(preventDefault).not.toHaveBeenCalled();
    carousel.props.onKeyDown({ target: { tagName: "DIV" }, key: "ArrowRight", preventDefault });
    expect(state.values[0]).toBe(1);
    carousel.props.onTouchStart({ target: { tagName: "INPUT" }, changedTouches: [{ clientX: 200 }] });
    carousel.props.onTouchEnd({ target: { tagName: "INPUT" }, changedTouches: [{ clientX: 50 }] });
    expect(state.values[0]).toBe(1);
    carousel.props.onTouchStart({ target: { tagName: "DIV" }, changedTouches: [{ clientX: 200 }] });
    carousel.props.onTouchEnd({ target: { tagName: "DIV" }, changedTouches: [{ clientX: 50 }] });
    expect(state.values[0]).toBe(2);
  });
});
