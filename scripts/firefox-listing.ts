// Makes the Firefox Add-ons listing match the Chrome Web Store's: the name and
// summary from the built manifest, the description from store/listing.md, and
// the screenshots in store/screenshots/. Chrome reads the name and summary from
// each uploaded zip, but AMO keeps the ones from the first upload, and neither
// store's release API touches the description or screenshots.
//
//   npm run build:firefox && node scripts/firefox-listing.ts
//
// It needs the AMO API key the release uses, in FIREFOX_JWT_ISSUER and
// FIREFOX_JWT_SECRET; the "Firefox listing" workflow runs it with them.

import { createHmac, randomUUID } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ADDON =
  'https://addons.mozilla.org/api/v5/addons/addon/canvas-plus-plus@aretelew';
const LOCALE = 'en-US';
const SCREENSHOTS = 'store/screenshots';

const { FIREFOX_JWT_ISSUER: issuer, FIREFOX_JWT_SECRET: secret } = process.env;
if (!issuer || !secret) {
  throw new Error('set FIREFOX_JWT_ISSUER and FIREFOX_JWT_SECRET');
}
const key = { issuer, secret };

// AMO wants a fresh token on every request: its jti may not be reused, and it
// expires within five minutes
function token({ issuer, secret }: typeof key): string {
  const part = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
  const iat = Math.floor(Date.now() / 1000);
  const unsigned = `${part({ alg: 'HS256', typ: 'JWT' })}.${part({
    iss: issuer,
    jti: randomUUID(),
    iat,
    exp: iat + 60,
  })}`;
  const signature = createHmac('sha256', secret)
    .update(unsigned)
    .digest('base64url');
  return `${unsigned}.${signature}`;
}

async function amo(path: string, init: RequestInit = {}): Promise<unknown> {
  const headers = new Headers(init.headers);
  headers.set('Authorization', `JWT ${token(key)}`);
  const response = await fetch(`${ADDON}/${path}`, { ...init, headers });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(
      `${init.method ?? 'GET'} ${path}: ${String(response.status)} ${text}`,
    );
  }
  return text ? JSON.parse(text) : undefined;
}

const manifest = JSON.parse(
  readFileSync('.output/firefox-mv3/manifest.json', 'utf8'),
) as { name: string; description: string };

const listing = readFileSync('store/listing.md', 'utf8');
const description = /\*\*Description:\*\*\s*```\n([\s\S]*?)\n```/.exec(
  listing,
)?.[1];
if (!description) throw new Error('store/listing.md has no description block');

await amo('', {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: { [LOCALE]: manifest.name },
    summary: { [LOCALE]: manifest.description },
    description: { [LOCALE]: description },
  }),
});
console.log(`name, summary and description set: ${manifest.name}`);

// The new screenshots go up before the old ones come down, so the listing is
// never left without any
const { previews: old } = (await amo('')) as { previews: { id: number }[] };
const files = readdirSync(SCREENSHOTS)
  .filter((file) => file.endsWith('.png'))
  .sort();
for (const [position, file] of files.entries()) {
  const form = new FormData();
  form.append(
    'image',
    new Blob([readFileSync(join(SCREENSHOTS, file))], { type: 'image/png' }),
    file,
  );
  form.append('position', String(position));
  await amo('previews/', { method: 'POST', body: form });
  console.log(`uploaded ${file}`);
}
for (const { id } of old) {
  await amo(`previews/${String(id)}/`, { method: 'DELETE' });
}
console.log(`removed ${String(old.length)} old screenshots`);
