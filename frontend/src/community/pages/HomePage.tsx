import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { trackEvent } from '../../analytics';
import { capabilities, serviceAreas, venture, work } from '../../content/communityContent';
import type { StructuredData } from '../../hooks/useDocumentMeta';
import { communityOrigin, communityPath } from '../routing';
import { useCommunityMeta } from '../useCommunityMeta';
import { ClosingBand } from '../Actions';
import HeroReveal from '../demos/HeroReveal';
import SiteBuilder from '../demos/SiteBuilder';
import SkillLab from '../demos/SkillLab';
import DeviceStage from '../demos/DeviceStage';
import SiteCheck from '../demos/SiteCheck';
import Layers from '../demos/Layers';
import Journey from '../demos/Journey';
import Icon from '../../components/Icon';

const structuredData: StructuredData[] = [
  {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: venture.branch,
    description: venture.intro,
    url: `${communityOrigin}/`,
    image: `${communityOrigin}/og-image.png`,
    serviceType: 'Website design, web application development and deployment',
    // Named places rather than a bare country code. These are the towns the
    // delivered projects are in, which is what local search actually matches.
    areaServed: [
      ...serviceAreas.places.map((name) => ({ '@type': 'City', name })),
      { '@type': 'AdministrativeArea', name: serviceAreas.region },
    ],
  },
  {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Published client projects',
    itemListElement: work.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: { '@type': 'WebSite', name: item.name, url: item.url, description: item.sector },
    })),
  },
];

export default function HomePage() {
  useCommunityMeta('home', structuredData);
  useEffect(() => { trackEvent('community_page_view', { page: 'home' }); }, []);

  return (
    <>
      <HeroReveal />
      <SiteBuilder />
      <DeviceStage />
      <SiteCheck />
      <Layers />
      <Journey />
      <SkillLab />

      <section className="n-sec n-svc">
        <div className="n-w">
          <h2>What we build</h2>
          <ul>
            {capabilities.map((item) => (
              <li key={item.title}>
                <Link to={communityPath('services')}>
                  <h3>{item.title}</h3>
                  <p>{item.summary}</p>
                  <Icon name="arrow-right" size={28} />
                </Link>
              </li>
            ))}
          </ul>
          <div className="n-acts"><Link className="n-btn" to={communityPath('plan')}>Plan your website</Link></div>
        </div>
      </section>

      <ClosingBand
        page="home"
        heading="What should we build for you?"
        body="Describe the business in a few lines. You get a straight answer from the developer, not a sales call."
      />
    </>
  );
}
