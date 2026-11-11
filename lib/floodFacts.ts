/**
 * Key facts and figures from the 2026 floods in Bangladesh.
 * Source: UN Bangladesh SitRep #2 (23 Jul 2026)
 */

export interface FloodFactItem {
  id: string;
  value: number;
  displayValueEn: string;
  displayValueBn: string;
  unitEn?: string;
  unitBn?: string;
  labelEn: string;
  labelBn: string;
  iconName?: 'Users' | 'Home' | 'Heart' | 'Bath' | 'Droplets' | 'HeartHandshake';
  sourceEn?: string;
  sourceBn?: string;
}

export const floodHeroFact: FloodFactItem = {
  id: 'people_affected',
  value: 1280000,
  displayValueEn: '1.28 million',
  displayValueBn: '১২.৮ লাখ',
  unitEn: 'people',
  unitBn: 'মানুষ',
  labelEn: 'people affected in seven districts',
  labelBn: 'সাতটি জেলায় ক্ষতিগ্রস্ত মানুষ',
  iconName: 'Users'
};

export const floodAssistanceFact: FloodFactItem = {
  id: 'assistance_needed',
  value: 436000,
  displayValueEn: '436,000',
  displayValueBn: '৪৩৬,০০০',
  labelEn: 'people estimated to need assistance',
  labelBn: 'জরুরি সহায়তা প্রয়োজন এমন আনুমানিক মানুষ',
  iconName: 'HeartHandshake',
  sourceEn: 'UN Bangladesh SitRep #2, figures as of 22 Jul 2026',
  sourceBn: 'জাতিসংঘ বাংলাদেশ সিটরেপ #২, ২২ জুলাই ২০২৬ অনুযায়ী'
};

export const floodSubFacts: FloodFactItem[] = [
  {
    id: 'houses_damaged',
    value: 74479,
    displayValueEn: '74,479',
    displayValueBn: '৭৪,৪৭৯',
    labelEn: 'houses damaged or destroyed',
    labelBn: 'ক্ষতিগ্রস্ত বা বিধ্বংসী ঘরবাড়ি',
    iconName: 'Home'
  },
  {
    id: 'lives_lost',
    value: 59,
    displayValueEn: '59',
    displayValueBn: '৫৯',
    labelEn: 'deaths reported in the seven most affected districts',
    labelBn: 'সবচেয়ে ক্ষতিগ্রস্ত সাতটি জেলায় প্রাণহানি',
    iconName: 'Heart'
  },
  {
    id: 'latrines_affected',
    value: 36550,
    displayValueEn: '36,550',
    displayValueBn: '৩৬,৫৫০',
    labelEn: 'latrines fully or partially damaged',
    labelBn: 'সম্পূর্ণ বা আংশিক ক্ষতিগ্রস্ত শৌচাগার',
    iconName: 'Bath'
  },
  {
    id: 'water_points_damaged',
    value: 29076,
    displayValueEn: '29,076',
    displayValueBn: '২৯,০৭৬',
    labelEn: 'water points fully or partially damaged',
    labelBn: 'সম্পূর্ণ বা আংশিক ক্ষতিগ্রস্ত পানির উৎস',
    iconName: 'Droplets'
  }
];

export const floodContextLine = {
  en: 'Water and sanitation damage across 42 upazilas in 6 districts',
  bn: '৬ জেলার ৪২ উপজেলায় পানি ও স্যানিটেশনের ক্ষতি'
};

export const floodSourceInfo = {
  textEn: 'UN Bangladesh SitRep #2 (23 Jul 2026)',
  textBn: 'জাতিসংঘ বাংলাদেশ সিটরেপ #২ (২৩ জুলাই ২০২৬)',
  url: 'https://bangladesh.un.org/en/319868-bangladesh-situation-report-2-flash-flood-and-landslides-23-july-2026'
};
