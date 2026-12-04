import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "cabillora",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-03",
    // Makes securely configured Worker secrets available to Node-compatible libraries via process.env.
    // The 2026 compatibility date enables process.env population with nodejs_compat.
    compatibilityFlags: ["nodejs_compat"],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
      DATABASE_URL: bindings.secret(),
      BETTER_AUTH_SECRET: bindings.secret(),
      BETTER_AUTH_URL: bindings.secret(),
      RAZORPAY_MODE: bindings.secret(),
      RAZORPAY_LIVE_KEY_ID: bindings.secret(),
      RAZORPAY_LIVE_KEY_SECRET: bindings.secret(),
      RAZORPAY_TEST_KEY_ID: bindings.secret(),
      RAZORPAY_TEST_KEY_SECRET: bindings.secret(),
      RAZORPAY_WEBHOOK_SECRET: bindings.secret(),
      R2_ACCOUNT_ID: bindings.secret(),
      R2_ACCESS_KEY_ID: bindings.secret(),
      R2_SECRET_ACCESS_KEY: bindings.secret(),
      R2_BUCKET_NAME: bindings.secret(),
      R2_PUBLIC_URL: bindings.secret(),
      UPSTASH_REDIS_REST_URL: bindings.secret(),
      UPSTASH_REDIS_REST_TOKEN: bindings.secret(),
    },
  }),
});
