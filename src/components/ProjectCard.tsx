import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Copy, ExternalLink, FolderOpen, Github, Globe } from 'lucide-react';
import type { ProjectItem } from '../types/portfolio';
import { ProjectCover } from './ProjectCover';
import { useToast } from '../context/ToastContext';

const CARD_ACCENT_BARS = [
  'from-emerald-500 via-teal-500 to-sky-500',
  'from-sky-500 via-indigo-500 to-violet-600',
  'from-violet-500 via-fuchsia-500 to-pink-500',
  'from-pink-500 via-rose-500 to-orange-500',
  'from-orange-500 via-amber-500 to-emerald-500',
  'from-emerald-500 via-violet-500 to-pink-500',
];

function getAccentBar(slug: string): string {
  let hash = 0;
  for (let i = 0; i < slug.length; i++) {
    hash = (hash * 31 + slug.charCodeAt(i)) % CARD_ACCENT_BARS.length;
  }
  return CARD_ACCENT_BARS[Math.abs(hash) % CARD_ACCENT_BARS.length];
}

function formatStatusLabel(status: ProjectItem['status']) {
  if (status === 'published') return 'Live Website';
  if (status === 'coming_soon') return 'Coming Soon';
  return 'Draft';
}

function formatDisplayHost(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return parsed.host + (parsed.pathname !== '/' ? parsed.pathname : '');
  } catch {
    return rawUrl;
  }
}

export function ProjectCard({ project }: { project: ProjectItem }) {
  const { showToast } = useToast();
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const publicFilesCount = (project.files || []).filter((f) => f.isPublic).length;
  const barGradient = getAccentBar(project.slug);

  const handleCopy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      showToast('Website link copied to clipboard.', 'success');
      window.setTimeout(() => setCopiedUrl(null), 1800);
    } catch {
      showToast('Could not copy link automatically.', 'error');
    }
  };

  return (
    <article className="group flex flex-col rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 pv-glass-card backdrop-blur-md overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-xl">
      <div className={`h-1.5 w-full bg-gradient-to-r ${barGradient}`} />

      <Link to={`/projects/${project.slug}`} className="block focus:outline-none">
        <ProjectCover project={project} />
      </Link>

      <div className="flex-1 flex flex-col p-5 sm:p-6">
        {/* Clean unboxed metadata line */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500 dark:text-slate-400">
          <span className="truncate max-w-[220px]">{project.category}</span>
          <span aria-hidden="true">·</span>
          <span
            className={
              project.status === 'published'
                ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                : 'text-amber-700 dark:text-amber-400 font-semibold'
            }
          >
            {formatStatusLabel(project.status)}
          </span>
          {project.isFeatured && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-violet-700 dark:text-violet-400 font-semibold">Featured</span>
            </>
          )}
        </div>

        <Link
          to={`/projects/${project.slug}`}
          className="mt-2 font-display text-xl font-bold text-slate-900 dark:text-white group-hover:text-violet-700 dark:group-hover:text-emerald-400 transition-colors leading-snug"
        >
          {project.name}
        </Link>

        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3 flex-1">
          {project.shortDescription}
        </p>

        {(project.teamName || project.organizationName) && (
          <p className="mt-3 text-xs font-medium text-sky-700 dark:text-sky-400">
            {[project.teamName, project.organizationName].filter(Boolean).join(' · ')}
          </p>
        )}

        {project.technologies && project.technologies.length > 0 && (
          <p className="mt-2.5 text-xs font-mono text-slate-600 dark:text-slate-400">
            {project.technologies.join(' / ')}
          </p>
        )}

        {/* Direct Accessible Website Links */}
        {(project.liveDemoUrl || project.alternateDemoUrl) && (
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
            {project.liveDemoUrl && (
              <div className="flex items-center justify-between gap-2 text-xs">
                <a
                  href={project.liveDemoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono text-emerald-700 dark:text-emerald-400 hover:underline truncate min-w-0"
                  title={project.liveDemoUrl}
                >
                  <Globe className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{formatDisplayHost(project.liveDemoUrl)}</span>
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopy(project.liveDemoUrl)}
                  aria-label={`Copy ${project.name} website link`}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer shrink-0"
                >
                  {copiedUrl === project.liveDemoUrl ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            )}

            {project.alternateDemoUrl && (
              <div className="flex items-center justify-between gap-2 text-xs">
                <a
                  href={project.alternateDemoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono text-violet-700 dark:text-violet-400 hover:underline truncate min-w-0"
                  title={project.alternateDemoUrl}
                >
                  <Globe className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{formatDisplayHost(project.alternateDemoUrl)}</span>
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopy(project.alternateDemoUrl)}
                  aria-label={`Copy ${project.name} alternate website link`}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer shrink-0"
                >
                  {copiedUrl === project.alternateDemoUrl ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
          {project.liveDemoUrl && (
            <a
              href={project.liveDemoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r ${barGradient} hover:opacity-95 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-opacity whitespace-nowrap shrink-0`}
            >
              <span>Visit Website</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}

          {project.alternateDemoUrl && (
            <a
              href={project.alternateDemoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50/80 dark:bg-violet-950/50 px-3 py-2 text-xs font-semibold text-violet-800 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/50 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Alt Website</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}

          {project.githubUrl && (
            <a
              href={project.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Github className="w-3.5 h-3.5" />
              <span>GitHub</span>
            </a>
          )}

          {publicFilesCount > 0 && (
            <Link
              to={`/projects/${project.slug}#files`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Files</span>
            </Link>
          )}

          <Link
            to={`/projects/${project.slug}`}
            className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-violet-700 dark:text-violet-400 hover:underline whitespace-nowrap shrink-0 py-1.5"
          >
            <span>Details</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
