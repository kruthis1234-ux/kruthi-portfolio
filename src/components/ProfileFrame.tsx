import { useState } from 'react';
import { Camera, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface ProfileFrameProps {
  photoUrl?: string;
  name: string;
  title: string;
  location: string;
}

export function ProfileFrame({ photoUrl, name, title, location }: ProfileFrameProps) {
  const [imgError, setImgError] = useState(false);
  const { isAdmin } = useAuth();
  const hasPhoto = Boolean(photoUrl) && !imgError;

  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="relative rounded-3xl p-1.5 bg-gradient-to-br from-emerald-400 via-violet-500 to-sky-400 shadow-lg">
      <div className="relative rounded-[20px] overflow-hidden bg-white dark:bg-slate-900 border border-white/60 dark:border-slate-800">
        <div className="aspect-[4/4.5] w-full relative overflow-hidden bg-gradient-to-br from-emerald-50 via-sky-50 to-purple-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
          {hasPhoto ? (
            <img
              src={photoUrl}
              alt={`${name} — Developer Portrait`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover object-top"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center relative">
              <img
                src="/src/assets/images/projectverse_geometric_mesh_1795580235808.jpg"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover opacity-20 dark:opacity-15"
              />
              <div className="relative z-10 w-28 h-28 rounded-3xl bg-gradient-to-br from-emerald-600 via-violet-600 to-sky-600 flex items-center justify-center shadow-md mb-5">
                <span className="font-display text-4xl font-bold text-white tracking-tight">
                  {initials || 'KS'}
                </span>
              </div>
              <p className="relative z-10 font-display text-lg font-semibold text-slate-900 dark:text-white">
                {name}
              </p>
              <p className="relative z-10 text-xs text-slate-600 dark:text-slate-300 mt-1 max-w-[24ch] leading-relaxed">
                Personal photograph can be uploaded in the Admin Dashboard without cropping or filters.
              </p>
              {isAdmin && (
                <Link
                  to="/admin?tab=profile"
                  className="relative z-10 mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 transition-opacity"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Upload Photo</span>
                </Link>
              )}
            </div>
          )}
        </div>

        <div className="px-5 py-4 bg-white/95 dark:bg-slate-900/95 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="font-display font-bold text-base text-slate-900 dark:text-white truncate">
              {name}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 truncate mt-0.5">
              {title}
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 shrink-0">
            <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>{location.split(',')[0]}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
