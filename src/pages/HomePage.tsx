import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Braces,
  Code2,
  Compass,
  Cpu,
  ExternalLink,
  Github,
  Globe,
  GraduationCap,
  Layers,
  Lightbulb,
  Search,
  Sparkles,
  Terminal,
  Wand2,
  Workflow,
} from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { ThemeSwitcher } from '../components/ThemeSwitcher';
import { ProfileFrame } from '../components/ProfileFrame';
import { ProjectCard } from '../components/ProjectCard';
import { ContactSection } from '../components/ContactSection';

const CATEGORY_ACCENTS: Record<string, { bar: string; iconBg: string }> = {
  'Programming Languages': {
    bar: 'bg-gradient-to-r from-emerald-500 to-teal-500',
    iconBg: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400',
  },
  'Web Technologies': {
    bar: 'bg-gradient-to-r from-sky-500 to-indigo-500',
    iconBg: 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-400',
  },
  'AI-Assisted Development': {
    bar: 'bg-gradient-to-r from-violet-500 to-pink-500',
    iconBg: 'bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-400',
  },
  'Areas of Interest': {
    bar: 'bg-gradient-to-r from-orange-500 to-rose-500',
    iconBg: 'bg-orange-50 dark:bg-orange-950/60 text-orange-700 dark:text-orange-400',
  },
};

function renderSkillIcon(iconKey: string) {
  switch (iconKey) {
    case 'terminal':
      return <Terminal className="w-4 h-4" />;
    case 'cpu':
      return <Cpu className="w-4 h-4" />;
    case 'braces':
      return <Braces className="w-4 h-4" />;
    case 'sparkles':
      return <Sparkles className="w-4 h-4" />;
    case 'workflow':
      return <Workflow className="w-4 h-4" />;
    case 'globe':
      return <Globe className="w-4 h-4" />;
    case 'layers':
      return <Layers className="w-4 h-4" />;
    default:
      return <Code2 className="w-4 h-4" />;
  }
}

function renderStrengthIcon(icon: string) {
  switch (icon) {
    case 'lightbulb':
      return <Lightbulb className="w-5 h-5" />;
    case 'book':
      return <BookOpen className="w-5 h-5" />;
    case 'compass':
      return <Compass className="w-5 h-5" />;
    case 'cpu':
      return <Cpu className="w-5 h-5" />;
    case 'wand':
      return <Wand2 className="w-5 h-5" />;
    default:
      return <Layers className="w-5 h-5" />;
  }
}

export function HomePage() {
  const { data, loading, error, refresh } = usePortfolio();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedTech, setSelectedTech] = useState('All');
  const [sortOrder, setSortOrder] = useState<'default' | 'newest' | 'oldest'>('default');

  const projects = data?.projects || [];
  const skills = data?.skills || [];
  const settings = data?.settings;
  const primaryEdu = data?.education?.[0];
  const aboutTimeline = (data?.timeline || []).filter((t) => t.section === 'about');
  const journeyTimeline = (data?.timeline || []).filter((t) => t.section === 'journey');

  const featuredProjects = useMemo(
    () => projects.filter((p) => p.isFeatured),
    [projects]
  );

  const uniqueCategories = useMemo(() => {
    const set = new Set<string>(projects.map((p) => p.category).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [projects]);

  const uniqueTechnologies = useMemo(() => {
    const set = new Set<string>();
    projects.forEach((p) => (p.technologies || []).forEach((t) => set.add(t)));
    return ['All', ...Array.from(set)];
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = projects.filter((p) => {
      const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;
      const matchesTech =
        selectedTech === 'All' || (p.technologies || []).includes(selectedTech);
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.teamName || '').toLowerCase().includes(q) ||
        (p.organizationName || '').toLowerCase().includes(q) ||
        (p.technologies || []).some((t) => t.toLowerCase().includes(q));
      return matchesCat && matchesTech && matchesQuery;
    });

    if (sortOrder === 'newest') {
      return [...list].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }
    if (sortOrder === 'oldest') {
      return [...list].sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
    }
    return list;
  }, [projects, searchQuery, selectedCategory, selectedTech, sortOrder]);

  const groupedSkills = useMemo(() => {
    const order = [
      'Programming Languages',
      'Web Technologies',
      'AI-Assisted Development',
      'Areas of Interest',
    ];
    const map = new Map<string, typeof skills>();
    for (const s of skills) {
      const arr = map.get(s.category) || [];
      arr.push(s);
      map.set(s.category, arr);
    }
    const entries = Array.from(map.entries());
    entries.sort((a, b) => {
      const ia = order.indexOf(a[0]);
      const ib = order.indexOf(b[0]);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
    return entries;
  }, [skills]);

  const githubProjects = useMemo(
    () => projects.filter((p) => Boolean(p.githubUrl)),
    [projects]
  );

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 space-y-5">
            <div className="h-8 w-56 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="h-20 w-full rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="h-12 w-3/4 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          </div>
          <div className="lg:col-span-5 h-96 rounded-3xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !settings) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Unable to load ProjectVerse
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {error || 'Database connection could not be completed.'}
        </p>
        <button
          type="button"
          onClick={() => void refresh()}
          className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  const liveDemosCount = projects.filter((p) => Boolean(p.liveDemoUrl)).length;
  const comingSoonCount = projects.filter((p) => p.status === 'coming_soon').length;

  return (
    <div className="pb-6 relative overflow-hidden">
      {/* Subtle animated colourful ambient orbs (compositor-only transform) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden opacity-0 dark:opacity-40 [.colourful_&]:opacity-100 transition-opacity duration-300"
      >
        <div className="pv-ambient-orb absolute -top-28 -left-24 w-96 h-96 rounded-full bg-emerald-400/20 blur-3xl" />
        <div className="pv-ambient-orb absolute top-40 -right-24 w-[28rem] h-[28rem] rounded-full bg-violet-400/20 blur-3xl" />
        <div className="pv-ambient-orb absolute bottom-16 left-1/3 w-96 h-96 rounded-full bg-sky-400/20 blur-3xl" />
      </div>

      {/* 2. Hero Section */}
      <section className="pt-8 pb-14 sm:pt-12 sm:pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Sub-header Utility Strip */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-8 border-b border-slate-200/70 dark:border-slate-800/70">
            <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
              {settings.name} · {settings.location}
            </p>
            <ThemeSwitcher />
          </div>

          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="lg:col-span-7 flex flex-col justify-center"
            >
              <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                {settings.professionalTitle}
              </p>

              <h1 className="mt-3 font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight text-slate-900 dark:text-white pv-hero-gradient-text leading-[1.08] text-balance">
                {settings.heroHeading}
              </h1>

              <p className="mt-5 text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                {settings.heroSubtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <a
                  href="#projects-explorer"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 via-violet-600 to-sky-600 hover:opacity-95 px-6 py-3 text-sm font-semibold text-white shadow-md transition-all whitespace-nowrap shrink-0"
                >
                  <span>Explore My Projects</span>
                  <ArrowRight className="w-4 h-4" />
                </a>

                <a
                  href={settings.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 px-5 py-3 text-sm font-semibold text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <Github className="w-4 h-4" />
                  <span>View My GitHub</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <a
                  href="#contact"
                  className="inline-flex items-center gap-2 rounded-xl border border-pink-200 dark:border-violet-800 bg-gradient-to-r from-pink-50 to-orange-50 dark:from-violet-950/40 dark:to-purple-950/40 px-5 py-3 text-sm font-semibold text-rose-700 dark:text-violet-300 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                >
                  <span>Contact Me</span>
                </a>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: 0.05 }}
              className="lg:col-span-5"
            >
              <ProfileFrame
                photoUrl={settings.profilePhotoUrl}
                name={settings.name}
                title={settings.professionalTitle}
                location={settings.location}
              />
            </motion.div>
          </div>

          {/* Real Database Summary Row */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/85 dark:bg-slate-900/85 pv-glass-card overflow-hidden backdrop-blur-md">
              <div className="h-1.5 bg-gradient-to-r from-emerald-500 to-teal-500" />
              <div className="p-5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Projects in ProjectVerse
                </p>
                <p className="mt-1.5 font-display text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {projects.length}
                </p>
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/85 dark:bg-slate-900/85 pv-glass-card overflow-hidden backdrop-blur-md">
              <div className="h-1.5 bg-gradient-to-r from-violet-500 to-pink-500" />
              <div className="p-5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Live Project Websites
                </p>
                <p className="mt-1.5 font-display text-3xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {liveDemosCount}
                </p>
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/85 dark:bg-slate-900/85 pv-glass-card overflow-hidden backdrop-blur-md">
              <div className="h-1.5 bg-gradient-to-r from-orange-500 to-rose-500" />
              <div className="p-5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Upcoming / In Progress
                </p>
                <p className="mt-1.5 font-display text-3xl font-bold text-violet-700 dark:text-violet-400 tabular-nums">
                  {comingSoonCount}
                </p>
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/85 dark:bg-slate-900/85 pv-glass-card overflow-hidden backdrop-blur-md">
              <div className="h-1.5 bg-gradient-to-r from-sky-500 to-indigo-500" />
              <div className="p-5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Listed Skills & Interests
                </p>
                <p className="mt-1.5 font-display text-3xl font-bold text-sky-700 dark:text-sky-400 tabular-nums">
                  {skills.length}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Introduction */}
      <section className="py-12 sm:py-16 border-t border-slate-200/70 dark:border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-sm font-semibold text-violet-700 dark:text-violet-400">
                Introduction
              </p>
              <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white text-balance">
                Meet {settings.name}
              </h2>
              <div className="space-y-4 text-base text-slate-700 dark:text-slate-300 leading-relaxed max-w-prose">
                {settings.introText
                  .split(/\n\s*\n/)
                  .map((paragraph, idx) => (
                    <p key={idx}>{paragraph.trim()}</p>
                  ))}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-3xl overflow-hidden border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 shadow-sm">
                <img
                  src="/src/assets/images/projectverse_prism_backdrop_1795580234881.jpg"
                  alt="ProjectVerse architectural glass prism visual"
                  className="w-full aspect-[16/10] object-cover"
                />
                <div className="p-5 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-display font-semibold text-slate-900 dark:text-white">
                      Explore Full Profile
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Academic status, engineering interests & timeline
                    </p>
                  </div>
                  <Link
                    to="/about"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:opacity-90 whitespace-nowrap shrink-0"
                  >
                    <span>About Page</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 & 5. About Me Timeline + Education Card */}
      <section className="py-12 sm:py-16 border-t border-slate-200/70 dark:border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Education Card */}
          <div className="lg:col-span-6 space-y-5">
            <div>
              <p className="text-sm font-semibold text-sky-700 dark:text-sky-400">
                Education
              </p>
              <h2 className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
                Academic Profile
              </h2>
            </div>

            {primaryEdu && (
              <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 overflow-hidden backdrop-blur-md">
                <div className="h-2 bg-gradient-to-r from-emerald-500 via-sky-500 to-violet-500" />
                <div className="p-6 sm:p-7 space-y-5">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-400 flex items-center justify-center shrink-0">
                      <GraduationCap className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                        {primaryEdu.institution}
                      </h3>
                      <p className="text-sm font-medium text-slate-600 dark:text-slate-300 mt-0.5">
                        {primaryEdu.degree} · {primaryEdu.branch}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Academic Status</p>
                      <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                        {primaryEdu.academicStatus}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Current CGPA</p>
                      <p className="mt-1 text-sm font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {primaryEdu.cgpa}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Expected Graduation
                      </p>
                      <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                        {primaryEdu.expectedGraduation}
                      </p>
                    </div>
                  </div>

                  {primaryEdu.highlights && (
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed pt-2 border-t border-slate-100 dark:border-slate-800">
                      {primaryEdu.highlights}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Academic & Career Milestones */}
          <div className="lg:col-span-6 space-y-5">
            <div>
              <p className="text-sm font-semibold text-orange-600 dark:text-orange-400">
                Milestones
              </p>
              <h2 className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
                About Timeline
              </h2>
            </div>

            <div className="space-y-4">
              {aboutTimeline.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 p-5 backdrop-blur-md flex items-start gap-4"
                >
                  <div className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0 pt-0.5">
                    {item.yearOrLabel}
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Technical Skills */}
      <section className="py-12 sm:py-16 border-t border-slate-200/70 dark:border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
              Foundations & Interests
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
              Technical Skills
            </h2>
            <p className="mt-2 text-base text-slate-600 dark:text-slate-300">
              Languages, web technologies, AI-assisted workflows, and core engineering areas I actively explore.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {groupedSkills.map(([categoryName, categorySkills]) => {
              const accent = CATEGORY_ACCENTS[categoryName] || {
                bar: 'bg-gradient-to-r from-emerald-500 to-sky-500',
                iconBg: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400',
              };
              return (
                <div
                  key={categoryName}
                  className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 overflow-hidden backdrop-blur-md"
                >
                  <div className={`h-1.5 ${accent.bar}`} />
                  <div className="p-6 space-y-4">
                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {categoryName}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {categorySkills.map((skill) => (
                        <div
                          key={skill.id}
                          className="flex items-center gap-2.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 px-3.5 py-2.5"
                        >
                          <span className={`p-1.5 rounded-lg shrink-0 ${accent.iconBg}`}>
                            {renderSkillIcon(skill.iconKey)}
                          </span>
                          <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                            {skill.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. Featured Projects */}
      {featuredProjects.length > 0 && (
        <section className="py-12 sm:py-16 border-t border-slate-200/70 dark:border-slate-800/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-violet-700 dark:text-violet-400">
                  Spotlight
                </p>
                <h2 className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
                  Featured Projects
                </h2>
              </div>
              <Link
                to="/projects"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
              >
                <span>Open Full Explorer</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {featuredProjects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 8. All Projects Preview & Search/Filter Explorer */}
      <section
        id="projects-explorer"
        className="py-12 sm:py-16 border-t border-slate-200/70 dark:border-slate-800/70"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-sky-700 dark:text-sky-400">
                Project Explorer
              </p>
              <h2 className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
                All Projects ({filteredProjects.length})
              </h2>
            </div>
            <Link
              to="/projects"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <span>Dedicated Gallery View</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Direct Public Access Links Strip for all Live Websites */}
          {projects.some((p) => p.liveDemoUrl) && (
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 pv-glass-card p-5 space-y-3 backdrop-blur-md">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Globe className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Direct Project Website Links</span>
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Publicly accessible live deployments
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {projects
                  .filter((p) => Boolean(p.liveDemoUrl))
                  .map((p, idx) => {
                    const linkColors = [
                      'border-emerald-200/80 dark:border-emerald-900/60 hover:bg-emerald-50/70 dark:hover:bg-emerald-950/40',
                      'border-sky-200/80 dark:border-sky-900/60 hover:bg-sky-50/70 dark:hover:bg-sky-950/40',
                      'border-violet-200/80 dark:border-violet-900/60 hover:bg-violet-50/70 dark:hover:bg-violet-950/40',
                      'border-pink-200/80 dark:border-pink-900/60 hover:bg-pink-50/70 dark:hover:bg-pink-950/40',
                      'border-orange-200/80 dark:border-orange-900/60 hover:bg-orange-50/70 dark:hover:bg-orange-950/40',
                      'border-teal-200/80 dark:border-teal-900/60 hover:bg-teal-50/70 dark:hover:bg-teal-950/40',
                    ];
                    return (
                      <div
                        key={p.id}
                        className={`rounded-xl border bg-slate-50/60 dark:bg-slate-950/50 px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors ${
                          linkColors[idx % linkColors.length]
                        }`}
                      >
                        <div className="min-w-0">
                          <a
                            href={p.liveDemoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-bold text-slate-900 dark:text-white hover:text-emerald-700 dark:hover:text-emerald-400 inline-flex items-center gap-1"
                          >
                            <span className="truncate">{p.name}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                            {p.liveDemoUrl}
                          </p>
                        </div>
                        {p.alternateDemoUrl && (
                          <a
                            href={p.alternateDemoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] font-semibold text-violet-700 dark:text-violet-400 hover:underline whitespace-nowrap shrink-0"
                            title={p.alternateDemoUrl}
                          >
                            Alt Link
                          </a>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* Search, Category Filter & Sort Controls */}
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 p-4 sm:p-5 space-y-4 backdrop-blur-md">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search projects by name, description, or category..."
                  aria-label="Search projects"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {uniqueTechnologies.length > 1 && (
                <select
                  value={selectedTech}
                  onChange={(e) => setSelectedTech(e.target.value)}
                  aria-label="Filter by technology"
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {uniqueTechnologies.map((tech) => (
                    <option key={tech} value={tech}>
                      {tech === 'All' ? 'All Technologies' : tech}
                    </option>
                  ))}
                </select>
              )}

              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as 'default' | 'newest' | 'oldest')}
                aria-label="Sort projects"
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="default">Curated Order</option>
                <option value="newest">Newest to Oldest</option>
                <option value="oldest">Oldest to Newest</option>
              </select>
            </div>

            {/* Category Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              {uniqueCategories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredProjects.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 p-10 text-center space-y-3">
              <p className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                No matching projects found
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Try clearing your search or selecting another category filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                  setSelectedTech('All');
                }}
                className="rounded-xl bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProjects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 9. GitHub Profile Section */}
      <section id="github" className="py-12 sm:py-16 border-t border-slate-200/70 dark:border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 p-6 sm:p-10 backdrop-blur-md space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2">
                <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                  GitHub & Open Source
                </p>
                <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
                  @{settings.githubUsername}
                </h2>
                <p className="text-base text-slate-600 dark:text-slate-300 max-w-2xl">
                  Follow my repositories, experiments, and open-source project links as they are added from the ProjectVerse Admin Dashboard.
                </p>
              </div>
              <a
                href={settings.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-5 py-3 text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 self-start md:self-auto"
              >
                <Github className="w-4 h-4" />
                <span>Open GitHub Profile</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>

            {githubProjects.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                {githubProjects.map((proj) => (
                  <div
                    key={proj.id}
                    className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {proj.category}
                      </p>
                      <h3 className="mt-1 font-display font-bold text-lg text-slate-900 dark:text-white">
                        {proj.name}
                      </h3>
                      <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 line-clamp-2">
                        {proj.shortDescription}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <a
                        href={proj.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                      >
                        <Github className="w-3.5 h-3.5" />
                        <span>View Repository</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      <Link
                        to={`/projects/${proj.slug}`}
                        className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:underline"
                      >
                        Details
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-6 text-sm text-slate-600 dark:text-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <span>
                  Project repository links will appear here automatically whenever a GitHub repository URL is attached to a project in the Admin Dashboard.
                </span>
                <Link
                  to="/admin"
                  className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
                >
                  Manage in Admin
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 10. My Development Journey */}
      <section className="py-12 sm:py-16 border-t border-slate-200/70 dark:border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-pink-600 dark:text-pink-400">
              Continuous Growth
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
              My Development Journey
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {journeyTimeline.map((stage, idx) => {
              const stageBars = [
                'from-emerald-500 to-sky-500',
                'from-sky-500 to-violet-500',
                'from-violet-500 to-pink-500',
                'from-pink-500 to-orange-500',
                'from-orange-500 to-emerald-500',
                'from-teal-500 to-indigo-500',
              ];
              return (
                <div
                  key={stage.id}
                  className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 pv-glass-card overflow-hidden backdrop-blur-md"
                >
                  <div className={`h-1.5 bg-gradient-to-r ${stageBars[idx % stageBars.length]}`} />
                  <div className="p-6 space-y-2.5">
                    <p className="font-mono text-xs font-semibold text-violet-700 dark:text-violet-400">
                      {stage.yearOrLabel}
                    </p>
                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {stage.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {stage.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 11. Strengths and Interests */}
      <section className="py-12 sm:py-16 border-t border-slate-200/70 dark:border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
              Approach & Mindset
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
              Strengths & Interests
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {(settings.strengths || []).map((item, idx) => {
              const colors = [
                'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400',
                'bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-400',
                'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-400',
                'bg-orange-50 dark:bg-orange-950/60 text-orange-700 dark:text-orange-400',
                'bg-pink-50 dark:bg-pink-950/60 text-pink-700 dark:text-pink-400',
                'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400',
              ];
              const bars = [
                'from-emerald-500 to-teal-500',
                'from-violet-500 to-purple-500',
                'from-sky-500 to-blue-500',
                'from-orange-500 to-amber-500',
                'from-pink-500 to-rose-500',
                'from-teal-500 to-emerald-500',
              ];
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 pv-glass-card overflow-hidden backdrop-blur-md"
                >
                  <div className={`h-1 bg-gradient-to-r ${bars[idx % bars.length]}`} />
                  <div className="p-6 space-y-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        colors[idx % colors.length]
                      }`}
                    >
                      {renderStrengthIcon(item.icon)}
                    </div>
                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 12. Contact Section */}
      <div className="border-t border-slate-200/70 dark:border-slate-800/70">
        <ContactSection settings={settings} />
      </div>
    </div>
  );
}
