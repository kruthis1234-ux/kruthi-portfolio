import React, { useMemo, useState } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  FileArchive,
  FileText,
  Folder,
  FolderPlus,
  Image as ImageIcon,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { apiRequest, formatBytes } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { ProjectFileItem, ProjectItem } from '../../types/portfolio';

interface FolderManagerTabProps {
  projects: ProjectItem[];
  files: ProjectFileItem[];
  onChanged: () => Promise<void>;
}

export function FolderManagerTab({ projects, files, onChanged }: FolderManagerTabProps) {
  const { token, refreshSession } = useAuth();
  const { showToast } = useToast();

  const [selectedProjectId, setSelectedProjectId] = useState<number | 'global'>(
    projects[0]?.id || 'global'
  );
  const [subfolder, setSubfolder] = useState<'root' | 'Screenshots' | 'Documentation' | 'Source-Code'>('root');
  const [customSubfolder, setCustomSubfolder] = useState('');
  const [fileKind, setFileKind] = useState('zip');
  const [isPublic, setIsPublic] = useState(false);
  const [uploading, setUploading] = useState(false);

  const selectedProject = useMemo(
    () => (selectedProjectId === 'global' ? null : projects.find((p) => p.id === selectedProjectId) || null),
    [projects, selectedProjectId]
  );

  const activeFolderPath = useMemo(() => {
    const base = selectedProject ? selectedProject.folderPath : 'ProjectVerse/Global';
    if (customSubfolder.trim()) {
      return `${base}/${customSubfolder.trim().replace(/^\/+|\/+$/g, '')}`;
    }
    return subfolder === 'root' ? base : `${base}/${subfolder}`;
  }, [selectedProject, subfolder, customSubfolder]);

  const visibleFiles = useMemo(() => {
    if (selectedProjectId === 'global') {
      return files.filter((f) => f.projectId === null);
    }
    return files.filter((f) => f.projectId === selectedProjectId);
  }, [files, selectedProjectId]);

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;

    const authToken = token || (await refreshSession());
    if (!authToken) return;

    setUploading(true);
    try {
      const formData = new FormData();
      if (selectedProject) {
        formData.append('projectId', String(selectedProject.id));
      }
      formData.append('folderPath', activeFolderPath);
      formData.append('fileKind', fileKind);
      formData.append('isPublic', String(isPublic));
      for (const file of selected) {
        formData.append('files', file);
      }

      await apiRequest('/api/admin/files/upload', {
        method: 'POST',
        token: authToken,
        body: formData,
      });

      showToast(`Uploaded ${selected.length} file(s) to ${activeFolderPath}`, 'success');
      e.target.value = '';
      await onChanged();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleToggleVisibility = async (file: ProjectFileItem) => {
    const authToken = token || (await refreshSession());
    if (!authToken) return;
    try {
      await apiRequest(`/api/admin/files/${file.id}`, {
        method: 'PATCH',
        token: authToken,
        body: JSON.stringify({ isPublic: !file.isPublic }),
      });
      showToast(
        `${file.originalName} is now ${!file.isPublic ? 'Public' : 'Private'}.`,
        'success'
      );
      await onChanged();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update visibility.', 'error');
    }
  };

  const handleReplaceFile = async (fileId: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const replacement = e.target.files?.[0];
    if (!replacement) return;
    const authToken = token || (await refreshSession());
    if (!authToken) return;

    try {
      const formData = new FormData();
      formData.append('file', replacement);
      await apiRequest(`/api/admin/files/${fileId}/replace`, {
        method: 'POST',
        token: authToken,
        body: formData,
      });
      showToast(`Replaced file with ${replacement.name}.`, 'success');
      e.target.value = '';
      await onChanged();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Replace failed.', 'error');
    }
  };

  const handleDeleteFile = async (file: ProjectFileItem) => {
    const authToken = token || (await refreshSession());
    if (!authToken) return;
    try {
      await apiRequest(`/api/admin/files/${file.id}`, {
        method: 'DELETE',
        token: authToken,
      });
      showToast(`Deleted ${file.originalName}.`, 'success');
      await onChanged();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const handleAdminDownload = async (file: ProjectFileItem) => {
    const authToken = token || (await refreshSession());
    if (!authToken) return;
    try {
      const res = await fetch(`/api/files/${file.id}?download=1`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) throw new Error('Download failed.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.originalName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Download failed.', 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Folder Tree Sidebar */}
      <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 px-2 pb-1">
          ProjectVerse/Projects/
        </p>

        <div className="space-y-1 max-h-[460px] overflow-y-auto">
          {projects.map((proj) => {
            const count = files.filter((f) => f.projectId === proj.id).length;
            const active = selectedProjectId === proj.id;
            return (
              <button
                key={proj.id}
                type="button"
                onClick={() => setSelectedProjectId(proj.id)}
                className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <Folder className="w-4 h-4 shrink-0" />
                  <span className="truncate">{proj.name}</span>
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500">{count}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setSelectedProjectId('global')}
            className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition-colors cursor-pointer ${
              selectedProjectId === 'global'
                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-semibold'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Folder className="w-4 h-4 shrink-0" />
              <span>Global Media (Profile Photo)</span>
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {files.filter((f) => f.projectId === null).length}
            </span>
          </button>
        </div>
      </div>

      {/* Folder Workspace */}
      <div className="lg:col-span-8 space-y-5">
        {/* Upload Controls */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Folder Upload & Organization
              </h3>
              <p className="font-mono text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {activeFolderPath}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Subfolder
              </label>
              <select
                value={subfolder}
                onChange={(e) => setSubfolder(e.target.value as typeof subfolder)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              >
                <option value="root">Project Root</option>
                <option value="Screenshots">Screenshots/</option>
                <option value="Documentation">Documentation/</option>
                <option value="Source-Code">Source-Code/</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Custom Subfolder (optional)
              </label>
              <div className="relative">
                <FolderPlus className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={customSubfolder}
                  onChange={(e) => setCustomSubfolder(e.target.value)}
                  placeholder="e.g. Assets"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                File Category
              </label>
              <select
                value={fileKind}
                onChange={(e) => setFileKind(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              >
                <option value="zip">Source ZIP Archive</option>
                <option value="screenshot">Screenshot</option>
                <option value="thumbnail">Project Thumbnail</option>
                <option value="pdf">PDF Documentation</option>
                <option value="documentation">Documentation File</option>
                <option value="source_code">Source Code File</option>
                <option value="video">Project Video</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="rounded accent-emerald-600"
              />
              <span>Publicly visible to portfolio visitors (unchecked = Private Admin Only)</span>
            </label>

            <label className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>{uploading ? 'Uploading...' : 'Upload Files to Folder'}</span>
              <input
                type="file"
                multiple
                disabled={uploading}
                onChange={handleUploadFiles}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        {/* File Listing */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h4 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
              Stored Files ({visibleFiles.length})
            </h4>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Private files are blocked for public visitors
            </span>
          </div>

          {visibleFiles.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No files uploaded in this folder yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {visibleFiles.map((file) => (
                <div
                  key={file.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                      {file.fileKind === 'screenshot' || file.fileKind === 'thumbnail' || file.fileKind === 'profile_photo' ? (
                        <ImageIcon className="w-4 h-4" />
                      ) : file.fileKind === 'zip' ? (
                        <FileArchive className="w-4 h-4" />
                      ) : (
                        <FileText className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {file.originalName}
                      </p>
                      <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                        {file.folderPath} · {file.fileKind} ·{' '}
                        <span className="tabular-nums">{formatBytes(file.sizeBytes)}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleToggleVisibility(file)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                        file.isPublic
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                          : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {file.isPublic ? (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>Public</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>Private</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleAdminDownload(file)}
                      aria-label={`Download ${file.originalName}`}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>

                    <label
                      title="Replace file"
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <input
                        type="file"
                        onChange={(e) => void handleReplaceFile(file.id, e)}
                        className="sr-only"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => void handleDeleteFile(file)}
                      aria-label={`Delete ${file.originalName}`}
                      className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
