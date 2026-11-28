// ─────────────────────────────────────────────────────────────
// All site content lives here. Edit this file to personalize.
// ─────────────────────────────────────────────────────────────

export const profile = {
  name: 'Analp Kalore',
  role: 'Python Developer & DevOps Nerd',
  tagline:
    'I build and ship cloud-native systems and AI-powered backends, from Terraform-managed infrastructure and CI/CD pipelines to RAG and agent-driven Python services.',
  location: 'Pune, India',
  email: 'kaloreanalp@gmail.com',
  resumeUrl: '/resume.pdf#toolbar=0&navpanes=0', // opens in the browser's viewer; toolbar hidden (no download button)
  photo: '', // e.g. '/me.jpg' (put the file in /public); leave empty for initials
  socials: {
    github: 'https://github.com/analpk30',
    linkedin: 'https://www.linkedin.com/in/analp-kalore-0575a821b/',
    twitter: '', // leave empty to hide
  },
}

// first entry is the lead paragraph; the rest render as a list
export const about = [
  'DevOps Engineer with hands-on experience in cloud infrastructure, CI/CD automation and production engineering, currently exploring Python backend development for AI-powered systems.',
  'Managed cloud infrastructure as code using Terraform and deployed containerized applications on GCP Cloud Run, using JFrog Artifactory for efficient container image management.',
  'Designed and maintained CI/CD pipelines using GitHub Actions for production deployments and release management, while building Python automation to streamline repetitive operational tasks.',
  'Led production engineering and backend troubleshooting across Docker, Linux and Python/TypeScript services, resolving deployment and application issues throughout the development-to-production lifecycle.',
  'Exploring Python-based backend services for LLM-driven features, including token management and Retrieval-Augmented Generation (RAG) pipelines for context-aware AI responses.',
]

export const skills = [
  { category: 'Languages', items: ['Python', 'Java', 'JS'] },
  { category: 'Frameworks', items: ['FastAPI', 'TensorFlow', 'React'] },
  { category: 'Infra', items: ['GCP', 'Docker', 'Kubernetes'] },
  { category: 'Tools', items: ['Git/OSS', 'MySQL', 'Postgres'] },
]

export const experience = [
  {
    title: 'Tech Analyst',
    org: 'Deutsche Bank',
    period: 'Sept 2025 — Present',
    points: [
      'Developed Python automation workflows to collect, transform and consolidate 100K–1.4M+ company records from APIs, databases, spreadsheets and cloud storage, reducing processing time from 20 hours to about 20 minutes through algorithm optimization.',
      'Built and enhanced CI/CD pipelines for automated builds and cloud deployments, reducing a manual 4-step deployment process to a streamlined 2-step workflow across cloud environments.',
      'Spearheaded automation of certificate lifecycle management by integrating IAM and secret management APIs, eliminating 5+ hours of manual operational effort monthly.',
      'Managed monthly production releases by coordinating release branches, deployment workflows, infrastructure updates and change-management activities across multiple services.',
      'Created Python Flask microservices and REST APIs, including a secure Workload Identity Federation (WIF) service that generates temporary access tokens, valid for 60 minutes, to authenticate Google Gemini API requests.',
      'Migrated Jenkins pipelines to GitHub Actions and integrated a client coverage application into the existing platform by updating backend services and CI/CD workflows across 4 repositories.',
    ],
  },
  {
    title: 'B.Tech in Information Technology',
    org: "JSPM's Rajarshi Shahu College of Engineering",
    period: '2020 — 2024',
    points: [],
    coursework: [
      'Data Structures & Algorithms',
      'Operating Systems',
      'Computer Networks',
      'Database Management Systems',
      'Cloud Computing',
    ],
  },
]

// highlights: short bullet list on the card; status: small badge (e.g. work in progress)
export const projects = [
  {
    title: 'Deepfake Detection Web Application',
    description:
      'A deepfake detection application that takes uploaded images and videos and classifies them as authentic or manipulated, built around OpenCV preprocessing and CNN architectures.',
    highlights: [
      'Designed the detection application with OpenCV and CNN architectures, improving detection performance by 40% through data preprocessing, cleaning and statistical analysis; the final system reached 85% detection accuracy.',
      'Engineered an end-to-end pipeline that integrates media upload, preprocessing, feature extraction and CNN-based classification, improving detection reliability by 40% and reaching 85% accuracy on manipulated images and videos.',
      'Directed a team building an intuitive front-end interface, increasing user engagement by 50% and streamlining the media upload and analysis workflow.',
      'Published as a research paper on detecting manipulated media.',
    ],
    tech: ['Python', 'OpenCV', 'CNN', 'Computer Vision', 'Data Preprocessing', 'Statistical Analysis'],
    github: 'https://github.com/analpk30/Deepfake-Detection-using-Deep-Learning',
    live: '',
  },
  {
    title: 'AI Compliance Assistant Dashboard',
    description:
      'An AI compliance assistant that evaluates risk, keeps audit logs and answers regulatory questions with retrieval-augmented generation, delivered through an automated build-to-cloud pipeline.',
    highlights: [
      'Developed the AI compliance assistant with a 2-stage CI/CD workflow covering application build, testing, containerization and cloud deployment using Docker, Terraform and GitHub Actions.',
      'Built REST APIs and 2 real-time streaming services for risk evaluation, audit logging and anomaly detection on a modular Python backend.',
      'Implemented a dual-engine RAG pipeline using Gemini AI, vector search and fallback processing to retrieve regulatory information and generate context-based responses.',
    ],
    tech: ['Python', 'Flask', 'Docker', 'Terraform', 'GitHub Actions', 'Gemini AI', 'RAG', 'Vector Search', 'REST APIs', 'CI/CD'],
    github: 'https://github.com/analpk30/Project-Aegis-Trade',
    live: '',
  },
  {
    title: 'Signalix: AI-Powered Company Intelligence Platform',
    status: 'in progress',
    description:
      'An AI-powered company intelligence platform inspired by Bloomberg, Perplexity Finance, PitchBook, FinChat and AlphaSense. The MVP combines free public data sources into one provider-agnostic research dashboard for public companies: company profiles, financial trends and ratios, stock views, AI news summaries and sentiment, SEC filings, alternative data signals, and an AI health score with investment thesis and risk detection.',
    highlights: [
      'Provider-agnostic adapter layer: each data source (prices, filings, news, alternative data) sits behind one interface, so free APIs can be swapped for paid providers without touching the frontend contract.',
      'Typed Pydantic response models validate every payload at the API boundary, keeping the dashboard and the backend in sync.',
      'Explainable AI outputs: the health score, thesis and risk flags return the factors behind them, not just a number or a paragraph.',
      'SEC filings are structured for retrieval from the start (chunking and embeddings in pgvector or FAISS), so the Ask AI chat can later cite the exact filing passage.',
      'Caching and background jobs (Redis, Celery or FastAPI background tasks) are planned to stay within free-tier API rate limits.',
    ],
    tech: ['Next.js', 'React', 'TypeScript', 'Python', 'FastAPI', 'Pydantic', 'Docker', 'GitHub Actions', 'RAG'],
    github: '', // private while in progress
    live: '',
  },
  {
    title: 'Online Invoice Management System',
    description:
      'A full-stack invoice processing system: a Spring Boot and Hibernate backend, a React front end, and MySQL for storing and retrieving invoice data.',
    highlights: [
      'Designed a comprehensive invoice processing system using Spring Boot and Hibernate for the backend and React for the frontend. Integrated MySQL for data storage, optimizing query performance and ensuring efficient handling of invoice data with 89% uptime and 95% data retrieval efficiency.',
      'Administered robust authentication and authorization protocols, enhancing security with 88% accuracy in user verification. Provided real-time validation and error handling, achieving 87% accuracy in financial reporting and data protection.',
    ],
    tech: ['Java', 'Spring Boot', 'Hibernate', 'React.js', 'MySQL', 'Auth', 'Data Validation', 'Query Optimization', 'Full-Stack'],
    github: 'https://github.com/analpk30/Online-Invoice-Processing-system',
    live: '',
  },
]

// link (optional): makes the title clickable
export const accomplishments = [
  {
    title: 'Google Associate Cloud Engineer',
    detail:
      'Google Cloud certification covering core services (compute, storage, networking, identity and access) and the fundamentals of deploying and operating workloads on GCP.',
    year: '2023',
  },
  {
    title: 'Research Paper: Combining Computer Vision Techniques and Intraframe Noise Methods to Detect a Deepfake',
    detail:
      'Published in "Data Science and Intelligent Computing Techniques" (SCRS, 2023), based on my deepfake detection project: a CNN-based pipeline covering preprocessing, feature extraction and classification, reaching 85% accuracy on images and videos.',
    year: '2023',
    link: 'https://publications.scrs.in/chapter/978-81-955020-2-8/43',
  },
  {
    title: 'MongoDB, SQL & Java Certifications',
    detail:
      'Earned multiple certifications in MongoDB, SQL and Java during college, building the database and programming foundations behind my backend and data work.',
    year: '',
  },
]
