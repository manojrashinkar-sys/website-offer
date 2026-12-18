// Planning, cost and support copy for the Web Services site.
//
// This took over from two earlier pages: the introductory offer and the
// development roadmap. No prices appear here on purpose. A quotation follows a
// scope discussion, and an invented figure helps nobody.

export interface BusinessType {
  label: string;
  why: string;
  pages: string[];
  features: string[];
  action: string;
}

export const businessTypes: BusinessType[] = [
  {
    label: 'Manufacturer',
    why: 'Buyers can check your capability, capacity and certifications before they call, so the enquiries you get are better informed.',
    pages: ['Company profile', 'Products', 'Industries served', 'Certifications', 'Plant gallery'],
    features: ['Enquiry form', 'WhatsApp button', 'Google Maps', 'Basic SEO'],
    action: 'Request a quotation',
  },
  {
    label: 'Service provider',
    why: 'Your services, areas and way of working are explained once, instead of being typed again in every WhatsApp chat.',
    pages: ['Services', 'How we work', 'Service areas', 'Gallery'],
    features: ['WhatsApp button', 'Click to call', 'Google Maps', 'Basic SEO'],
    action: 'Book a visit',
  },
  {
    label: 'Consultant or CA',
    why: 'A credible profile gives a client a reason to trust your expertise before the first meeting.',
    pages: ['Expertise', 'Services', 'Case studies', 'About you'],
    features: ['Appointment request', 'WhatsApp button', 'Email link', 'Basic SEO'],
    action: 'Book a consultation',
  },
  {
    label: 'Shop or retailer',
    why: 'Customers can see what you stock and find the shop before they visit.',
    pages: ['Product range', 'Offers', 'About', 'Find the shop'],
    features: ['Product gallery', 'WhatsApp enquiry', 'Google Maps', 'Social links'],
    action: 'Ask about availability',
  },
  {
    label: 'Restaurant or café',
    why: 'The menu, timings and location are there the moment someone looks, and a table is one tap away.',
    pages: ['Menu', 'Gallery', 'Timings', 'Location'],
    features: ['WhatsApp booking', 'Click to call', 'Google Maps', 'Social links'],
    action: 'Reserve a table',
  },
  {
    label: 'Construction or real estate',
    why: 'Completed projects, shown properly, do the convincing before the first call.',
    pages: ['Projects', 'Services', 'Certifications', 'About'],
    features: ['Project gallery', 'Enquiry form', 'WhatsApp button', 'Google Maps'],
    action: 'Request project details',
  },
  {
    label: 'Doctor or clinic',
    why: 'Patients can check treatments, timings and location without a phone call, and ask for an appointment directly.',
    pages: ['About the doctor', 'Treatments', 'Timings', 'Location'],
    features: ['Appointment request', 'Click to call', 'WhatsApp button', 'Google Maps'],
    action: 'Request an appointment',
  },
  {
    label: 'Startup',
    why: 'A clear product story helps with customers, hiring and investors, and can grow into an application later.',
    pages: ['Product', 'How it works', 'Plans', 'About'],
    features: ['Enquiry form', 'Waitlist', 'Basic SEO', 'Visitor statistics'],
    action: 'Request a demo',
  },
];

/** The enquiry form's category list. The API stores these as plain text. */
export const categoryOptions = [
  'Manufacturers', 'Consultants', 'Doctors & Clinics', 'Chartered Accountants', 'Local Shops',
  'Service Providers', 'Restaurants', 'Construction & Real Estate', 'Coaches', 'Startups', 'Small Businesses',
];

export interface Need {
  label: string;
  /** Adds a page to the plan. */
  page?: string;
  /** Adds a feature to the plan. */
  feature: string;
  /** Needs a server and a database, so the plan becomes a web application. */
  app?: boolean;
  /** A charge from another company that this brings with it. */
  charge?: string;
}

export const needs: Need[] = [
  { label: 'A searchable catalogue', page: 'Catalogue', feature: 'Search and filters' },
  { label: 'More than one language', feature: 'Language switch' },
  { label: 'Bookings on WhatsApp', page: 'Book', feature: 'Day and time picker' },
  { label: 'Email on our own domain', feature: 'Business email', charge: 'Business email' },
  { label: 'Update it ourselves', feature: 'Admin panel', app: true },
  { label: 'Customer accounts', page: 'Customer login', feature: 'Secure accounts', app: true },
  { label: 'Online payments', page: 'Checkout', feature: 'Payment gateway', app: true, charge: 'Payment gateway charges' },
  { label: 'Staff dashboard and reports', page: 'Dashboard', feature: 'Records and reports', app: true },
];

export interface Level {
  title: string;
  price: string;
  body: string;
  points: string[];
}

export const costLevels: Level[] = [
  {
    title: 'Business profile website',
    price: 'Fixed quotation in writing',
    body: 'For consultants, local businesses, service providers and company profiles.',
    points: ['Home, about, services and contact', 'WhatsApp, call, maps and enquiry form', 'Phone-first design, basic SEO and SSL'],
  },
  {
    title: 'Professional business website',
    price: 'Quotation based on scope',
    body: 'For businesses that need more pages, or a proper product catalogue.',
    points: ['Product catalogue and custom sections', 'More than one language', 'Deeper SEO and extra integrations'],
  },
  {
    title: 'Web application',
    price: 'Written technical and commercial proposal',
    body: 'For businesses that want to run part of their work online.',
    points: ['Logins, admin panel and dashboards', 'Database, payments and APIs', 'Backups, security and monitoring'],
  },
];

/** What a client is paying for, said before they ask for a price. */
export const quotation = {
  heading: 'What your quotation covers',
  body:
    'One written document, agreed before work starts. It names the work, the price and the dates, so ' +
    'nothing is added later without your approval.',
  terms: [
    'Every page and feature listed by name, with what each one does.',
    'Design made for your business, tested on phones, tablets and computers.',
    'Speed, search and sharing set up properly, not left for later.',
    'Domain, hosting and source code ownership stated in writing.',
    'Every outside cost named, so you know the full amount you will spend.',
    'Launch, handover and guidance for the people who will use it.',
  ],
};

export const outsideCharges: { when: string; items: string[] }[] = [
  { when: 'Almost every website', items: ['Domain registration', 'Domain renewal each year'] },
  { when: 'Only if you want it', items: ['Business email', 'Licensed images and premium fonts', 'SMS or WhatsApp Business API', 'Ongoing maintenance'] },
  { when: 'Only for applications', items: ['Server or cloud hosting', 'Database and storage', 'Payment gateway charges', 'Backups and monitoring'] },
];

export const supportLevels: Level[] = [
  {
    title: 'Essential support',
    price: 'Monthly, optional',
    body: 'For a website that rarely changes.',
    points: ['Small text and contact changes', 'Image replacement', 'Link corrections', 'Basic technical help'],
  },
  {
    title: 'Website management',
    price: 'Monthly or yearly, optional',
    body: 'For a website that should keep moving with the business.',
    points: ['Regular content updates', 'New sections', 'SEO and speed checks', 'Hosting and DNS help'],
  },
  {
    title: 'Application maintenance',
    price: 'Custom quotation',
    body: 'For systems your team or customers depend on.',
    points: ['Server and backend updates', 'Database backups', 'Security updates and monitoring', 'Error investigation and upgrades'],
  },
];

/* ---------------- Process page ---------------- */

export interface Stop {
  title: string;
  owner: string;
  plain: string;
  note: string;
}

export const websitePath: Stop[] = [
  { title: 'Your customer', owner: 'Anyone, on any phone', plain: 'They tap a link or type your address.', note: 'Nothing to install. It opens in the browser they already use.' },
  { title: 'Your domain', owner: 'Owned by you', plain: 'The address, such as yourbusiness.in, says where the website lives.', note: 'Buy it from any registrar, in your own account. GoDaddy and Namecheap both work.' },
  { title: 'Hosting', owner: 'Set up in your name', plain: 'Sends the page quickly and securely, from a location near the customer.', note: 'Managed hosting such as Vercel includes SSL and needs no server of your own.' },
  { title: 'Website code', owner: 'Ownership agreed in writing', plain: 'The pages themselves, kept in a private repository with full history.', note: 'It uses standard technology, so another developer could take it forward.' },
];

export const applicationPath: Stop[] = [
  ...websitePath,
  { title: 'Server', owner: 'Paid by you, run as agreed', plain: 'Checks logins, applies your rules and handles orders.', note: 'Added only when a project truly needs one.' },
  { title: 'Database', owner: 'Your data', plain: 'Keeps customers, orders and records safe and searchable.', note: 'Backed up on a schedule that is agreed before launch.' },
];

export const readyGroups: { title: string; items: string[] }[] = [
  { title: 'Business', items: ['Business name and description', 'Services or products', 'Who your customers are', 'Working hours and areas'] },
  { title: 'Contact', items: ['Phone and WhatsApp number', 'Email address', 'Address and map location', 'Social media links'] },
  { title: 'Brand', items: ['Logo', 'Brand colours', 'Brochure or catalogue'] },
  { title: 'Content', items: ['Photographs', 'About the business', 'Product or service details', 'Certificates or awards'] },
  { title: 'Technical', items: ['Domain name, if you own one', 'Existing website, if any'] },
];

/* ---------------- Questions ---------------- */

export interface Question { topic: string; q: string; a: string }

export const questionTopics = ['Cost', 'Ownership', 'Domain and hosting', 'Building it', 'After launch'];

export const questions: Question[] = [
  { topic: 'Cost', q: 'What am I paying for?', a: 'Planning, design, writing, development, testing and launch, all made for your business. The quotation lists each part, so you can see what every rupee goes towards.' },
  { topic: 'Cost', q: 'Is the price fixed?', a: 'Yes, for the scope written in the quotation. If you ask for something new later, it is quoted separately and starts only after you approve it.' },
  { topic: 'Cost', q: 'Who pays for the domain and hosting?', a: 'You do, directly to those companies. Paying them yourself is what keeps ownership clearly with you. We name each cost before you agree.' },
  { topic: 'Cost', q: 'Why is there no price list?', a: 'Because no two projects involve the same work. Pages, content, features and integrations decide the cost, so a quotation follows a short conversation about scope.' },
  { topic: 'Ownership', q: 'Who owns the domain?', a: 'You do. It is registered in your name, in your own account, and it stays that way.' },
  { topic: 'Ownership', q: 'Who owns the hosting account?', a: 'It can be yours, and we recommend that. We are then added only to the one project that needs to be deployed.' },
  { topic: 'Ownership', q: 'Who owns the source code?', a: 'That is settled in writing as part of the agreed scope, so there is no doubt about it later.' },
  { topic: 'Ownership', q: 'Can I move to another developer later?', a: 'Yes. The code is in a standard repository and uses standard technology, so another developer can take it forward.' },
  { topic: 'Ownership', q: 'Will you need my passwords?', a: 'No. Please do not share permanent passwords. Delegated access, or a DNS change you make yourself, is enough.' },
  { topic: 'Domain and hosting', q: 'Where should I buy the domain?', a: 'Anywhere you like. GoDaddy, Namecheap and other registrars all work, and the hosting can come from a different company.' },
  { topic: 'Domain and hosting', q: 'Do I need the registrar’s hosting plan too?', a: 'Usually not. You need only the domain from them. The hosting plan they offer is a separate product you can skip.' },
  { topic: 'Domain and hosting', q: 'Do I need a server?', a: 'Not for a normal business website. A server makes sense when the project needs logins, a database or payments.' },
  { topic: 'Domain and hosting', q: 'Is SSL included?', a: 'Yes. Managed hosting issues and renews the certificate, so the website always loads over https.' },
  { topic: 'Domain and hosting', q: 'Can I change hosting later?', a: 'Yes. Because you own the domain, moving to another compatible provider is a settings change, not a rebuild.' },
  { topic: 'Domain and hosting', q: 'Can we have email on our own domain?', a: 'Yes. It can be set up with a provider you choose. The mailbox subscription is paid by you.' },
  { topic: 'Building it', q: 'How long does it take?', a: 'A standard business website usually takes one to three weeks after the content is received. How quickly content and feedback arrive makes the biggest difference.' },
  { topic: 'Building it', q: 'Will it work on mobile?', a: 'Yes. It is designed for phones first, then tested on phones, tablets and computers before launch.' },
  { topic: 'Building it', q: 'Can WhatsApp and Google Maps be connected?', a: 'Yes. A WhatsApp button can open a chat with the message already written, and your location can be shown on a map with directions.' },
  { topic: 'Building it', q: 'Can I ask for advanced features?', a: 'Yes. Online selling, payments, bookings, dashboards and logins can all be built. They are quoted separately.' },
  { topic: 'Building it', q: 'Does every website use the same technology?', a: 'No. It is chosen for each project, based on what the website has to do, its traffic, its budget and its plans to grow.' },
  { topic: 'After launch', q: 'What happens after launch?', a: 'You get a handover, confirmation of what you own, and guidance on updates and backups.' },
  { topic: 'After launch', q: 'Is maintenance compulsory?', a: 'No. It is optional and agreed separately. The website keeps running whether or not you take it.' },
  { topic: 'After launch', q: 'Can the website grow later?', a: 'Yes. New pages and sections can be added, and later an admin panel or an application, as the business grows.' },
];
