import { beforeEach, describe, expect, it, vi } from "vitest";
import { isValidElement, type ReactElement, type ReactNode } from "react";

const state = vi.hoisted(() => ({ values: [0, 50] as unknown[], cursor: 0 }));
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
    useEffect: () => {},
  };
});
vi.mock("framer-motion", () => ({
  motion: { figure: "figure" },
  AnimatePresence: ({ children }: { children: ReactNode }) => children,
  useReducedMotion: () => false,
}));

import KitchenBeforeAfterSlideshow from "./KitchenBeforeAfterSlideshow";

type TestElement = ReactElement<Record<string, any>>;
function elements(node: ReactNode): TestElement[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!isValidElement(node)) return [];
  const element = node as TestElement;
  return [element, ...elements(element.props.children)];
}
function render() {
  state.cursor = 0;
  return elements(KitchenBeforeAfterSlideshow({ className: "min-w-0" }));
}
function find(nodes: TestElement[], predicate: (node: TestElement) => boolean) {
  const result = nodes.find(predicate);
  if (!result) throw new Error("Expected kitchen comparison control was not found");
  return result;
}
function changeReveal(value: number) {
  find(render(), node => node.type === "input").props.onChange({ currentTarget: { value: String(value) } });
}

beforeEach(() => {
  state.values = [0, 50];
  state.cursor = 0;
});

describe("KitchenBeforeAfterSlideshow matching layout", () => {
  it("starts with Kitchen 07, uses square imagery, and removes the extra CTA", () => {
    const nodes = render();
    expect(nodes[0].props.className).toContain("min-w-0");
    expect(nodes[0].props.className).not.toContain("mt-14");
    expect(find(nodes, node => node.type === "figure").props.className).toContain("aspect-square");
    expect(nodes.filter(node => node.type === "img").map(node => node.props.src)).toEqual([
      "/assets/media/7before_f9cd442e.webp", "/assets/media/7after_56dee190.webp",
    ]);
    expect(find(nodes, node => node.type === "input").props["aria-label"]).toBe("Compare before and after for Kitchen 07");
    expect(nodes.some(node => node.type === "a")).toBe(false);
  });

  it("keeps the reversed reveal direction and updates its handle and accessible percentage", () => {
    changeReveal(80);
    const nodes = render();
    const layer = find(nodes, node => node.props.style?.clipPath);
    expect(layer.props.style.clipPath).toBe("inset(0 20% 0 0)");
    expect(elements(layer.props.children).find(node => node.type === "img")?.props.alt).toBe("Kitchen 07 after remodeling");
    expect(find(nodes, node => node.props.style?.left).props.style.left).toBe("80%");
    expect(find(nodes, node => node.type === "input").props["aria-valuetext"]).toBe("80% of the after image visible");
  });

  it("cycles every supplied pair and resets the divider on project navigation", () => {
    const sources = new Set<string>();
    for (let index = 0; index < 7; index++) {
      for (const image of render().filter(node => node.type === "img")) sources.add(image.props.src);
      changeReveal(75);
      find(render(), node => node.props["aria-label"] === "Show next kitchen project").props.onClick();
      expect(state.values[1]).toBe(50);
    }
    expect(sources.size).toBe(14);
    expect(state.values[0]).toBe(0);
    find(render(), node => node.props["aria-label"] === "Show previous kitchen project").props.onClick();
    expect(find(render(), node => node.type === "input").props["aria-label"]).toBe("Compare before and after for Kitchen 06");
  });

  it("keeps all seven dots with Kitchen 07 first and resets the divider on selection", () => {
    const dots = find(render(), node => node.props["aria-label"] === "Choose a kitchen project").props.children;
    expect(dots).toHaveLength(7);
    expect(dots[0].props["aria-label"]).toBe("Show kitchen 07");
    expect(dots[0].props["aria-current"]).toBe("true");
    changeReveal(30);
    find(render(), node => node.props["aria-label"] === "Show kitchen 03").props.onClick();
    expect(state.values[1]).toBe(50);
    expect(find(render(), node => node.type === "input").props["aria-label"]).toBe("Compare before and after for Kitchen 03");
  });

  it("does not switch projects when arrow keys operate the comparison range", () => {
    const carousel = render()[0];
    const preventDefault = vi.fn();
    carousel.props.onKeyDown({ target: { tagName: "INPUT" }, key: "ArrowRight", preventDefault });
    expect(state.values[0]).toBe(0);
    expect(preventDefault).not.toHaveBeenCalled();
    carousel.props.onKeyDown({ target: { tagName: "DIV" }, key: "ArrowRight", preventDefault });
    expect(state.values[0]).toBe(1);
    expect(preventDefault).toHaveBeenCalledOnce();
  });
});
