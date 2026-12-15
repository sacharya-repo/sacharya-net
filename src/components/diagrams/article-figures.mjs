const SANS = "Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif";
const MONO = "'JetBrains Mono', ui-monospace, Menlo, monospace";

const palettes = {
  vars: {
    fill: 'var(--diagram-fill)',
    soft: 'var(--diagram-soft)',
    stroke: 'var(--diagram-stroke)',
    text: 'var(--diagram-text)',
    muted: 'var(--diagram-muted)',
    brass: 'var(--diagram-brass)',
    line: 'var(--diagram-line)',
  },
  light: {
    fill: '#ffffff',
    soft: '#f4f3ef',
    stroke: '#d4d4d4',
    text: '#171717',
    muted: '#525252',
    brass: '#a68456',
    line: '#737373',
  },
};

function paletteOf(options) {
  return options?.palette === 'light' ? palettes.light : palettes.vars;
}

function esc(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function svgDocument({ viewBox, titleId, descId, title, desc, body, standalone, className }) {
  const [, , width, height] = viewBox.split(' ').map(Number);
  const size = standalone ? ` width="${width * 4}" height="${height * 4}"` : '';
  const klass = className ? ` class="${className}"` : '';
  const background = standalone ? `<rect width="100%" height="100%" fill="#ffffff"/>` : '';
  const declaration = standalone ? '<?xml version="1.0" encoding="UTF-8"?>\n' : '';
  return `${declaration}<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"${size}${klass} role="img" aria-labelledby="${titleId}" aria-describedby="${descId}" text-rendering="geometricPrecision">${background}<title id="${titleId}">${esc(title)}</title><desc id="${descId}">${esc(desc)}</desc>${body}</svg>`;
}

function text(p, { x, y, content, size = 14, weight = 400, fill, family = SANS, anchor = 'start' }) {
  return `<text x="${x}" y="${y}" fill="${fill ?? p.text}" font-family="${family}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" dominant-baseline="middle">${esc(content)}</text>`;
}

function card(p, { x, y, w, h, tone = 'default' }) {
  const fill = tone === 'foundation' ? p.soft : p.fill;
  const stroke = tone === 'outcome' ? p.brass : p.stroke;
  const strokeWidth = tone === 'outcome' ? 1.5 : 1;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"/>`;
}

function connector(p, x, y1, y2) {
  return `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${p.line}" stroke-width="1"/>`;
}

function flowLabel(p, x, y, content) {
  return text(p, {
    x,
    y,
    content,
    size: 10,
    weight: 500,
    fill: p.brass,
    family: MONO,
    anchor: 'start',
  });
}

/**
 * @param {object} [options]
 * @param {'vars' | 'light'} [options.palette]
 * @param {boolean} [options.standalone]
 * @param {string} [options.titleId]
 * @param {string} [options.descId]
 * @param {string} [options.className]
 */
export function renderContinuum(options = {}) {
  const p = paletteOf(options);
  const title = 'Interoperability-to-Intelligence Continuum';
  const desc =
    'Five complementary architectural capabilities, read from the foundation upward. At the base, data interoperability covers FHIR, HL7, X12, APIs and events. Above it, semantic interoperability covers shared concepts, relationships and business rules. Next, contextual intelligence covers provenance, time, trust and purpose. Next, governed action covers agents, applications and human oversight. At the top, healthcare outcomes cover affordability, quality and experience. This is an architectural view of complementary capabilities, not an empirically validated maturity model.';

  const layers = [
    {
      n: '05',
      title: 'Healthcare outcomes',
      lines: ['Affordability, quality and experience'],
      tone: 'outcome',
    },
    {
      n: '04',
      title: 'Governed action',
      lines: ['Agents, applications and human oversight'],
    },
    {
      n: '03',
      title: 'Contextual intelligence',
      lines: ['Provenance, time, trust and purpose'],
    },
    {
      n: '02',
      title: 'Semantic interoperability',
      lines: ['Shared concepts, relationships', 'and business rules'],
    },
    {
      n: '01',
      title: 'Data interoperability',
      lines: ['FHIR, HL7, X12, APIs and events'],
      tone: 'foundation',
    },
  ];

  const width = 360;
  const margin = 8;
  const cardW = width - margin * 2;
  const cardH = 86;
  const gap = 18;
  let y = margin;
  let body = '';

  layers.forEach((layer, index) => {
    body += card(p, { x: margin, y, w: cardW, h: cardH, tone: layer.tone });
    body += text(p, {
      x: margin + 16,
      y: y + 26,
      content: layer.n,
      size: 12,
      weight: 500,
      fill: p.brass,
      family: MONO,
    });
    body += text(p, {
      x: margin + 48,
      y: y + 26,
      content: layer.title,
      size: 15,
      weight: 500,
    });
    layer.lines.forEach((line, lineIndex) => {
      body += text(p, {
        x: margin + 16,
        y: y + 50 + lineIndex * 16,
        content: line,
        size: 13,
        fill: p.muted,
      });
    });
    y += cardH;
    if (index < layers.length - 1) {
      body += connector(p, width / 2, y, y + gap);
      y += gap;
    }
  });

  y += 20;
  body += text(p, {
    x: width / 2,
    y,
    content: 'Architectural view. Not a maturity model.',
    size: 11,
    fill: p.muted,
    family: MONO,
    anchor: 'middle',
  });
  y += 14;

  return svgDocument({
    viewBox: `0 0 ${width} ${y}`,
    titleId: options.titleId ?? 'continuum-title',
    descId: options.descId ?? 'continuum-desc',
    title,
    desc,
    body,
    standalone: options.standalone,
    className: options.className,
  });
}

/**
 * @param {object} [options]
 */
export function renderCostOfCare(options = {}) {
  const p = paletteOf(options);
  const title = 'Connecting context to the cost of care';
  const desc =
    'Four information domains contribute to patient-specific context. Clinical covers discharge plans and treatment information. Financial covers benefits and cost-sharing. Operational covers provider networks and scheduling. Social covers access and transportation. Patient-specific context supports governed care coordination by AI agents and human care management teams. Potential outcomes are timely care, lower administrative burden and improved affordability.';

  const domains = [
    { title: 'Clinical', lines: ['Discharge plans and', 'treatment information'] },
    { title: 'Financial', lines: ['Benefits and cost-sharing'] },
    { title: 'Operational', lines: ['Provider networks and scheduling'] },
    { title: 'Social', lines: ['Access and transportation'] },
  ];

  const width = 360;
  const margin = 8;
  const cardW = width - margin * 2;
  let y = margin;
  let body = '';

  const addConnector = (label) => {
    const y1 = y;
    const y2 = y + 28;
    body += connector(p, width / 2, y1, y2);
    body += flowLabel(p, width / 2 + 10, y1 + 14, label);
    y = y2;
  };

  domains.forEach((domain, index) => {
    const h = domain.lines.length > 1 ? 76 : 62;
    body += card(p, { x: margin, y, w: cardW, h });
    body += text(p, { x: margin + 16, y: y + 22, content: domain.title, size: 15, weight: 500 });
    domain.lines.forEach((line, lineIndex) => {
      body += text(p, {
        x: margin + 16,
        y: y + 42 + lineIndex * 16,
        content: line,
        size: 13,
        fill: p.muted,
      });
    });
    y += h;
    if (index < domains.length - 1) {
      body += connector(p, width / 2, y, y + 12);
      y += 12;
    }
  });

  addConnector('contribute to');

  const contextH = 48;
  body += card(p, { x: margin, y, w: cardW, h: contextH, tone: 'foundation' });
  body += text(p, {
    x: margin + 16,
    y: y + contextH / 2,
    content: 'Patient-specific context',
    size: 15,
    weight: 500,
  });
  y += contextH;

  addConnector('supports');

  const coordH = 80;
  body += card(p, { x: margin, y, w: cardW, h: coordH });
  body += text(p, {
    x: margin + 16,
    y: y + 22,
    content: 'Governed care coordination',
    size: 15,
    weight: 500,
  });
  body += text(p, {
    x: margin + 16,
    y: y + 44,
    content: 'AI agents and human',
    size: 13,
    fill: p.muted,
  });
  body += text(p, {
    x: margin + 16,
    y: y + 62,
    content: 'care management teams',
    size: 13,
    fill: p.muted,
  });
  y += coordH;

  addConnector('potential outcomes');

  const outcomes = ['Timely care', 'Lower administrative burden', 'Improved affordability'];
  outcomes.forEach((outcome, index) => {
    const h = 40;
    body += card(p, { x: margin, y, w: cardW, h, tone: 'outcome' });
    body += text(p, { x: margin + 16, y: y + h / 2, content: outcome, size: 14, weight: 500 });
    y += h;
    if (index < outcomes.length - 1) y += 8;
  });

  y += margin;

  return svgDocument({
    viewBox: `0 0 ${width} ${y}`,
    titleId: options.titleId ?? 'cost-of-care-title',
    descId: options.descId ?? 'cost-of-care-desc',
    title,
    desc,
    body,
    standalone: options.standalone,
    className: options.className,
  });
}

/**
 * @param {object} [options]
 */
export function renderContextInfrastructure(options = {}) {
  const p = paletteOf(options);
  const title = 'Context as enterprise infrastructure';
  const desc =
    'Traditional applications, analytics and AI agents consume shared semantic and context services. Those services are business semantics, context assembly, provenance and temporal validity, and policy and validation. Federated integration connects the services to mainframes, clinical systems, cloud data platforms and payer systems.';

  const width = 360;
  const margin = 8;
  const cardW = width - margin * 2;
  let y = margin;
  let body = '';

  const section = (label) => {
    body += text(p, {
      x: margin,
      y: y + 8,
      content: label,
      size: 11,
      weight: 500,
      fill: p.brass,
      family: MONO,
    });
    y += 22;
  };

  const rows = (items, tone = 'default') => {
    items.forEach((item, index) => {
      const h = 40;
      body += card(p, { x: margin, y, w: cardW, h, tone });
      body += text(p, { x: margin + 16, y: y + h / 2, content: item, size: 14, weight: 500 });
      y += h;
      if (index < items.length - 1) y += 8;
    });
  };

  section('Consumers');
  rows(['Traditional applications', 'Analytics', 'AI agents']);
  y += 4;
  body += connector(p, width / 2, y, y + 26);
  body += flowLabel(p, width / 2 + 10, y + 13, 'consume');
  y += 30;

  section('Shared semantic and context services');
  rows(
    ['Business semantics', 'Context assembly', 'Provenance and temporal validity', 'Policy and validation'],
    'foundation',
  );
  y += 4;
  body += connector(p, width / 2, y, y + 26);
  body += flowLabel(p, width / 2 + 10, y + 13, 'through');
  y += 30;

  const fedH = 48;
  body += card(p, { x: margin, y, w: cardW, h: fedH, tone: 'outcome' });
  body += text(p, {
    x: margin + 16,
    y: y + fedH / 2,
    content: 'Federated integration',
    size: 15,
    weight: 500,
  });
  y += fedH + 4;
  body += connector(p, width / 2, y, y + 26);
  body += flowLabel(p, width / 2 + 10, y + 13, 'to');
  y += 30;

  section('Systems of record');
  rows(['Mainframes', 'Clinical systems', 'Cloud data platforms', 'Payer systems']);
  y += margin;

  return svgDocument({
    viewBox: `0 0 ${width} ${y}`,
    titleId: options.titleId ?? 'context-infrastructure-title',
    descId: options.descId ?? 'context-infrastructure-desc',
    title,
    desc,
    body,
    standalone: options.standalone,
    className: options.className,
  });
}

/**
 * Shared semantic layer: consumers, governed meaning, and the systems it maps to.
 * @param {object} [options]
 */
export function renderSemanticLayer(options = {}) {
  const p = paletteOf(options);
  const title = 'Every consumer reads the same governed meaning';
  const desc =
    'Dashboards and BI, FHIR applications, and AI agents via MCP read through one shared semantic layer. Inside the layer: consumption interfaces for SQL and metrics, FHIR, and agent tools; definitions versioned as code; terminology value sets and code mappings; entities relating patient to member and provider to network; context for time, population, purpose and provenance; and policy bindings for consent, minimum necessary and role-based access. The layer maps to EHR, claims, pharmacy, care programs and provider data. Source systems stay where they are.';

  const width = 360;
  const margin = 8;
  const cardW = width - margin * 2;
  let y = margin;
  let body = '';

  const section = (label) => {
    body += text(p, {
      x: margin,
      y: y + 8,
      content: label,
      size: 11,
      weight: 500,
      fill: p.brass,
      family: MONO,
    });
    y += 22;
  };

  const simpleRows = (items, tone = 'default') => {
    items.forEach((item, index) => {
      const h = 40;
      body += card(p, { x: margin, y, w: cardW, h, tone });
      body += text(p, { x: margin + 16, y: y + h / 2, content: item, size: 14, weight: 500 });
      y += h;
      if (index < items.length - 1) y += 8;
    });
  };

  const detailCard = (heading, lines, tone = 'default') => {
    const h = 36 + lines.length * 18;
    body += card(p, { x: margin, y, w: cardW, h, tone });
    body += text(p, { x: margin + 16, y: y + 20, content: heading, size: 15, weight: 500 });
    lines.forEach((line, index) => {
      body += text(p, {
        x: margin + 16,
        y: y + 42 + index * 18,
        content: line,
        size: 13,
        fill: p.muted,
      });
    });
    y += h + 8;
  };

  const flow = (label) => {
    y += 4;
    body += connector(p, width / 2, y, y + 26);
    body += flowLabel(p, width / 2 + 10, y + 13, label);
    y += 34;
  };

  section('Consumers');
  simpleRows(['Dashboards and BI', 'FHIR applications', 'AI agents via MCP']);
  flow('read through');

  section('Shared semantic layer');
  body += text(p, {
    x: margin,
    y: y + 6,
    content: 'One registry, federated domain owners',
    size: 12,
    fill: p.muted,
  });
  y += 22;
  detailCard('Consumption interfaces', ['SQL and metrics, FHIR, agent tools']);
  detailCard('Definitions', ['Metrics and logic, versioned as code']);
  detailCard('Terminology', ['Value sets and code mappings']);
  detailCard('Entities', ['Patient to member, provider to network']);
  detailCard('Context', ['Time, population, purpose, provenance']);
  detailCard('Policy bindings', ['Consent, minimum necessary, role-based access'], 'foundation');
  flow('maps to');

  section('Source systems');
  simpleRows(['EHR', 'Claims', 'Pharmacy', 'Care programs', 'Provider data'], 'foundation');
  y += 14;
  body += text(p, {
    x: margin,
    y: y + 8,
    content: 'Systems stay where they are.',
    size: 12,
    fill: p.muted,
  });
  body += text(p, {
    x: margin,
    y: y + 26,
    content: 'The layer maps to them.',
    size: 12,
    fill: p.muted,
  });
  y += 40 + margin;

  return svgDocument({
    viewBox: `0 0 ${width} ${y}`,
    titleId: options.titleId ?? 'semantic-layer-title',
    descId: options.descId ?? 'semantic-layer-desc',
    title,
    desc,
    body,
    standalone: options.standalone,
    className: options.className,
  });
}
