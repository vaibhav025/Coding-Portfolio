import Intro from "@/components/Intro";
import Root from "@/components/Root";
import { Bars, Caption } from "@/components/Frame";
import { Head } from "@/components/Head";
import Jobs from "@/components/Jobs";
import Skills from "@/components/Skills";
import Projects from "@/components/Projects";
import ProjectPanel from "@/components/ProjectPanel";
import Sites from "@/components/Sites";
import ContactForm from "@/components/ContactForm";
import { about, achievements, chips, education, headlines, leadership, site } from "@/content/site";

const ext = { target: "_blank", rel: "noreferrer" };
const List = ({ title, items }: { title: string; items: { title: string; note: string }[] }) => (
  <div data-reveal className="facts">
    <h3 className="eyebrow">{title}</h3>
    <ul>{items.map((a) => <li key={a.title}><strong>{a.title}</strong><span>{a.note}</span></li>)}</ul>
  </div>
);

export default function Page() {
  return (
    <>
      <Intro />
      <div className="skips"><a href="#projects">Skip to projects</a><a href="#websites">Skip to websites</a><a href="#contact">Skip to contact</a></div>
      <Bars />
      <Root />
      <Caption />
      <main>
        <section id="home" aria-label="Introduction">
          <div className="hero-text"><h1>{site.name}</h1><p>{site.intro}</p><p>{site.proof}</p></div>
        </section>
        <div id="spacer-a"><p className="sr">{chips.gallery}</p></div>

        <section id="about" className="day" aria-labelledby="h-about">
          <div className="slot" data-track="about-slot" aria-hidden="true" />
          <div className="wrap half">
            <Head id="about" {...headlines.about} />
            <p className="big" data-reveal>{about.body}</p>
            <p className="big strong" data-reveal>{about.looking}</p>
            <dl className="row" data-reveal>{about.facts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}</dl>
            <div className="links" data-reveal>
              <a className="pill dark" href={site.resume} {...ext}><span>Résumé<b className="sr"> PDF (opens in a new tab)</b></span></a>
              <a className="ul" href={site.github} {...ext}>GitHub</a><a className="ul" href={site.linkedin} {...ext}>LinkedIn</a>
            </div>
          </div>
        </section>
        <section id="experience" className="day" aria-labelledby="h-experience">
          <div className="wrap half"><Head id="experience" {...headlines.experience} /><Jobs /></div>
        </section>

        <div id="spacer-b"><p className="sr">{chips.studio}</p></div>
        <section id="skills" className="night" aria-labelledby="h-skills">
          <div className="slot" data-track="skills-slot" aria-hidden="true" />
          <div className="wrap half"><Head id="skills" {...headlines.skills} /><Skills /></div>
        </section>
        <Projects />
        <Sites />

        <div id="spacer-c" />
        <section id="achievements" className="night" aria-labelledby="h-achievements">
          <div className="wrap">
            <Head id="achievements" {...headlines.achievements} />
            <div className="cols"><List title="Achievements" items={achievements} /><div><List title="Education" items={education} /><List title="Leadership" items={leadership} /></div></div>
          </div>
        </section>
        <section id="contact" className="night" aria-labelledby="h-contact">
          <div className="blob" data-track="blob" aria-hidden="true" />
          <div className="cform">
            <Head id="contact" {...headlines.contact} />
            <p className="looking">{about.looking}</p>
            <ContactForm />
            <ul className="social">
              <li><a href={`mailto:${site.email}`}>{site.email}</a></li>
              <li><a href={site.linkedin} {...ext}>LinkedIn</a></li><li><a href={site.github} {...ext}>GitHub</a></li><li><a href={site.resume} {...ext}>Résumé</a></li>
            </ul>
          </div>
          <p className="copy-m">{site.copyright}</p>
        </section>
      </main>
      <ProjectPanel />
    </>
  );
}
