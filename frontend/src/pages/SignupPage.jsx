import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api, errorMessage } from '../services/api.js';

function signupError(error) {
  const data = error?.response?.data;
  if (data && typeof data === 'object') {
    const messages = Object.values(data).flat(Infinity).filter((item) => typeof item === 'string');
    if (messages.length) return messages.join(' ');
  }
  if (error?.response?.status === 404) return 'Signup endpoint not found. Restart the DLL Parking backend, then try again.';
  if (error?.response?.status >= 500) return 'The backend could not complete registration. Check the runserver terminal for the error details.';
  if (!error?.response) return 'Cannot connect to DLL Parking right now. Check your connection and try again.';
  return errorMessage(error, 'Account registration could not be completed.');
}

export default function SignupPage() {
  const { user, signUp } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', password: '', confirm_password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const passwordsMatch = !form.confirm_password || form.password === form.confirm_password;
  if (user) return <Navigate to="/personnel" replace />;

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (form.password !== form.confirm_password) {
      setError('Your passwords do not match. Check the confirmation field.');
      return;
    }
    setSubmitting(true);
    try {
      await signUp(form);
      navigate('/personnel', { replace: true });
    } catch (err) {
      setError(signupError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return <div className="login-page">
    <header className="login-topbar"><Link className="brand" to="/" aria-label="DLL Home"><img className="brand-logo" src="/dll-seal.svg" alt="Dalubhasaan ng Lungsod ng Lucena seal" /><span>DLL</span></Link></header>
    <main className="login-main signup-main">
      <section className="login-card signup-card" aria-labelledby="signup-title">
        <div className="signup-kicker">Personnel access</div>
        <h1 id="signup-title">Create your account</h1>
        <p className="signup-description">Sign up to manage campus parking. Your account will be ready to use right away.</p>
        <div className="signup-role-note"><span className="role-dot" aria-hidden="true" /><span>New accounts are registered as Parking Personnel.</span></div>
        {error && <div className="error-notice" role="alert">{error}</div>}
        <form onSubmit={submit}>
          <div className="signup-field">
            <label htmlFor="signup-username">Username</label>
            <input id="signup-username" name="username" autoComplete="username" autoCapitalize="none" spellCheck="false" required maxLength={150} value={form.username} onChange={update} placeholder="Choose a username" />
          </div>
          <div className="signup-field">
            <label htmlFor="signup-email">Email address</label>
            <input id="signup-email" name="email" type="email" autoComplete="email" autoCapitalize="none" spellCheck="false" required value={form.email} onChange={update} placeholder="name@example.com" />
          </div>
          <div className="signup-field">
            <label htmlFor="signup-password">Password</label>
            <div className="signup-password-wrap">
              <input id="signup-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required minLength={8} value={form.password} onChange={update} placeholder="Create a password" aria-describedby="password-guidance" />
              <button className="password-visibility" type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>{showPassword ? 'Hide' : 'Show'}</button>
            </div>
            <span className="form-hint" id="password-guidance">Use at least 8 characters. Avoid common or all-numeric passwords.</span>
          </div>
          <div className="signup-field">
            <label htmlFor="signup-confirm-password">Confirm password</label>
            <div className="signup-password-wrap">
              <input id="signup-confirm-password" name="confirm_password" type={showConfirmation ? 'text' : 'password'} autoComplete="new-password" required minLength={8} value={form.confirm_password} onChange={update} aria-invalid={!passwordsMatch} aria-describedby="password-match" placeholder="Enter the same password" />
              <button className="password-visibility" type="button" onClick={() => setShowConfirmation((visible) => !visible)} aria-label={showConfirmation ? 'Hide confirmation password' : 'Show confirmation password'} aria-pressed={showConfirmation}>{showConfirmation ? 'Hide' : 'Show'}</button>
            </div>
            <span className={`form-hint password-match ${passwordsMatch ? 'match' : 'mismatch'}`} id="password-match" aria-live="polite">{form.confirm_password ? (passwordsMatch ? 'Passwords match.' : 'Passwords do not match yet.') : 'Re-enter your password to confirm it.'}</span>
          </div>
          <button className="button primary login-submit" disabled={submitting}>{submitting ? 'Creating account…' : 'Create account'}</button>
        </form>
        <div className="signup-links"><span>Already have an account?</span><Link to="/login">Sign in</Link></div>
        <Link className="login-back login-public-back" to="/">Back to public dashboard</Link>
      </section>
    </main>
  </div>;
}
