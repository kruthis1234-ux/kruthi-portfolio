import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-5">
      <p className="font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-400">404</p>
      <h1 className="font-display text-4xl font-bold text-slate-900 dark:text-white">
        Page Not Found
      </h1>
      <p className="text-base text-slate-600 dark:text-slate-300">
        The page you’re looking for doesn’t exist or may have been moved.
      </p>
      <div className="pt-2 flex items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 dark:bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </Link>
        <Link
          to="/projects"
          className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100"
        >
          View Projects
        </Link>
      </div>
    </div>
  );
}
