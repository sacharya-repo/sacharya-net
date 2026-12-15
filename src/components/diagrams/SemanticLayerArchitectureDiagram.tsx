import ArticleFigure from './ArticleFigure';
import { renderSemanticLayer } from './article-figures.mjs';

const titleId = 'semantic-layer-title';
const descId = 'semantic-layer-desc';

export default function SemanticLayerArchitectureDiagram() {
  const markup = renderSemanticLayer({
    palette: 'vars',
    titleId,
    descId,
    className: 'article-diagram-svg',
  });

  return (
    <ArticleFigure
      kicker="Figure 1 — Every consumer reads the same governed meaning"
      caption="Dashboards, FHIR applications and AI agents all read through the same interfaces, so they inherit the same definitions, context and policy."
      markup={markup}
    />
  );
}
