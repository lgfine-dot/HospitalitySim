import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getCurrentUser, logout } from '../data/authStore';
import NotificationBell from './NotificationBell';

export default function Navigation() {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setUser(getCurrentUser());
    setMobileOpen(false);
  }, [location.pathname]);

  function handleLogout() {
    logout();
    setUser(null);
    navigate('/');
  }

  return (
    <nav className="border-b border-charcoal/10 bg-cream/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between">
        <Link to="/" className="font-heading text-xl sm:text-2xl font-bold text-charcoal tracking-display">
          HospitalitySim
        </Link>

        {/* Desktop nav */}
        <div className="hidden sm:flex items-center gap-4">
          <Link to="/" className="text-sm font-medium text-charcoal/60 hover:text-amber transition-colors">
            Scenarios
          </Link>

          {user && user.role === 'instructor' && (
            <>
              <Link to="/instructor" className={`text-sm font-medium transition-colors ${location.pathname === '/instructor' ? 'text-amber' : 'text-charcoal/60 hover:text-amber'}`}>
                Dashboard
              </Link>
              <Link to="/instructor/scenarios" className={`text-sm font-medium transition-colors ${location.pathname.startsWith('/instructor/scenarios') || location.pathname.startsWith('/instructor/builder') ? 'text-amber' : 'text-charcoal/60 hover:text-amber'}`}>
                Scenarios
              </Link>
            </>
          )}

          {user && user.role === 'student' && (
            <Link to="/profile" className={`text-sm font-medium transition-colors ${location.pathname === '/profile' ? 'text-amber' : 'text-charcoal/60 hover:text-amber'}`}>
              My Profile
            </Link>
          )}

          {user && user.role === 'hiring_manager' && (
            <>
              <Link to="/hiring" className={`text-sm font-medium transition-colors ${location.pathname === '/hiring' ? 'text-amber' : 'text-charcoal/60 hover:text-amber'}`}>
                Hiring
              </Link>
              <Link to="/hiring/new" className={`text-sm font-medium transition-colors ${location.pathname === '/hiring/new' ? 'text-amber' : 'text-charcoal/60 hover:text-amber'}`}>
                New Invite
              </Link>
            </>
          )}

          {user && user.role === 'admin' && (
            <Link to="/admin/benchmark" className={`text-sm font-medium transition-colors ${location.pathname.startsWith('/admin') ? 'text-amber' : 'text-charcoal/60 hover:text-amber'}`}>
              Benchmarks
            </Link>
          )}

          {user ? (
            <>
              <NotificationBell userId={user.id} />
              <span className="text-xs text-charcoal/30">{user.name}</span>
              <button onClick={handleLogout} className="text-xs text-charcoal/40 hover:text-red-500 transition-colors">
                Sign out
              </button>
            </>
          ) : (
            <Link to="/login" className="text-sm font-medium text-charcoal/60 hover:text-amber transition-colors">
              Sign in
            </Link>
          )}
        </div>

        {/* Mobile hamburger */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="sm:hidden p-1.5 text-charcoal/60 hover:text-charcoal transition-colors"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            {mobileOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile dropdown */}
      {mobileOpen && (
        <div className="sm:hidden border-t border-charcoal/8 bg-cream/95 backdrop-blur-sm px-4 py-3 space-y-1">
          <Link to="/" className="block px-3 py-2 text-sm text-charcoal/70 rounded-lg hover:bg-charcoal/5">Scenarios</Link>
          {user && user.role === 'instructor' && (
            <>
              <Link to="/instructor" className="block px-3 py-2 text-sm text-charcoal/70 rounded-lg hover:bg-charcoal/5">Dashboard</Link>
              <Link to="/instructor/scenarios" className="block px-3 py-2 text-sm text-charcoal/70 rounded-lg hover:bg-charcoal/5">Manage Scenarios</Link>
            </>
          )}
          {user && user.role === 'student' && (
            <Link to="/profile" className="block px-3 py-2 text-sm text-charcoal/70 rounded-lg hover:bg-charcoal/5">My Profile</Link>
          )}
          {user && user.role === 'hiring_manager' && (
            <>
              <Link to="/hiring" className="block px-3 py-2 text-sm text-charcoal/70 rounded-lg hover:bg-charcoal/5">Hiring</Link>
              <Link to="/hiring/new" className="block px-3 py-2 text-sm text-charcoal/70 rounded-lg hover:bg-charcoal/5">New Invite</Link>
            </>
          )}
          {user && user.role === 'admin' && (
            <Link to="/admin/benchmark" className="block px-3 py-2 text-sm text-charcoal/70 rounded-lg hover:bg-charcoal/5">Benchmarks</Link>
          )}
          <div className="border-t border-charcoal/8 pt-2 mt-2">
            {user ? (
              <button onClick={handleLogout} className="block w-full text-left px-3 py-2 text-sm text-red-500 rounded-lg hover:bg-red-50">
                Sign out ({user.name})
              </button>
            ) : (
              <Link to="/login" className="block px-3 py-2 text-sm text-amber font-medium rounded-lg hover:bg-amber/5">Sign in</Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
