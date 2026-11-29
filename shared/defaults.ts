import type { SiteContent } from './types';

/**
 * Built-in content. Used when VITE_API_URL is not set, and as a per-field
 * fallback for anything the CMS doesn't return. Taken from the current
 * ct.centralgospel.com site.
 */
export const defaults: SiteContent = {
  settings: {
    churchName: 'Christ Temple',
    parentName: 'International Central Gospel Church',
    shortTag: 'ICGC · Accra',
    logo: '/logo.png',
    liveStreamUrl: 'https://christtemple.online.church/',
    connectUrl: 'https://ct.centralgospel.com/letsconnect/',
  },

  hero: {
    badge: 'International Central Gospel Church',
    title: 'Christ Temple',
    slogan: 'Raising Leaders. Shaping Vision.',
    description:
      'A house of God on Teshie Bush Road, Accra — committed to making the lives of our people better than before they came to church, and to influencing society through Christ in our homes, workplaces and schools.',
    backgroundImage:
      'https://ct.centralgospel.com/wp-content/uploads/slider/cache/b06389121e7f633631389cbcfa769efc/WhatsApp-Image-2026-06-08-at-12.28.59.jpg',
    primaryCtaText: 'Plan Your Visit',
    secondaryCtaText: 'Watch Online',
    stats: [
      { value: '1984', label: 'Since' },
      { value: '3', label: 'Weekly Gatherings' },
      { value: 'Global', label: 'Ministry Reach' },
    ],
  },

  pillars: [
    {
      id: 'leaders', name: 'Raising Leaders', icon: 'Crown',
      description: 'We equip men and women to lead with excellence and integrity — in the church, in business, in public service and in their families.',
      scripture: 'And they continued stedfastly in the apostles’ doctrine and fellowship, and in breaking of bread, and in prayers.',
      reference: 'Acts 2:42 (KJV)',
    },
    {
      id: 'vision', name: 'Shaping Vision', icon: 'Eye',
      description: 'We redirect perception and behaviour toward the Word of God, so that every member sees their life, work and future through God’s purpose.',
      scripture: 'And there is hope in thine end, saith the LORD, that thy children shall come again to their own border.',
      reference: 'Jeremiah 31:17 (KJV)',
    },
    {
      id: 'society', name: 'Influencing Society', icon: 'Globe',
      description: 'Through Christ, we carry a Word-based outlook into our communities, workplaces and schools to transform them for good.',
      scripture: 'Ye are the light of the world. A city that is set on an hill cannot be hid.',
      reference: 'Matthew 5:14 (KJV)',
    },
    {
      id: 'model', name: 'Model Believers', icon: 'ShieldCheck',
      description: 'We develop members and congregations that reflect the pattern of the New Testament church — devoted, generous and Spirit-led.',
      scripture: 'Then they that gladly received his word were baptized: and the same day there were added unto them about three thousand souls.',
      reference: 'Acts 2:41 (KJV)',
    },
    {
      id: 'equip', name: 'Training & Equipping', icon: 'BookOpen',
      description: 'Everyone who joins the church is prepared and equipped for service, using their gifts to build up the body of Christ.',
      scripture: 'For the perfecting of the saints, for the work of the ministry, for the edifying of the body of Christ.',
      reference: 'Ephesians 4:12 (KJV)',
    },
    {
      id: 'character', name: 'Christ-like Character', icon: 'Heart',
      description: 'We help members grow into spiritual maturity and display the character of Christ in everyday life.',
      scripture: 'Till we all come in the unity of the faith… unto the measure of the stature of the fulness of Christ.',
      reference: 'Ephesians 4:13 (KJV)',
    },
  ],

  timeline: [
    { id: 't1', year: '1984', title: 'The Beginning', icon: 'Sprout',
      description: 'Inaugurated on 26 February in Accra, when about twenty people first met in a small classroom.' },
    { id: 't2', year: '1986', title: 'A Growing Family', icon: 'Users',
      description: 'With around 180 adults attending, the church moved into the Baden Powell Memorial Hall — home for a decade.' },
    { id: 't3', year: '1988', title: 'Raising Leaders', icon: 'GraduationCap',
      description: 'A ministerial institute was founded — today Central University — alongside the Central Aid scholarship scheme.' },
    { id: 't4', year: 'Today', title: 'Christ Temple', icon: 'Globe',
      description: 'Part of a family of churches planted across Ghana and beyond, worshipping on Teshie Bush Road.' },
  ],

  services: [
    { id: 'sun', day: 'Every Sunday', name: 'Sunday Services', icon: 'Sun',
      slots: [{ label: 'First Service', time: '7:30 – 9:00 AM' }, { label: 'Second Service', time: '10:00 – 11:30 AM' }] },
    { id: 'tue', day: 'Every Tuesday', name: 'Tuesday Service', icon: 'BookOpen',
      slots: [{ label: 'Midweek Service', time: '6:00 – 8:00 PM' }] },
    { id: 'com', day: 'Last Tuesday Monthly', name: 'Communion Service', icon: 'Wine',
      slots: [{ label: 'Communion', time: '6:00 – 8:00 PM' }] },
  ],

  events: [],

  resources: [
    { id: 'r1', title: '10-Year Development Plan', icon: 'Target', ctaText: 'Download',
      description: 'Download a guide to plan your personal growth over the next decade.',
      url: 'https://ct.centralgospel.com/my10yearplan' },
    { id: 'r2', title: 'Declaration', icon: 'ScrollText', ctaText: 'View PDF',
      description: 'Read and speak this year’s declaration over your life and family.',
      url: 'https://ct.centralgospel.com/wp-content/uploads/2025/01/JESUS-DECLARATION-2025-2.pdf' },
    { id: 'r3', title: 'Let’s Connect', icon: 'HeartHandshake', ctaText: 'Connect',
      description: 'New here? Share your details and our team will reach out to you.',
      url: 'https://ct.centralgospel.com/letsconnect/' },
    { id: 'r4', title: 'First Steps in Christ', icon: 'Footprints', ctaText: 'Read Guide',
      description: 'A simple guide for anyone beginning their journey of faith.',
      url: 'https://ct.centralgospel.com/wp-content/uploads/2024/10/First-Steps-in-Christ-Portrait.pdf' },
    { id: 'r5', title: 'Testimonies', icon: 'Sparkles', ctaText: 'Share Yours',
      description: 'Share what God has done in your life and encourage others.',
      url: 'https://ct.centralgospel.com/testimony' },
    { id: 'r6', title: 'Prayer Request', icon: 'HandHeart', ctaText: 'Request Prayer',
      description: 'Let us stand with you in prayer. Send us your request.',
      url: 'https://ct.centralgospel.com/prayer-request/' },
  ],

  watch: {
    youtubeEmbedUrl: 'https://www.youtube.com/embed/nfl4etbz-UI?list=PLeHM3WOXUY3VGjRL-BUbFVltjAiLuX-Hu',
    youtubeChannelUrl: 'https://www.youtube.com/channel/UCsIMu4G7paLkhDVl9bql8NQ',
    heading: 'Church From Anywhere',
    description: 'Watch our services live on your phone, tablet or smart TV. Catch up on messages and Word to Go on our YouTube channel.',
  },

  give: {
    heading: 'Honour God With Your Giving',
    description: 'Give your tithes, offerings, pledges and donations securely online. Your generosity helps us raise leaders, shape vision and influence society through Christ.',
    giveUrl: 'https://ct.centralgospel.com/give/',
    methods: [
      { name: 'VISA', detail: 'Debit & credit cards', icon: 'CreditCard' },
      { name: 'MasterCard', detail: 'Debit & credit cards', icon: 'CreditCard' },
      { name: 'Mobile Money', detail: 'All Ghana networks', icon: 'Smartphone' },
    ],
  },

  contact: {
    address: ['ICGC Christ Temple', 'Teshie Bush Road, Accra, Ghana'],
    postal: ['P.O. Box AN 7933', 'Accra-North, Ghana'],
    phones: ['+233 552 010 444', '+233 552 010 333'],
    email: 'icgc@centralgospel.com',
  },

  socials: [
    { platform: 'facebook', label: 'Facebook', url: 'https://www.facebook.com/icgcchristtemple' },
    { platform: 'youtube', label: 'YouTube', url: 'https://www.youtube.com/channel/UCsIMu4G7paLkhDVl9bql8NQ' },
    { platform: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/mensa.otabil' },
    { platform: 'x', label: 'X / Twitter', url: 'https://www.twitter.com/mensaotabil' },
  ],

  familyLinks: [
    { label: 'Mensa Otabil', url: 'https://ct.centralgospel.com/mensa-otabil/' },
    { label: 'ICGC Head Office', url: 'https://icgcheadoffice.com/' },
    { label: 'Central University', url: 'http://central.edu.gh/' },
    { label: 'Central Aid', url: 'https://centralaid.org/' },
    { label: 'Altar Bookshop', url: 'http://www.altarbookshop.com/' },
  ],

  legalLinks: [
    { label: 'Privacy Policy', url: 'http://agreement.icgcheadoffice.com/' },
    { label: 'Terms & Conditions', url: '#' },
    { label: 'Refund Policy', url: '#' },
  ],
};
