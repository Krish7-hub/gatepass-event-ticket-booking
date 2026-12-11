/** Runtime configuration, read from environment variables with safe local defaults. */
export const config = {
  port: Number(process.env.PORT ?? 4000),
  dbFile: process.env.DB_FILE ?? 'data/tickets.db',
  jwtSecret: process.env.JWT_SECRET ?? 'dev-only-secret-change-me',
  adminName: process.env.ADMIN_NAME ?? 'Site Admin',
  adminEmail: process.env.ADMIN_EMAIL ?? 'admin@example.com',
  adminPassword: process.env.ADMIN_PASSWORD ?? 'Admin@1234',
};
