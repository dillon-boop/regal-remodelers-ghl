import { useEffect } from "react";

export function useMobileContactJump(formBoxId: string) {
  useEffect(() => {
    let alignmentTimers: number[] = [];

    function handleEstimateClick(event: MouseEvent) {
      if (!window.matchMedia("(max-width: 767px)").matches) return;

      const clickedElement = event.target;
      if (!(clickedElement instanceof Element)) return;

      const estimateLink = clickedElement.closest<HTMLAnchorElement>("a[href]");
      if (!estimateLink) return;
      const targetHash = estimateLink.getAttribute("href");
      if (targetHash !== "#estimate" && targetHash !== `#${formBoxId}`) return;

      const formBox = document.getElementById(formBoxId);
      if (!formBox) return;

      event.preventDefault();
      const url = new URL(window.location.href);
      url.hash = targetHash;
      window.history.replaceState(null, "", url);

      alignmentTimers.forEach(window.clearTimeout);
      alignmentTimers = [0, 120, 350, 750, 1300].map((delay) => window.setTimeout(() => {
        formBox.scrollIntoView({ behavior: "auto", block: "start" });
      }, delay));
    }

    document.addEventListener("click", handleEstimateClick);
    return () => {
      document.removeEventListener("click", handleEstimateClick);
      alignmentTimers.forEach(window.clearTimeout);
    };
  }, [formBoxId]);
}
