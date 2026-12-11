import { describe, it, expect } from 'vitest';
import { makeContext } from './helpers';

describe('AuthService', () => {
  it('registers a user with the "user" role and never returns the password hash', () => {
    const { auth } = makeContext();
    const { user, token } = auth.register({ name: 'Asha', email: 'Asha@Example.com', password: 'Password1!' });
    expect(user).toEqual({ id: 1, name: 'Asha', email: 'asha@example.com', role: 'user' });
    expect(token).toBeTruthy();
    expect(JSON.stringify(user)).not.toContain('hash');
  });

  it('rejects a duplicate email regardless of case', () => {
    const { auth } = makeContext();
    auth.register({ name: 'A', email: 'a@example.com', password: 'Password1!' });
    expect(() => auth.register({ name: 'B', email: 'A@EXAMPLE.COM', password: 'Password1!' })).toThrow(/already registered/i);
  });

  it.each([
    [{ name: '', email: 'a@b.co', password: 'Password1!' }, /name/i],
    [{ name: 'A', email: 'not-an-email', password: 'Password1!' }, /email/i],
    [{ name: 'A', email: 'a@b.co', password: 'short' }, /password/i],
  ])('rejects invalid registration %#', (input, message) => {
    const { auth } = makeContext();
    expect(() => auth.register(input)).toThrow(message);
  });

  it('logs in with correct credentials and issues a verifiable token', () => {
    const { auth } = makeContext();
    auth.register({ name: 'Asha', email: 'a@example.com', password: 'Password1!' });
    const { user, token } = auth.login({ email: 'a@example.com', password: 'Password1!' });
    expect(auth.verifyToken(token)).toEqual({ id: user.id, role: 'user' });
  });

  it('rejects wrong password and unknown email with the same message', () => {
    const { auth } = makeContext();
    auth.register({ name: 'Asha', email: 'a@example.com', password: 'Password1!' });
    const wrong = () => auth.login({ email: 'a@example.com', password: 'nope-nope' });
    const unknown = () => auth.login({ email: 'x@example.com', password: 'Password1!' });
    expect(wrong).toThrow('Invalid email or password');
    expect(unknown).toThrow('Invalid email or password');
  });

  it('rejects a tampered token', () => {
    const { auth } = makeContext();
    expect(() => auth.verifyToken('garbage.token.value')).toThrow(/token/i);
  });

  it('can create an admin account (used by seeding)', () => {
    const { auth } = makeContext();
    const admin = auth.ensureAdmin('Admin', 'admin@example.com', 'Admin@1234');
    expect(admin.role).toBe('admin');
    expect(auth.ensureAdmin('Admin', 'admin@example.com', 'Admin@1234').id).toBe(admin.id);
  });
});
