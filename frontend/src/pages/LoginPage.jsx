import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { errorMessage } from '../services/api.js';

function landingPath(user) {
  return user?.role === 'administrator' ? '/personnel/event-settings' : '/personnel';
}

export default function LoginPage() {
  const { user, signIn } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [identifierFocused, setIdentifierFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  if (user) return <Navigate to={landingPath(user)} replace />;

  async function submit(event) {
    event.preventDefault(); setError(''); setSubmitting(true);
    try {
      const signedInUser = await signIn(username.trim(), password);
      navigate(landingPath(signedInUser), { replace: true });
    } catch (err) {
      setError(errorMessage(err, 'Sign in could not be completed.'));
    } finally {
      setSubmitting(false);
    }
  }

  return <div className="login-page">
    <header className="login-topbar"><Link className="brand" to="/" aria-label="DLL Home"><img className="brand-logo" src="/dll-seal.svg" alt="Dalubhasaan ng Lungsod ng Lucena seal" /><span>DLL</span></Link></header>
    <main className="login-main">
      <section className="login-card auth-card" aria-labelledby="login-title">
        <div className="signup-kicker">Personnel login</div>
        <h1 id="login-title">Welcome back</h1>
        <p className="auth-description">Sign in to manage campus parking and slot occupancy.</p>
        {error && <div className="error-notice" role="alert">{error}</div>}
        <form onSubmit={submit} autoComplete="off">
          <div className="signup-field">
            <label htmlFor="username">Username or email</label>
            <input id="username" name="login_identifier" autoComplete="off" autoCapitalize="none" spellCheck="false" readOnly={!identifierFocused} onFocus={() => setIdentifierFocused(true)} required value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Enter your username or email" />
          </div>
          <div className="signup-field">
            <label htmlFor="password">Password</label>
            <div className="signup-password-wrap">
              <input id="password" name="login_secret" type={showPassword ? 'text' : 'password'} autoComplete="off" readOnly={!passwordFocused} onFocus={() => setPasswordFocused(true)} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" />
              <button className="password-visibility" type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>{showPassword ? 'Hide' : 'Show'}</button>
            </div>
          </div>
          <button className="button primary login-submit" disabled={submitting}>{submitting ? 'Signing in…' : 'Sign in'}</button>
        </form>
        <div className="signup-links"><span>New to DLL Parking?</span><Link to="/signup">Create an Account</Link></div>
        <Link className="login-back login-public-back" to="/">Back to public dashboard</Link>
      </section>
    </main>
  </div>;
}
