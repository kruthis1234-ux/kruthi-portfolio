import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  ExternalLink,
  FileArchive,
  FileText,
  Folder,
  Github,
  Video,
  X,
} from 'lucide-react';
import { apiRequest, formatBytes } from '../lib/api';
import type { ProjectFileItem, ProjectItem } from '../types/portfolio';
import { ProjectCover } from '../components/ProjectCover';
import { ProjectCard } from '../components/ProjectCard';

export function ProjectDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [project, setProject] = useState<ProjectItem | null>(null);
  const [related, setRelated] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<ProjectFileItem | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    apiRequest<{ project: ProjectItem; related: ProjectItem[] }>(`/api/projects/${slug}`)
      .then((res) => {
        if (!active) return;
        setProject(res.project);
        setRelated(res.related || []);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load project.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-6">
        <div className="h-8 w-40 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
        <div className="h-80 w-full rounded-3xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          Project Not Found
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {error || 'The requested project could not be found or is currently a private draft.'}
        </p>
        <Link
          to="/projects"
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Projects</span>
        </Link>
      </div>
    );
  }

  const publicFiles = project.files || [];
  const screenshotFiles = publicFiles.filter(
    (f) => f.fileKind === 'screenshot' || f.fileKind === 'thumbnail'
  );
  const videoFiles = publicFiles.filter((f) => f.fileKind === 'video');
  const downloadableFiles = publicFiles.filter(
    (f) => f.fileKind !== 'thumbnail' && f.fileKind !== 'screenshot' && f.fileKind !== 'video'
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
      <div>
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>All Projects</span>
        </Link>
      </div>

      {/* Header & Cover */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 rounded-3xl overflow-hidden border border-slate-200/90 dark:border-slate-800 shadow-sm">
          <ProjectCover project={project} className="aspect-[16/10]" />
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{project.category}</span>
            <span aria-hidden="true">·</span>
            <span
              className={
                project.status === 'published'
                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                  : 'text-amber-700 dark:text-amber-400 font-semibold'
              }
            >
              {project.status === 'published' ? 'Published' : 'Coming Soon'}
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white text-balance">
            {project.name}
          </h1>

          <p className="text-base text-slate-700 dark:text-slate-300 leading-relaxed">
            {project.fullDescription}
          </p>

          {(project.teamName || project.organizationName) && (
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/85 dark:bg-slate-900/85 p-4 text-sm space-y-1">
              {project.teamName && (
                <p className="text-slate-700 dark:text-slate-200">
                  <span className="font-semibold">Team:</span> {project.teamName}
                </p>
              )}
              {project.organizationName && (
                <p className="text-slate-700 dark:text-slate-200">
                  <span className="font-semibold">Organization:</span> {project.organizationName}
                </p>
              )}
            </div>
          )}

          {/* Direct Website URLs */}
          {(project.liveDemoUrl || project.alternateDemoUrl) && (
            <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/30 p-4 space-y-2">
              <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                Public Website Access
              </p>
              {project.liveDemoUrl && (
                <a
                  href={project.liveDemoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block font-mono text-xs text-emerald-700 dark:text-emerald-400 hover:underline break-all"
                >
                  {project.liveDemoUrl}
                </a>
              )}
              {project.alternateDemoUrl && (
                <a
                  href={project.alternateDemoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block font-mono text-xs text-violet-700 dark:text-violet-400 hover:underline break-all"
                >
                  {project.alternateDemoUrl}
                </a>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {project.liveDemoUrl && (
              <a
                href={project.liveDemoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 via-violet-600 to-sky-600 hover:opacity-95 px-5 py-2.5 text-sm font-semibold text-white transition-opacity"
              >
                <span>Open Live Website</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
            {project.alternateDemoUrl && (
              <a
                href={project.alternateDemoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50/80 dark:bg-violet-950/50 px-4 py-2.5 text-sm font-semibold text-violet-800 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/50 transition-colors"
              >
                <span>Open Alternate Website</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
            {project.githubUrl && (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <Github className="w-4 h-4" />
                <span>GitHub Repository</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
          </div>

          {!project.liveDemoUrl && (
            <p className="text-xs text-amber-700 dark:text-amber-400">
              Live deployment link has not been published yet.
            </p>
          )}
        </div>
      </div>

      {/* Purpose, Features, Technologies */}
      {(project.purpose ||
        (project.features && project.features.length > 0) ||
        (project.technologies && project.technologies.length > 0)) && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-slate-200/80 dark:border-slate-800">
          {project.purpose && (
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 p-6 space-y-2">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Purpose
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {project.purpose}
              </p>
            </div>
          )}

          {project.features && project.features.length > 0 && (
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 p-6 space-y-2">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Features
              </h2>
              <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300 list-disc pl-4">
                {project.features.map((feat, idx) => (
                  <li key={idx}>{feat}</li>
                ))}
              </ul>
            </div>
          )}

          {project.technologies && project.technologies.length > 0 && (
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 p-6 space-y-2">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Technologies
              </h2>
              <p className="text-sm font-mono text-slate-700 dark:text-slate-300">
                {project.technologies.join(' · ')}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Screenshots Gallery (Only shown when real screenshots are uploaded) */}
      {screenshotFiles.length > 0 && (
        <section className="space-y-4 pt-4 border-t border-slate-200/80 dark:border-slate-800">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Screenshots
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {screenshotFiles.map((file) => (
              <button
                key={file.id}
                type="button"
                onClick={() => setLightboxImage(file)}
                className="group rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 text-left cursor-pointer"
              >
                <img
                  src={`/api/files/${file.id}`}
                  alt={file.originalName}
                  referrerPolicy="no-referrer"
                  className="w-full aspect-[16/10] object-cover group-hover:scale-[1.02] transition-transform"
                />
                <div className="px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-300 truncate">
                  {file.originalName}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Project Videos (if any public video uploaded) */}
      {videoFiles.length > 0 && (
        <section className="space-y-4 pt-4 border-t border-slate-200/80 dark:border-slate-800">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Project Video
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {videoFiles.map((vid) => (
              <div
                key={vid.id}
                className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-black"
              >
                <video controls className="w-full aspect-video">
                  <source src={`/api/files/${vid.id}`} type={vid.mimeType} />
                </video>
                <div className="px-4 py-2.5 bg-white dark:bg-slate-900 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5" />
                    {vid.originalName}
                  </span>
                  <span className="tabular-nums">{formatBytes(vid.sizeBytes)}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Project Folder & Downloadable Public Files */}
      <section id="files" className="space-y-4 pt-4 border-t border-slate-200/80 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Project Folder & Public Files
          </h2>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
            <Folder className="w-3.5 h-3.5" />
            {project.folderPath}
          </span>
        </div>

        {downloadableFiles.length === 0 && screenshotFiles.length === 0 && videoFiles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-6 text-sm text-slate-600 dark:text-slate-400">
            No public documentation, source archives, or screenshots have been published for this project yet.
          </div>
        ) : downloadableFiles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-5 text-sm text-slate-600 dark:text-slate-400">
            Public media previews are displayed above. Source archives or private files are restricted to the administrator.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 overflow-hidden">
            {downloadableFiles.map((file) => (
              <div
                key={file.id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    {file.fileKind === 'zip' || file.fileKind === 'source_code' ? (
                      <FileArchive className="w-4 h-4" />
                    ) : (
                      <FileText className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {file.originalName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
                      {file.folderPath} · {file.fileKind} ·{' '}
                      <span className="tabular-nums">{formatBytes(file.sizeBytes)}</span>
                    </p>
                  </div>
                </div>
                <a
                  href={`/api/files/${file.id}?download=1`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Related Projects */}
      {related.length > 0 && (
        <section className="space-y-6 pt-4 border-t border-slate-200/80 dark:border-slate-800">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Related Projects
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {related.map((item) => (
              <ProjectCard key={item.id} project={item} />
            ))}
          </div>
        </section>
      )}

      {/* Lightbox Modal */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="relative max-w-5xl w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 text-white">
              <span className="text-sm font-medium truncate">{lightboxImage.originalName}</span>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                aria-label="Close preview"
                className="p-1.5 rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={`/api/files/${lightboxImage.id}`}
              alt={lightboxImage.originalName}
              referrerPolicy="no-referrer"
              className="w-full max-h-[80vh] object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
