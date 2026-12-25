/** Text that is split into letters or words for the rolling step change, but only once a reader comes near: see `split`. */
export default function Roll({ text, by = "letter" }: { text: string; by?: "letter" | "word" }) {
  return <span data-roll={by}>{text}</span>;
}

const el = (tag: string, cls: string, text = "") => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
/** Splits every Roll inside `root`. Screen readers keep the plain text. The text of a Roll never changes, so React has no reason to touch it again. */
export function split(root: HTMLElement) {
  root.querySelectorAll<HTMLElement>("[data-roll]:not([data-split])").forEach((r) => {
    const text = r.textContent ?? "", show = document.createElement("span");
    show.setAttribute("aria-hidden", "true");
    text.split(" ").forEach((word, i) => {
      if (i) show.append(" ");
      if (r.dataset.roll === "word") { show.append(el("i", "c", word)); return; }
      const w = el("span", "w"); w.append(...[...word].map((c) => el("i", "c", c))); show.append(w);
    });
    r.dataset.split = ""; r.replaceChildren(el("span", "sr", text), show);
  });
}
