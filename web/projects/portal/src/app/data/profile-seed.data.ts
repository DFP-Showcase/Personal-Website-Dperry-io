import type { ProjectItem } from 'zeno-ui';

export interface FocusArea {
  title: string;
  description: string;
}

export interface EducationItem {
  school: string;
  credential: string;
  year: number;
}

export const ABOUT_PROFILE = {
  name: 'Dylan Perry',
  headline: 'VP, Software Engineering · AI-assisted development · Java & Angular',
  location: 'Triangle area, North Carolina',
  blurb: [
    'I lead software engineering teams and spend a lot of my time on the question of how engineering itself changes with AI: what genuinely helps developers, how teams should be shaped, and how to modernize the systems we already have without a big-bang rewrite.',
    'I’m a Java and Angular person at heart, a big believer in incremental modernization (OpenRewrite is a favorite), and lately a heavy user of spec-driven development with AI coding agents.',
    'Outside work you’ll find me on a golf course or softball field, at hot yoga, cheering on the Hurricanes, the Wolfpack, and the Lions, reading the Stoics, or writing up my technology projects and travels in the journals here.',
  ],
  focusAreas: [
    {
      title: 'AI-assisted development',
      description: 'How teams adopt AI coding tools and agents — what actually works day to day.',
    },
    {
      title: 'Legacy modernization',
      description: 'Steady, automated upgrade paths: JDK, Spring Boot, javax → jakarta, and OpenRewrite.',
    },
    {
      title: 'Engineering orgs for the AI era',
      description: 'Team design, roles, and delivery metrics as AI becomes part of the craft.',
    },
    {
      title: 'Generative UI',
      description: 'Embedding intelligence into interfaces and evolving design systems for it.',
    },
  ] as FocusArea[],
  experience: [
    {
      org: 'Fidelity Investments',
      title: 'VP, Software Engineering',
      current: true,
    },
  ],
  education: [
    {
      school: 'Georgia Institute of Technology',
      credential: 'M.S. Computer Science — Interactive Intelligence (OMSCS)',
      year: 2020,
    },
    {
      school: 'North Carolina State University',
      credential: 'B.S. Computer Science, minor in Economics',
      year: 2015,
    },
  ] as EducationItem[],
  interests: [
    'Golf (indoor league + outdoor)',
    'Softball',
    'Hot yoga & running',
    'Hurricanes, Wolfpack & Lions',
    'Classic EverQuest',
    'Stoic philosophy',
    'Travel & great food',
  ],
  links: {
    github: 'https://github.com/dfperry5',
    linkedin: 'https://www.linkedin.com/in/dfperry5',
  },
};

export const DEFAULT_ZENO_PERSONA_TITLE = 'Dylan Perry — Persona & Knowledge Base';

export const DEFAULT_ZENO_PERSONA_TEXT = `# About Dylan Perry — Zeno knowledge base

## Quick facts
- Dylan Perry is a software engineering leader based in North Carolina's Triangle area.
- He is VP, Software Engineering at Fidelity Investments.
- His links: LinkedIn (https://www.linkedin.com/in/dfperry5) and GitHub (https://github.com/dfperry5).

## What Dylan thinks and writes about
- **AI-assisted software development:** How engineering teams actually adopt AI coding tools and agentic coding assistants, what genuinely helps day to day, and where the gaps are. He is especially into spec-driven development: writing clear requirements, designs, and task lists that AI agents can execute well.
- **Legacy modernization:** Pragmatic, incremental paths for upgrading Java systems — JDK upgrades (8 → 17/21 and beyond), Spring Boot upgrades, and javax → jakarta migrations using automated refactoring tools like OpenRewrite instead of big-bang rewrites.
- **Engineering organizations in the AI era:** How team structures, roles, and delivery metrics (DORA metrics) evolve as AI becomes part of everyday engineering.
- **Interactive intelligence and generative UI:** How AI gets embedded directly into user interfaces, and how design systems and component models evolve for it. Zeno's interactive cards, charts, and trip maps inside chat are a live demo of that idea.

## Tech he works with
- Frontend: Angular, TypeScript.
- Backend: Java and Spring Boot, plus Node.js / Firebase Functions and AWS serverless.
- Mobile: Swift and SwiftUI for iOS side projects.
- Cloud & AI: Google Cloud / Firebase (Genkit, Vertex AI, Firestore Vector Search) and AWS (Amplify, Bedrock, Lambda, DynamoDB).

## Education & community
- **Georgia Institute of Technology:** M.S. in Computer Science (Interactive Intelligence, OMSCS, 2020) — blending core AI methods with HCI and cognitive science.
- **North Carolina State University:** B.S. in Computer Science with a minor in Economics (2015). Former CS ambassador; gives back to NC State's hackathon community with hands-on workshops on AI-assisted, spec-driven development.

## Interests outside work
- **Golf & Softball:** Plays in an indoor golf league, works on his outdoor game, and plays softball regularly.
- **Fitness:** Hot yoga regular, dumbbell strength work, Zone 2 cycling, and running.
- **Sports fandom:** Carolina Hurricanes hockey, NC State Wolfpack athletics, and the Detroit Lions.
- **Gaming:** Longtime classic EverQuest player (Monk and Enchanter) and grand strategy fan (Hearts of Iron).
- **Reading & philosophy:** Morning reading habit focused on Stoic philosophy (Marcus Aurelius, Seneca, Epictetus) and narrative philosophy.
- **Travel & food:** Loves travel and great restaurants; writes trip notes in the Travel Journal.

## About Zeno
- Named after Zeno of Citium, founder of Stoicism — a nod to Dylan's love of the Stoics.
- Zeno is an AI guide grounded in Dylan's published projects, Tech Projects Journal, Travel Journal, and this knowledge base.
- For speaking, consulting, or connecting, visitors should reach out via LinkedIn.`;

export const SEED_PROJECTS: ProjectItem[] = [
  {
    id: 'albatross-caddy',
    slug: 'albatross-caddy',
    title: 'Albatross Caddy',
    summary: 'A native iOS companion for tracking golf and softball performance.',
    bodyMarkdown:
      'Albatross Caddy tracks indoor golf league results, outdoor rounds, softball stats, and lessons, all in one place. Built in SwiftUI and SwiftData, starting as a personal on-device app with multi-user support planned for a later phase, developed with a spec-driven AI workflow.',
    techStack: ['Swift', 'SwiftUI', 'SwiftData', 'iOS'],
    repoUrl: null,
    liveUrl: null,
    coverImageUrl: null,
    featured: true,
    status: 'published',
    year: 2026,
  },
  {
    id: 'interactive-intelligence',
    slug: 'interactive-intelligence',
    title: 'Interactive Intelligence',
    summary: 'Rethinking UI and design systems for the AI era.',
    bodyMarkdown:
      'A research brief on generative UI building on Dylan’s Georgia Tech specialization in Interactive Intelligence. It covers agent-to-UI protocols like A2UI, generative UI frameworks such as Hashbrown for Angular, evolving design systems, and ambient-intelligence UX patterns.',
    techStack: ['Generative UI', 'A2UI', 'Angular', 'Design Systems'],
    repoUrl: null,
    liveUrl: null,
    coverImageUrl: null,
    featured: true,
    status: 'published',
    year: 2026,
  },
  {
    id: 'personal-wisdom',
    slug: 'personal-wisdom',
    title: 'Personal Wisdom',
    summary:
      'A private iOS companion that turns Kindle highlights into grounded, cited conversations.',
    bodyMarkdown:
      'Personal Wisdom syncs Kindle highlights and margin notes through Readwise, embeds them in a Cloud Firestore vector store, and lets Dylan talk with an AI companion that answers strictly from his own library with verified verbatim quotes. Built with SwiftUI, Firebase Genkit, Gemini, and Firestore Vector Search.',
    techStack: ['Swift', 'SwiftUI', 'Firebase Genkit', 'Gemini', 'Firestore Vector Search'],
    repoUrl: null,
    liveUrl: null,
    coverImageUrl: null,
    featured: true,
    status: 'published',
    year: 2026,
  },
  {
    id: 'dperry-io',
    slug: 'dperry-io',
    title: 'dperry.io & Zeno',
    summary:
      'Personal portfolio, dual Tech & Travel journals, Admin CMS, and Zeno Generative UI assistant.',
    bodyMarkdown:
      'Built as an Angular multi-project workspace (shared zeno-ui library, main portal, and standalone Zeno PWA) backed by Firebase Functions v2, Genkit, Vertex AI Gemini, and native Firestore vector search with automatic RAG indexing and a 4-layer billing circuit breaker.',
    techStack: ['Angular', 'Firebase', 'Genkit', 'Vertex AI', 'Firestore Vector Search'],
    repoUrl: 'https://github.com/DFP-Showcase/Personal-Website-Dperry-io',
    liveUrl: 'https://dperry.io',
    coverImageUrl: null,
    featured: true,
    status: 'published',
    year: 2026,
  },
  {
    id: 'lifes-lessons',
    slug: 'lifes-lessons',
    title: "Life's Lessons",
    summary: 'A blog site Dylan built for his mom.',
    bodyMarkdown: "Life's Lessons is a custom blog site Dylan built for his mom.",
    techStack: ['Web'],
    repoUrl: null,
    liveUrl: 'https://lifes-lessons.com',
    coverImageUrl: null,
    featured: false,
    status: 'published',
    year: 2025,
  },
  {
    id: 'mock-trading',
    slug: 'mock-trading',
    title: 'Mock Trading',
    summary:
      'A simulated, serverless trading experiment blending price momentum with LLM-scored news sentiment.',
    bodyMarkdown:
      'Mock Trading is a learning project in serverless engineering (no real money is traded). A scheduled AWS Lambda manages a simulated $1,000 paper portfolio in DynamoDB, scoring large-cap stocks on 30-day price momentum and Bedrock-classified news sentiment with daily SNS briefings.',
    techStack: ['Python', 'AWS Lambda', 'Amazon Bedrock', 'DynamoDB'],
    repoUrl: null,
    liveUrl: null,
    coverImageUrl: null,
    featured: false,
    status: 'published',
    year: 2025,
  },
];
