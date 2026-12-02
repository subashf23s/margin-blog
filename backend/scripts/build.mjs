import { build } from "esbuild";

await build({
  entryPoints: ["src/handlers/blog.ts"],
  bundle: true,
  platform: "node",
  target: "node22",
  format: "cjs",
  outfile: "dist/index.js",
  sourcemap: true,
  logLevel: "info",
});
