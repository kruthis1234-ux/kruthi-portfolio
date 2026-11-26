import React, { useEffect, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { apiRequest, formatBytes } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { ProjectItem, ProjectStatus } from '../../types/portfolio';

interface ProjectFormModalProps {
  open: boolean;
  editingProject: ProjectItem | null;
  existingCategories: string[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export function ProjectFormModal({
  open,
  editingProject,
  existingCategories,
  onClose,
  onSaved,
}: ProjectFormModalProps) {
  const { token, refreshSession } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [fullDescription, setFullDescription] = useState('');
  const [purpose, setPurpose] = useState('');
  const [category, setCategory] = useState('');
  const [technologiesText, setTechnologiesText] = useState('');
  const [featuresText, setFeaturesText] = useState('');
  const [liveDemoUrl, setLiveDemoUrl] = useState('');
  const [alternateDemoUrl, setAlternateDemoUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [teamName, setTeamName] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [folderPath, setFolderPath] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('published');
  const [isFeatured, setIsFeatured] = useState(false);

  // Attached uploads
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [screenshotFiles, setScreenshotFiles] = useState<File[]>([]);
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [sourceFiles, setSourceFiles] = useState<File[]>([]);
  const [pdfFiles, setPdfFiles] = useState<File[]>([]);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [makeDownloadsPublic, setMakeDownloadsPublic] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setThumbnailFile(null);
    setScreenshotFiles([]);
    setZipFile(null);
    setSourceFiles([]);
    setPdfFiles([]);
    setVideoFile(null);
    setMakeDownloadsPublic(false);

    if (editingProject) {
      setName(editingProject.name);
      setShortDescription(editingProject.shortDescription);
      setFullDescription(editingProject.fullDescription);
      setPurpose(editingProject.purpose || '');
      setCategory(editingProject.category);
      setTechnologiesText((editingProject.technologies || []).join(', '));
      setFeaturesText((editingProject.features || []).join('\n'));
      setLiveDemoUrl(editingProject.liveDemoUrl || '');
      setAlternateDemoUrl(editingProject.alternateDemoUrl || '');
      setGithubUrl(editingProject.githubUrl || '');
      setTeamName(editingProject.teamName || '');
      setOrganizationName(editingProject.organizationName || '');
      setFolderPath(editingProject.folderPath || '');
      setStatus(editingProject.status);
      setIsFeatured(editingProject.isFeatured);
    } else {
      setName('');
      setShortDescription('');
      setFullDescription('');
      setPurpose('');
      setCategory(existingCategories[0] || 'Software Project');
      setTechnologiesText('');
      setFeaturesText('');
      setLiveDemoUrl('');
      setAlternateDemoUrl('');
      setGithubUrl('');
      setTeamName('');
      setOrganizationName('');
      setFolderPath('');
      setStatus('published');
      setIsFeatured(false);
    }
  }, [open, editingProject, existingCategories]);

  if (!open) return null;

  const uploadBatch = async (
    authToken: string,
    projectId: number,
    baseFolder: string,
    files: File[],
    fileKind: string,
    isPublic: boolean,
    subfolder?: string
  ) => {
    if (files.length === 0) return;
    const formData = new FormData();
    formData.append('projectId', String(projectId));
    formData.append('fileKind', fileKind);
    formData.append('isPublic', String(isPublic));
    formData.append('folderPath', subfolder ? `${baseFolder}/${subfolder}` : baseFolder);
    for (const f of files) {
      formData.append('files', f);
    }
    await apiRequest('/api/admin/files/upload', {
      method: 'POST',
      token: authToken,
      body: formData,
    });
  };

  const handleSubmit = async (targetStatus?: ProjectStatus) => {
    setErrorMsg(null);
    if (!name.trim()) {
      setErrorMsg('Project name is required.');
      return;
    }
    if (!shortDescription.trim()) {
      setErrorMsg('Short description is required.');
      return;
    }

    const activeToken = token || (await refreshSession());
    if (!activeToken) {
      setErrorMsg('Admin session expired. Please sign in again.');
      return;
    }

    const finalStatus = targetStatus || status;
    const technologies = technologiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const features = featuresText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        shortDescription: shortDescription.trim(),
        fullDescription: fullDescription.trim() || shortDescription.trim(),
        purpose: purpose.trim(),
        category: category.trim() || 'Software Project',
        technologies,
        features,
        liveDemoUrl: liveDemoUrl.trim(),
        alternateDemoUrl: alternateDemoUrl.trim(),
        githubUrl: githubUrl.trim(),
        teamName: teamName.trim(),
        organizationName: organizationName.trim(),
        folderPath: folderPath.trim(),
        status: finalStatus,
        isFeatured,
      };

      let savedProject: ProjectItem;
      if (editingProject) {
        const res = await apiRequest<{ project: ProjectItem }>(
          `/api/admin/projects/${editingProject.id}`,
          {
            method: 'PATCH',
            token: activeToken,
            body: JSON.stringify(payload),
          }
        );
        savedProject = res.project;
      } else {
        const res = await apiRequest<{ project: ProjectItem }>('/api/admin/projects', {
          method: 'POST',
          token: activeToken,
          body: JSON.stringify(payload),
        });
        savedProject = res.project;
      }

      const baseFolder = savedProject.folderPath;

      await uploadBatch(
        activeToken,
        savedProject.id,
        baseFolder,
        thumbnailFile ? [thumbnailFile] : [],
        'thumbnail',
        true,
        'Screenshots'
      );
      await uploadBatch(
        activeToken,
        savedProject.id,
        baseFolder,
        screenshotFiles,
        'screenshot',
        true,
        'Screenshots'
      );
      await uploadBatch(
        activeToken,
        savedProject.id,
        baseFolder,
        zipFile ? [zipFile] : [],
        'zip',
        makeDownloadsPublic
      );
      await uploadBatch(
        activeToken,
        savedProject.id,
        baseFolder,
        sourceFiles,
        'source_code',
        makeDownloadsPublic,
        'Source-Code'
      );
      await uploadBatch(
        activeToken,
        savedProject.id,
        baseFolder,
        pdfFiles,
        'pdf',
        makeDownloadsPublic,
        'Documentation'
      );
      await uploadBatch(
        activeToken,
        savedProject.id,
        baseFolder,
        videoFile ? [videoFile] : [],
        'video',
        true
      );

      showToast(
        finalStatus === 'published'
          ? `Published "${savedProject.name}" to ProjectVerse!`
          : `Saved "${savedProject.name}" (${finalStatus.replace('_', ' ')}).`,
        'success'
      );
      await onSaved();
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save project.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-start justify-center p-4 overflow-y-auto"
    >
      <div className="my-6 w-full max-w-4xl rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              {editingProject ? `Edit Project — ${editingProject.name}` : 'Add New Project'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              All fields and uploaded project files are saved permanently in PostgreSQL.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close form"
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 px-4 py-3 text-sm text-rose-800 dark:text-rose-200"
            >
              {errorMsg}
            </div>
          )}

          {/* Core Identity */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                1. Project Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. SmartStudy AI"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                4. Project Category
              </label>
              <input
                type="text"
                list="pv-categories-list"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Developer Tools / Web Applications"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
              <datalist id="pv-categories-list">
                {existingCategories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              2. Short Description *
            </label>
            <textarea
              rows={2}
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="Concise summary displayed on project gallery cards..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                3. Full Description
              </label>
              <textarea
                rows={4}
                value={fullDescription}
                onChange={(e) => setFullDescription(e.target.value)}
                placeholder="Detailed overview shown on the project detail page..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Project Purpose
              </label>
              <textarea
                rows={4}
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="Problem addressed and practical goal..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Tech & Features */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                5. Technologies Used (comma-separated)
              </label>
              <input
                type="text"
                value={technologiesText}
                onChange={(e) => setTechnologiesText(e.target.value)}
                placeholder="React, TypeScript, Tailwind CSS, Python"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                15. Features (one per line)
              </label>
              <textarea
                rows={3}
                value={featuresText}
                onChange={(e) => setFeaturesText(e.target.value)}
                placeholder="Dependency graph visualization&#10;Impact summary export"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* URLs */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                6. Live Demo URL
              </label>
              <input
                type="url"
                value={liveDemoUrl}
                onChange={(e) => setLiveDemoUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                7. Alternate Demo URL
              </label>
              <input
                type="url"
                value={alternateDemoUrl}
                onChange={(e) => setAlternateDemoUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                8. GitHub Repository URL
              </label>
              <input
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Team, Organization, Folder Path */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Team Name (optional)
              </label>
              <input
                type="text"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="e.g. Team NeuroNova"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Organization (optional)
              </label>
              <input
                type="text"
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="e.g. Centre for Wildlife Studies"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Project Folder Path
              </label>
              <input
                type="text"
                value={folderPath}
                onChange={(e) => setFolderPath(e.target.value)}
                placeholder="Auto: ProjectVerse/Projects/<Name>"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Status & Featured */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center rounded-2xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/60 dark:bg-slate-950/40">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                16. Project Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
              >
                <option value="published">Published (Visible in Public Gallery)</option>
                <option value="coming_soon">Coming Soon (Visible, Pending Links)</option>
                <option value="draft">Draft (Private Admin Only)</option>
              </select>
            </div>

            <label className="flex items-center gap-3 cursor-pointer pt-4 md:pt-5">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="w-4 h-4 rounded accent-emerald-600"
              />
              <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                17. Mark as Featured Project on Homepage
              </span>
            </label>
          </div>

          {/* File & Media Uploads */}
          <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Project Folder Files & Media Uploads
              </h3>
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={makeDownloadsPublic}
                  onChange={(e) => setMakeDownloadsPublic(e.target.checked)}
                  className="rounded accent-emerald-600"
                />
                <span>Make uploaded ZIP / source / PDF files public (otherwise private)</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <label className="block rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-4 hover:border-emerald-500 cursor-pointer">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-emerald-600" />
                  9. Project Thumbnail
                </span>
                <span className="block text-[11px] text-slate-500 mt-1">
                  {thumbnailFile ? `${thumbnailFile.name} (${formatBytes(thumbnailFile.size)})` : 'PNG, JPG, WebP'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)}
                  className="sr-only"
                />
              </label>

              <label className="block rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-4 hover:border-emerald-500 cursor-pointer">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-sky-600" />
                  10. Multiple Screenshots
                </span>
                <span className="block text-[11px] text-slate-500 mt-1">
                  {screenshotFiles.length > 0
                    ? `${screenshotFiles.length} file(s) selected`
                    : 'Select multiple images'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => setScreenshotFiles(Array.from(e.target.files || []))}
                  className="sr-only"
                />
              </label>

              <label className="block rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-4 hover:border-emerald-500 cursor-pointer">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-violet-600" />
                  11. Project ZIP File
                </span>
                <span className="block text-[11px] text-slate-500 mt-1">
                  {zipFile ? `${zipFile.name} (${formatBytes(zipFile.size)})` : 'Source-Code.zip'}
                </span>
                <input
                  type="file"
                  accept=".zip,.tar,.gz"
                  onChange={(e) => setZipFile(e.target.files?.[0] || null)}
                  className="sr-only"
                />
              </label>

              <label className="block rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-4 hover:border-emerald-500 cursor-pointer">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-orange-600" />
                  12. Source Code Files
                </span>
                <span className="block text-[11px] text-slate-500 mt-1">
                  {sourceFiles.length > 0
                    ? `${sourceFiles.length} file(s) selected`
                    : 'Multiple code files'}
                </span>
                <input
                  type="file"
                  multiple
                  onChange={(e) => setSourceFiles(Array.from(e.target.files || []))}
                  className="sr-only"
                />
              </label>

              <label className="block rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-4 hover:border-emerald-500 cursor-pointer">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-pink-600" />
                  13. PDF Documentation
                </span>
                <span className="block text-[11px] text-slate-500 mt-1">
                  {pdfFiles.length > 0 ? `${pdfFiles.length} PDF(s) selected` : 'Select PDF docs'}
                </span>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  multiple
                  onChange={(e) => setPdfFiles(Array.from(e.target.files || []))}
                  className="sr-only"
                />
              </label>

              <label className="block rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-4 hover:border-emerald-500 cursor-pointer">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-teal-600" />
                  14. Project Video
                </span>
                <span className="block text-[11px] text-slate-500 mt-1">
                  {videoFile ? `${videoFile.name} (${formatBytes(videoFile.size)})` : 'MP4, WebM'}
                </span>
                <input
                  type="file"
                  accept="video/*"
                  onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                  className="sr-only"
                />
              </label>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            Cancel
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleSubmit('draft')}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Save as Draft'}
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleSubmit(editingProject ? status : 'published')}
              className="rounded-xl bg-gradient-to-r from-emerald-600 via-violet-600 to-sky-600 px-5 py-2 text-sm font-semibold text-white hover:opacity-95 cursor-pointer"
            >
              {submitting
                ? 'Saving...'
                : editingProject
                  ? 'Save Project'
                  : 'Publish Project'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
