// Collects unique icon nodes (INSTANCE/COMPONENT/FRAME with icon-library names
// and pure-vector subtrees) plus nodes with IMAGE fills, deduped by
// name + dominant color + size. Writes figma-assets.json for download step.
const fs = require('fs');
const doc = JSON.parse(fs.readFileSync('figma-file.json', 'utf8')).document;
const page = doc.children.find(c => c.name === 'Page 1') || doc.children[0];

const ICON_RE = /Iconly\/|vuesax\/|material-symbols|mdi:|stash:|fluent:|heroicons|ionicons|feather|ant-design|ri-|tabler|solar|mingcute|ph:|lucide|iconly|gravity|mynaui|streamline|svg:|noto|twemoji|logos|simple-icons|skill-icons|arcticons|game-icons|grommet|icons8|icon-park|carbon|clarity|cryptocurrency|emojione|fad\b|file-icons|flagpack|flat-color|foundation|ho-|humble|iconoir|iconsax|jam|lets-icons|mage|marketeq|memory|meteor|mi-|nonicons|octicon|pajamas|pepicons|pixelart|proicons|radix/i;

const VECTOR_TYPES = new Set(['VECTOR', 'BOOLEAN_OPERATION', 'STAR', 'LINE', 'ELLIPSE', 'RECTANGLE', 'REGULAR_POLYGON', 'SLICE']);

function isPureVectorTree(node) {
  if (node.type === 'TEXT') return false;
  if (VECTOR_TYPES.has(node.type)) return true;
  return (node.children || []).every(isPureVectorTree);
}

function hex(c) {
  const r = Math.round(c.r * 255), g = Math.round(c.g * 255), b = Math.round(c.b * 255);
  return `#${[r, g, b].map(v => v.toString(16).padStart(2, '0')).join('')}`;
}

function collectColors(node, acc) {
  for (const f of node.fills || []) {
    if (f.visible === false) continue;
    if (f.type === 'SOLID' && f.color) acc.push(hex(f.color));
    if ((f.type === 'GRADIENT_LINEAR' || f.type === 'GRADIENT_RADIAL') && f.gradientStops) {
      f.gradientStops.forEach(s => s.color && acc.push(hex(s.color)));
    }
  }
  for (const f of node.strokes || []) {
    if (f.visible === false || f.type !== 'SOLID' || !f.color) continue;
    acc.push(hex(f.color));
  }
  (node.children || []).forEach(c => collectColors(c, acc));
  return acc;
}

function dominantColor(node) {
  const colors = collectColors(node, []);
  if (!colors.length) return 'none';
  const counts = {};
  colors.forEach(c => counts[c] = (counts[c] || 0) + 1);
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
}

function slug(s) { return s.replace(/[^\w]+/g, '_').replace(/^_+|_+$/g, ''); }

const out = {}; // fileKey -> {id, name, kind}
function add(node, kind, nameOverride) {
  const bb = node.absoluteBoundingBox || {};
  const w = Math.round(bb.width || 0), h = Math.round(bb.height || 0);
  const color = dominantColor(node);
  const blur = (node.effects || []).filter(e => e.visible !== false && e.type === 'LAYER_BLUR').map(e => e.radius).join('_');
  const base = slug(nameOverride || node.name);
  const key = `${kind}:${base}:${color}:${blur}:${w}x${h}`;
  if (!out[key]) {
    out[key] = { id: node.id, file: `${base}${color !== 'none' ? '_' + color.replace('#', '') : ''}_${w}x${h}.png`, kind, name: node.name, color, w, h };
  }
}

function hasImageFill(node) {
  return (node.fills || []).some(f => f.type === 'IMAGE' && f.visible !== false);
}

function isBlob(node) {
  if (node.type !== 'ELLIPSE') return false;
  const blurred = (node.effects || []).some(e => e.type === 'LAYER_BLUR' && e.visible !== false);
  const gradient = (node.fills || []).some(f => f.type && f.type.startsWith('GRADIENT'));
  return blurred || gradient;
}

function walk(node) {
  if (hasImageFill(node)) add(node, 'img');
  if (isBlob(node)) add(node, 'blob');
  if ((node.type === 'INSTANCE' || node.type === 'COMPONENT' || node.type === 'FRAME') && ICON_RE.test(node.name || '') && isPureVectorTree(node)) {
    add(node, 'icon');
  }
  (node.children || []).forEach(walk);
}

for (const frame of page.children) {
  if (frame.type === 'FRAME') walk(frame);
}

fs.writeFileSync('figma-assets.json', JSON.stringify(Object.values(out), null, 2));
console.log(Object.keys(out).length, 'unique assets');
Object.values(out).forEach(a => console.log(a.kind.padEnd(4), a.file.padEnd(55), a.name));
