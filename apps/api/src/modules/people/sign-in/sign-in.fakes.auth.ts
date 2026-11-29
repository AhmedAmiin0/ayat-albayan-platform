import type { CodeSession, PasswordSession } from '@ab/shared';
import type { AuthGate } from './sign-in.ports';

interface User {
  id: string;
  email: string;
  password: string | null;
}

export class FakeAuth implements AuthGate {
  users: User[] = [
    { id: 'p-teacher', email: 'teacher@example.com', password: 'Teacher-pass-1' },
    { id: 'p-admin', email: 'admin@example.com', password: 'Admin-pass-1' },
  ];
  revoked: string[] = [];
  links: string[] = [];

  idByEmail(email: string) {
    return Promise.resolve(this.users.find((u) => u.email === email.toLowerCase())?.id ?? null);
  }
  emailOf(id: string) {
    return Promise.resolve(this.users.find((u) => u.id === id)?.email ?? null);
  }
  createUser(input: { email: string; password?: string; fullName: string }) {
    const id = `u-${this.users.length + 1}`;
    this.users.push({ id, email: input.email, password: input.password ?? null });
    return Promise.resolve(id);
  }
  removeUser(id: string) {
    this.users = this.users.filter((u) => u.id !== id);
    return Promise.resolve();
  }
  setPassword(id: string, password: string) {
    const user = this.users.find((u) => u.id === id);
    if (user) user.password = password;
    return Promise.resolve();
  }
  revokeSessions(id: string) {
    this.revoked.push(id);
    return Promise.resolve();
  }
  magicLink(email: string): Promise<CodeSession> {
    this.links.push(email);
    return Promise.resolve({ token_hash: `hash-of-${email}`, type: 'magiclink' });
  }
  signIn(input: { email: string; password: string }): Promise<PasswordSession | null> {
    const user = this.users.find((u) => u.email === input.email && u.password === input.password);
    return Promise.resolve(user ? { access_token: `at-${user.id}`, refresh_token: `rt-${user.id}`, expires_in: 3600, expires_at: null } : null);
  }
}
