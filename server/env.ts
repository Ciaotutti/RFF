const requiredEnvVars = [
  { key: "DATABASE_URL", description: "PostgreSQL connection string" },
  { key: "AUTH0_DOMAIN", description: "Auth0 tenant domain" },
  { key: "AUTH0_CLIENT_ID", description: "Auth0 application client ID" },
  { key: "AUTH0_CLIENT_SECRET", description: "Auth0 application client secret (also used as session signing key)" },
] as const;

export function validateEnv(): void {
  const missing = requiredEnvVars.filter(({ key }) => !process.env[key]);

  if (missing.length > 0) {
    const details = missing
      .map(({ key, description }) => `  - ${key}: ${description}`)
      .join("\n");

    throw new Error(
      `Missing required environment variables:\n${details}\n\nPlease add them to Replit Secrets before starting the application.`
    );
  }
}
