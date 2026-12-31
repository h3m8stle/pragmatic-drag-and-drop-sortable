import vue from "@vitejs/plugin-vue";
import { defaultClientConditions, defineConfig } from "vite";

export default defineConfig({
  plugins: [vue()],
  // Use the source of the package, so that it doesn't have to be built first
  resolve: { conditions: ["pragmatic-sortable-source", ...defaultClientConditions] },
});
