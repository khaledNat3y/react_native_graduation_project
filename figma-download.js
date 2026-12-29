const fs = require('fs');
const path = require('path');
const token = fs.readFileSync('.env.local', 'utf8').match(/FIGMA_TOKEN=(.+)/)[1].trim();
const assets = JSON.parse(fs.readFileSync('figma-assets.json', 'utf8'));
const FILE = 'ZbOoZICDogeQqDcKZ3RoIE';
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function getImages(ids, scale, attempt = 0) {
  const url = `https://api.figma.com/v1/images/${FILE}?ids=${ids.join(',')}&format=png&scale=${scale}`;
  const res = await fetch(url, { headers: { 'X-Figma-Token': token } });
  if (res.status === 429) {
    const wait = Math.min(60000, 5000 * (attempt + 1));
    console.log(`rate limited, waiting ${wait}ms`);
    await sleep(wait);
    return getImages(ids, scale, attempt + 1);
  }
  const data = await res.json();
  if (data.err) throw new Error(JSON.stringify(data));
  return data.images;
}

(async () => {
  const dir = 'assets/figma';
  fs.mkdirSync(dir, { recursive: true });
  const missing = assets.filter(a => !fs.existsSync(path.join(dir, a.file)));
  console.log(missing.length, 'assets to download');

  // group by kind: img scale 3, icon/blob scale 4; chunks of 20 ids
  const groups = [
    { list: missing.filter(a => a.kind === 'img'), scale: 3 },
    { list: missing.filter(a => a.kind !== 'img'), scale: 4 },
  ];
  for (const g of groups) {
    for (let i = 0; i < g.list.length; i += 20) {
      const chunk = g.list.slice(i, i + 20);
      const map = await getImages(chunk.map(a => a.id), g.scale);
      await sleep(1200);
      for (const a of chunk) {
        const u = map[a.id];
        if (!u) { console.log('NO IMAGE', a.file); continue; }
        const r = await fetch(u);
        fs.writeFileSync(path.join(dir, a.file), Buffer.from(await r.arrayBuffer()));
        console.log('saved', a.file);
      }
    }
  }
  console.log('done');
})();
