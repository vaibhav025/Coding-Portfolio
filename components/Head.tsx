import Decode from "./Decode";
export function Head({ id, eyebrow, sans, serif }: { id: string; eyebrow: string; sans: string; serif: string }) {
  return (
    <div className="head">
      <p className="eyebrow">{eyebrow}</p>
      <h2 id={`h-${id}`}><Decode text={sans} /> <Decode text={serif} className="serif" delay={0.15} /></h2>
    </div>
  );
}
