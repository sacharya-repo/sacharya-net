import ArticleFigure from './ArticleFigure';
import { renderContinuum } from './article-figures.mjs';

const titleId = 'continuum-title';
const descId = 'continuum-desc';

export default function InteroperabilityContinuumDiagram() {
  const markup = renderContinuum({
    palette: 'vars',
    titleId,
    descId,
    className: 'article-diagram-svg',
  });

  return (
    <ArticleFigure
      kicker="Figure 2 — Interoperability-to-Intelligence Continuum"
      caption="Five complementary capabilities, read from the foundation upward: exchange, shared meaning, trusted context, governed action and healthcare outcomes. An architectural view, not a maturity model."
      markup={markup}
    />
  );
}
