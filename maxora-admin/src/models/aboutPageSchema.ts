/**
 * Maxora Bangladesh - About Us Page Database Schema & Types
 * Target Database: PostgreSQL / MySQL / MongoDB / JSON Store / Firestore
 * Table/Collection: `about_page` or `site_settings`
 */

export interface FeatureCard {
  id?: string;
  title: string;
  description: string;
  icon: string; // Lucide icon name: 'ShieldCheck' | 'Truck' | 'Headphones' | 'Sparkles' | 'HeartHandshake' | 'Award'
  image_url?: string;
  badge?: string;
}

export interface ContactInfo {
  phone: string;
  email: string;
  address: string;
  whatsapp?: string;
  facebook?: string;
  working_hours?: string;
}

export interface AboutPageData {
  title: string;
  subtitle: string;
  brand_story: string; // Bangla Text
  mission?: string;
  vision?: string;
  features: FeatureCard[]; // 3 core feature value cards
  contact_info: ContactInfo;
  ceo_name: string;
  ceo_title: string;
  ceo_message: string;
  ceo_image_url: string;
  established_year?: string;
  happy_customers_count?: string;
  total_deliveries?: string;
  updated_at?: string;
}

export const defaultAboutPageData: AboutPageData = {
  title: "ম্যাক্সোরা বাংলাদেশ - প্রিমিয়াম লাইফস্টাইল",
  subtitle: "১০০% প্রিমিয়াম কোয়ালিটি লাইফস্টাইল পণ্য, দ্রুততম হোম ডেলিভারি ও শতভাগ গ্রাহক আস্থার অঙ্গীকার।",
  brand_story: `Maxora Bangladesh (maxorabd.com) was founded with a vision to make authentic, modern, and premium-quality lifestyle products and electronic gadgets accessible to smart shoppers across Bangladesh.\n\nWe believe successful e-commerce is about more than selling products—it is about building lasting trust and meaningful relationships with customers. That is why we source our products from verified manufacturers and trusted importers, and our team carefully inspects them before delivery.\n\nWith Cash on Delivery, affordable courier charges, and dependable after-sales support, we continuously work to provide an excellent shopping experience to customers throughout the country.`,
  mission: "বাংলাদেশের প্রতিটি ঘরে সেরা কোয়ালিটির গ্যাজেট ও লাইফস্টাইল পণ্য সাশ্রয়ী মূল্যে নিরাপদে পৌঁছে দেওয়া।",
  vision: "সততা, প্রিমিয়াম গ্রাহক সেবা ও আধুনিক প্রযুক্তির সমন্বয়ে দেশের শীর্ষস্থানীয় নির্ভরযোগ্য ই-কমার্স ব্র্যান্ড হওয়া।",
  features: [
    {
      id: "feature-1",
      title: "১০০% অরিজিনাল ও অথেন্টিক পণ্য",
      description: "কোনো নকল বা নিম্নমানের পণ্য নয়; প্রতিটি গ্যাজেটের নিখুঁত গুণগত মান ও কার্যকারিতা সরাসরি যাচাইকৃত।",
      icon: "ShieldCheck",
      badge: "গুণগত মান নিশ্চিত"
    },
    {
      id: "feature-2",
      title: "সারাদেশে সুপার ফাস্ট হোম ডেলিভারি",
      description: "ঢাকায় ২৪-৪৮ ঘণ্টায় এবং ঢাকার বাইরে সর্বোচ্চ ৩-৫ দিনে নির্ভরযোগ্য কুরিয়ারের মাধ্যমে ক্যাশ অন ডেলিভারি।",
      icon: "Truck",
      badge: "ক্যাশ অন ডেলিভারি"
    },
    {
      id: "feature-3",
      title: "২৪/৭ আন্তরিক কাস্টমার সাপোর্ট",
      description: "অর্ডার ট্র্যাকিং, প্রোডাক্ট গাইডেন্স কিংবা যেকোনো প্রয়োজনে আমাদের এক্সপার্ট টিম কল ও হোয়াটসঅ্যাপে সদা প্রস্তুত।",
      icon: "Headphones",
      badge: "দ্রুত সমাধান"
    }
  ],
  contact_info: {
    phone: "01635451746",
    email: "support@maxorabd.com",
    address: "বাড়ি #১২, রোড #০৪, সেক্টর #১১, উত্তরা, ঢাকা-১২৩০, বাংলাদেশ",
    whatsapp: "+8801635451746",
    facebook: "https://facebook.com/maxora.store",
    working_hours: "সকাল ১০:০০ টা - রাত ১০:০০ টা (প্রতিদিন)"
  },
  ceo_name: "Lutas Biswas",
  ceo_title: "প্রতিষ্ঠাতা ও প্রধান নির্বাহী কর্মকর্তা (Founder & CEO)",
  ceo_message: `At Maxora, our customers are at the heart of everything we do. In an online marketplace where customers may face misleading offers and inconsistent product quality, we aim to set a clear standard built on honesty, transparency, and quality.\n\nWe stand behind every product and are committed to providing dependable after-sales assistance. Your trust and continued support are our greatest achievements.`,
  ceo_image_url: "/uploads/ceo-profile-1791998437390.png",
  established_year: "2023",
  happy_customers_count: "২৫,০০০+",
  total_deliveries: "৩৫,০০০+",
  updated_at: "2026-10-14T17:40:23.848Z"
};
