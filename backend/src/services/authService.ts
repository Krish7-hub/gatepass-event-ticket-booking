import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { DB } from '../db';
import { conflict, unauthorized, validationError } from '../errors';
import type { AuthUser, Role, UserDto } from '../types';

export interface AuthOptions {
  jwtSecret: string;
  bcryptCost?: number;
  tokenTtl?: string;
  now?: () => Date;
}

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INVALID_LOGIN = 'Invalid email or password';

/** Registration, login and JWT handling. */
export class AuthService {
  private readonly cost: number;
  private readonly ttl: string;
  private readonly now: () => Date;

  constructor(private readonly db: DB, private readonly options: AuthOptions) {
    this.cost = options.bcryptCost ?? 10;
    this.ttl = options.tokenTtl ?? '8h';
    this.now = options.now ?? (() => new Date());
  }

  register(input: { name?: unknown; email?: unknown; password?: unknown }, role: Role = 'user') {
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (!name) throw validationError('name is required');
    if (!EMAIL_PATTERN.test(email)) throw validationError('email must be a valid email address');
    if (password.length < 8) throw validationError('password must be at least 8 characters long');

    if (this.findByEmail(email)) throw conflict('This email is already registered', 'EMAIL_TAKEN');

    const hash = bcrypt.hashSync(password, this.cost);
    const result = this.db
      .prepare('INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(name, email, hash, role, this.now().toISOString());

    const user: UserDto = { id: Number(result.lastInsertRowid), name, email, role };
    return { user, token: this.signToken(user) };
  }

  login(input: { email?: unknown; password?: unknown }) {
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';
    const row = this.findByEmail(email);

    // Same message for unknown email and wrong password: don't leak which accounts exist.
    if (!row || !bcrypt.compareSync(password, row.password_hash)) throw unauthorized(INVALID_LOGIN, 'INVALID_CREDENTIALS');

    const user = toDto(row);
    return { user, token: this.signToken(user) };
  }

  /** Creates an admin if no account exists for the email; otherwise returns the existing one. */
  ensureAdmin(name: string, email: string, password: string): UserDto {
    const existing = this.findByEmail(email.toLowerCase());
    return existing ? toDto(existing) : this.register({ name, email, password }, 'admin').user;
  }

  verifyToken(token: string): AuthUser {
    try {
      const payload = jwt.verify(token, this.options.jwtSecret) as jwt.JwtPayload;
      return { id: Number(payload.sub), role: payload.role as Role };
    } catch {
      throw unauthorized('Invalid or expired token', 'INVALID_TOKEN');
    }
  }

  private signToken(user: UserDto): string {
    return jwt.sign({ role: user.role }, this.options.jwtSecret, { subject: String(user.id), expiresIn: this.ttl } as jwt.SignOptions);
  }

  private findByEmail(email: string): UserRow | undefined {
    return this.db.prepare('SELECT * FROM users WHERE email = ?').get(email) as UserRow | undefined;
  }
}

const toDto = (row: UserRow): UserDto => ({ id: row.id, name: row.name, email: row.email, role: row.role });
