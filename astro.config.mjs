// @ts-check
import { defineConfig } from 'astro/config';
import { readFileSync } from 'node:fs';
import { loadEnv } from 'vite';
import { createAnalyticsBuildConfig } from './scripts/analytics-config.mjs';
import { createBuildMetadata } from './scripts/build-metadata.mjs';
import { assertSeoReleaseApproved, readIndexingEvidence } from './scripts/seo-release-gate.mjs';

const packageMetadata = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const mode = process.env.NODE_ENV === 'production' ? 'production' : 'development';
const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
const buildMetadata = createBuildMetadata({ env, packageVersion: packageMetadata.version });
if (buildMetadata.location === "production") assertSeoReleaseApproved(readIndexingEvidence());
const analyticsConfig = createAnalyticsBuildConfig({ env, location: buildMetadata.location });

// https://astro.build/config
export default defineConfig({
  integrations: buildMetadata.location === 'production' ? [] : [{
    name: 'staging-branding-review',
    hooks: {
      'astro:config:setup': ({ injectRoute }) => injectRoute({
        pattern: '/branding-review/',
        entrypoint: './src/review/BrandingReview.astro',
        prerender: true,
      }),
    },
  }],
  vite: {
    define: {
      __ANALYTICS_CONFIG__: JSON.stringify(analyticsConfig),
      __BUILD_METADATA__: JSON.stringify(buildMetadata),
    },
  },
});
