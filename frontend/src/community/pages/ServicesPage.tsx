import { useEffect, type ComponentType } from 'react';
import { trackEvent } from '../../analytics';
import { capabilities, capabilityDetail, pages } from '../../content/communityContent';
import { useCommunityMeta } from '../useCommunityMeta';
import { ClosingBand, PageTop } from '../Actions';
import Dashboard from '../demos/Dashboard';
import { BookingDemo, CatalogueDemo, OwnerDemo, RescueDemo } from '../demos/LabDemos';

/** Each service is shown working, beside what it includes. */
const DEMOS: Record<string, ComponentType> = {
  'Business websites': CatalogueDemo,
  'Web applications': Dashboard,
  'Redesign and rescue': RescueDemo,
  'Social and messaging integration': BookingDemo,
  'Domain, hosting and launch': OwnerDemo,
};

export default function ServicesPage() {
  useCommunityMeta('services');
  useEffect(() => { trackEvent('community_page_view', { page: 'services' }); }, []);

  return (
    <>
      <PageTop heading={pages.services.heading} lead={pages.services.lead}>
        <ul className="n-jump">
          {capabilities.map((item) => <li key={item.title}><a href={`#${item.icon}`}>{item.title}</a></li>)}
        </ul>
      </PageTop>

      {capabilities.map((item) => {
        const Demo = DEMOS[item.title];
        const detail = capabilityDetail[item.title];
        return (
          <section className="n-sec n-service" id={item.icon} key={item.title}>
            <div className="n-w">
              <div className="n-servicehead">
                <h2>{item.title}</h2>
                <p>{item.summary}</p>
              </div>
              {Demo && <div className="n-demo"><Demo /></div>}
              <div className="n-facts">
                <div>
                  <h3>What it includes</h3>
                  <ul>{item.points.map((point) => <li key={point}>{point}</li>)}</ul>
                </div>
                {detail && (
                  <>
                    <div><h3>Who it suits</h3><p>{detail.suits}</p></div>
                    <div><h3>Worth knowing</h3><p>{detail.note}</p></div>
                  </>
                )}
              </div>
            </div>
          </section>
        );
      })}

      <ClosingBand
        page="services"
        heading="Not sure which one you need?"
        body="That is the normal starting point. Describe the business and what is not working, and the answer usually settles itself in one conversation."
      />
    </>
  );
}
