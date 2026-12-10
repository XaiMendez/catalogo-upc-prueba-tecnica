import { resolve } from 'node:path';
import { loadEnvConfig } from '@next/env';
import type { NextConfig } from 'next';

// El .env versionado vive en la raíz del repo y Next solo lee el de web/.
loadEnvConfig(resolve(process.cwd(), '..'), process.env.NODE_ENV !== 'production');

const nextConfig: NextConfig = {
  reactStrictMode: true,
};

export default nextConfig;
