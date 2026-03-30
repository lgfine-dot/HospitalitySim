import { useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  useEffect(() => {
    document.title = 'HospitalitySim — Page Not Found';
  }, []);

  return (
    <div className="max-w-lg mx-auto px-6 py-20 text-center">
      <div className="w-20 h-20 rounded-full bg-charcoal/[0.04] flex items-center justify-center mx-auto mb-6">
        <span className="font-heading text-3xl font-bold text-charcoal/20">404</span>
      </div>
      <h1 className="font-heading text-2xl font-bold mb-3 tracking-display">Page not found</h1>
      <p className="text-sm text-charcoal/50 leading-relaxed mb-8">
        The page you're looking for doesn't exist or has been moved.
      </p>
      <div className="flex items-center justify-center gap-4">
        <Link
          to="/"
          className="px-6 py-2.5 bg-amber text-white font-semibold rounded-lg hover:bg-amber/90 transition-colors text-sm"
        >
          Go home
        </Link>
        <Link
          to="/login"
          className="px-6 py-2.5 border border-charcoal/15 text-charcoal/60 font-medium rounded-lg hover:bg-charcoal/5 transition-colors text-sm"
        >
          Sign in
        </Link>
      </div>
    </div>
  );
}
