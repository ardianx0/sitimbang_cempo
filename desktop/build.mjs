import { build } from "esbuild";
import {
  readFileSync,
  writeFileSync,
  readdirSync,
  mkdirSync,
  copyFileSync,
  existsSync,
} from "node:fs";
import { resolve } from "node:path";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
mkdirSync("dist", { recursive: true });
const migrations = "../src/server/db/migrations";
writeFileSync(
  "dist/schema.sql",
  readdirSync(migrations)
    .filter((x) => /^000[0-4].*sql$/.test(x))
    .sort()
    .map((x) => readFileSync(resolve(migrations, x), "utf8"))
    .join("\n"),
);
const main = {
  define: { UPDATE_FEED: JSON.stringify(process.env.UPDATE_FEED || "") },
  bundle: true,
  platform: "node",
  target: "node24",
  format: "cjs",
  external: ["electron", "electron-updater", "@electric-sql/pglite"],
  alias: {
    "@/server/db/client": resolve("projection.mjs"),
    "@": resolve("../src"),
  },
};
await build({ ...main, entryPoints: ["store.mjs"], outfile: "dist/store.cjs" });
if (existsSync("main.mjs")) {
  await build({ ...main, entryPoints: ["main.mjs"], outfile: "dist/main.cjs" });
  copyFileSync("preload.cjs", "dist/preload.cjs");
  const css = resolve("../src/app/globals.css");
  const result = await postcss([tailwind({ base: resolve("../src") })]).process(
    readFileSync(css, "utf8"),
    { from: css },
  );
  writeFileSync("dist/base.css", result.css);
  await build({
    entryPoints: ["ui/index.jsx"],
    bundle: true,
    jsx: "automatic",
    outfile: "dist/view.js",
    minify: true,
    loader: { ".woff": "file", ".woff2": "file" },
    define: {
      "process.env.NEXT_PUBLIC_API_BASE_URL": '""',
      "process.env.SITIMBANG_DESKTOP": JSON.stringify("true"),
    },
    alias: {
      "@": resolve("../src"),
      "next/link": resolve("ui/link.jsx"),
      "next/navigation": resolve("ui/navigation.mjs"),
      "next/image": resolve("ui/image.jsx"),
    },
  });
  for (const file of ["logo-dlh.png", "lambang-surakarta.png"])
    copyFileSync("../public/" + file, "dist/" + file);
  copyFileSync("ui/index.html", "dist/index.html");
}
