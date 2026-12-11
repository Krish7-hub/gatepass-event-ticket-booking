import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { inputClass, primaryBtn } from '../components/Modal';
import { ApiError } from '../lib/api';

export default function AuthPage() {
  const { user, login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'login') await login(form.email, form.password);
      else await register(form.name, form.email, form.password);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  };
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  return (
    <main className="mx-auto grid min-h-screen max-w-5xl items-center gap-10 px-5 py-10 md:grid-cols-2">
      <section>
        <h1 className="font-display text-5xl font-extrabold leading-[1.05] sm:text-6xl">Your seat is<br />waiting.</h1>
        <p className="mt-5 max-w-sm text-lg text-ink-soft">Concerts, conferences, matches and plays. Pick how many tickets you need and book in seconds.</p>
      </section>

      <section className="ticket p-0 [--stub-w:0rem]">
        <form onSubmit={submit} className="w-full space-y-4 p-6 sm:p-8">
          <div role="tablist" className="grid grid-cols-2 rounded-xl bg-mist p-1 text-sm font-bold">
            {(['login', 'register'] as const).map((m) => (
              <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setError(''); }}
                className={`rounded-lg py-2 ${mode === m ? 'bg-white shadow-sm' : 'text-ink-soft'}`}>
                {m === 'login' ? 'Log in' : 'Create account'}
              </button>
            ))}
          </div>
          {mode === 'register' && (
            <label className="block text-sm font-semibold">Name<input className={`${inputClass} mt-1`} required autoComplete="name" value={form.name} onChange={set('name')} /></label>
          )}
          <label className="block text-sm font-semibold">Email<input className={`${inputClass} mt-1`} type="email" required autoComplete="email" value={form.email} onChange={set('email')} /></label>
          <label className="block text-sm font-semibold">Password
            <input className={`${inputClass} mt-1`} type="password" required minLength={mode === 'register' ? 8 : undefined}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={form.password} onChange={set('password')} />
            {mode === 'register' && <span className="mt-1 block text-xs font-normal text-ink-soft">At least 8 characters.</span>}
          </label>
          {error && <p role="alert" className="rounded-lg bg-coral/10 px-3 py-2 text-sm font-semibold text-coral">{error}</p>}
          <button className={`${primaryBtn} w-full py-3`} disabled={busy}>{busy ? 'One moment…' : mode === 'login' ? 'Log in' : 'Create account'}</button>
        </form>
      </section>
    </main>
  );
}
