import { defineConfig } from "vite-plus";

export default defineConfig({
    lint: {
        ignorePatterns: ["node_modules/**", "dist/**"],
    },
    fmt: {
        tabWidth: 4,
        sortPackageJson: false,
        ignorePatterns: ["node_modules/**", "dist/**", "pnpm-lock.yaml"],
    },
});
