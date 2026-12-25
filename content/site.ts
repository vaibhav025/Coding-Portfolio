// Every fact and every line of copy on the site lives here.

export const site = {
  name: "Vaibhav Singla",
  /** Where the site lives. Used for link previews and search engines. */
  url: "https://portfolio.vaibhav-singla-coding.workers.dev",
  wordmark: "VAIBHAV",
  tagline: "AI/ML and web developer",
  location: "Delhi, India",
  email: "singlavaibhav98@gmail.com",
  linkedin: "https://www.linkedin.com/in/vaibhav-singla-b96030358",
  github: "https://github.com/vaibhav025",
  resume: "/Vaibhav-Singla-Resume.pdf",
  intro: "IT undergraduate in Delhi, looking for AI/ML and software development internships.",
  proof: "2x hackathon winner. AI/ML intern at Free Toyam.",
  copyright: "© Vaibhav Singla 2026. Delhi, India.",
  description:
    "Vaibhav Singla, Information Technology undergraduate in Delhi building AI-powered web applications with TypeScript, React, Next.js and LLM APIs.",
};

export const chips = {
  gallery: "AI-powered products, shipped.",
  studio: "Selected work. Built to make an impact.",
};

export const headlines = {
  about: { eyebrow: "About", sans: "Student by degree,", serif: "builder by habit." },
  experience: { eyebrow: "Experience", sans: "Learning the work", serif: "by doing it." },
  skills: { eyebrow: "Skills", sans: "The tools", serif: "I reach for." },
  projects: { eyebrow: "Projects", sans: "Selected work,", serif: "up close." },
  websites: { eyebrow: "Websites", sans: "Websites", serif: "I’ve worked on." },
  achievements: { eyebrow: "Track record", sans: "Two wins,", serif: "seven finals." },
  contact: { eyebrow: "Contact", sans: "Let’s build", serif: "something useful." },
};

export const about = {
  body: "I’m an IT student in Delhi. I build web apps that use AI, with TypeScript, React, Next.js and LLM APIs. I have won two hackathons and reached the finals of seven.",
  looking: "Looking for AI/ML and software development internships.",
  facts: [
    { label: "Degree", value: "B.Tech, Information Technology" },
    { label: "University", value: "USICT, GGSIP University" },
    { label: "Years", value: "2025 to 2029" },
    { label: "CGPA", value: "8.80" },
  ],
};

export type Job = {
  role: string; org: string; dates: string;
  /** ISO dates. "incoming" shows before `start`, "present" shows until `end`. */
  start: string; end?: string; body?: string;
};
export const experience: Job[] = [
  { role: "AI/ML Intern", org: "IIT Patna", dates: "Jan 2027 to Feb 2027", start: "2027-01-01", end: "2027-02-28" },
  {
    role: "AI/ML Intern", org: "Free Toyam", dates: "Jul 2026 to present", start: "2026-07-01",
    body: "I build automation pipelines and in-house AI/ML workflows. They make routine tasks simpler for the team.",
  },
];

export const skills = [
  { name: "Languages", sign: "LANGUAGES", tools: ["JavaScript", "TypeScript", "HTML", "CSS"] },
  { name: "Frameworks", sign: "FRAMEWORKS", tools: ["React", "Next.js", "Node.js", "Tailwind CSS"] },
  { name: "AI / LLM", sign: "AI / LLM", tools: ["Gemini API", "Groq", "Prompt engineering", "LLM-as-judge evaluation"] },
  { name: "Databases and services", sign: "SERVICES", tools: ["Supabase", "Firebase (Firestore)", "Razorpay", "Cloudinary"] },
  { name: "Tools and design", sign: "TOOLS", tools: ["Git", "GitHub", "Vercel", "UI/UX design", "Design systems"] },
];

/**
 * One entry is one step of the Projects chapter: the counter, the rail and the carousel all follow this list.
 * A new project also needs a glyph and a small interface with its id in three/faces.ts.
 */
export type Project = {
  id: string; name: string; line: string; context: string; role: string; built: string[]; stack: string[]; github: string;
  /** Tints the light beams, the tile rim, the ticks and the rail. */
  accent: string;
  /** One short line for the tooltip and the tile's header. */
  short: string;
  /** Four features. Each one was checked against the project's code. */
  checks: string[];
  /** Short versions of the role and the stack, set large under the checklist. */
  myRole: string; builtWith: string;
  /** Two true figures for the tile. */
  stats: { label: string; value: number; unit?: string }[];
};
export const projects: Project[] = [
  {
    id: "rosetta", name: "Rosetta", line: "AI that explains code changes to the whole team.",
    context: "Team project", role: "UI/UX designer and team lead",
    built: [
      "Explains each GitHub commit six ways, from engineer to CMO, with a flowchart.",
      "Verification pipeline checks each explanation against the real diff with code rules and an LLM judge scoring out of 100; outputs below 75 are rewritten, then flagged for review.",
      "Role-based workspaces, GitHub webhook ingestion, and an “Ask Why” loop that routes questions to the author.",
    ],
    stack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Gemini API", "Groq", "Firestore", "Mermaid", "GitHub Webhooks", "Vercel"],
    github: "https://github.com/vaibhav025/Rosetta",
    accent: "#50C878", short: "One commit, explained six ways",
    checks: ["Six explanations per commit", "Checked against the real code", "Role-based workspaces", "“Ask Why” routed to the author"],
    myRole: "UI/UX and team lead", builtWith: "Next.js, Gemini API",
    stats: [{ label: "Audiences", value: 6 }, { label: "Pass mark", value: 75, unit: "/100" }],
  },
  {
    id: "jugaadhub", name: "JugaadHub", line: "Campus peer-to-peer rental marketplace.",
    context: "Team project", role: "UI/UX designer and team lead",
    built: [
      "Verified students list, discover, rent and return gear within a campus community.",
      "Wallet and Razorpay checkout, escrow-style deposit locking, OTP-based handover.",
      "Real-time chat with privacy masking, camera-based before/after proof, role-gated admin analytics.",
    ],
    stack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Supabase", "Razorpay", "Cloudinary"],
    // The brief's /JugaadHub address returns 404; the public repository is JugaadHub-Final.
    github: "https://github.com/vaibhav025/JugaadHub-Final",
    accent: "#D1F2EB", short: "Lend, rent and return on campus",
    checks: ["Campus email sign-in", "Razorpay checkout and wallet", "Handover code at checkout", "Real-time chat with privacy masking"],
    myRole: "UI/UX and team lead", builtWith: "Next.js, Supabase",
    stats: [{ label: "Ways to pay", value: 2 }, { label: "Handover OTP", value: 4, unit: "digits" }],
  },
  {
    id: "shelfsense", name: "ShelfSense", line: "AI price and stock intelligence for online sellers.",
    context: "HackIIITD, Team CodeCrunchers", role: "UI/UX designer",
    built: [
      "Tracks sellers’ and rivals’ products on a live heatmap: Zepto and Instamart per pincode, Amazon and Flipkart per listing.",
      "I designed the UX, the design system, 9 screens and a one-tap Telegram approval flow.",
      "Every status colour is paired with an icon and label.",
    ],
    stack: ["Next.js", "FastAPI", "Supabase", "Gemini API", "TinyFish agents", "Telegram Bot"],
    github: "https://github.com/vaibhav025/HackIIITD",
    accent: "#2E9C64", short: "Price and stock by pincode",
    checks: ["Live pincode heatmap", "Design system and product screens", "One-tap Telegram approval", "Icons and labels on every status colour"],
    myRole: "UI/UX designer", builtWith: "Next.js, FastAPI",
    stats: [{ label: "Marketplaces", value: 4 }, { label: "Screens designed", value: 9 }],
  },
];
/** Five tiles that travel round Byte with the projects. Every name comes from the stacks and skills above. */
export const tech = [
  { id: "code", name: "Front end", short: "React, Next.js, TypeScript" },
  { id: "data", name: "Databases", short: "Supabase and Firestore" },
  { id: "spark", name: "AI", short: "Gemini API and Groq" },
  { id: "nodes", name: "Integrations", short: "GitHub, Razorpay, Telegram" },
  { id: "grid", name: "Interface design", short: "Layouts and design systems" },
];

export type Website = {
  /** `line` says what the screenshot shows. */
  id: string; name: string; line: string; role: string; tags: string[];
  /** Screenshot in /public/sites. Make one with: node scripts/capture-site.mjs <url> <id> */
  image: string;
  /** Width over height of the browser frame, for a picture that is wider than the usual 1.5. */
  shape?: number;
  /** Leave out when there is no permanent live link; the Visit button is then hidden. */
  url?: string; code?: string;
  /** Hidden from the site until this is removed. */
  draft?: boolean;
};
const allWebsites: Website[] = [
  {
    // Client work, still being built. The code belongs to the client, so there is no code link.
    id: "funfolio", name: "Funfolio", line: "Live art stalls for events across India, from caricatures to glitter bars.", role: "Client website, in progress",
    tags: ["JavaScript", "GSAP", "Supabase"], image: "/sites/funfolio.jpg", url: "https://funfolio-website.vercel.app/",
  },
  {
    id: "rosetta", name: "Rosetta", line: "A code change explained to a manager, as a flowchart.", role: "UI/UX designer and team lead",
    tags: ["Next.js", "TypeScript", "Gemini API"], image: "/sites/rosetta.jpg", code: "https://github.com/vaibhav025/Rosetta",
  },
  {
    id: "jugaadhub", name: "JugaadHub", line: "The front door of the campus rental marketplace.", role: "UI/UX designer and team lead",
    tags: ["Next.js", "Supabase", "Razorpay"], image: "/sites/jugaadhub.jpg", shape: 1.7, code: "https://github.com/vaibhav025/JugaadHub-Final",
  },
  {
    id: "shelfsense", name: "ShelfSense", line: "One product’s stock and price, pincode by pincode.", role: "UI/UX designer, Team CodeCrunchers",
    tags: ["Next.js", "FastAPI", "Telegram Bot"], image: "/sites/shelfsense.jpg", code: "https://github.com/vaibhav025/HackIIITD",
  },
];
export const websitesNote = "The projects above in the browser, and one client site.";
export const websites = allWebsites.filter((w) => !w.draft);

export const achievements = [
  { title: "Winner, Hack-The-Den", note: "2026" },
  { title: "Winner, VihaanX (DTU)", note: "2026" },
  { title: "7x hackathon finalist", note: "Including ORBIX (IIIT Delhi), Devlympics (NSUT), MAIT and Masters’ Union" },
];
export const education = [
  {
    title: "B.Tech, Information Technology",
    note: "USICT, Guru Gobind Singh Indraprastha University, Delhi. 2025 to 2029. CGPA 8.80",
  },
];
export const leadership = [
  { title: "Campus Ambassador, eDC IIT Delhi", note: "Jan 2026 to present" },
  { title: "Deputy Head Boy, Bal Bharati Public School, Pitampura", note: "Representing 500+ students" },
];

export const sections = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "experience", label: "Experience" },
  { id: "skills", label: "Skills" },
  { id: "projects", label: "Projects" },
  { id: "websites", label: "Websites" },
  { id: "achievements", label: "Achievements" },
  { id: "contact", label: "Contact" },
] as const;
