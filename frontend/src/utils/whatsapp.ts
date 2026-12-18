import { config } from '../config';
import { trMessage } from '../i18n/core';

// Builds wa.me click-to-chat links with a correctly URL-encoded message.
// The message is in the language the visitor is reading.
// Only information the visitor themselves typed is ever placed in the URL.

export function whatsappLink(message: string): string {
  const number = config.whatsappNumber.replace(/\D/g, '');
  return `https://wa.me/${number}?text=${encodeURIComponent(trMessage(message))}`;
}

export function generalEnquiryMessage(): string {
  return (
    'Hello, I visited the Web Services site and want to ' +
    'discuss a website for my business.'
  );
}

export function postSubmissionMessage(details: {
  reference?: string;
  name: string;
  businessName: string;
  category: string;
  city: string;
}): string {
  const lines = ['Hello, I submitted a website-development enquiry.', ''];
  if (details.reference) lines.push(`Enquiry Reference: ${details.reference}`);
  lines.push(
    `Name: ${details.name}`,
    `Business: ${details.businessName}`,
    `Category: ${details.category}`,
    `City: ${details.city}`,
    '',
    'I would like to discuss the next steps.',
  );
  return lines.join('\n');
}
