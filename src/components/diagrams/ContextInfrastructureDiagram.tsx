import ArticleFigure from './ArticleFigure';
import { renderContextInfrastructure } from './article-figures.mjs';

const titleId = 'context-infrastructure-title';
const descId = 'context-infrastructure-desc';

export default function ContextInfrastructureDiagram() {
  const markup = renderContextInfrastructure({
    palette: 'vars',
    titleId,
    descId,
    className: 'article-diagram-svg',
  });

  return (
    <ArticleFigure
      kicker="Figure 3 — Context as enterprise infrastructure"
      caption="Traditional applications, analytics and AI agents consume shared semantic and context services. Federated integration connects those services to mainframes, clinical systems, cloud data platforms and payer systems."
      markup={markup}
    />
  );
}