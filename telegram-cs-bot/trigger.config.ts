import { defineConfig } from "@trigger.dev/sdk/v3";

export default defineConfig({
  project: process.env.TRIGGER_PROJECT_REF!,
  maxDuration: 600, // 10 minutes (matches humanApproval job timeout)
});
