// Dumps a readable layout spec for each top-level Figma frame.
const fs = require('fs');
const doc = JSON.parse(fs.readFileSync('figma-file.json', 'utf8')).document;

function colorToHex(c) {
  if (!c) return null;
  const r = Math.round(c.r * 255), g = Math.round(c.g * 255), b = Math.round(c.b * 255);
  const a = c.a !== undefined ? c.a : 1;
  const hex = '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
  return a < 1 ? `${hex}@${a.toFixed(2)}` : hex;
}

function describeFills(node) {
  const fills = (node.fills || []).filter(f => f.visible !== false);
  if (!fills.length) return '';
  return fills.map(f => {
    if (f.type === 'SOLID') return `fill:${colorToHex(f.color)}`;
    if (f.type === 'IMAGE') return `img:${f.imageRef}`;
    if (f.type === 'GRADIENT_LINEAR' || f.type === 'GRADIENT_RADIAL') {
      const stops = (f.gradientStops || []).map(s => `${colorToHex(s.color)}@${s.position}`).join(',');
      return `grad:${f.type}:${stops}`;
    }
    return `fill:${f.type}`;
  }).join(' ');
}

function describeStroke(node) {
  const strokes = (node.strokes || []).filter(s => s.visible !== false);
  if (!strokes.length || !node.strokeWeight) return '';
  const s = strokes[0];
  const col = s.type === 'SOLID' ? colorToHex(s.color) : s.type;
  return `stroke:${col} w${node.strokeWeight}${node.strokeAlign ? ' ' + node.strokeAlign : ''}`;
}

function describeText(node) {
  const chars = (node.characters || '').replace(/\n/g, '\\n');
  const st = node.style || {};
  return `text:"${chars}" font:${st.fontFamily}/${st.fontWeight} ${st.fontSize}px ls:${st.letterSpacing} lh:${st.lineHeightPx ? st.lineHeightPx.toFixed(1) : 'auto'}${st.textCase && st.textCase !== 'ORIGINAL' ? ' case:' + st.textCase : ''}`;
}

function walk(node, depth, out, parentAbs) {
  const abs = parentAbs || { x: node.absoluteBoundingBox?.x || 0, y: node.absoluteBoundingBox?.y || 0 };
  const bb = node.absoluteBoundingBox;
  const rel = bb ? ` @${(bb.x - abs.x).toFixed(0)},${(bb.y - abs.y).toFixed(0)} ${bb.width.toFixed(0)}x${bb.height.toFixed(0)}` : '';
  const pad = '  '.repeat(depth);
  let line = `${pad}${node.type} "${node.name}"${rel}`;
  const parts = [];
  if (node.type === 'TEXT') parts.push(describeText(node));
  const f = describeFills(node); if (f) parts.push(f);
  const s = describeStroke(node); if (s) parts.push(s);
  if (node.cornerRadius) parts.push(`r:${node.cornerRadius}`);
  if (node.rectangleCornerRadii) parts.push(`r:[${node.rectangleCornerRadii.join(',')}]`);
  if (node.opacity !== undefined && node.opacity < 1) parts.push(`op:${node.opacity}`);
  if (node.layoutMode) parts.push(`layout:${node.layoutMode} gap:${node.itemSpacing} pad:${node.paddingLeft},${node.paddingTop},${node.paddingRight},${node.paddingBottom} align:${node.primaryAxisAlignItems}/${node.counterAxisAlignItems}`);
  if (node.effects && node.effects.length) {
    const eff = node.effects.filter(e => e.visible !== false).map(e => {
      if (e.type === 'DROP_SHADOW') return `shadow(${colorToHex(e.color)},${e.offset.x},${e.offset.y},${e.radius},spread:${e.spread})`;
      if (e.type === 'INNER_SHADOW') return `inset-shadow(${colorToHex(e.color)},${e.offset.x},${e.offset.y},${e.radius})`;
      if (e.type === 'LAYER_BLUR') return `blur(${e.radius})`;
      return e.type;
    });
    if (eff.length) parts.push(eff.join(' '));
  }
  if (node.type === 'VECTOR' || node.type === 'BOOLEAN_OPERATION' || node.type === 'STAR' || node.type === 'LINE' || node.type === 'ELLIPSE') {
    // icons: note name only
  }
  if (parts.length) line += ' | ' + parts.join(' | ');
  out.push(line);
  (node.children || []).forEach(c => walk(c, depth + 1, out, abs));
}

const page = doc.children.find(c => c.name === 'Page 1') || doc.children[0];
let spec = '';
for (const frame of page.children) {
  if (frame.type !== 'FRAME' && frame.type !== 'COMPONENT' && frame.type !== 'INSTANCE') continue;
  spec += `\n===== FRAME: ${frame.name} (${frame.id}) ${frame.absoluteBoundingBox?.width}x${frame.absoluteBoundingBox?.height} =====\n`;
  const out = [];
  walk(frame, 0, out, { x: frame.absoluteBoundingBox?.x || 0, y: frame.absoluteBoundingBox?.y || 0 });
  spec += out.join('\n') + '\n';
}
fs.writeFileSync('figma-spec.txt', spec);
console.log('spec written,', spec.length, 'chars');
