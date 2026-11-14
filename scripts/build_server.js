import { build } from 'esbuild';

try {
  await build({
    entryPoints: ['server.ts'],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    packages: 'external',
    sourcemap: true,
    outfile: 'dist/server.cjs'
  });
  console.log('✓ Server bundle compiled cleanly via esbuild API -> dist/server.cjs');
} catch (err) {
  console.error('Failed to compile server bundle:', err);
  process.exit(1);
}
