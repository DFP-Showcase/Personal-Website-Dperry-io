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
  portrait: 'images/portrait.jpg',
  portraitAlt: 'Dylan Perry smiling in a navy suit and glasses, standing by a sunlit window',
  portraitCredit: 'Photo: Live View Studios',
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
    showcaseOrg: 'https://github.com/DFP-Showcase',
    linkedin: 'https://www.linkedin.com/in/dfperry5',
  },
};

export const DEFAULT_ZENO_PERSONA_TITLE = 'Dylan Perry — Persona & Knowledge Base';

export const DEFAULT_ZENO_PERSONA_TEXT = `# About Dylan Perry — Zeno knowledge base

## Quick facts
- Dylan Perry is a software engineering leader based in North Carolina's Triangle area.
- He is VP, Software Engineering at Fidelity Investments.
- His links: LinkedIn (https://www.linkedin.com/in/dfperry5), GitHub (https://github.com/dfperry5), and the DFP-Showcase GitHub organization (https://github.com/DFP-Showcase).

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

export const DFP_SHOWCASE_ORG = 'DFP-Showcase';

export const SEED_PROJECTS: ProjectItem[] = [
  {
    id: 'personal-website-dperry-io',
    slug: 'personal-website-dperry-io',
    title: 'dperry.io & Zeno',
    summary:
      'Personal engineering portfolio, dual Tech Projects & Travel journals, private Admin CMS, and Zeno—an interactive Generative UI AI guide powered by Firebase Genkit, Vertex AI, and Firestore Vector Search, plus an installable standalone PWA.',
    bodyMarkdown:
      'Built as an Angular multi-project workspace (`zeno-ui` shared library, main `portal`, and standalone `zeno-pwa`) backed by Firebase Functions v2, Genkit, Vertex AI Gemini, and native Firestore vector search with automatic RAG indexing and a 4-layer billing circuit breaker.',
    languages: ['TypeScript', 'HTML', 'CSS'],
    platforms: ['Web', 'PWA', 'Firebase', 'Google Cloud'],
    techStack: ['Angular', 'TypeScript', 'Firebase', 'Genkit', 'Vertex AI', 'Firestore Vector Search'],
    repoUrl: 'https://github.com/DFP-Showcase/Personal-Website-Dperry-io',
    liveUrl: 'https://dperry.io',
    coverImageUrl: null,
    featured: true,
    status: 'published',
    year: 2026,
  },
  {
    id: 'albatross-league-app',
    slug: 'albatross-league-app',
    title: 'The Albatross League App',
    summary:
      'Cross-platform mobile app and admin web portal for managing indoor simulator golf league play, standings, and scoring.',
    bodyMarkdown:
      'A spec-driven React Native (Expo) and TypeScript mobile app with shared scoring logic, an admin web portal, and Firebase backend (Firestore, Auth, Cloud Functions, Hosting) built for managing indoor simulator golf league play, standings, and scoring.',
    languages: ['TypeScript', 'JavaScript'],
    platforms: ['iOS', 'Android', 'Web', 'Firebase'],
    techStack: ['React Native', 'Expo', 'TypeScript', 'Firebase', 'Cloud Functions', 'EAS Build'],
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
      'Private native iOS companion that syncs Kindle highlights and personal margin notes via Readwise into Firestore Vector Search for grounded, verbatim-cited AI conversations.',
    bodyMarkdown:
      'Personal Wisdom syncs Amazon Kindle highlights and personal margin notes via Readwise into a Cloud Firestore vector store (`gemini-embedding-2`) and powers a SwiftUI companion app with a Firebase Genkit agent, verbatim citation verification, a 7-card daily review deck, and a searchable library browser.',
    languages: ['Swift', 'TypeScript', 'JavaScript', 'Shell'],
    platforms: ['iOS', 'Firebase', 'Google Cloud'],
    techStack: ['Swift', 'SwiftUI', 'Firebase Genkit', 'Gemini', 'Firestore Vector Search', 'Readwise'],
    repoUrl: null,
    liveUrl: null,
    coverImageUrl: null,
    featured: true,
    status: 'published',
    year: 2026,
  },
  {
    id: 'dfperry-me',
    slug: 'dfperry-me',
    title: 'dfperry.me',
    summary:
      'AWS-hosted personal website featuring a journal, project gallery, Admin CMS, and Zeno running on a Java 25 / Spring Boot 4 SnapStart Lambda with Amazon Bedrock.',
    bodyMarkdown:
      'An AWS counterpart built spec-first with Angular, Amplify Gen 2 (Cognito + MFA, AppSync, DynamoDB, S3 + CloudFront CDN), custom CDK stacks, and a Java 25 / Spring Boot 4 Lambda running Zeno on Amazon Bedrock with Titan embeddings and automated safety evals.',
    languages: ['TypeScript', 'Java', 'SCSS', 'HTML', 'JavaScript'],
    platforms: ['Web', 'AWS'],
    techStack: ['Angular', 'TypeScript', 'AWS Amplify', 'Java 25', 'Spring Boot 4', 'Amazon Bedrock'],
    repoUrl: null,
    liveUrl: 'https://dfperry.me',
    coverImageUrl: null,
    featured: true,
    status: 'published',
    year: 2026,
  },
  {
    id: 'albatross-caddy',
    slug: 'albatross-caddy',
    title: 'Albatross Caddy',
    summary:
      'Installable Angular Progressive Web App for tracking golf rounds, performance notes, and on-course caddy utilities.',
    bodyMarkdown:
      'An open-source Angular 19 Progressive Web App built to track golf performance, rounds, and league stats with a clean component architecture.',
    languages: ['TypeScript', 'HTML', 'CSS', 'JavaScript'],
    platforms: ['Web', 'PWA'],
    techStack: ['Angular', 'TypeScript', 'HTML', 'CSS'],
    repoUrl: 'https://github.com/DFP-Showcase/albatross-caddy',
    liveUrl: null,
    coverImageUrl: null,
    featured: false,
    status: 'published',
    year: 2026,
  },
  {
    id: 'ai-trading',
    slug: 'ai-trading',
    title: 'AI Trading',
    summary:
      'Simulated, serverless paper-trading experiment on AWS Lambda that combines price momentum signals with LLM-scored news sentiment (learning project; no real money traded).',
    bodyMarkdown:
      'A serverless learning project in Python — not an investment product, with no real money traded. Evaluates simulated portfolio allocation by combining price momentum signals with LLM-classified news sentiment in a scheduled cloud workflow.',
    languages: ['Python', 'JavaScript'],
    platforms: ['AWS'],
    techStack: ['Python', 'AWS Lambda', 'Amazon Bedrock', 'DynamoDB'],
    repoUrl: null,
    liveUrl: null,
    coverImageUrl: null,
    featured: false,
    status: 'published',
    year: 2025,
  },
  {
    id: 'aitinerary',
    slug: 'aitinerary',
    title: 'AITinerary',
    summary:
      'Native iOS Swift application backed by Firebase exploring AI-assisted travel itinerary planning and trip organization.',
    bodyMarkdown:
      'An iOS Swift application integrated with Firebase exploring structured, AI-assisted trip planning and itinerary organization for travel adventures.',
    languages: ['Swift'],
    platforms: ['iOS', 'Firebase'],
    techStack: ['Swift', 'SwiftUI', 'iOS', 'Firebase'],
    repoUrl: null,
    liveUrl: null,
    coverImageUrl: null,
    featured: false,
    status: 'published',
    year: 2025,
  },
  {
    id: 'lifes-lessons-blog',
    slug: 'lifes-lessons-blog',
    title: "Life's Lessons",
    summary: "Custom React and TypeScript editorial blog built on AWS Amplify for Dylan's mom (lifes-lessons.com).",
    bodyMarkdown: "Life's Lessons is a custom React, TypeScript, and Vite editorial blog built on AWS Amplify for Dylan's mom.",
    languages: ['TypeScript', 'CSS', 'JavaScript', 'HTML'],
    platforms: ['Web', 'AWS'],
    techStack: ['React', 'TypeScript', 'Vite', 'AWS Amplify'],
    repoUrl: null,
    liveUrl: 'https://lifes-lessons.com',
    coverImageUrl: null,
    featured: false,
    status: 'published',
    year: 2025,
  },
];
