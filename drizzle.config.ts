import "dotenv/config";
import { defineConfig } from "drizzle-kit";

const connectionString =
  process.env.DATABASE_URL || process.env.NEXT_PUBLIC_NEON_DB_CONNECTION_STRING;

export default defineConfig({
  schema: "./configs/schema.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: connectionString!,
  },
});
