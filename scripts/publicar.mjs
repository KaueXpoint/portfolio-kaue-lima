import {pages, metadata} from './seo.mjs';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = path.join(root, 'dist');
const output = path.join(root, 'public');
const rawOrigin = process.env.SITE_URL || 'https://kaueink.vercel.app';
const basePath = process.env.SITE_BASE_PATH || '/';
if (!/^\/(?:[a-zA-Z0-9_-]+\/)*$/.test(basePath)) throw new Error('SITE_BASE_PATH inválido.');
const origin = new URL(rawOrigin);
if (origin.protocol !== 'https:' || origin.username || origin.password || origin.search || origin.hash)
  throw new Error('SITE_URL deve ser uma URL HTTPS de produção.');
if (!origin.pathname.endsWith('/')) origin.pathname += '/';
const preview = process.env.VERCEL_ENV === 'preview';
const verification = process.env.GOOGLE_SITE_VERIFICATION?.trim();
if (verification && !/^[A-Za-z0-9_-]+$/.test(verification)) {
  throw new Error('GOOGLE_SITE_VERIFICATION deve conter somente o valor de content da tag do Google.');
}
const url = route => new URL(route, origin).href;
const xml = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
// The --sync-metadata flag also refreshes the metadata in the source HTML.
await rm(output, {recursive: true, force: true});
await cp(source, output, {recursive: true});

const guide = await readFile(path.join(source, 'llms.txt'), 'utf8');
await writeFile(path.join(output, 'llms.txt'), guide.replaceAll('https://kaueink.vercel.app/', origin.href));
const versionedDirectory = path.join(output, 'static');
await mkdir(versionedDirectory, {recursive: true});
const assetUrls = new Map();

async function versionFile(file) {
  let bytes = await readFile(path.join(source, file));
  if (file.endsWith('.js') && bytes.includes('js/shader.mjs')) {
    bytes = Buffer.from(bytes.toString().replace('js/shader.mjs', assetUrls.get('js/shader.mjs')));
  }
  const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
  const name = hash + '-' + path.basename(file);
  await writeFile(path.join(versionedDirectory, name), bytes);
  assetUrls.set(file, 'static/' + name);
}
await versionFile('js/shader.mjs');

async function versionPageAssets(html) {
  const localAssets = /\b(?:href|src)="((?:js\/|styles\/)[^"?]*?\.(?:js|css)|portfolio\.js)(?:\?[^"]*)?"/g;
  const matches = [...html.matchAll(localAssets)];
  for (const [, file] of matches) {
    if (assetUrls.has(file)) continue;
    await versionFile(file);
  }
  return html.replace(localAssets, (attribute, file) =>
    attribute.slice(0, attribute.indexOf('"') + 1) + assetUrls.get(file) + '"');
}

for (const [route, type] of pages) {
  const filename = path.join(output, route, 'index.html');
  let html = await readFile(filename, 'utf8');
  html = metadata(html, route, type, url);
  // Some CDN caches can still serve HTML for the former production hostname.
  const canonicalScript = JSON.stringify(url(route));
  const legacyRedirect = '<script>if(location.hostname==="portfolio-kaue-lima.vercel.app")' +
    '{location.replace(' + canonicalScript + '+location.search+location.hash)}</script>';
  if (origin.hostname === 'kaueink.vercel.app')
    html = html.replace('<!-- production-metadata -->', '<!-- production-metadata -->' + legacyRedirect);
  if (process.argv.includes('--sync-metadata') && !preview && !process.env.SITE_URL) {
    await writeFile(path.join(source, route, 'index.html'), html);
  }
  if (!route && !preview && verification && basePath === '/') {
    html = html.replace('</head>', '  <meta name="google-site-verification" content="' + verification + '">\n</head>');
  }
  // Inline the home styles so the mobile hero can paint with the first response.
  // Preserve the source cascade and resolve stylesheet URLs under the site base.
  if (!route) {
    for (const match of html.matchAll(/<link rel="stylesheet" href="(styles\/(?:index|titulo)\.css)(?:\?[^"]*)?">/g)) {
      const css = await readFile(path.join(source, match[1]), 'utf8');
      html = html.replace(match[0], () => '<style>' + css.replaceAll('../assets/', 'assets/') + '</style>');
    }
  }
  html = html.replace('<base href="/">', '<base href="' + basePath + '">');
  if (preview) html = html.replace('index,follow,max-image-preview:large','noindex,follow');
  await writeFile(filename, await versionPageAssets(html));
}
const locs = pages.map(([route]) => '  <url><loc>' + xml(url(route)) + '</loc></url>');
await writeFile(path.join(output, 'sitemap.xml'),
  ['<?xml version="1.0" encoding="UTF-8"?>','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',...locs,'</urlset>', ''].join('\n'));
await writeFile(path.join(output, 'robots.txt'), 'User-agent: *\nAllow: /\n\nSitemap: ' + url('sitemap.xml') + '\n');
