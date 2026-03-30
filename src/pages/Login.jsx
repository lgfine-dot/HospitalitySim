import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { login, getCurrentUser } from '../data/authStore';

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'HospitalitySim — Sign In';
    const user = getCurrentUser();
    if (user && user.role === 'instructor') navigate('/instructor');
    if (user && user.role === 'hiring_manager') navigate('/hiring');
    if (user && user.role === 'student') navigate('/profile');
    if (user && user.role === 'admin') navigate('/admin/benchmark');
  }, [navigate]);

  function handleSubmit(e) {
    e.preventDefault();
    setError('');
    const session = login(email, password);
    if (!session) {
      setError('Invalid email or password.');
      return;
    }
    if (session.role === 'instructor') {
      navigate('/instructor');
    } else if (session.role === 'hiring_manager') {
      navigate('/hiring');
    } else if (session.role === 'student') {
      navigate('/profile');
    } else if (session.role === 'admin') {
      navigate('/admin/benchmark');
    } else {
      navigate('/');
    }
  }

  return (
    <div className="max-w-md mx-auto px-6 py-16 sm:py-24">
      <h1 className="font-heading text-3xl font-bold mb-2 tracking-tight">Sign in</h1>
      <p className="text-sm text-charcoal/50 mb-8">Access your HospitalitySim account</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-charcoal/70 mb-1">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 rounded-lg border border-charcoal/15 bg-white text-sm focus:outline-none focus:border-amber focus:ring-1 focus:ring-amber/30"
            placeholder="you@university.edu"
            autoFocus
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-charcoal/70 mb-1">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 rounded-lg border border-charcoal/15 bg-white text-sm focus:outline-none focus:border-amber focus:ring-1 focus:ring-amber/30"
            placeholder="••••••••"
          />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          className="w-full px-8 py-3 bg-amber text-white font-semibold rounded-lg hover:bg-amber/90 transition-colors"
        >
          Sign in
        </button>
      </form>

      <div className="mt-8 border-t border-charcoal/8 pt-6">
        <p className="text-xs text-charcoal/30 mb-3 text-center">Demo accounts</p>
        <div className="space-y-2">
          <button
            onClick={() => { setEmail('frank.demarco@wvu.edu'); setPassword('instructor2024'); }}
            className="w-full text-left px-3 py-2 rounded-lg border border-charcoal/8 hover:bg-charcoal/[0.02] transition-colors"
          >
            <span className="text-xs font-medium text-charcoal/60">Instructor</span>
            <span className="text-xs text-charcoal/30 ml-2">frank.demarco@wvu.edu</span>
          </button>
          <button
            onClick={() => { setEmail('hiring@marriott.com'); setPassword('hiring2024'); }}
            className="w-full text-left px-3 py-2 rounded-lg border border-charcoal/8 hover:bg-charcoal/[0.02] transition-colors"
          >
            <span className="text-xs font-medium text-charcoal/60">Hiring Manager</span>
            <span className="text-xs text-charcoal/30 ml-2">hiring@marriott.com</span>
          </button>
          <button
            onClick={() => { setEmail('elena.marchetti@wvu.edu'); setPassword('student'); }}
            className="w-full text-left px-3 py-2 rounded-lg border border-charcoal/8 hover:bg-charcoal/[0.02] transition-colors"
          >
            <span className="text-xs font-medium text-charcoal/60">Student</span>
            <span className="text-xs text-charcoal/30 ml-2">elena.marchetti@wvu.edu</span>
          </button>
          <button
            onClick={() => { setEmail('admin@hospitalitysim.com'); setPassword('admin2024'); }}
            className="w-full text-left px-3 py-2 rounded-lg border border-charcoal/8 hover:bg-charcoal/[0.02] transition-colors"
          >
            <span className="text-xs font-medium text-charcoal/60">Admin</span>
            <span className="text-xs text-charcoal/30 ml-2">admin@hospitalitysim.com</span>
          </button>
        </div>
      </div>
    </div>
  );
}
