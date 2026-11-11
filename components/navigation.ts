export const docsRoutes = ['/guide', '/about'] as const;
export const workspaceRoutes: readonly string[] = [];

import {
  House,
  ClipboardPlus,
  ShieldCheck,
  MapPinned,
  Phone,
  HeartHandshake,
  ChartNoAxesCombined,
  Coins,
  FlaskConical,
  FolderOpen,
  ClipboardList,
  Contact,
  MessageSquare,
  Inbox,
  Users,
  FileCheck,
  BookOpen,
  UserRound,
  Shield,
  type LucideIcon
} from 'lucide-react';

export type NavItem = {
  href: string;
  en: string;
  bn: string;
  icon: LucideIcon;
};

export type NavGroup = {
  key: string;
  en: string;
  bn: string;
  items: NavItem[];
};

export const ALL_ROUTES = [
  '/',
  '/report',
  '/track',
  '/cases',
  '/map',
  '/dashboard',
  '/evidence',
  '/operations',
  '/organizations',
  '/ngo/tasks',
  '/ngo/contact',
  '/admin',
  '/admin/review',
  '/market-prices',
  '/sms',
  '/emergency',
  '/guide',
  '/about',
  '/settings',
  '/account',
  '/shared-reports',
  '/resources'
] as const;

export const communityPrimaryNav: NavItem[] = [
  { href: '/', en: 'Home', bn: 'হোম', icon: House },
  { href: '/report', en: 'Report a problem', bn: 'সমস্যা জানান', icon: ClipboardPlus },
  { href: '/track', en: 'Track report', bn: 'রিপোর্ট দেখুন', icon: ShieldCheck },
  { href: '/map', en: 'Crisis map', bn: 'সংকট মানচিত্র', icon: MapPinned },
  { href: '/emergency', en: 'Emergency contacts', bn: 'জরুরি যোগাযোগ', icon: Phone }
];

export const responderPrimaryNav: NavItem[] = [
  { href: '/', en: 'Home', bn: 'হোম', icon: House },
  { href: '/operations', en: 'Response desk', bn: 'সাড়া দেওয়ার ডেস্ক', icon: HeartHandshake },
  { href: '/map', en: 'Crisis map', bn: 'সংকট মানচিত্র', icon: MapPinned },
  { href: '/dashboard', en: 'Recovery planner', bn: 'পুনরুদ্ধার পরিকল্পনা', icon: ChartNoAxesCombined },
  { href: '/market-prices', en: 'Price guide', bn: 'দামের গাইড', icon: Coins }
];

export const responderToolGroups: NavGroup[] = [
  {
    key: 'plan',
    en: 'Plan & Research',
    bn: 'পরিকল্পনা ও গবেষণা',
    items: [
      { href: '/evidence', en: 'Evidence lab', bn: 'গবেষণা ফলাফল', icon: FlaskConical },
      { href: '/resources', en: 'Resources', bn: 'সরঞ্জাম', icon: FolderOpen },
      { href: '/about', en: 'Methodology', bn: 'পদ্ধতি ও তথ্য', icon: BookOpen }
    ]
  },
  {
    key: 'field',
    en: 'Field Operations',
    bn: 'মাঠপর্যায়ের কাজ',
    items: [
      { href: '/cases', en: 'Claim verified cases', bn: 'যাচাইকৃত রিপোর্ট গ্রহণ', icon: Inbox },
      { href: '/ngo/tasks', en: 'Responder workspace', bn: 'সাড়াদানকারীর কর্মক্ষেত্র', icon: ClipboardList },
      { href: '/ngo/contact', en: 'Authorized callbacks', bn: 'অনুমোদিত যোগাযোগ', icon: Contact }
    ]
  },
  {
    key: 'partners',
    en: 'Partners & Public',
    bn: 'সহযোগী ও ইনটেক',
    items: [
      { href: '/organizations', en: 'Partners & projects', bn: 'সহযোগী ও প্রকল্প', icon: Users },
      { href: '/shared-reports', en: 'Shared review', bn: 'শেয়ারড রিপোর্ট', icon: FileCheck },
      { href: '/sms', en: 'SMS desk', bn: 'SMS রিপোর্ট', icon: MessageSquare }
    ]
  },
  {
    key: 'admin',
    en: 'Administration',
    bn: 'প্রশাসন ও নিয়ন্ত্রণ',
    items: [
      { href: '/account', en: 'Organization account', bn: 'প্রতিষ্ঠানের অ্যাকাউন্ট', icon: UserRound },
      { href: '/admin', en: 'Administration', bn: 'প্রশাসন', icon: Shield },
      { href: '/admin/review', en: 'Admin review', bn: 'অ্যাডমিন যাচাই', icon: ShieldCheck }
    ]
  }
];
