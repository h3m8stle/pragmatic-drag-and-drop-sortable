// vue-tsc doesn't support TypeScript 7 yet, so only the Vue files are checked with version 6.
// Once it does: remove this file and `@typescript/typescript6`, and use `vue-tsc --noEmit`.
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { run } from "vue-tsc";

const require = createRequire(import.meta.url);
const root = dirname(require.resolve("@typescript/typescript6/package.json"));

run(join(root, "lib/tsc"));
