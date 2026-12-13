import assert from 'node:assert/strict';
import {readFile, access} from 'node:fs/promises';
import {pages} from './seo.mjs';

const built = new URL('../public/', import.meta.url);
const read = path => readFile(new URL(path, built), 'utf8');
const root = (process.env.SITE_URL || 'https://kaueink.vercel.app').replace(/\/?$/, '/');
const preview = process.env.VERCEL_ENV === 'preview';
const map = await read('sitemap.xml');
const robots = await read('robots.txt');
assert.ok(robots.includes('User-agent: *\nAllow: /'));
assert.ok(robots.includes('Sitemap: ' + root + 'sitemap.xml'));
const titles = new Set();
const descriptions = new Set();
for (const [route, type] of pages) {
  const html = await read(route+'index.html');
  assert.ok(map.includes('<loc>'+root+route+'</loc>'));
  assert.ok(html.includes('<link rel="canonical" href="'+root+route+'">'));
  assert.ok(html.includes('name="robots" content="'+(preview?'noindex,follow':'index,follow,max-image-preview:large')+'"'));
  const data = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
  const page = data['@graph'].find(x => x['@type'] === type);
  assert.equal(page.url, root+route);
  titles.add(page.name);
  descriptions.add(page.description);
  assert.ok(html.includes('<title>'+page.name+'</title>'));
  assert.ok(html.includes('name="description" content="'+page.description+'"'));
  assert.equal(html.replace(/<noscript>.*?<\/noscript>/gs,'').match(/<h1\b/g)?.length,1);
  for (const [,path] of html.matchAll(/(?:href|src)="((?:assets|static)\/[^"?]*)/g)) {
    await access(new URL(path,built));
  }
  if (route === 'works/') {
    const items = page.mainEntity.itemListElement;
    assert.equal(items.length, html.split('id="project-directory"').pop().split('</section>')[0].match(/<li><a /g).length);
    for (const {item} of items) {
      assert.ok(html.includes('href="'+item.url.replaceAll('&','&amp;')+'"'));
      await access(new URL(item.image.slice(root.length),built));
    }
  }
  if (route === 'servicos/') {
    assert.equal(page.mainEntity.length,3);
    for (const {name,acceptedAnswer} of page.hasPart.mainEntity) {
      assert.ok(html.includes(name) && html.includes(acceptedAnswer.text));
    }
  }
  console.log('OK',page.url);
}
assert.equal(titles.size,pages.length);
assert.equal(descriptions.size,pages.length);
await access(new URL('assets/images/kaue-social.jpg',built));
