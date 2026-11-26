import { sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  adminAllowlist,
  categories,
  education,
  portfolioSettings,
  projects,
  skills,
  timelineEntries,
  type StrengthItem,
} from './schema.ts';

let seedPromise: Promise<void> | null = null;

const INITIAL_INTRO = `Hello! I'm Kruthi S., a Computer Science and Engineering student at Atria Institute of Technology, Bengaluru.

I'm an aspiring software developer interested in web technologies, software development and artificial intelligence.

I enjoy exploring new ideas, learning emerging technologies and turning concepts into practical digital experiences.

I have foundational knowledge of programming languages and web technologies, and I explore AI-assisted development workflows while continuously improving my independent coding, debugging and problem-solving skills.

Welcome to my ProjectVerse — a collection of projects, experiments and ideas built along my development journey.`;

const INITIAL_STRENGTHS: StrengthItem[] = [
  {
    id: 'creative-problem-solving',
    title: 'Creative problem-solving',
    description: 'Breaking real-world challenges down into structured, practical software workflows.',
    icon: 'lightbulb',
  },
  {
    id: 'continuous-learning',
    title: 'Continuous learning',
    description: 'Steadily strengthening programming fundamentals, debugging habits, and architectural thinking.',
    icon: 'book',
  },
  {
    id: 'adaptability',
    title: 'Adaptability',
    description: 'Comfortable picking up new tools, frameworks, and team project requirements quickly.',
    icon: 'compass',
  },
  {
    id: 'emerging-technologies',
    title: 'Exploring emerging technologies',
    description: 'Staying curious about modern web platforms, developer tooling, and intelligent software.',
    icon: 'cpu',
  },
  {
    id: 'ai-assisted-dev',
    title: 'AI-assisted project development',
    description: 'Using prompt-based workflows thoughtfully alongside independent code review and problem-solving.',
    icon: 'wand',
  },
  {
    id: 'practical-solutions',
    title: 'Interest in practical software solutions',
    description: 'Building focused applications that organize workflows, surface clear metrics, and help everyday users.',
    icon: 'layers',
  },
];

async function runSeed(): Promise<void> {
  // Ensure Kruthi's email is allowlisted alongside any bootstrap admin
  await db
    .insert(adminAllowlist)
    .values({ email: 'kruthi.s1234@gmail.com', addedByEmail: 'initial-seed' })
    .onConflictDoNothing();

  const settingsCount = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(portfolioSettings);

  if ((settingsCount[0]?.count ?? 0) === 0) {
    await db.insert(portfolioSettings).values({
      name: 'Kruthi S.',
      professionalTitle: 'Computer Science & Engineering Student | Aspiring Software Developer',
      heroHeading: 'Turning Ideas Into Interactive Experiences.',
      heroSubtitle: 'Explore my projects, experiments and journey in technology.',
      introText: INITIAL_INTRO,
      location: 'Bengaluru, Karnataka, India',
      email: 'kruthi.s1234@gmail.com',
      githubUrl: 'https://github.com/kruthis1234-ux',
      githubUsername: 'kruthis1234-ux',
      linkedinUrl: '',
      phoneNumber: '',
      showPhonePublicly: false,
      profilePhotoUrl: '',
      defaultTheme: 'colourful',
      strengths: INITIAL_STRENGTHS,
    });
  }

  const eduCount = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(education);

  if ((eduCount[0]?.count ?? 0) === 0) {
    await db.insert(education).values({
      institution: 'Atria Institute of Technology, Bengaluru',
      degree: 'Bachelor of Engineering (B.E.)',
      branch: 'Computer Science and Engineering',
      academicStatus: 'Second Year | Third Semester',
      cgpa: '8.4',
      expectedGraduation: '2029',
      highlights: 'Focused on programming fundamentals, web technologies, software development, and AI-assisted workflows.',
      sortOrder: 1,
    });
  }

  const timelineCount = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(timelineEntries);

  if ((timelineCount[0]?.count ?? 0) === 0) {
    await db.insert(timelineEntries).values([
      {
        section: 'about',
        yearOrLabel: '2026',
        title: 'Academic & Personal Software Development',
        description: 'Current academic and personal software development projects while pursuing B.E. in Computer Science and Engineering.',
        sortOrder: 1,
      },
      {
        section: 'about',
        yearOrLabel: '2029',
        title: 'Expected Graduation',
        description: 'Expected completion of Bachelor of Engineering (B.E.) at Atria Institute of Technology, Bengaluru.',
        sortOrder: 2,
      },
      {
        section: 'journey',
        yearOrLabel: 'Stage 01',
        title: 'Learning programming fundamentals',
        description: 'Building core problem-solving intuition through C, C++, Python, Java, and JavaScript.',
        sortOrder: 1,
      },
      {
        section: 'journey',
        yearOrLabel: 'Stage 02',
        title: 'Exploring web development',
        description: 'Crafting structured interfaces and responsive layouts with HTML5, CSS3, and interactive browser workflows.',
        sortOrder: 2,
      },
      {
        section: 'journey',
        yearOrLabel: 'Stage 03',
        title: 'Building projects',
        description: 'Turning concepts into practical web applications including CodeImpact, SystemPulse, CalcNova Pro, NeuroNova, ExpiryWise, and ReleaseReady.',
        sortOrder: 3,
      },
      {
        section: 'journey',
        yearOrLabel: 'Stage 04',
        title: 'Exploring AI-assisted development',
        description: 'Applying prompt-based development workflows while continuously strengthening independent coding and debugging skills.',
        sortOrder: 4,
      },
      {
        section: 'journey',
        yearOrLabel: 'Stage 05',
        title: 'Participating in academic team projects',
        description: 'Collaborating with Team NeuroNova on the CWS – Communications Analytics Dashboard for the Centre for Wildlife Studies.',
        sortOrder: 5,
      },
      {
        section: 'journey',
        yearOrLabel: 'Stage 06',
        title: 'Adding new projects',
        description: 'Continuously expanding ProjectVerse with new experiments, source archives, documentation, and live builds.',
        sortOrder: 6,
      },
    ]);
  }

  const skillsCount = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(skills);

  if ((skillsCount[0]?.count ?? 0) === 0) {
    await db.insert(skills).values([
      { name: 'C', category: 'Programming Languages', iconKey: 'terminal', sortOrder: 1 },
      { name: 'C++', category: 'Programming Languages', iconKey: 'cpu', sortOrder: 2 },
      { name: 'Python', category: 'Programming Languages', iconKey: 'code', sortOrder: 3 },
      { name: 'Java', category: 'Programming Languages', iconKey: 'coffee', sortOrder: 4 },
      { name: 'JavaScript', category: 'Programming Languages', iconKey: 'braces', sortOrder: 5 },
      { name: 'HTML5', category: 'Web Technologies', iconKey: 'layout', sortOrder: 1 },
      { name: 'CSS3', category: 'Web Technologies', iconKey: 'palette', sortOrder: 2 },
      { name: 'AI-assisted coding', category: 'AI-Assisted Development', iconKey: 'sparkles', sortOrder: 1 },
      { name: 'Prompt-based development workflows', category: 'AI-Assisted Development', iconKey: 'workflow', sortOrder: 2 },
      { name: 'Software development', category: 'Areas of Interest', iconKey: 'layers', sortOrder: 1 },
      { name: 'Web applications', category: 'Areas of Interest', iconKey: 'globe', sortOrder: 2 },
      { name: 'Artificial intelligence', category: 'Areas of Interest', iconKey: 'brain', sortOrder: 3 },
    ]);
  }

  const categoryRows = [
    { name: 'Developer Tools / Software Engineering', slug: 'developer-tools-software-engineering', accentColor: 'emerald' },
    { name: 'System Utilities / Hardware Monitoring', slug: 'system-utilities-hardware-monitoring', accentColor: 'sky' },
    { name: 'Productivity / Calculator Tools', slug: 'productivity-calculator-tools', accentColor: 'purple' },
    { name: 'Software Project', slug: 'software-project', accentColor: 'pink' },
    { name: 'Inventory Management', slug: 'inventory-management', accentColor: 'coral' },
    { name: 'Developer Tools / Software Management', slug: 'developer-tools-software-management', accentColor: 'emerald' },
    { name: 'Analytics Dashboard / Academic Team Project', slug: 'analytics-dashboard-academic-team-project', accentColor: 'sky' },
    { name: 'Interactive Learning / Education Technology', slug: 'interactive-learning-education-technology', accentColor: 'purple' },
  ];

  for (const cat of categoryRows) {
    await db.insert(categories).values(cat).onConflictDoNothing();
  }

  const projCount = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(projects);

  if ((projCount[0]?.count ?? 0) === 0) {
    await db.insert(projects).values([
      {
        slug: 'codeimpact',
        name: 'CodeImpact',
        shortDescription: 'Intelligent Code Dependency and Change Impact Analyzer.',
        fullDescription: 'Intelligent Code Dependency and Change Impact Analyzer.',
        purpose: 'Analyze code dependencies and understand the downstream impact of software changes.',
        category: 'Developer Tools / Software Engineering',
        technologies: [],
        features: [],
        liveDemoUrl: 'https://codeimpact-prokruthi.ai.studio',
        alternateDemoUrl: 'https://codeimpactkruthi.ai.studio',
        githubUrl: '',
        teamName: '',
        organizationName: '',
        thumbnailUrl: '',
        folderPath: 'ProjectVerse/Projects/CodeImpact',
        status: 'published',
        isFeatured: true,
        displayOrder: 1,
      },
      {
        slug: 'systempulse',
        name: 'SystemPulse',
        shortDescription: 'Computer Health Analyzer designed to present computer health information such as CPU, RAM, disk usage and running processes.',
        fullDescription: 'Computer Health Analyzer designed to present computer health information such as CPU, RAM, disk usage and running processes.',
        purpose: 'Present system health indicators including CPU, RAM, disk usage, and active processes in one clear interface.',
        category: 'System Utilities / Hardware Monitoring',
        technologies: [],
        features: [],
        liveDemoUrl: 'https://systempulsekruthi.ai.studio',
        alternateDemoUrl: '',
        githubUrl: '',
        teamName: '',
        organizationName: '',
        thumbnailUrl: '',
        folderPath: 'ProjectVerse/Projects/SystemPulse',
        status: 'published',
        isFeatured: true,
        displayOrder: 2,
      },
      {
        slug: 'calcnova-pro',
        name: 'CalcNova Pro',
        shortDescription: 'Advanced multi-category calculator platform bringing different calculation tools together in one website.',
        fullDescription: 'Advanced multi-category calculator platform bringing different calculation tools together in one website.',
        purpose: 'Consolidate multiple everyday and specialized calculation tools inside a unified web platform.',
        category: 'Productivity / Calculator Tools',
        technologies: [],
        features: [],
        liveDemoUrl: 'https://calcnova-pro--98or8rrw.preview.emergentagent.com/?utm_source=share',
        alternateDemoUrl: '',
        githubUrl: '',
        teamName: '',
        organizationName: '',
        thumbnailUrl: '',
        folderPath: 'ProjectVerse/Projects/CalcNova-Pro',
        status: 'published',
        isFeatured: true,
        displayOrder: 3,
      },
      {
        slug: 'neuronova',
        name: 'NeuroNova',
        shortDescription: 'Project website associated with the NeuroNova project collection.',
        fullDescription: 'Project website associated with the NeuroNova project collection.',
        purpose: 'Web presence and portal for the NeuroNova project collection.',
        category: 'Software Project',
        technologies: [],
        features: [],
        liveDemoUrl: 'https://velvety-panda-9b7d9a.netlify.app',
        alternateDemoUrl: '',
        githubUrl: '',
        teamName: '',
        organizationName: '',
        thumbnailUrl: '',
        folderPath: 'ProjectVerse/Projects/NeuroNova',
        status: 'published',
        isFeatured: false,
        displayOrder: 4,
      },
      {
        slug: 'expirywise',
        name: 'ExpiryWise',
        shortDescription: 'Inventory and Expiry Management System.',
        fullDescription: 'Inventory and Expiry Management System.',
        purpose: 'Help organize inventory items and track expiration timelines cleanly.',
        category: 'Inventory Management',
        technologies: [],
        features: [],
        liveDemoUrl: 'https://expirywisekruthi.ai.studio',
        alternateDemoUrl: '',
        githubUrl: '',
        teamName: '',
        organizationName: '',
        thumbnailUrl: '',
        folderPath: 'ProjectVerse/Projects/ExpiryWise',
        status: 'published',
        isFeatured: true,
        displayOrder: 5,
      },
      {
        slug: 'releaseready',
        name: 'ReleaseReady',
        shortDescription: 'Software Release Readiness Platform.',
        fullDescription: 'Software Release Readiness Platform.',
        purpose: 'Support software release readiness tracking and preparation workflows.',
        category: 'Developer Tools / Software Management',
        technologies: [],
        features: [],
        liveDemoUrl: 'https://little-site-studio-92.lovable.app',
        alternateDemoUrl: '',
        githubUrl: '',
        teamName: '',
        organizationName: '',
        thumbnailUrl: '',
        folderPath: 'ProjectVerse/Projects/ReleaseReady',
        status: 'published',
        isFeatured: false,
        displayOrder: 6,
      },
      {
        slug: 'cws-communications-analytics-dashboard',
        name: 'CWS – Communications Analytics Dashboard',
        shortDescription: 'An academic project developed with Team NeuroNova for the Centre for Wildlife Studies bringing communication and campaign analytics into one place.',
        fullDescription: 'An academic project developed with Team NeuroNova for the Centre for Wildlife Studies. The project addresses communication and campaign information being spread across multiple platforms. The dashboard concept brings communication and campaign analytics into one place to support easier review and reporting.',
        purpose: 'Bring multi-platform communication and campaign analytics together for easier review and reporting.',
        category: 'Analytics Dashboard / Academic Team Project',
        technologies: [],
        features: [],
        liveDemoUrl: '',
        alternateDemoUrl: '',
        githubUrl: '',
        teamName: 'Team NeuroNova',
        organizationName: 'Centre for Wildlife Studies',
        thumbnailUrl: '',
        folderPath: 'ProjectVerse/Projects/CWS-Communications-Analytics-Dashboard',
        status: 'coming_soon',
        isFeatured: false,
        displayOrder: 7,
      },
      {
        slug: 'virtual-lab',
        name: 'Virtual Lab',
        shortDescription: 'An interactive learning project intended to support digital learning and experimentation through technology-supported learning experiences.',
        fullDescription: 'An interactive learning project intended to support digital learning and experimentation through technology-supported learning experiences.',
        purpose: 'Support digital learning and experimentation through interactive technology-supported learning experiences.',
        category: 'Interactive Learning / Education Technology',
        technologies: [],
        features: [],
        liveDemoUrl: '',
        alternateDemoUrl: '',
        githubUrl: '',
        teamName: '',
        organizationName: '',
        thumbnailUrl: '',
        folderPath: 'ProjectVerse/Projects/Virtual-Lab',
        status: 'coming_soon',
        isFeatured: false,
        displayOrder: 8,
      },
    ]);
  }
}

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}
