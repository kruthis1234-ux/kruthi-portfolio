import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, Github, GraduationCap, Mail, MapPin } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { ProfileFrame } from '../components/ProfileFrame';
import { ThemeSwitcher } from '../components/ThemeSwitcher';

export function AboutPage() {
  const { data, loading } = usePortfolio();

  if (loading || !data) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16 space-y-6">
        <div className="h-12 w-64 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
        <div className="h-72 w-full rounded-3xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
      </div>
    );
  }

  const { settings, education, timeline } = data;
  const aboutTimeline = timeline.filter((t) => t.section === 'about');
  const journeyTimeline = timeline.filter((t) => t.section === 'journey');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
            About Me
          </p>
          <h1 className="mt-1 font-display text-4xl sm:text-5xl font-bold text-slate-900 dark:text-white text-balance">
            {settings.name}
          </h1>
          <p className="mt-2 text-base text-slate-600 dark:text-slate-300">
            {settings.professionalTitle}
          </p>
        </div>
        <ThemeSwitcher />
      </div>

      {/* Bio + Photo */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-5">
          <ProfileFrame
            photoUrl={settings.profilePhotoUrl}
            name={settings.name}
            title={settings.professionalTitle}
            location={settings.location}
          />
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 p-6 sm:p-8 space-y-4 backdrop-blur-md">
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Background & Focus
            </h2>
            <div className="space-y-4 text-base text-slate-700 dark:text-slate-300 leading-relaxed">
              {settings.introText
                .split(/\n\s*\n/)
                .map((p, i) => (
                  <p key={i}>{p.trim()}</p>
                ))}
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-4 text-sm text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                {settings.location}
              </span>
              <a
                href={`mailto:${settings.email}`}
                className="inline-flex items-center gap-1.5 hover:text-emerald-700 dark:hover:text-emerald-400"
              >
                <Mail className="w-4 h-4" />
                {settings.email}
              </a>
              <a
                href={settings.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-emerald-700 dark:hover:text-emerald-400"
              >
                <Github className="w-4 h-4" />
                <span>@{settings.githubUsername}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Education Cards */}
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Education
            </h2>
            {education.map((edu) => (
              <div
                key={edu.id}
                className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 p-6 sm:p-7 space-y-4 backdrop-blur-md"
              >
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-400 flex items-center justify-center shrink-0">
                    <GraduationCap className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                      {edu.institution}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                      {edu.degree} · {edu.branch}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-sm">
                  <div>
                    <span className="text-xs text-slate-500 dark:text-slate-400 block">Status</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {edu.academicStatus}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 dark:text-slate-400 block">CGPA</span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {edu.cgpa}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 dark:text-slate-400 block">
                      Expected Graduation
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                      {edu.expectedGraduation}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Academic Timeline & Journey */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 pt-8 border-t border-slate-200/80 dark:border-slate-800">
        <div className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Academic & Project Timeline
          </h2>
          <div className="space-y-3">
            {aboutTimeline.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 p-5 flex items-start gap-4"
              >
                <span className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                  {item.yearOrLabel}
                </span>
                <div>
                  <h3 className="font-display font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            My Development Journey
          </h2>
          <div className="space-y-3">
            {journeyTimeline.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 p-5 flex items-start gap-4"
              >
                <span className="font-mono text-xs font-semibold text-violet-700 dark:text-violet-400 shrink-0 pt-0.5">
                  {item.yearOrLabel}
                </span>
                <div>
                  <h3 className="font-display font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="pt-4 flex justify-end">
        <Link
          to="/projects"
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-6 py-3 text-sm font-semibold text-white transition-colors"
        >
          <span>Explore All Projects</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
