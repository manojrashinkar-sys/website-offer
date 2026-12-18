import { useEffect } from 'react';
import { trackEvent } from '../../analytics';
import {
  aboutStory, commitments, pages, serviceAreas, values, whoWeServe,
} from '../../content/communityContent';
import { useCommunityMeta } from '../useCommunityMeta';
import { ClosingBand, PageTop } from '../Actions';
import { OwnerDemo } from '../demos/LabDemos';

export default function AboutPage() {
  useCommunityMeta('about');
  useEffect(() => { trackEvent('community_page_view', { page: 'about' }); }, []);

  return (
    <>
      <PageTop heading={pages.about.heading} lead={pages.about.lead} />

      <section className="n-sec">
        <div className="n-w n-story">
          <h2>Why we do this</h2>
          <div>{aboutStory.map((paragraph) => <p key={paragraph.slice(0, 24)}>{paragraph}</p>)}</div>
        </div>
      </section>

      <section className="n-sec n-keys">
        <div className="n-w n-keysgrid">
          <div>
            <h2>Who holds the keys?</h2>
            <p>Most website trouble starts here. Switch between the two and see the difference.</p>
          </div>
          <OwnerDemo />
        </div>
      </section>

      <section className="n-sec">
        <div className="n-w">
          <h2>What we hold to</h2>
          <dl className="n-values">
            {values.map((value) => (
              <div key={value.title}><dt>{value.title}</dt><dd>{value.body}</dd></div>
            ))}
          </dl>
        </div>
      </section>

      <section className="n-sec n-serve">
        <div className="n-w n-keysgrid">
          <div>
            <h2>Who we usually work with</h2>
            <ul>{whoWeServe.map((item) => <li key={item}>{item}</li>)}</ul>
          </div>
          <div>
            <h2>{serviceAreas.heading}</h2>
            <p className="n-places">{serviceAreas.places.join(', ')}</p>
            <p>{serviceAreas.body}</p>
          </div>
        </div>
      </section>

      <section className="n-sec">
        <div className="n-w n-story">
          <h2>Said plainly, before you ask</h2>
          <ul className="n-plain">{commitments.map((item) => <li key={item}>{item}</li>)}</ul>
        </div>
      </section>

      <ClosingBand
        page="about"
        heading="Still deciding whether we are a fit?"
        body="Describe your situation and get an honest read on it, including if the answer is no."
      />
    </>
  );
}
