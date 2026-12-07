import ArticleFigure from './ArticleFigure';
import { renderCostOfCare } from './article-figures.mjs';

const titleId = 'cost-of-care-title';
const descId = 'cost-of-care-desc';

export default function CostOfCareContextDiagram() {
  const markup = renderCostOfCare({
    palette: 'vars',
    titleId,
    descId,
    className: 'article-diagram-svg',
  });

  return (
    <ArticleFigure
      kicker="Figure 1 — Connecting context to the cost of care"
      caption="Clinical, financial, operational and social information contribute to patient-specific context. That context supports governed care coordination by AI agents and human care management teams, with potential outcomes of timely care, lower administrative burden and improved affordability."
      markup={markup}
    />
  );
}
