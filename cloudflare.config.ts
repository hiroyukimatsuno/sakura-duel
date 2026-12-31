import { bindings, defineConfig } from "@cloudflare/config";
import * as entrypoint from "./worker/index.js" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "sakura-duel",
    entrypoint,
    compatibilityDate: "2026-12-31",
    env: {
      LEADERBOARD_KV: bindings.kv({ id: "33ef9b1c1e4a44b0a6713e54d5097ac9" }),
    },
  },
});
