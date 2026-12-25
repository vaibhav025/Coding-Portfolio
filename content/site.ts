// Every fact and every line of copy on the site lives here.

export const site = {
  name: "Vaibhav Singla",
  wordmark: "vaibhav",
  tagline: "AI/ML and web developer",
  location: "Delhi, India",
  email: "singlavaibhav98@gmail.com",
  linkedin: "https://www.linkedin.com/in/vaibhav-singla-b96030358",
  github: "https://github.com/vaibhav025",
  resume: "/Vaibhav-Singla-Resume.pdf",
  intro: "IT undergraduate in Delhi, looking for AI/ML and software development internships.",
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
  achievements: { eyebrow: "Achievements and education", sans: "Two wins,", serif: "seven finals." },
  contact: { eyebrow: "Contact / Vaibhav", sans: "Let’s build", serif: "something useful." },
};

export const about = {
  body: "Information Technology undergraduate building AI-powered web applications with TypeScript, React, Next.js and LLM APIs. 2x hackathon winner and 7x finalist.",
  looking: "Looking for AI/ML and software development internships.",
  facts: [
    { label: "Degree", value: "B.Tech, Information Technology" },
    { label: "University", value: "USICT, GGSIPU, Delhi" },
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
    body: "Building automation pipelines and internal AI/ML-driven workflows to streamline recurring operational tasks.",
  },
];

export const skills = [
  { name: "Languages", sign: "LANGUAGES", tools: ["JavaScript", "TypeScript", "HTML", "CSS"] },
  { name: "Frameworks", sign: "FRAMEWORKS", tools: ["React", "Next.js", "Node.js", "Tailwind CSS"] },
  { name: "AI / LLM", sign: "AI / LLM", tools: ["Gemini API", "Groq", "Prompt engineering", "LLM-as-judge evaluation"] },
  { name: "Databases and services", sign: "SERVICES", tools: ["Supabase", "Firebase (Firestore)", "Razorpay", "Cloudinary"] },
  { name: "Tools and design", sign: "TOOLS", tools: ["Git", "GitHub", "Vercel", "UI/UX design", "Design systems"] },
];

export type Project = {
  id: string; name: string; line: string; context: string; role: string; built: string[]; stack: string[]; github: string;
};
export const projects: Project[] = [
  {
    id: "rosetta", name: "Rosetta", line: "AI commit explainer for cross-functional teams.",
    context: "Team project", role: "UI/UX designer and team lead",
    built: [
      "Explains each GitHub commit six ways, from engineer to CMO, with a flowchart.",
      "Verification pipeline checks each explanation against the real diff with code rules and an LLM judge scoring out of 100; outputs below 75 are rewritten, then flagged for review.",
      "Role-based workspaces, GitHub webhook ingestion, and an “Ask Why” loop that routes questions to the author.",
    ],
    stack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Gemini API", "Groq", "Firestore", "Mermaid", "GitHub Webhooks", "Vercel"],
    github: "https://github.com/vaibhav025/Rosetta",
  },
  {
    id: "jugaadhub", name: "JugaadHub", line: "Campus peer-to-peer rental marketplace.",
    context: "Team project", role: "UI/UX designer and team lead",
    built: [
      "Verified students list, discover, rent and return gear within a campus community.",
      "Wallet and Razorpay checkout, escrow-style deposit locking, OTP-based handover.",
      "Real-time chat with privacy masking, camera-based before/after proof, role-gated admin analytics.",
    ],
    stack: ["React", "Node.js", "Next.js", "TypeScript", "Tailwind CSS", "Supabase", "Razorpay", "Cloudinary"],
    // The brief's /JugaadHub address returns 404; the public repository is JugaadHub-Final.
    github: "https://github.com/vaibhav025/JugaadHub-Final",
  },
  {
    id: "shelfsense", name: "ShelfSense", line: "AI price and stock intelligence for online sellers.",
    context: "HackIIITD, Team CodeCrunchers", role: "UI/UX designer",
    built: [
      "Tracks sellers’ and rivals’ products on Zepto, Instamart, Amazon and Flipkart per pincode on a live heatmap.",
      "I designed the UX, the design system, 9 screens and a one-tap Telegram approval flow.",
      "Every status colour is paired with an icon and label.",
    ],
    stack: ["Next.js", "FastAPI", "Supabase", "Gemini API", "TinyFish agents", "Telegram Bot"],
    github: "https://github.com/vaibhav025/HackIIITD",
  },
];

export type Website = {
  /** `line` says what the screenshot shows. */
  id: string; name: string; line: string; role: string; tags: string[];
  /** Full-page screenshot in /public/sites. Make one with: node scripts/capture-site.mjs <url> <id> */
  image: string;
  /** Leave out when there is no permanent live link; the Visit button is then hidden. */
  url?: string; code?: string;
  /** Hidden from the site until this is removed. */
  draft?: boolean;
};
const allWebsites: Website[] = [
  {
    id: "rosetta", name: "Rosetta", line: "A code change explained to a manager, as a flowchart.", role: "UI/UX designer and team lead",
    tags: ["Next.js", "TypeScript", "Gemini API"], image: "/sites/rosetta.jpg", code: "https://github.com/vaibhav025/Rosetta",
  },
  {
    id: "jugaadhub", name: "JugaadHub", line: "The front door of the campus rental marketplace.", role: "UI/UX designer and team lead",
    tags: ["Next.js", "Supabase", "Razorpay"], image: "/sites/jugaadhub.jpg", code: "https://github.com/vaibhav025/JugaadHub-Final",
  },
  {
    id: "shelfsense", name: "ShelfSense", line: "One product’s stock and price, pincode by pincode.", role: "UI/UX designer, Team CodeCrunchers",
    tags: ["Next.js", "FastAPI", "Telegram Bot"], image: "/sites/shelfsense.jpg", code: "https://github.com/vaibhav025/HackIIITD",
  },
  // Client work: add the link, capture the screenshot, then remove `draft`.
  { id: "funfolio", name: "Fun Folio", line: "Client website.", role: "Design and build", tags: [], image: "/sites/funfolio.jpg", draft: true },
];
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
