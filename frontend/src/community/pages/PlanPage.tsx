import { useEffect } from 'react';
import { trackEvent } from '../../analytics';
import { pages } from '../../content/communityContent';
import { costLevels, outsideCharges, quotation, questions, supportLevels, type Level } from '../../content/planContent';
import type { StructuredData } from '../../hooks/useDocumentMeta';
import { useCommunityMeta } from '../useCommunityMeta';
import { ClosingBand, DiscussButton, PageTop } from '../Actions';
import Planner from '../demos/Planner';
import Questions from '../demos/Questions';

const structuredData: StructuredData[] = [{
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: questions.map(({ q, a }) => ({
    '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a },
  })),
}];

function Levels({ list }: { list: Level[] }) {
  return (
    <div className="n-levels">
      {list.map((level) => (
        <div key={level.title}>
          <h3>{level.title}</h3>
          <p className="n-levelprice">{level.price}</p>
          <p>{level.body}</p>
          <ul>{level.points.map((point) => <li key={point}>{point}</li>)}</ul>
        </div>
      ))}
    </div>
  );
}

export default function PlanPage() {
  useCommunityMeta('plan', structuredData);
  useEffect(() => { trackEvent('community_page_view', { page: 'plan' }); }, []);

  return (
    <>
      <PageTop heading={pages.plan.heading} lead={pages.plan.lead} />
      <Planner />

      <section className="n-sec n-cost" id="cost">
        <div className="n-w">
          <h2>What it costs</h2>
          <p className="n-in">There is no fixed price list, because no two projects involve the same work. The cost follows the pages, content, features and integrations you need, and you see it in writing before anything starts.</p>
          <Levels list={costLevels} />
        </div>
      </section>

      <section className="n-sec n-serve" id="quotation">
        <div className="n-w n-keysgrid">
          <div>
            <h2>{quotation.heading}</h2>
            <p>{quotation.body}</p>
            <DiscussButton placement="community_quotation" />
          </div>
          <ul>{quotation.terms.map((term) => <li key={term}>{term}</li>)}</ul>
        </div>
      </section>

      <section className="n-sec">
        <div className="n-w">
          <h2>What other companies charge</h2>
          <p className="n-in">These are paid by you, directly to the provider. They set their own prices, and we name every one of them before you agree.</p>
          <div className="n-facts">
            {outsideCharges.map((group) => (
              <div key={group.when}><h3>{group.when}</h3><ul>{group.items.map((item) => <li key={item}>{item}</li>)}</ul></div>
            ))}
          </div>
        </div>
      </section>

      <section className="n-sec n-cost" id="support">
        <div className="n-w">
          <h2>After it is live</h2>
          <p className="n-in">Support is optional. Your website keeps running whether or not you take it.</p>
          <Levels list={supportLevels} />
        </div>
      </section>

      <Questions />
      <ClosingBand
        page="plan"
        heading="Want a real quotation?"
        body="Send your plan, or just describe the business. You get a written scope with every outside cost named."
      />
    </>
  );
}
