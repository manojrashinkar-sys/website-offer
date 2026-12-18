import { useEffect } from 'react';
import { trackEvent } from '../../analytics';
import { pages, work, workNote } from '../../content/communityContent';
import { useCommunityMeta } from '../useCommunityMeta';
import { ClosingBand, PageTop } from '../Actions';
import { ProjectLink, ScrollingSite } from '../demos/ScrollingSite';

export default function WorkPage() {
  useCommunityMeta('work');
  useEffect(() => { trackEvent('community_page_view', { page: 'work' }); }, []);

  return (
    <>
      <PageTop heading={pages.work.heading} lead={pages.work.lead} />

      {work.map((item) => (
        <section className={`n-case n-case-${item.key}`} key={item.key}>
          <div className="n-w">
            <div className="n-casehead">
              <div>
                <h2>{item.name}</h2>
                <p>{item.sector}</p>
              </div>
              <span>{item.status === 'preview' ? 'In review' : 'Live website'}</span>
            </div>
            <div className="n-devices">
              <ScrollingSite item={item} />
              <div className="n-phone">
                <img
                  src={`/images/work/${item.key}-phone.webp`} width={390} height={844}
                  loading="lazy" decoding="async" alt={`${item.name} on a phone`}
                />
              </div>
            </div>
            <div className="n-casefoot">
              <ul>{item.highlights.map((line) => <li key={line}>{line}</li>)}</ul>
              <ProjectLink item={item} />
            </div>
          </div>
        </section>
      ))}

      <section className="n-sec n-more">
        <div className="n-w">
          <h2>Awaiting client permission</h2>
          <p>{workNote}</p>
        </div>
      </section>

      <ClosingBand
        page="work"
        heading="Want to see something closer to your sector?"
        body="Ask. We will tell you honestly what we can show, what we cannot, and why."
      />
    </>
  );
}
