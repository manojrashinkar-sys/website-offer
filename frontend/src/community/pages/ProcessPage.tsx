import { useEffect } from 'react';
import { trackEvent } from '../../analytics';
import { pages, processNote } from '../../content/communityContent';
import { useCommunityMeta } from '../useCommunityMeta';
import { ClosingBand, PageTop } from '../Actions';
import BuildTimeline from '../demos/BuildTimeline';
import PathMap from '../demos/PathMap';
import ReadyList from '../demos/ReadyList';

export default function ProcessPage() {
  useCommunityMeta('process');
  useEffect(() => { trackEvent('community_page_view', { page: 'process' }); }, []);

  return (
    <>
      <PageTop heading={pages.process.heading} lead="Scroll, and watch a website come together. You know what is happening at each stage, and what is needed from you before it moves on." />
      <BuildTimeline />
      <ReadyList />
      <PathMap />
      <section className="n-sec n-more">
        <div className="n-w">
          <h2>How long does it take?</h2>
          <p>{processNote}</p>
        </div>
      </section>
      <ClosingBand
        page="process"
        heading="Ready for stage one?"
        body="It is only a conversation. Tell us what the business does and what is not working today."
      />
    </>
  );
}
