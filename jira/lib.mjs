/** Local Jira import contract. Numeric IDs are CSV references, not Jira keys. */
export const headers = ['Work type', 'Work item ID', 'Parent', 'Summary', 'Description', 'Priority', 'Status', 'Labels'];

export function validateBacklog(backlog) {
  if (backlog.schema_version !== 1) throw new Error('Unsupported backlog schema version');
  if (backlog.requirement_issue_type !== 'Task') throw new Error('Requirement issue type must be Task for the KAN destination');
  if (!Array.isArray(backlog.epics) || backlog.epics.length !== 4) throw new Error('Expected 4 epics');
  if (!Array.isArray(backlog.stories) || backlog.stories.length !== 18) throw new Error('Expected 18 stories');
  const items = [...backlog.epics, ...backlog.stories];
  const ids = new Set(), references = new Set(), requirements = new Set();
  const epicIds = new Set(backlog.epics.map(item => item.id));
  for (const item of items) {
    if (!Number.isSafeInteger(item.id) || item.id <= 0 || ids.has(item.id)) throw new Error('Invalid or duplicate numeric ID');
    ids.add(item.id);
    if (!/^PPI-[ER]\d{2}$/.test(item.reference) || references.has(item.reference)) throw new Error('Invalid or duplicate portfolio reference');
    references.add(item.reference);
    if (!item.summary || item.summary.length > 180 || /[\r\n]/.test(item.summary)) throw new Error('Invalid summary');
    if (!['Highest', 'High', 'Medium'].includes(item.priority)) throw new Error('Unsupported priority');
    if ('status' in item) throw new Error('Import statuses are centrally fixed to To Do; do not invent work history');
  }
  for (const epic of backlog.epics) {
    if (!/^PPI-E\d{2}$/.test(epic.reference) || !epic.description || !/^BO-0[1-4]$/.test(epic.outcome)) throw new Error('Invalid epic');
  }
  for (const story of backlog.stories) {
    if (!epicIds.has(story.parent)) throw new Error('Story parent must be an existing epic');
    const number = story.reference.slice(-2);
    if (story.reference !== `PPI-R${number}` || story.requirement !== `R-${number}` || story.uat !== `UAT-${number}`) throw new Error('Broken requirement/UAT mapping');
    if (requirements.has(story.requirement)) throw new Error('Duplicate requirement mapping');
    requirements.add(story.requirement);
    if (!['Must', 'Should'].includes(story.moscow)) throw new Error('Unsupported MoSCoW classification');
    if (!/^As (?:a|an|the) /.test(story.story ?? '') || !story.story.includes('so that')) throw new Error('Story lacks role, need or outcome');
    if (!Array.isArray(story.acceptance) || story.acceptance.length < 2 || story.acceptance.some(c => typeof c !== 'string' || c.length < 30)) throw new Error('Missing acceptance criteria');
    if (typeof story.rationale !== 'string' || story.rationale.length < 30) throw new Error('Missing priority rationale');
    if (!Array.isArray(story.artifacts) || !story.artifacts.length || story.artifacts.some(p => p.startsWith('/') || p.split('/').includes('..'))) throw new Error('Unsafe or missing artifact path');
    if (!Array.isArray(story.dependencies) || new Set(story.dependencies).size !== story.dependencies.length) throw new Error('Invalid dependency list');
  }
  for (let n = 1; n <= 18; n++) if (!requirements.has(`R-${String(n).padStart(2, '0')}`)) throw new Error('Missing requirement');
  const byReference = new Map(backlog.stories.map(item => [item.reference, item]));
  const visiting = new Set(), visited = new Set();
  function visit(reference) {
    if (visiting.has(reference)) throw new Error('Circular story dependency');
    if (visited.has(reference)) return;
    const story = byReference.get(reference);
    if (!story) throw new Error('Unknown story dependency');
    visiting.add(reference);
    for (const dependency of story.dependencies) visit(dependency);
    visiting.delete(reference); visited.add(reference);
  }
  for (const story of backlog.stories) visit(story.reference);
  return { epics: backlog.epics.length, stories: backlog.stories.length, requirements: requirements.size };
}

function description(item, type) {
  const common = `Portfolio reference: ${item.reference}\nIndependent public-data case study; no client or stakeholder approval is claimed.\nAcceptance status: To Do until the imported work item is reviewed against actual release evidence.\n`;
  if (type === 'Epic') return `${common}\nBusiness outcome: ${item.outcome}\n${item.description}\n\nCompletion: review every child requirement and preserve any unmet acceptance gate.`;
  return `${common}\n${item.story}\n\nRequirement: ${item.requirement}\nAcceptance test: ${item.uat}\nMoSCoW: ${item.moscow}\nPriority rationale: ${item.rationale}\n\nAcceptance criteria:\n${item.acceptance.map((criterion, i) => `${i + 1}. ${criterion}`).join('\n')}\n\nDepends on portfolio references: ${item.dependencies.join(', ') || 'None'}\n\nRepository artifacts:\n${item.artifacts.map(file => `- ${file}`).join('\n')}\n\nRecord actual results, environment and evidence before moving this acceptance item to Done. Native application tests and business-user acceptance have separate statuses.`;
}

export function importRows(backlog) {
  validateBacklog(backlog);
  return [
    ...backlog.epics.map(item => ({ item, type: 'Epic' })),
    ...backlog.stories.map(item => ({ item, type: backlog.requirement_issue_type })),
  ].map(({ item, type }) => ({
    'Work type': type,
    'Work item ID': String(item.id),
    'Parent': type === 'Epic' ? '' : String(item.parent),
    'Summary': `[${item.reference}] ${item.summary}`,
    'Description': description(item, type),
    'Priority': item.priority,
    'Status': 'To Do',
    'Labels': item.reference.toLowerCase(),
  }));
}

export function csv(rows) {
  const quote = value => `"${String(value).replaceAll('"', '""')}"`;
  return [headers, ...rows.map(row => headers.map(header => row[header]))]
    .map(row => row.map(quote).join(',')).join('\n') + '\n';
}

export function markdown(backlog) {
  validateBacklog(backlog);
  const intro = `# Procurement acceptance backlog\n\nGenerated from [backlog.json](backlog.json) by [build-import.mjs](build-import.mjs). Edit the JSON and regenerate; do not edit the CSV separately.\n\n${backlog.status_policy}\n\n**References such as PPI-R01 are portfolio identifiers, not live Jira keys.** Requirements are represented as **Task** work items containing user stories because the selected KAN project supports Epic → Task. See [live key mapping](LIVE_BACKLOG.md) and [live verification](live-verification.json); local generation does not contact Jira or establish native UI acceptance. See [setup and import](README.md), [requirements](../docs/ba/REQUIREMENTS_TRACEABILITY.md) and [UAT](../docs/ba/UAT_PLAN.md).\n\n`;
  const overview = `| Epic | Intended outcome | Requirement tasks |\n| --- | --- | ---: |\n${backlog.epics.map(epic => `| ${epic.reference}: ${epic.summary} | ${epic.outcome} | ${backlog.stories.filter(s => s.parent === epic.id).length} |`).join('\n')}\n\n`;
  return intro + overview + backlog.epics.map(epic => `## ${epic.reference} — ${epic.summary}\n\n${epic.description}\n\n${backlog.stories.filter(story => story.parent === epic.id).map(story => `### ${story.reference} — ${story.summary}\n\n${story.story}\n\n**Traceability:** ${story.requirement} / ${story.uat} · **Priority:** ${story.priority} (${story.moscow}) · **Initial acceptance status:** To Do\n\n**Reason:** ${story.rationale}\n\nAcceptance criteria:\n\n${story.acceptance.map((criterion, i) => `${i + 1}. ${criterion}`).join('\n')}\n\n**Depends on:** ${story.dependencies.join(', ') || 'None'}.\n\n**Artifacts:** ${story.artifacts.map(file => `[${file}](../${file})`).join(' · ')}\n`).join('\n')}`).join('\n');
}
