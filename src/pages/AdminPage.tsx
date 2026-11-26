import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Camera,
  Check,
  Download,
  ExternalLink,
  FolderOpen,
  GraduationCap,
  Inbox,
  LayoutDashboard,
  Lock,
  LogOut,
  Plus,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePortfolio } from '../context/PortfolioContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../lib/api';
import type {
  AdminAllowlistItem,
  AdminOverviewData,
  ContactMessageItem,
  EducationItem,
  PortfolioSettings,
  PortfolioTheme,
  ProjectFileItem,
  ProjectItem,
  SkillItem,
  StrengthItem,
  TimelineEntry,
} from '../types/portfolio';
import { ProjectFormModal } from '../components/admin/ProjectFormModal';
import { FolderManagerTab } from '../components/admin/FolderManagerTab';

type AdminTab =
  | 'overview'
  | 'projects'
  | 'folders'
  | 'profile'
  | 'skills'
  | 'timelines'
  | 'inbox';

export function AdminPage() {
  const { user, token, isAdmin, loading: authLoading, authError, signInWithGoogle, signOut, refreshSession } =
    useAuth();
  const { data: publicPortfolio, refresh: refreshPublicPortfolio } = usePortfolio();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = (searchParams.get('tab') as AdminTab) || 'overview';
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);

  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [adminProjects, setAdminProjects] = useState<ProjectItem[]>([]);
  const [adminFiles, setAdminFiles] = useState<ProjectFileItem[]>([]);
  const [messages, setMessages] = useState<ContactMessageItem[]>([]);
  const [allowlist, setAllowlist] = useState<AdminAllowlistItem[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // Project Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectItem | null>(null);

  // Editable Profile / Settings state
  const [settingsForm, setSettingsForm] = useState<PortfolioSettings | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  // Skills form
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCategory, setNewSkillCategory] = useState('Programming Languages');

  // Education form
  const [eduForm, setEduForm] = useState<Partial<EducationItem>>({});

  // Timeline form
  const [timelineSection, setTimelineSection] = useState<'about' | 'journey'>('journey');
  const [timelineLabel, setTimelineLabel] = useState('');
  const [timelineTitle, setTimelineTitle] = useState('');
  const [timelineDesc, setTimelineDesc] = useState('');

  // Admin allowlist form
  const [newAdminEmail, setNewAdminEmail] = useState('');

  const switchTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const loadAdminWorkspace = useCallback(async () => {
    const activeToken = token || (await refreshSession());
    if (!activeToken || !isAdmin) return;
    setLoadingData(true);
    try {
      const [ov, projRes, fileRes, msgRes, allowRes] = await Promise.all([
        apiRequest<AdminOverviewData>('/api/admin/overview', { token: activeToken }),
        apiRequest<{ projects: ProjectItem[] }>('/api/admin/projects', { token: activeToken }),
        apiRequest<{ projects: ProjectItem[]; files: ProjectFileItem[] }>('/api/admin/files', {
          token: activeToken,
        }),
        apiRequest<{ messages: ContactMessageItem[] }>('/api/admin/messages', {
          token: activeToken,
        }),
        apiRequest<{ admins: AdminAllowlistItem[] }>('/api/admin/admins', { token: activeToken }),
      ]);
      setOverview(ov);
      setAdminProjects(projRes.projects);
      setAdminFiles(fileRes.files);
      setMessages(msgRes.messages);
      setAllowlist(allowRes.admins);
      if (ov.settings) {
        setSettingsForm(ov.settings);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load admin workspace.', 'error');
    } finally {
      setLoadingData(false);
    }
  }, [token, isAdmin, refreshSession, showToast]);

  useEffect(() => {
    if (isAdmin && token) {
      void loadAdminWorkspace();
    }
  }, [isAdmin, token, loadAdminWorkspace]);

  useEffect(() => {
    if (publicPortfolio?.education?.[0]) {
      setEduForm(publicPortfolio.education[0]);
    }
  }, [publicPortfolio]);

  const syncAll = async () => {
    await Promise.all([loadAdminWorkspace(), refreshPublicPortfolio()]);
  };

  if (authLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-24 text-center text-slate-600 dark:text-slate-300">
        Verifying administrator session...
      </div>
    );
  }

  // Login Gate
  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20">
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 p-8 shadow-lg space-y-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 via-violet-500 to-sky-500 text-white flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              ProjectVerse Admin Studio
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Sign in with your authorized Google account to add projects, upload project folders and screenshots, and update your portfolio.
            </p>
          </div>

          {authError && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 p-3 text-xs text-rose-800 dark:text-rose-200">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:opacity-95 px-5 py-3 text-sm font-semibold text-white cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Sign in with Google</span>
          </button>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Protected by Firebase Authentication and PostgreSQL role verification.
          </p>
        </div>
      </div>
    );
  }

  // Signed in, but not authorized admin
  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20">
        <div className="rounded-3xl border border-rose-200 dark:border-rose-900 bg-white dark:bg-slate-900 p-8 space-y-5 text-center">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Administrator Access Required
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Signed in as <span className="font-semibold">{user.email}</span>, which is not currently on the authorized administrator list.
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => void signOut()}
              className="rounded-xl bg-slate-900 dark:bg-slate-800 px-4 py-2 text-sm font-semibold text-white cursor-pointer"
            >
              Sign Out
            </button>
            <Link
              to="/"
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200"
            >
              Return to Portfolio
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Handlers
  const handleDeleteProject = async (project: ProjectItem) => {
    const authToken = token || (await refreshSession());
    if (!authToken) return;
    try {
      await apiRequest(`/api/admin/projects/${project.id}`, {
        method: 'DELETE',
        token: authToken,
      });
      showToast(`Deleted "${project.name}".`, 'success');
      await syncAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete project.', 'error');
    }
  };

  const handleQuickProjectPatch = async (
    project: ProjectItem,
    patch: Partial<{ status: ProjectItem['status']; isFeatured: boolean }>
  ) => {
    const authToken = token || (await refreshSession());
    if (!authToken) return;
    try {
      await apiRequest(`/api/admin/projects/${project.id}`, {
        method: 'PATCH',
        token: authToken,
        body: JSON.stringify(patch),
      });
      showToast(`Updated "${project.name}".`, 'success');
      await syncAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update project.', 'error');
    }
  };

  const handleUploadProfilePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const authToken = token || (await refreshSession());
    if (!authToken) return;
    try {
      const formData = new FormData();
      formData.append('fileKind', 'profile_photo');
      formData.append('folderPath', 'ProjectVerse/Profile');
      formData.append('isPublic', 'true');
      formData.append('files', file);

      const res = await apiRequest<{ files: ProjectFileItem[] }>('/api/admin/files/upload', {
        method: 'POST',
        token: authToken,
        body: formData,
      });
      const uploaded = res.files[0];
      if (uploaded && settingsForm) {
        setSettingsForm({
          ...settingsForm,
          profilePhotoUrl: `/api/files/${uploaded.id}`,
        });
      }
      showToast('Profile photograph uploaded and published.', 'success');
      e.target.value = '';
      await syncAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Photo upload failed.', 'error');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm) return;
    const authToken = token || (await refreshSession());
    if (!authToken) return;
    setSavingSettings(true);
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        token: authToken,
        body: JSON.stringify(settingsForm),
      });
      showToast('Portfolio profile and contact settings saved.', 'success');
      await syncAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save settings.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkillName.trim()) return;
    const authToken = token || (await refreshSession());
    if (!authToken) return;
    try {
      await apiRequest('/api/admin/skills', {
        method: 'POST',
        token: authToken,
        body: JSON.stringify({ name: newSkillName.trim(), category: newSkillCategory }),
      });
      setNewSkillName('');
      showToast('Skill added.', 'success');
      await syncAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add skill.', 'error');
    }
  };

  const handleDeleteSkill = async (skill: SkillItem) => {
    const authToken = token || (await refreshSession());
    if (!authToken) return;
    try {
      await apiRequest(`/api/admin/skills/${skill.id}`, {
        method: 'DELETE',
        token: authToken,
      });
      showToast(`Removed ${skill.name}.`, 'success');
      await syncAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to remove skill.', 'error');
    }
  };

  const handleSaveEducation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eduForm.id) return;
    const authToken = token || (await refreshSession());
    if (!authToken) return;
    try {
      await apiRequest(`/api/admin/education/${eduForm.id}`, {
        method: 'PUT',
        token: authToken,
        body: JSON.stringify(eduForm),
      });
      showToast('Education details updated.', 'success');
      await syncAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update education.', 'error');
    }
  };

  const handleAddTimeline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!timelineLabel.trim() || !timelineTitle.trim() || !timelineDesc.trim()) return;
    const authToken = token || (await refreshSession());
    if (!authToken) return;
    try {
      await apiRequest('/api/admin/timeline', {
        method: 'POST',
        token: authToken,
        body: JSON.stringify({
          section: timelineSection,
          yearOrLabel: timelineLabel.trim(),
          title: timelineTitle.trim(),
          description: timelineDesc.trim(),
        }),
      });
      setTimelineLabel('');
      setTimelineTitle('');
      setTimelineDesc('');
      showToast('Timeline milestone added.', 'success');
      await syncAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add timeline entry.', 'error');
    }
  };

  const handleDeleteTimeline = async (entry: TimelineEntry) => {
    const authToken = token || (await refreshSession());
    if (!authToken) return;
    try {
      await apiRequest(`/api/admin/timeline/${entry.id}`, {
        method: 'DELETE',
        token: authToken,
      });
      showToast('Timeline milestone removed.', 'success');
      await syncAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to remove entry.', 'error');
    }
  };

  const handleAddAdminEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminEmail.trim()) return;
    const authToken = token || (await refreshSession());
    if (!authToken) return;
    try {
      await apiRequest('/api/admin/admins', {
        method: 'POST',
        token: authToken,
        body: JSON.stringify({ email: newAdminEmail.trim() }),
      });
      setNewAdminEmail('');
      showToast('Authorized admin email added.', 'success');
      await loadAdminWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to authorize email.', 'error');
    }
  };

  const handleExportJson = async () => {
    const authToken = token || (await refreshSession());
    if (!authToken) return;
    try {
      const res = await fetch('/api/admin/export', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) throw new Error('Export failed.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'projectverse-export.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Exported ProjectVerse backup JSON.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Export failed.', 'error');
    }
  };

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'projects', label: 'Projects', icon: Sparkles },
    { id: 'folders', label: 'Project Folders', icon: FolderOpen },
    { id: 'profile', label: 'Profile & Contact', icon: Settings },
    { id: 'skills', label: 'Skills & Education', icon: Wrench },
    { id: 'timelines', label: 'Timelines', icon: GraduationCap },
    { id: 'inbox', label: 'Inbox & Access', icon: Inbox },
  ];

  const existingCategories = Array.from(
    new Set(adminProjects.map((p) => p.category).filter(Boolean))
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Admin Header */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            Authenticated Admin · {user.email}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-0.5">
            ProjectVerse Admin Dashboard
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setEditingProject(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 via-violet-600 to-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>+ ADD NEW PROJECT</span>
          </button>

          <button
            type="button"
            onClick={() => void handleExportJson()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Sidebar + Tab Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id)}
                className={`w-full flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'inbox' && (overview?.stats.unreadMessages || 0) > 0 && (
                  <span className="font-mono text-xs tabular-nums font-bold">
                    {overview?.stats.unreadMessages}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        <main className="lg:col-span-9 space-y-6">
          {loadingData && !overview ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center text-sm text-slate-500">
              Loading ProjectVerse database records...
            </div>
          ) : null}

          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && overview && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Total Projects</p>
                  <p className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {overview.stats.totalProjects}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Published</p>
                  <p className="mt-1 font-display text-3xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {overview.stats.publishedProjects}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Draft / Coming Soon</p>
                  <p className="mt-1 font-display text-3xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                    {overview.stats.draftProjects + overview.stats.comingSoonProjects}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Uploaded Files</p>
                  <p className="mt-1 font-display text-3xl font-bold text-sky-700 dark:text-sky-400 tabular-nums">
                    {overview.stats.totalFiles}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    Recently Updated Projects
                  </h2>
                  <button
                    type="button"
                    onClick={() => switchTab('projects')}
                    className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    Manage All
                  </button>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {overview.recentProjects.map((proj) => (
                    <div
                      key={proj.id}
                      className="py-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-semibold text-sm text-slate-900 dark:text-white">
                          {proj.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {proj.category} · {proj.status.replace('_', ' ')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProject(proj);
                          setModalOpen(true);
                        }}
                        className="text-xs font-semibold text-violet-700 dark:text-violet-400 hover:underline cursor-pointer"
                      >
                        Edit Project
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PROJECTS */}
          {activeTab === 'projects' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  All Projects ({adminProjects.length})
                </h2>
              </div>

              <div className="space-y-3">
                {adminProjects.map((proj) => (
                  <div
                    key={proj.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                          {proj.status.replace('_', ' ')}
                        </span>
                        <span>·</span>
                        <span>{proj.category}</span>
                        <span>·</span>
                        <span className="font-mono truncate">{proj.folderPath}</span>
                      </div>
                      <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                        {proj.name}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2">
                        {proj.shortDescription}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          void handleQuickProjectPatch(proj, {
                            status: proj.status === 'published' ? 'draft' : 'published',
                          })
                        }
                        className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {proj.status === 'published' ? 'Move to Draft' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleQuickProjectPatch(proj, { isFeatured: !proj.isFeatured })
                        }
                        className={`rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                          proj.isFeatured
                            ? 'border-violet-300 dark:border-violet-700 bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {proj.isFeatured ? 'Featured' : 'Feature'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProject(proj);
                          setModalOpen(true);
                        }}
                        className="rounded-xl bg-slate-900 dark:bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
                      >
                        Edit
                      </button>
                      {proj.status !== 'draft' && (
                        <Link
                          to={`/projects/${proj.slug}`}
                          target="_blank"
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                          title="Open public page"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleDeleteProject(proj)}
                        aria-label={`Delete ${proj.name}`}
                        className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: PROJECT FOLDERS */}
          {activeTab === 'folders' && (
            <FolderManagerTab
              projects={adminProjects}
              files={adminFiles}
              onChanged={syncAll}
            />
          )}

          {/* TAB 4: PROFILE, ABOUT & CONTACT SETTINGS */}
          {activeTab === 'profile' && settingsForm && (
            <form
              onSubmit={handleSaveSettings}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    Personal Profile, Photo & Contact Settings
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    All edits update the live public homepage immediately.
                  </p>
                </div>

                <label className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer">
                  <Camera className="w-4 h-4" />
                  <span>Upload / Replace Profile Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleUploadProfilePhoto(e)}
                    className="sr-only"
                  />
                </label>
              </div>

              {settingsForm.profilePhotoUrl && (
                <div className="flex items-center gap-4">
                  <img
                    src={settingsForm.profilePhotoUrl}
                    alt={settingsForm.name}
                    className="w-20 h-20 rounded-2xl object-cover object-top border border-slate-200 dark:border-slate-700"
                  />
                  <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                    <p className="font-semibold">Current Profile Photograph</p>
                    <button
                      type="button"
                      onClick={() =>
                        setSettingsForm({ ...settingsForm, profilePhotoUrl: '' })
                      }
                      className="text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                    >
                      Remove Photo
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={settingsForm.name}
                    onChange={(e) => setSettingsForm({ ...settingsForm, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Professional Title
                  </label>
                  <input
                    type="text"
                    value={settingsForm.professionalTitle}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, professionalTitle: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Hero Heading
                  </label>
                  <input
                    type="text"
                    value={settingsForm.heroHeading}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, heroHeading: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Hero Subtitle
                  </label>
                  <input
                    type="text"
                    value={settingsForm.heroSubtitle}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, heroSubtitle: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Introduction Text
                </label>
                <textarea
                  rows={7}
                  value={settingsForm.introText}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, introText: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    value={settingsForm.location}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, location: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Contact Email
                  </label>
                  <input
                    type="email"
                    value={settingsForm.email}
                    onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    GitHub Profile URL
                  </label>
                  <input
                    type="url"
                    value={settingsForm.githubUrl}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, githubUrl: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    GitHub Username
                  </label>
                  <input
                    type="text"
                    value={settingsForm.githubUsername}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, githubUsername: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    LinkedIn URL (hidden on public site until provided)
                  </label>
                  <input
                    type="url"
                    value={settingsForm.linkedinUrl || ''}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, linkedinUrl: e.target.value })
                    }
                    placeholder="https://linkedin.com/in/..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Default Portfolio Theme
                  </label>
                  <select
                    value={settingsForm.defaultTheme}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        defaultTheme: e.target.value as PortfolioTheme,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="colourful">Colourful Theme</option>
                    <option value="light">Light Theme</option>
                    <option value="dark">Dark Theme</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Private Phone Number (hidden by default)
                  </label>
                  <input
                    type="text"
                    value={settingsForm.phoneNumber || ''}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, phoneNumber: e.target.value })
                    }
                    placeholder="+91 ..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200 cursor-pointer pt-3">
                  <input
                    type="checkbox"
                    checked={settingsForm.showPhonePublicly}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, showPhonePublicly: e.target.checked })
                    }
                    className="rounded accent-emerald-600"
                  />
                  <span>Display phone number on public Contact section</span>
                </label>
              </div>

              {/* Strengths Editor */}
              <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                    Strengths & Interests
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setSettingsForm({
                        ...settingsForm,
                        strengths: [
                          ...(settingsForm.strengths || []),
                          {
                            id: `strength-${Date.now()}`,
                            title: 'New Strength',
                            description: '',
                            icon: 'layers',
                          },
                        ],
                      })
                    }
                    className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    + Add Strength
                  </button>
                </div>
                <div className="space-y-2.5">
                  {(settingsForm.strengths || []).map((st: StrengthItem, idx: number) => (
                    <div key={st.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        value={st.title}
                        onChange={(e) => {
                          const copy = [...settingsForm.strengths];
                          copy[idx] = { ...copy[idx], title: e.target.value };
                          setSettingsForm({ ...settingsForm, strengths: copy });
                        }}
                        className="sm:col-span-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
                      />
                      <input
                        type="text"
                        value={st.description}
                        onChange={(e) => {
                          const copy = [...settingsForm.strengths];
                          copy[idx] = { ...copy[idx], description: e.target.value };
                          setSettingsForm({ ...settingsForm, strengths: copy });
                        }}
                        className="sm:col-span-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const copy = settingsForm.strengths.filter((_, i) => i !== idx);
                          setSettingsForm({ ...settingsForm, strengths: copy });
                        }}
                        className="sm:col-span-1 p-1.5 text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-6 py-2.5 text-sm font-semibold text-white cursor-pointer"
                >
                  {savingSettings ? 'Saving...' : 'Save Profile Settings'}
                </button>
              </div>
            </form>
          )}

          {/* TAB 5: SKILLS & EDUCATION */}
          {activeTab === 'skills' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  Manage Technical Skills
                </h2>

                <form onSubmit={handleAddSkill} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <input
                    type="text"
                    value={newSkillName}
                    onChange={(e) => setNewSkillName(e.target.value)}
                    placeholder="Skill name (e.g. TypeScript, React)"
                    className="sm:col-span-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                  />
                  <select
                    value={newSkillCategory}
                    onChange={(e) => setNewSkillCategory(e.target.value)}
                    className="sm:col-span-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="Programming Languages">Programming Languages</option>
                    <option value="Web Technologies">Web Technologies</option>
                    <option value="AI-Assisted Development">AI-Assisted Development</option>
                    <option value="Areas of Interest">Areas of Interest</option>
                  </select>
                  <button
                    type="submit"
                    className="sm:col-span-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-sm font-semibold text-white cursor-pointer"
                  >
                    Add
                  </button>
                </form>

                <div className="divide-y divide-slate-100 dark:divide-slate-800 pt-2">
                  {(publicPortfolio?.skills || []).map((skill) => (
                    <div key={skill.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div>
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {skill.name}
                        </span>
                        <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                          · {skill.category}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteSkill(skill)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <form
                onSubmit={handleSaveEducation}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
              >
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  Edit Education Record
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Institution
                    </label>
                    <input
                      type="text"
                      value={eduForm.institution || ''}
                      onChange={(e) => setEduForm({ ...eduForm, institution: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Degree
                    </label>
                    <input
                      type="text"
                      value={eduForm.degree || ''}
                      onChange={(e) => setEduForm({ ...eduForm, degree: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Branch
                    </label>
                    <input
                      type="text"
                      value={eduForm.branch || ''}
                      onChange={(e) => setEduForm({ ...eduForm, branch: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Academic Status
                    </label>
                    <input
                      type="text"
                      value={eduForm.academicStatus || ''}
                      onChange={(e) => setEduForm({ ...eduForm, academicStatus: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      CGPA
                    </label>
                    <input
                      type="text"
                      value={eduForm.cgpa || ''}
                      onChange={(e) => setEduForm({ ...eduForm, cgpa: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Expected Graduation
                    </label>
                    <input
                      type="text"
                      value={eduForm.expectedGraduation || ''}
                      onChange={(e) =>
                        setEduForm({ ...eduForm, expectedGraduation: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-2 text-sm font-semibold text-white cursor-pointer"
                  >
                    Save Education
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 6: TIMELINES */}
          {activeTab === 'timelines' && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Manage About & Development Journey Timelines
              </h2>

              <form onSubmit={handleAddTimeline} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <select
                  value={timelineSection}
                  onChange={(e) => setTimelineSection(e.target.value as 'about' | 'journey')}
                  className="sm:col-span-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                >
                  <option value="journey">My Development Journey</option>
                  <option value="about">About Timeline</option>
                </select>
                <input
                  type="text"
                  value={timelineLabel}
                  onChange={(e) => setTimelineLabel(e.target.value)}
                  placeholder="Year or Step (e.g. 2027 / Stage 07)"
                  className="sm:col-span-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  value={timelineTitle}
                  onChange={(e) => setTimelineTitle(e.target.value)}
                  placeholder="Milestone title"
                  className="sm:col-span-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="sm:col-span-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-sm font-semibold text-white cursor-pointer"
                >
                  Add
                </button>
                <input
                  type="text"
                  value={timelineDesc}
                  onChange={(e) => setTimelineDesc(e.target.value)}
                  placeholder="Short description..."
                  className="sm:col-span-12 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </form>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(publicPortfolio?.timeline || []).map((entry) => (
                  <div key={entry.id} className="py-3 flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-mono text-violet-700 dark:text-violet-400">
                        {entry.section} · {entry.yearOrLabel}
                      </p>
                      <p className="font-semibold text-sm text-slate-900 dark:text-white">
                        {entry.title}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                        {entry.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteTimeline(entry)}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 7: INBOX & ACCESS */}
          {activeTab === 'inbox' && (
            <div className="space-y-6">
              {/* Contact Messages */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  Visitor Messages ({messages.length})
                </h2>

                {messages.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    No contact form submissions yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {messages.map((msg) => (
                      <div key={msg.id} className="py-4 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-semibold text-sm text-slate-900 dark:text-white">
                              {msg.subject}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              From {msg.senderName} ({msg.senderEmail}) ·{' '}
                              <span className="font-semibold">{msg.status}</span>
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            {msg.status === 'unread' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  const t = token || (await refreshSession());
                                  if (!t) return;
                                  await apiRequest(`/api/admin/messages/${msg.id}`, {
                                    method: 'PATCH',
                                    token: t,
                                    body: JSON.stringify({ status: 'read' }),
                                  });
                                  await loadAdminWorkspace();
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Mark Read</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={async () => {
                                const t = token || (await refreshSession());
                                if (!t) return;
                                await apiRequest(`/api/admin/messages/${msg.id}`, {
                                  method: 'DELETE',
                                  token: t,
                                });
                                await loadAdminWorkspace();
                              }}
                              className="p-1.5 text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line">
                          {msg.message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Authorized Admins */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-emerald-600" />
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    Authorized Admin Google Accounts
                  </h2>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Only Google accounts listed below (or in the server ADMIN_EMAIL environment variable) can access this Admin Dashboard.
                </p>

                <form onSubmit={handleAddAdminEmail} className="flex gap-2">
                  <input
                    type="email"
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    placeholder="Add Google email (e.g. kruthi.s1234@gmail.com)"
                    className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-sm font-semibold text-white cursor-pointer"
                  >
                    Authorize
                  </button>
                </form>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {allowlist.map((a) => (
                    <div key={a.id} className="py-2.5 flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-900 dark:text-white">{a.email}</span>
                      <button
                        type="button"
                        onClick={async () => {
                          const t = token || (await refreshSession());
                          if (!t) return;
                          try {
                            await apiRequest(`/api/admin/admins/${a.id}`, {
                              method: 'DELETE',
                              token: t,
                            });
                            await loadAdminWorkspace();
                          } catch (err) {
                            showToast(
                              err instanceof Error ? err.message : 'Cannot remove admin.',
                              'error'
                            );
                          }
                        }}
                        className="text-xs text-rose-600 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      <ProjectFormModal
        open={modalOpen}
        editingProject={editingProject}
        existingCategories={existingCategories}
        onClose={() => setModalOpen(false)}
        onSaved={syncAll}
      />
    </div>
  );
}
