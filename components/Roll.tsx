import { Fragment } from "react";

/** Text split into letters or words for the rolling step change. Screen readers get the plain text. */
export default function Roll({ text, by = "letter" }: { text: string; by?: "letter" | "word" }) {
  return (
    <>
      <span className="sr">{text}</span>
      <span aria-hidden="true">
        {text.split(" ").map((word, i) => (
          <Fragment key={i}>
            {i > 0 && " "}
            {by === "word" ? <i className="c">{word}</i> : <span className="w">{[...word].map((c, k) => <i key={k} className="c">{c}</i>)}</span>}
          </Fragment>
        ))}
      </span>
    </>
  );
}
