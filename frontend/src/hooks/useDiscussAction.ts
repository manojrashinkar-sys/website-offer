import { useLocation, useNavigate } from 'react-router-dom';
import { trackEvent } from '../analytics';
import { communityPath } from '../community/routing';
import { scrollToSection } from '../utils/scroll';

// "Discuss a Project" is the same action everywhere: get the visitor to the
// enquiry form on the Contact page and scroll it into view.
export function useDiscussAction(placement: string) {
  const navigate = useNavigate();
  const location = useLocation();

  return () => {
    trackEvent('promo_apply_click', { placement });
    const target = communityPath('contact');
    if (location.pathname === target) {
      scrollToSection('enquiry');
      return;
    }
    navigate(target, { state: { scrollTo: 'enquiry' } });
  };
}
