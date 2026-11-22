import { readFileSync } from 'node:fs';

const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const serialized = JSON.stringify(manifest);
if (serialized.includes('your-github-name')) {
  console.error('package.json still contains the repository placeholder "your-github-name".');
  console.error('Replace homepage, repository, and bugs with your GitHub URLs before publishing.');
  process.exit(1);
}
console.log(`repository: ${manifest.repository?.url || '(none)'}`);
