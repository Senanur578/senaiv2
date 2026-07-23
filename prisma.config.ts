import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // CLI (db push / studio) datasource. DATABASE_URL varsa onu kullan (LOCAL_MODE
    // + kamu dağıtımı Neon'a bağlanır); yoksa yerel Docker'a düş.
    url:
      process.env.DATABASE_URL ||
      "postgresql://postgres:productstudio2026@localhost:5434/productstudio",
  },
});
