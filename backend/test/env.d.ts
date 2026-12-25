/// <reference types="@cloudflare/vitest-plugin/types" />
declare module "cloudflare:workers" {
  interface ProvidedEnv {
    TEST_MIGRATIONS: Array<{ name: string; queries: string[] }>;
  }
}
