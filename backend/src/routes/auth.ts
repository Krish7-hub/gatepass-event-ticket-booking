import { Router } from 'express';
import type { AuthService } from '../services/authService';

export function authRoutes(auth: AuthService): Router {
  const router = Router();
  // Only name/email/password are read: a client can never choose its own role.
  router.post('/register', (req, res) => {
    const { name, email, password } = req.body ?? {};
    res.status(201).json(auth.register({ name, email, password }));
  });
  router.post('/login', (req, res) => {
    const { email, password } = req.body ?? {};
    res.json(auth.login({ email, password }));
  });
  return router;
}
