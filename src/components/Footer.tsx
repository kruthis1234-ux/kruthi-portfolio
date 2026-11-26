import { Link } from 'react-router-dom';
import { ExternalLink, Mail } from 'lucide-react';
import { ThemeSwitcher } from './ThemeSwitcher';
import type { PortfolioSettings } from '../types/portfolio';

export function Footer({ settings }: { settings?: PortfolioSettings | null }) {
  const name = settings?.name || 'Kruthi S.';
  const email = settings?.email || 'kruthi.s1234@gmail.com';
  const githubUrl = settings?.githubUrl || 'https://github.com/kruthis1234-ux';

  return (
    <footer className="border-t border-slate-200/80 dark:border-slate-800/80 bg-white/75 dark:bg-slate-950/75 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="font-display text-lg font-bold text-slate-900 dark:text-white">
            ProjectVerse
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Built for {name} · Bengaluru, Karnataka, India
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600 dark:text-slate-300">
          <Link to="/" className="hover:text-slate-900 dark:hover:text-white transition-colors">
            Home
          </Link>
          <Link to="/about" className="hover:text-slate-900 dark:hover:text-white transition-colors">
            About
          </Link>
          <Link to="/projects" className="hover:text-slate-900 dark:hover:text-white transition-colors">
            Projects
          </Link>
          <a
            href={`mailto:${email}`}
            className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Email</span>
          </a>
          <a
            href={githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <span>GitHub</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <Link to="/admin" className="hover:text-slate-900 dark:hover:text-white transition-colors">
            Admin
          </Link>
        </div>

        <ThemeSwitcher compact />
      </div>
    </footer>
  );
}
