import { useState } from 'react';
import { Code2, Cpu, Calculator, Layers, PackageCheck, Rocket, BarChart3, FlaskConical } from 'lucide-react';
import type { ProjectItem } from '../types/portfolio';

const PALETTES = [
  {
    bg: 'from-emerald-500 via-teal-500 to-sky-500',
    accent: 'rgba(16, 185, 129, 0.25)',
    icon: Code2,
  },
  {
    bg: 'from-sky-500 via-indigo-500 to-violet-600',
    accent: 'rgba(56, 189, 248, 0.25)',
    icon: Cpu,
  },
  {
    bg: 'from-violet-600 via-fuchsia-500 to-pink-500',
    accent: 'rgba(139, 92, 246, 0.25)',
    icon: Calculator,
  },
  {
    bg: 'from-pink-500 via-rose-500 to-orange-400',
    accent: 'rgba(244, 114, 182, 0.25)',
    icon: Layers,
  },
  {
    bg: 'from-orange-500 via-amber-500 to-emerald-500',
    accent: 'rgba(251, 146, 60, 0.25)',
    icon: PackageCheck,
  },
  {
    bg: 'from-emerald-600 via-purple-600 to-coral-500',
    accent: 'rgba(16, 185, 129, 0.25)',
    icon: Rocket,
  },
  {
    bg: 'from-sky-600 via-emerald-500 to-teal-500',
    accent: 'rgba(14, 165, 233, 0.25)',
    icon: BarChart3,
  },
  {
    bg: 'from-purple-600 via-sky-500 to-emerald-400',
    accent: 'rgba(124, 58, 237, 0.25)',
    icon: FlaskConical,
  },
];

function getPaletteForProject(project: ProjectItem) {
  const slug = project.slug;
  if (slug.includes('codeimpact')) return PALETTES[0];
  if (slug.includes('systempulse')) return PALETTES[1];
  if (slug.includes('calcnova')) return PALETTES[2];
  if (slug.includes('neuronova')) return PALETTES[3];
  if (slug.includes('expirywise')) return PALETTES[4];
  if (slug.includes('releaseready')) return PALETTES[5];
  if (slug.includes('cws')) return PALETTES[6];
  if (slug.includes('virtual-lab')) return PALETTES[7];
  let hash = 0;
  for (let i = 0; i < slug.length; i++) {
    hash = (hash * 31 + slug.charCodeAt(i)) % PALETTES.length;
  }
  return PALETTES[Math.abs(hash) % PALETTES.length];
}

export function ProjectCover({
  project,
  className = 'aspect-[16/10]',
}: {
  project: ProjectItem;
  className?: string;
}) {
  const [imgError, setImgError] = useState(false);

  // Use uploaded thumbnail or first public screenshot if present
  const publicScreenshot = project.files?.find(
    (f) => f.isPublic && (f.fileKind === 'thumbnail' || f.fileKind === 'screenshot')
  );
  const resolvedImageUrl =
    project.thumbnailUrl || (publicScreenshot ? `/api/files/${publicScreenshot.id}` : '');

  if (resolvedImageUrl && !imgError) {
    return (
      <div className={`relative w-full overflow-hidden bg-slate-100 dark:bg-slate-800 ${className}`}>
        <img
          src={resolvedImageUrl}
          alt={`${project.name} preview`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  const palette = getPaletteForProject(project);
  const Icon = palette.icon;

  return (
    <div
      className={`relative w-full overflow-hidden bg-gradient-to-br ${palette.bg} ${className} flex flex-col justify-between p-5 text-white select-none`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 400 240"
        className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
      >
        <circle cx="330" cy="48" r="78" fill="white" fillOpacity="0.22" />
        <circle cx="60" cy="210" r="95" fill="white" fillOpacity="0.16" />
        <path
          d="M0 160 Q 120 90 230 150 T 400 110 L 400 240 L 0 240 Z"
          fill="white"
          fillOpacity="0.14"
        />
      </svg>

      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center">
          <Icon className="w-5 h-5 text-white" />
        </div>
        <span className="text-[11px] font-medium text-white/90 tracking-wide">
          Visual Cover
        </span>
      </div>

      <div className="relative z-10">
        <p className="font-display text-lg sm:text-xl font-bold leading-tight text-white drop-shadow-sm line-clamp-2">
          {project.name}
        </p>
        <p className="text-xs text-white/85 mt-1 truncate">{project.category}</p>
      </div>
    </div>
  );
}
