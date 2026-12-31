import { defaultClientConditions, defineConfig } from "vite";

export default defineConfig({
  resolve: { conditions: ["pragmatic-sortable-source", ...defaultClientConditions] },
});
