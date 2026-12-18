import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { config } from '../../config';
import { scrollToSection } from '../../utils/scroll';
import { trackEvent } from '../../analytics';
import { contactExpect, contactHelpful, pages } from '../../content/communityContent';
import type { EnquiryResult } from '../../api/enquiry';
import { whatsappLink } from '../../utils/whatsapp';
import { useCommunityMeta } from '../useCommunityMeta';
import { intro } from '../messages';
import { PageTop } from '../Actions';
import Icon from '../../components/Icon';
import EnquiryForm from '../../components/EnquiryForm';
import SuccessModal from '../../components/SuccessModal';

type Applicant = { name: string; businessName: string; category: string; city: string };

export default function ContactPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [result, setResult] = useState<EnquiryResult | null>(null);
  // Starts blank rather than null: SuccessModal always reads these fields, and
  // an empty string renders as nothing while null would throw.
  const [applicant, setApplicant] = useState<Applicant>(
    { name: '', businessName: '', category: '', city: '' },
  );

  const { state } = useLocation();

  // Arrivals from a "Discuss a Project" button carry the section they were
  // promised. Scrolled after mount, on the next frame, because the form is
  // below sections that have to lay out first or the target moves.
  useEffect(() => {
    const target = (state as { scrollTo?: string } | null)?.scrollTo;
    if (!target) return;
    const frame = requestAnimationFrame(() => scrollToSection(target));
    return () => cancelAnimationFrame(frame);
  }, [state]);

  useCommunityMeta('contact');
  useEffect(() => { trackEvent('community_page_view', { page: 'contact' }); }, []);

  return (
    <>
      <PageTop heading={pages.contact.heading} lead={pages.contact.lead}>
        <h2 className="n-sr">Reach us directly</h2>
        <div className="n-routes">
          {config.whatsappNumber && (
            <a
              href={whatsappLink(intro('contact'))} target="_blank" rel="noopener noreferrer"
              onClick={() => trackEvent('promo_whatsapp_click', { placement: 'community_contact' })}
            >
              <Icon name="chat" size={26} /><strong>WhatsApp</strong><span>Usually the quickest reply</span>
            </a>
          )}
          {config.contactPhone && (
            <a href={`tel:${config.contactPhone}`} onClick={() => trackEvent('phone_click', { placement: 'community_contact' })}>
              <Icon name="phone" size={26} /><strong>Call</strong><span>{config.contactPhone}</span>
            </a>
          )}
          {config.contactEmail && (
            <a href={`mailto:${config.contactEmail}`}>
              <Icon name="mail" size={26} /><strong>Email</strong><span>{config.contactEmail}</span>
            </a>
          )}
        </div>
      </PageTop>

      <EnquiryForm
        heading="Tell us about the business"
        lead="Only the marked fields are needed. A developer reads every enquiry and replies in person."
        note="Sending this does not commit you to anything."
        onSuccess={(enquiryResult, applicantDetails) => {
          setResult(enquiryResult);
          setApplicant(applicantDetails);
          setModalOpen(true);
        }}
      />

      <section className="n-sec n-serve">
        <div className="n-w n-keysgrid">
          <div><h2>What to expect</h2><ul>{contactExpect.map((item) => <li key={item}>{item}</li>)}</ul></div>
          <div><h2>Useful to include</h2><ul>{contactHelpful.map((item) => <li key={item}>{item}</li>)}</ul></div>
        </div>
      </section>

      <SuccessModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        reference={result?.reference_number}
        applicant={applicant}
        note="Work begins only after the scope is agreed with you in writing."
      />
    </>
  );
}
