import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// In development the sitemap and robots.txt come from the backend.
// In production, point /sitemap.xml and /robots.txt to the backend in your server settings.
export default defineConfig({
    plugins: [react()],
    server: {
        proxy: {
            "/sitemap.xml": "http://localhost:5000",
            "/robots.txt": "http://localhost:5000"
        }
    },
    // Used by "npm test" (Vitest)
    test: {
        environment: "jsdom",
        setupFiles: "./src/tests/setup.js",
        globals: true
    }
});
