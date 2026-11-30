import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    env: {
      DATABASE_URL: "mysql://clinica:clinica@127.0.0.1:3307/clinica_veterinaria_test",
    },
    setupFiles: ["tests/setup.ts"],
    fileParallelism: false,
    hookTimeout: 30_000,
  },
});
