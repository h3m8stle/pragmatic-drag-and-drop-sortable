import react from "@vitejs/plugin-react";
import { defaultClientConditions, defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // Use the source of the package, so that it doesn't have to be built first
  resolve: { conditions: ["pragmatic-sortable-source", ...defaultClientConditions] },
});
