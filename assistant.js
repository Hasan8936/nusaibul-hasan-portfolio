// Quick answers about my work. This is a plain keyword FAQ over the facts already on the page:
// no AI model, no network calls. Every answer below is written by hand from my own resume.
// To add a topic, add an entry with `keys` (matched at word starts) and an `a` answer.

const EMAIL = 'hasanryan052@gmail.com';

const KB = [
  {
    keys: ['who are you', 'about you', 'introduce', 'yourself', 'what do you do', 'who is', 'hello', 'hi', 'hey'],
    a: "I'm Nusaibul Hasan, a full stack engineer at ShiftPurple. I mostly build backend systems with FastAPI, Spring Boot, Oracle and PostgreSQL, put React frontends on them, and I have hands-on machine learning experience too.",
  },
  {
    keys: ['why hire', 'why should', 'strength', 'fit', 'stand out'],
    a: 'Three things from my own work. I find and fix real bottlenecks: one dashboard API went from 1,010 ms to 84 ms. I ship whole products: Smart Job Tracker and QuickAI are live. And I test what I build: 2,233 Pytest tests on OnTrack.',
  },
  {
    keys: ['experience', 'job', 'role', 'career', 'company', 'shiftpurple', 'launch global', 'intern', 'currently', 'current'],
    a: "Full Stack Engineer at ShiftPurple (Aug 2026 to now, remote): I work on OnTrack, an enterprise GRC platform built on FastAPI, SQLAlchemy, Oracle and React.\nBefore that I was a Machine Learning Intern at Launch Global (Mar to Aug 2026, remote), where I raised a churn model's F1 score from 0.61 to about 0.69 on real telecom data.",
  },
  {
    keys: ['result', 'impact', 'metric', 'achievement', 'performance', 'optimi', 'speed', 'fast', 'best', 'proud'],
    a: 'My best measured results, all at ShiftPurple:\n1,010 ms to 84 ms on a dashboard API, by cutting 3,035 SQL queries down to 38.\nAbout 2 hours to 15 to 20 minutes on a demo cleanup job, using cascading deletes.\n5.5 seconds to under 1 second to read 824 risk records.',
  },
  {
    keys: ['stack', 'skill', 'tech', 'tool', 'language', 'framework', 'know', 'use'],
    a: 'Backend: Python, FastAPI, Java, Spring Boot, Node.js.\nData: Oracle, PostgreSQL, MongoDB, Pinecone, scikit-learn.\nFrontend: React, Next.js, TypeScript, Tailwind, Vite.\nTooling: Docker, Pytest, JUnit, GitHub Actions.\nOpen the Craft section to see where I used each one.',
  },
  {
    keys: ['project', 'built', 'build', 'portfolio', 'sample'],
    a: 'Four projects in the Selected Work section:\nSmart Job Tracker, a Spring Boot and React job tracker with Gemini resume matching.\nQuickAI, an AI SaaS platform with Pinecone knowledge bases.\nQuickEats, a food delivery app with surge pricing.\nOnTrack, the enterprise GRC platform I work on at ShiftPurple (private repository).',
  },
  {
    keys: ['smart job tracker', 'job tracker', 'sjt', 'tracker'],
    a: 'Smart Job Tracker is a full-stack job application tracker with JWT auth, resume-to-job matching using Gemini embeddings, Gmail status updates and calendar reminders. It has 34 Flyway migrations and 180 tests. [Live demo](https://smart-job-tracker-v2.vercel.app/) or [GitHub](https://github.com/Hasan8936/Smart-Job-Application-Tracker-).',
  },
  {
    keys: ['quickai', 'quick ai'],
    a: 'QuickAI is an AI SaaS platform with article, image and resume tools, plus per-user knowledge bases: you upload PDFs and get cited answers through Pinecone semantic search. Built with React 19, Express 5 and PostgreSQL. [Live demo](https://quick-ai-72ld.vercel.app/) or [GitHub](https://github.com/Hasan8936/quickAI).',
  },
  {
    keys: ['quickeats', 'quick eats', 'food', 'delivery', 'surge'],
    a: 'QuickEats is a food delivery app with a zone-based surge-pricing engine and an analytics dashboard driven by live order and delivery-partner counts. Built with Next.js 14, TypeScript, Tailwind CSS and MongoDB. [Source on GitHub](https://github.com/Hasan8936/QUICKEATS).',
  },
  {
    keys: ['ontrack', 'on track', 'grc', 'audit', 'risk'],
    a: "OnTrack is the enterprise GRC (governance, risk and compliance) platform I work on at ShiftPurple, with three React apps on a FastAPI, SQLAlchemy and Oracle backend. The repository is private, but the performance numbers are in my results: ask for 'best results'.",
  },
  {
    keys: ['backend', 'back end', 'api', 'server', 'database', 'sql', 'oracle', 'postgres', 'query', 'queries'],
    a: 'Backend is where I spend most of my time: FastAPI and SQLAlchemy on Oracle at ShiftPurple, Spring Boot with JPA and Flyway in Smart Job Tracker, Express and PostgreSQL in QuickAI. I like measuring first, then fixing what the numbers point at, such as batching N+1 queries.',
  },
  {
    keys: ['frontend', 'front end', 'react', 'next', 'ui', 'interface', 'design'],
    a: 'I build frontends in React and Next.js with TypeScript, Tailwind CSS and Vite. Smart Job Tracker runs on React 18, QuickAI on React 19, and OnTrack has three React apps.',
  },
  {
    keys: ['ml', 'machine learning', 'ai', 'churn', 'model', 'data scien', 'rag', 'embedding', 'pinecone', 'gemini'],
    a: "Machine learning: I raised a churn-prediction model's F1 from 0.61 to about 0.69 as an intern at Launch Global, using scikit-learn and Pandas on real telecom data. In products, I built retrieval features: Gemini embeddings for resume matching in Smart Job Tracker and Pinecone search in QuickAI.",
  },
  {
    keys: ['test', 'pytest', 'junit', 'cypress', 'quality', 'postman'],
    a: 'OnTrack has 2,233 Pytest tests, and Smart Job Tracker has 180 tests. I also use JUnit, Cypress and Postman, and GitHub Actions to run them.',
  },
  {
    keys: ['education', 'degree', 'college', 'universit', 'thapar', 'study', 'studied', 'cgpa', 'graduat', 'b.e'],
    a: 'B.E. in Electronics (Instrumentation and Control) Engineering from Thapar Institute of Engineering and Technology, Patiala, 2022 to 2026. CGPA 7.0.',
  },
  {
    keys: ['certificate', 'certification', 'certified', 'credential', 'ibm', 'deloitte', 'google', 'forage', 'coursera', 'cybersecurity'],
    a: 'IBM Certified Data Scientist (2025). Deloitte Australia Data Analytics Virtual Experience on Forage (Jul 2025). Google Foundations of Cybersecurity on Coursera.',
  },
  {
    keys: ['where', 'location', 'based', 'relocat', 'city', 'lucknow', 'remote'],
    a: 'I am based in Lucknow, India, and open to relocation. My current role at ShiftPurple is remote.',
  },
  {
    keys: ['resume', 'cv', 'download'],
    a: 'You can [download my resume](assets/Nusaibul_Hasan_Resume.pdf) as a PDF.',
  },
  {
    keys: ['contact', 'email', 'reach', 'hire', 'hiring', 'talk', 'message', 'linkedin', 'github', 'leetcode', 'social', 'available', 'availability', 'open to'],
    a: `I'm open to new roles. The best way to reach me is email: [${EMAIL}](mailto:${EMAIL}). I'm also on [LinkedIn](https://www.linkedin.com/in/nusaibul-hasan-83aab2214/) and [GitHub](https://github.com/Hasan8936).`,
  },
  {
    keys: ['thanks', 'thank', 'bye', 'cool', 'great'],
    a: `Anytime. If you want to talk, email me at ${EMAIL}.`,
  },
];

const FALLBACK = `I don't have a good answer for that one. Try a question below, or email me at [${EMAIL}](mailto:${EMAIL}).`;
const CHIPS = ['What do you do?', 'Best results', 'Your stack', 'Why hire you?', 'Contact'];
const INTRO = "Hi, I'm a small keyword FAQ about Nusaibul's work, not an AI. Pick a question or type your own.";

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function toHtml(text) {
  return escapeHtml(text)
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (m, label, url) => {
      const external = /^https?:/.test(url);
      return `<a href="${url}"${external ? ' target="_blank" rel="noopener"' : ''}>${label}</a>`;
    })
    .replace(/\n/g, '<br>');
}

function answer(question) {
  const q = question.toLowerCase().replace(/[^a-z0-9.+# ]/g, ' ');
  let best = null;
  let bestScore = 0;
  for (const entry of KB) {
    let score = 0;
    for (const key of entry.keys) {
      // short keys must match a whole word; longer ones match at a word start (so "optimi" finds "optimize")
      const re = new RegExp(key.length <= 3 ? `\\b${escapeRe(key)}\\b` : `\\b${escapeRe(key)}`);
      if (re.test(q)) score += key.length > 5 ? 2 : 1;
    }
    if (score > bestScore) { best = entry; bestScore = score; }
  }
  return best ? best.a : FALLBACK;
}

let started = false;

export function initAssistant() {
  if (started) return;
  started = true;
  const log = document.getElementById('askLog');
  const chips = document.getElementById('askChips');
  const form = document.getElementById('askForm');
  const input = document.getElementById('askInput');

  const add = (text, who) => {
    const el = document.createElement('div');
    el.className = `msg ${who}`;
    if (who === 'you') el.textContent = text; else el.innerHTML = toHtml(text);
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
  };
  const ask = (q) => {
    const text = q.trim();
    if (!text) return;
    add(text, 'you');
    setTimeout(() => add(answer(text), 'bot'), 220);
  };

  add(INTRO, 'bot');
  CHIPS.forEach((label) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', () => ask(label));
    chips.appendChild(b);
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    ask(input.value);
    input.value = '';
  });
}
