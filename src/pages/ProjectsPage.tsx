import { useMemo, useState } from 'react';
import { ExternalLink, Globe, Search } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { ProjectCard } from '../components/ProjectCard';
import { ThemeSwitcher } from '../components/ThemeSwitcher';

export function ProjectsPage() {
  const { data, loading, error, refresh } = usePortfolio();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [technology, setTechnology] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'coming_soon' | 'featured'>('all');
  const [sortOrder, setSortOrder] = useState<'default' | 'newest' | 'oldest'>('default');

  const projects = data?.projects || [];

  const categories = useMemo(() => {
    const s = new Set<string>(projects.map((p) => p.category).filter(Boolean));
    return ['All', ...Array.from(s)];
  }, [projects]);

  const technologies = useMemo(() => {
    const s = new Set<string>();
    projects.forEach((p) => (p.technologies || []).forEach((t) => s.add(t)));
    return ['All', ...Array.from(s)];
  }, [projects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = projects.filter((p) => {
      const matchCat = category === 'All' || p.category === category;
      const matchTech = technology === 'All' || (p.technologies || []).includes(technology);
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'featured' && p.isFeatured) ||
        p.status === statusFilter;
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.teamName || '').toLowerCase().includes(q) ||
        (p.organizationName || '').toLowerCase().includes(q) ||
        (p.technologies || []).some((t) => t.toLowerCase().includes(q));
      return matchCat && matchTech && matchStatus && matchSearch;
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
  }, [projects, search, category, technology, statusFilter, sortOrder]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 md:grid-cols-3 gap-6">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div key={n} className="h-80 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Unable to load projects
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">{error}</p>
        <button
          type="button"
          onClick={() => void refresh()}
          className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
            ProjectVerse Explorer
          </p>
          <h1 className="mt-1 font-display text-4xl font-bold text-slate-900 dark:text-white pv-hero-gradient-text">
            Projects & Experiments
          </h1>
          <p className="mt-2 text-base text-slate-600 dark:text-slate-300">
            Showing <span className="tabular-nums font-semibold">{filtered.length}</span> of{' '}
            <span className="tabular-nums font-semibold">{projects.length}</span> projects.
          </p>
        </div>
        <ThemeSwitcher />
      </div>

      {/* Direct Public Website Links */}
      {projects.some((p) => p.liveDemoUrl) && (
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 pv-glass-card p-5 space-y-3 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Direct Project Website Links</span>
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Open any live project website directly
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {projects
              .filter((p) => Boolean(p.liveDemoUrl))
              .map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 px-3.5 py-2.5 flex items-center justify-between gap-2"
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
                    >
                      Alt Link
                    </a>
                  )}
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Controls Bar */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 p-5 space-y-4 backdrop-blur-md">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="relative md:col-span-5">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by project name, category, or team..."
              aria-label="Search projects"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              aria-label="Filter by status"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">All Statuses</option>
              <option value="featured">Featured Only</option>
              <option value="published">Live Demos Only</option>
              <option value="coming_soon">Coming Soon Only</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={technology}
              onChange={(e) => setTechnology(e.target.value)}
              aria-label="Filter by technology"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {technologies.map((t) => (
                <option key={t} value={t}>
                  {t === 'All' ? 'All Tech' : t}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)}
              aria-label="Sort projects"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="default">Curated Order</option>
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                category === cat
                  ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-slate-900/85 p-12 text-center space-y-3">
          <p className="font-display text-xl font-bold text-slate-900 dark:text-white">
            No projects match your current filters
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('All');
              setTechnology('All');
              setStatusFilter('all');
            }}
            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </div>
  );
}
