/** Generate editable draw.io files and matching standalone SVG previews.
 * Run: node diagrams/build-diagrams.mjs
 * No external dependencies. SVGs use the same layout data as the editable files.
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const palette = { ink: '#172f44', blue: '#e9f2f9', teal: '#e5f3ef', amber: '#fff3db', grey: '#f1f4f6', line: '#61778b' };

const maps = [
  {
    file: '01_reference_process', width: 1180, height: 850,
    title: 'Purchase-to-pay | Reference process',
    subtitle: '3-way matching, invoice after goods receipt · Purchase-order item level',
    footer: 'Source: BPI Challenge 2019 process description. Explanatory reference model; not a discovered or validated process model.',
    nodes: [
      { id: 'create', x: 70, y: 180, w: 365, h: 80, fill: 'blue', lines: ['Create Purchase Order Item'] },
      { id: 'gr', x: 70, y: 330, w: 365, h: 80, fill: 'blue', lines: ['Record Goods Receipt'] },
      { id: 'ir', x: 70, y: 480, w: 365, h: 80, fill: 'blue', lines: ['Record Invoice Receipt'] },
      { id: 'clear', x: 70, y: 630, w: 365, h: 80, fill: 'teal', lines: ['Clear Invoice'] },
      { id: 'grain', x: 545, y: 180, w: 555, h: 120, fill: 'grey', lines: ['Case = one purchase-order item', 'An order can have several items.', 'Full approval workflow is not provided.'] },
      { id: 'repeat', x: 545, y: 350, w: 555, h: 145, fill: 'amber', lines: ['Several receipts or invoices can be legitimate.', 'Partial deliveries and recurring services', 'create complex event sequences.', 'A repeated event alone is not proof of rework.'] },
      { id: 'measure', x: 545, y: 545, w: 555, h: 165, fill: 'grey', lines: ['Elapsed time is time between recorded events.', 'It is not staff effort or a proven avoidable delay.', 'Clearance is an observed milestone,', 'not proof that every transaction is complete.', 'Complex cases need separate review.'] },
    ],
    edges: [
      { from: 'create', to: 'gr', points: [[252.5,260],[252.5,330]] },
      { from: 'gr', to: 'ir', points: [[252.5,410],[252.5,480]] },
      { from: 'ir', to: 'clear', points: [[252.5,560],[252.5,630]] },
    ],
  },
  {
    file: '02_proposed_monitoring_process', width: 1280, height: 1110,
    title: 'Purchasing review | Proposed review and pilot design',
    subtitle: 'Proposed operating design · Roles and actions require stakeholder validation',
    footer: 'Design proposal, not implemented change. Historical observations support investigation; they do not prove cause or expected savings.',
    nodes: [
      { id: 'refresh', x: 440, y: 145, w: 360, h: 75, fill: 'blue', lines: ['Refresh and reconcile event data', 'Data analyst'] },
      { id: 'quality', x: 505, y: 275, w: 230, h: 100, shape: 'diamond', fill: 'amber', lines: ['Quality gates', 'pass?'] },
      { id: 'repair', x: 60, y: 275, w: 290, h: 100, fill: 'grey', lines: ['Quarantine affected records', 'Investigate and correct inputs', 'Data owner + analyst'] },
      { id: 'cohort', x: 440, y: 430, w: 360, h: 80, fill: 'blue', lines: ['Publish population and eligibility', 'Preserve every exclusion reason'] },
      { id: 'simple', x: 140, y: 575, w: 390, h: 95, fill: 'teal', lines: ['Eligible simple-flow cohort', 'Compare milestone durations', 'Show segment sample sizes'] },
      { id: 'complex', x: 750, y: 575, w: 390, h: 95, fill: 'amber', lines: ['Complex or incomplete cases', 'Review event patterns separately', 'Do not force transaction matching'] },
      { id: 'review', x: 440, y: 750, w: 360, h: 95, fill: 'blue', lines: ['Review cases behind a finding', 'Validate operational explanation', 'BA + proposed process owners'] },
      { id: 'pilot', x: 440, y: 925, w: 360, h: 95, fill: 'teal', lines: ['Design a bounded improvement pilot', 'Agree owner, measure and guardrails', 'Compare results before wider rollout'] },
    ],
    edges: [
      { from: 'refresh', to: 'quality', points: [[620,220],[620,275]] },
      { from: 'quality', to: 'repair', label: 'No', lx: 416, ly: 313, points: [[505,325],[350,325]] },
      { from: 'repair', to: 'refresh', label: 'Correct and recheck', lx: 205, ly: 157, points: [[205,275],[205,182.5],[440,182.5]] },
      { from: 'quality', to: 'cohort', label: 'Yes', lx: 647, ly: 406, points: [[620,375],[620,430]] },
      { from: 'cohort', to: 'simple', points: [[530,510],[530,540],[335,540],[335,575]] },
      { from: 'cohort', to: 'complex', points: [[710,510],[710,540],[945,540],[945,575]] },
      { from: 'simple', to: 'review', points: [[335,670],[335,710],[530,710],[530,750]] },
      { from: 'complex', to: 'review', points: [[945,670],[945,710],[710,710],[710,750]] },
      { from: 'review', to: 'pilot', points: [[620,845],[620,925]] },
    ],
  },
];

function textSvg(lines, x, y, { size = 19, colour = palette.ink, weight = 400, anchor = 'middle', lineHeight = 28 } = {}) {
  return `<text x="${x}" y="${y}" fill="${colour}" font-family="Arial, Helvetica, sans-serif" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}">${lines.map((line, i) => `<tspan x="${x}" dy="${i ? lineHeight : 0}">${esc(line)}</tspan>`).join('')}</text>`;
}

for (const map of maps) {
  const header = `<rect width="${map.width}" height="${map.height}" fill="#ffffff"/><rect x="0" y="0" width="${map.width}" height="112" fill="${palette.ink}"/>` + textSvg([map.title], 40, 46, { size: 29, colour: '#ffffff', weight: 700, anchor: 'start' }) + textSvg([map.subtitle], 40, 82, { size: 17, colour: '#d5e7f3', anchor: 'start' });
  const edgeSvg = map.edges.map(edge => `<polyline points="${edge.points.map(p => p.join(',')).join(' ')}" fill="none" stroke="${palette.line}" stroke-width="2.5" marker-end="url(#arrow)"/>${edge.label ? textSvg([edge.label], edge.lx, edge.ly, { size: 17 }) : ''}`).join('');
  const nodeSvg = map.nodes.map(node => {
    const shape = node.shape === 'diamond'
      ? `<polygon points="${node.x + node.w/2},${node.y} ${node.x + node.w},${node.y + node.h/2} ${node.x + node.w/2},${node.y + node.h} ${node.x},${node.y + node.h/2}"`
      : `<rect x="${node.x}" y="${node.y}" width="${node.w}" height="${node.h}" rx="12"`;
    return `${shape} fill="${palette[node.fill]}" stroke="${palette.line}" stroke-width="1.5"/>` + textSvg(node.lines, node.x + node.w/2, node.y + node.h/2 - (node.lines.length-1)*14 + 6, { size: 19 });
  }).join('');
  const footer = textSvg([map.footer], 40, map.height-32, { size: 13.5, anchor: 'start' });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${map.width}" height="${map.height}" viewBox="0 0 ${map.width} ${map.height}" role="img" aria-labelledby="title desc"><title id="title">${esc(map.title)}</title><desc id="desc">${esc(map.subtitle + '. ' + map.footer)}</desc><defs><marker id="arrow" markerWidth="9" markerHeight="9" refX="8" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="${palette.line}"/></marker></defs>${header}${edgeSvg}${nodeSvg}${footer}</svg>\n`;
  writeFileSync(join(here, map.file + '.svg'), svg);

  const textCell = (id, value, x, y, w, h, size, colour, bold = false) => `<mxCell id="${id}" value="${esc(value)}" style="text;html=0;whiteSpace=wrap;align=left;verticalAlign=middle;resizable=1;fontFamily=Arial;fontSize=${size};fontColor=${colour};fontStyle=${bold ? 1 : 0};" vertex="1" parent="1"><mxGeometry x="${x}" y="${y}" width="${w}" height="${h}" as="geometry"/></mxCell>`;
  const cells = [
    `<mxCell id="header" style="rounded=0;fillColor=${palette.ink};strokeColor=none;" vertex="1" parent="1"><mxGeometry width="${map.width}" height="112" as="geometry"/></mxCell>`,
    textCell('title', map.title, 40, 18, map.width-80, 40, 29, '#ffffff', true),
    textCell('subtitle', map.subtitle, 40, 62, map.width-80, 28, 17, '#d5e7f3'),
    textCell('footer', map.footer, 40, map.height-55, map.width-80, 40, 13, palette.ink),
    ...map.nodes.map(node => `<mxCell id="${node.id}" value="${esc(node.lines.join('\n')).replaceAll('\n', '&#xa;')}" style="${node.shape === 'diamond' ? 'rhombus;' : 'rounded=1;arcSize=12;'}whiteSpace=wrap;html=0;fillColor=${palette[node.fill]};strokeColor=${palette.line};strokeWidth=1.5;fontFamily=Arial;fontSize=19;fontColor=${palette.ink};align=center;verticalAlign=middle;spacing=8;" vertex="1" parent="1"><mxGeometry x="${node.x}" y="${node.y}" width="${node.w}" height="${node.h}" as="geometry"/></mxCell>`),
    ...map.edges.map((edge, i) => {
      const source = map.nodes.find(n => n.id === edge.from), target = map.nodes.find(n => n.id === edge.to);
      const start = edge.points[0], end = edge.points.at(-1);
      return `<mxCell id="edge${i}" value="${esc(edge.label || '')}" style="edgeStyle=orthogonalEdgeStyle;rounded=0;html=0;endArrow=block;endFill=1;strokeColor=${palette.line};strokeWidth=2;fontSize=17;fontColor=${palette.ink};exitX=${(start[0]-source.x)/source.w};exitY=${(start[1]-source.y)/source.h};entryX=${(end[0]-target.x)/target.w};entryY=${(end[1]-target.y)/target.h};" edge="1" source="${edge.from}" target="${edge.to}" parent="1"><mxGeometry relative="1" as="geometry">${edge.points.length > 2 ? `<Array as="points">${edge.points.slice(1,-1).map(p => `<mxPoint x="${p[0]}" y="${p[1]}"/>`).join('')}</Array>` : ''}</mxGeometry></mxCell>`;
    }),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<mxfile host="app.diagrams.net" agent="Procurement portfolio diagram generator" version="24.7.17" type="device"><diagram id="${map.file}" name="${esc(map.title)}"><mxGraphModel dx="${map.width}" dy="${map.height}" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="${map.width}" pageHeight="${map.height}" math="0" shadow="0"><root><mxCell id="0"/><mxCell id="1" parent="0"/>${cells.join('')}</root></mxGraphModel></diagram></mxfile>\n`;
  writeFileSync(join(here, map.file + '.drawio'), xml);
  console.log(`Generated ${map.file}.drawio and .svg`);
}
