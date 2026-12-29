import { beforeEach, describe, expect, it, vi } from "vitest";
import { isValidElement, type ReactElement, type ReactNode } from "react";

const state = vi.hoisted(() => ({ values: [] as any[], cursor: 0 }));
vi.mock("react", async importOriginal => {
  const actual = await importOriginal<typeof import("react")>();
  return { ...actual, useEffect: () => {}, useState: () => {
    const index = state.cursor++;
    return [state.values[index], (next: any) => { state.values[index] = typeof next === "function" ? next(state.values[index]) : next; }];
  }, useRef: () => ({ current: null }) };
});

import ProjectGallery from "./ProjectGallery";
import ProjectComparison from "./ProjectComparison";
import { portfolioProjects } from "@/lib/portfolio";

type Element = ReactElement<Record<string, any>>;
function elements(node: ReactNode): Element[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!isValidElement(node)) return [];
  const element = node as Element;
  return [element, ...elements(element.props.children)];
}
function render() { state.cursor = 0; return elements(ProjectGallery()); }
function find(nodes: Element[], predicate: (node: Element) => boolean) {
  const result = nodes.find(predicate);
  if (!result) throw new Error("Gallery control not found");
  return result;
}
function filter(category: string) {
  const label = category === "kitchen" ? "Kitchens" : category === "bathroom" ? "Bathrooms" : "All Remodels";
  find(render(), node => node.type === "button" && node.props.children === label).props.onClick();
}

beforeEach(() => { state.values = ["all", portfolioProjects[0], false]; state.cursor = 0; });

describe("ProjectGallery", () => {
  it("shows all twelve authentic projects, with Kitchen 07 first and deferred grid images", () => {
    const cards = render().filter(node => node.props["data-project-id"]);
    expect(cards).toHaveLength(12);
    expect(cards[0].props["data-project-id"]).toBe("kitchen-7");
    const images = cards.flatMap(card => elements(card.props.children).filter(node => node.type === "img"));
    expect(images.map(image => image.props.src)).toEqual(portfolioProjects.map(project => project.after));
    for (const image of images) expect(image.props.loading).toBe("lazy");
    expect(new Set(portfolioProjects.flatMap(project => [project.before, project.after])).size).toBe(24);
  });

  it("filters kitchens and bathrooms and restores all projects", () => {
    filter("kitchen");
    expect(render().filter(node => node.props["data-project-id"])).toHaveLength(7);
    filter("bathroom");
    expect(render().filter(node => node.props["data-project-id"])).toHaveLength(5);
    expect(render().filter(node => node.props["data-project-id"]).every(node => node.props["data-project-id"].startsWith("bathroom-"))).toBe(true);
    filter("all");
    expect(render().filter(node => node.props["data-project-id"])).toHaveLength(12);
  });

  it("opens the selected comparison and navigates within the filtered category", () => {
    filter("bathroom");
    find(render(), node => node.props["data-project-id"] === "bathroom-a").props.onClick({ currentTarget: {} });
    expect(state.values[2]).toBe(true);
    expect(find(render(), node => node.type === ProjectComparison).props.project.id).toBe("bathroom-a");
    find(render(), node => node.props["aria-label"] === "Show next gallery project").props.onClick();
    expect(find(render(), node => node.type === ProjectComparison).props.project.id).toBe("bathroom-b");
    find(render(), node => node.props["aria-label"] === "Show previous gallery project").props.onClick();
    find(render(), node => node.props["aria-label"] === "Show previous gallery project").props.onClick();
    expect(find(render(), node => node.type === ProjectComparison).props.project.id).toBe("bathroom-f");
    expect(find(render(), node => node.type === "a").props.href).toBe("#contact-form");
  });

  it("uses a square comparison with After revealing from the left and an accessible range", () => {
    state.values = [50]; state.cursor = 0;
    const first = elements(ProjectComparison({ project: portfolioProjects[0] }));
    expect(find(first, node => node.type === "figure").props.className).toContain("aspect-square");
    expect(find(first, node => node.type === "input").props["aria-label"]).toContain("Kitchen 07");
    find(first, node => node.type === "input").props.onChange({ currentTarget: { value: "80" } });
    state.cursor = 0;
    const changed = elements(ProjectComparison({ project: portfolioProjects[0] }));
    const layer = find(changed, node => node.props.style?.clipPath);
    expect(layer.props.style.clipPath).toBe("inset(0 20% 0 0)");
    expect(find(elements(layer.props.children), node => node.type === "img").props.src).toBe(portfolioProjects[0].after);
    expect(find(changed, node => node.type === "input").props["aria-valuetext"]).toBe("80% of the after image visible");
    expect(find(changed, node => node.props.style?.left).props.style.left).toBe("80%");
  });
});
