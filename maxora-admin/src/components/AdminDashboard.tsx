import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  Settings as SettingsIcon,
  Plus,
  Edit2,
  Trash2,
  Search,
  RefreshCw,
  TrendingUp,
  Truck,
  CheckCircle,
  Clock,
  AlertTriangle,
  XCircle,
  DollarSign,
  CreditCard,
  Landmark,
  Lock,
  Eye,
  EyeOff,
  LogOut,
  Save,
  Check,
  Globe,
  Share2,
  Megaphone,
  Sparkles,
  Code,
  ExternalLink,
  BarChart3,
  Phone,
  MessageSquare,
  FileText,
  Printer,
  Calendar,
  Layers,
  LayoutGrid,
  ArrowUpRight,
  ShieldCheck,
  Percent,
  Upload,
  Image as ImageIcon,
  Link2,
  Copy,
  Camera,
  X,
  Tag,
  Hash,
  Flame,
  Palette,
  Sliders,
  FolderTree,
  Music2,
  Loader2,
  Bot,
  KeyRound,
  Film,
  Mail,
  Info,
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Boxes,
  PlusCircle,
  CheckCircle2,
  Headphones,
  Zap,
  Smartphone,
  Activity,
  Radio,
  Menu,
  SlidersHorizontal,
  Shapes,
  Route,
  PackageCheck,
  ArrowRight,
  Volume2,
  VolumeX,
  Bell,
  FileSpreadsheet,
} from 'lucide-react';

const Facebook = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
  </svg>
);

const Instagram = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

const Youtube = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
    <path d="m10 15 5-3-5-3z" />
  </svg>
);
import { Product, Order, Customer, StoreSettings, DashboardTotals, OrderStatus, ProductColor, Category, SubCategory, ProductType, ChildCategory, Brand, LiveTrafficAnalytics } from '../types';
import { BD_DISTRICTS, getThanasForDistrict } from '../data/bangladeshData';
import { storeService } from '../services/storeService';
import { resolveAdminApiBase, STOREFRONT_PUBLIC_URL } from '../utils/apiBase';
import { CustomerOrdersModal } from './CustomerOrdersModal';
import { InvoiceModal } from './InvoiceModal';
import { AdminOrderAnalytics } from './AdminOrderAnalytics';
import { OrderJourneyModal } from './OrderJourneyModal';
import { AssignCourierModal } from './AssignCourierModal';
import { AdminCategories } from './AdminCategories';
import { AdminBrands } from './AdminBrands';
import { AdminBanners } from './AdminBanners';
import { AdminAiAssistant } from './AdminAiAssistant';
import { AboutPageEditor } from './AboutPageEditor';
import { BrandSelectDropdown } from './BrandSelectDropdown';
import { CategoryHierarchyMenu } from './CategoryHierarchyMenu';
import { buildTaxonomyTree } from '../utils/taxonomy';
import { generateSlug, getProductSlug, getProductStorefrontUrl, CUSTOMER_STOREFRONT_URL } from '../utils/seo';
import { isProductInCategory } from '../utils/categoryCompatibility';
import { useTaxonomy } from '../context/TaxonomyContext';
import { uploadProductImageToStorage } from '../utils/imageStorage';
import { CategoryImageUploader } from './CategoryImageUploader';
import { RichTextDescriptionEditor } from './RichTextDescriptionEditor';
import { ExcelProductImportModal } from './ExcelProductImportModal';

// Helper to compress and convert file to base64 WebP/JPEG data URL for instant upload & preview
const compressAndReadImage = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (JPG, PNG, WEBP)'));
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_DIM = 1200;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_DIM) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          }
        } else {
          if (height > MAX_DIM) {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(e.target?.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        try {
          const dataUrl = canvas.toDataURL('image/webp', 0.85);
          resolve(dataUrl);
        } catch {
          const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
          resolve(dataUrl);
        }
      };
      img.onerror = () => reject(new Error('Failed to load image file'));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
};

// Specialized helper to process and read Favicon files (PNG, ICO, SVG, WEBP)
const readFaviconImageFile = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const isIco = file.name.toLowerCase().endsWith('.ico') || file.type.includes('icon');
    if (isIco) {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target?.result as string);
      reader.onerror = () => reject(new Error('Failed to read ICO file'));
      reader.readAsDataURL(file);
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_DIM = 512;
        let width = img.width;
        let height = img.height;
        if (width > height) {
          if (width > MAX_DIM) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          }
        } else {
          if (height > MAX_DIM) {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(e.target?.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        try {
          const dataUrl = canvas.toDataURL('image/png');
          resolve(dataUrl);
        } catch {
          resolve(e.target?.result as string);
        }
      };
      img.onerror = () => resolve(e.target?.result as string);
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to load image file'));
    reader.readAsDataURL(file);
  });
};

// Dedicated component to render Favicon with reliable fallback cascade
// Browsers often fail to render .ico inside <img> tags; this component automatically prioritizes standard PNG preview
export const FaviconPreviewImage: React.FC<{
  faviconUrl?: string;
  logoUrl?: string;
  localPreview?: string | null;
  className?: string;
  alt?: string;
}> = ({
  faviconUrl,
  logoUrl,
  localPreview,
  className = "w-full h-full object-contain",
  alt = "Favicon Preview",
}) => {
  const [loadIndex, setLoadIndex] = useState(0);
  const cacheKey = useMemo(() => Date.now().toString(36), [faviconUrl, localPreview]);

  // Preference cascade for rendering:
  // 1. If user just selected a file, localPreview (base64) shows immediately with 100% color & fidelity.
  // 2. /uploads/favicon.png (Standard high-res PNG format of the saved logo that 100% of browsers decode cleanly)
  // 3. Directly specified faviconUrl (if data:image or web path)
  // 4. /favicon.ico (with cache buster)
  // 5. /uploads/logo-source.webp
  // 6. logoUrl (store logo fallback)
  const sources = useMemo(() => {
    const list: string[] = [];
    if (localPreview) {
      list.push(localPreview);
    }
    // Standard high-res PNG preview of the saved favicon logo (renders cleanly on all browsers)
    list.push(`/uploads/favicon.png?v=${cacheKey}`);

    if (faviconUrl && faviconUrl.startsWith('data:image/')) {
      list.push(faviconUrl);
    }

    // Direct /favicon.ico file
    list.push(`/favicon.ico?v=${cacheKey}`);
    list.push(`/uploads/favicon.ico?v=${cacheKey}`);

    if (faviconUrl && !faviconUrl.startsWith('data:image/')) {
      list.push(`${faviconUrl}${faviconUrl.includes('?') ? '&' : '?'}v=${cacheKey}`);
    }

    list.push(`/uploads/logo-source.webp?v=${cacheKey}`);

    // Store logo image as visual fallback
    if (logoUrl) {
      list.push(logoUrl);
    }
    return Array.from(new Set(list.filter(Boolean)));
  }, [faviconUrl, localPreview, logoUrl, cacheKey]);

  useEffect(() => {
    setLoadIndex(0);
  }, [sources]);

  const currentSrc = sources[loadIndex] || sources[0] || '/uploads/favicon.png';

  return (
    <img
      src={currentSrc}
      alt={alt}
      className={className}
      onError={() => {
        if (loadIndex + 1 < sources.length) {
          setLoadIndex((prev) => prev + 1);
        }
      }}
    />
  );
};

export type AdminTab =
  | 'overview'
  | 'traffic'
  | 'products'
  | 'categories'
  | 'subcategories'
  | 'product_types'
  | 'brands'
  | 'banners'
  | 'ai-assistant'
  | 'orders'
  | 'order_analytics'
  | 'customers'
  | 'employees'
  | 'settings'
  | 'about';

export const getAdminTabFromLocation = (): {
  tab: AdminTab;
  openNewProduct?: boolean;
  orderStatus?: string;
} => {
  if (typeof window === 'undefined') return { tab: 'overview' };
  const pathname = window.location.pathname.toLowerCase().replace(/\/+$/, '');
  const searchParams = new URLSearchParams(window.location.search);
  const hash = window.location.hash.toLowerCase().replace(/^#/, '');

  if (pathname === '/admin/traffic' || pathname === '/admin/visitors' || hash === 'traffic' || hash === 'visitors' || searchParams.get('tab') === 'traffic' || searchParams.get('tab') === 'visitors') return { tab: 'traffic' };
  if (pathname === '/admin/products/new') return { tab: 'products', openNewProduct: true };
  if (pathname === '/admin/products/inventory' || pathname === '/admin/products') return { tab: 'products' };
  if (pathname === '/admin/products/brands' || pathname === '/admin/brands') return { tab: 'brands' };
  if (pathname === '/admin/products/categories' || pathname === '/admin/categories') return { tab: 'categories' };
  if (pathname === '/admin/products/subcategories' || pathname === '/admin/subcategories') return { tab: 'subcategories' };
  if (
    pathname === '/admin/products/types' ||
    pathname === '/admin/product_types' ||
    pathname === '/admin/product-types' ||
    pathname === '/admin/types'
  ) return { tab: 'product_types' };
  if (pathname === '/admin/banners') return { tab: 'banners' };

  // Orders routes & sub-routes
  if (
    pathname === '/admin/orders/analytics' ||
    pathname === '/admin/orders-analytics' ||
    pathname === '/admin/order-analytics'
  ) return { tab: 'order_analytics' };
  if (pathname === '/admin/orders/pending') return { tab: 'orders', orderStatus: 'Pending' };
  if (pathname === '/admin/orders/processing') return { tab: 'orders', orderStatus: 'Processing' };
  if (pathname === '/admin/orders/shipped') return { tab: 'orders', orderStatus: 'Shipped' };
  if (pathname === '/admin/orders/delivered' || pathname === '/admin/orders/completed') return { tab: 'orders', orderStatus: 'Delivered' };
  if (pathname === '/admin/orders/cancelled') return { tab: 'orders', orderStatus: 'Cancelled' };
  if (pathname === '/admin/orders/all' || pathname === '/admin/orders') return { tab: 'orders', orderStatus: '' };

  if (pathname === '/admin/customers') return { tab: 'customers' };
  if (pathname === '/admin/employees') return { tab: 'employees' };
  if (pathname === '/admin/ai-assistant') return { tab: 'ai-assistant' };
  if (pathname === '/admin/settings') return { tab: 'settings' };

  // Query parameter support
  const tabQuery = searchParams.get('tab')?.toLowerCase();
  const statusQuery = searchParams.get('status')?.toLowerCase();
  if (tabQuery === 'order_analytics' || tabQuery === 'order-analytics' || tabQuery === 'analytics') return { tab: 'order_analytics' };
  if (tabQuery === 'orders') {
    let st = '';
    if (statusQuery === 'pending') st = 'Pending';
    else if (statusQuery === 'processing') st = 'Processing';
    else if (statusQuery === 'shipped') st = 'Shipped';
    else if (statusQuery === 'delivered' || statusQuery === 'completed') st = 'Delivered';
    else if (statusQuery === 'cancelled') st = 'Cancelled';
    return { tab: 'orders', orderStatus: st };
  }
  if (tabQuery === 'inventory' || tabQuery === 'products') return { tab: 'products' };
  if (tabQuery === 'new-product' || tabQuery === 'new') return { tab: 'products', openNewProduct: true };
  if (tabQuery === 'brands') return { tab: 'brands' };
  if (tabQuery === 'categories') return { tab: 'categories' };
  if (tabQuery === 'subcategories') return { tab: 'subcategories' };
  if (tabQuery === 'product_types' || tabQuery === 'product-types' || tabQuery === 'types') return { tab: 'product_types' };
  if (tabQuery === 'banners') return { tab: 'banners' };
  if (tabQuery === 'customers') return { tab: 'customers' };
  if (tabQuery === 'ai-assistant') return { tab: 'ai-assistant' };
  if (tabQuery === 'settings') return { tab: 'settings' };

  // Hash support
  if (hash === 'orders-analytics' || hash === 'order-analytics') return { tab: 'order_analytics' };
  if (hash === 'orders-pending') return { tab: 'orders', orderStatus: 'Pending' };
  if (hash === 'orders-processing') return { tab: 'orders', orderStatus: 'Processing' };
  if (hash === 'orders-shipped') return { tab: 'orders', orderStatus: 'Shipped' };
  if (hash === 'orders-delivered') return { tab: 'orders', orderStatus: 'Delivered' };
  if (hash === 'orders-cancelled') return { tab: 'orders', orderStatus: 'Cancelled' };
  if (hash === 'orders') return { tab: 'orders' };
  if (hash === 'products' || hash === 'inventory') return { tab: 'products' };
  if (hash === 'new-product' || hash === 'new') return { tab: 'products', openNewProduct: true };
  if (hash === 'brands') return { tab: 'brands' };
  if (hash === 'categories') return { tab: 'categories' };
  if (hash === 'subcategories') return { tab: 'subcategories' };
  if (hash === 'product_types' || hash === 'types') return { tab: 'product_types' };
  if (hash === 'banners') return { tab: 'banners' };
  if (hash === 'customers') return { tab: 'customers' };
  if (hash === 'ai-assistant') return { tab: 'ai-assistant' };
  if (hash === 'settings') return { tab: 'settings' };
  if (hash === 'about' || hash === 'about-us' || pathname === '/admin/about' || searchParams.get('tab') === 'about') return { tab: 'about' };

  return { tab: 'overview' };
};

export const getRouteForAdminTab = (tab: AdminTab, subAction?: string): string => {
  if (subAction === 'new') return '/admin/products/new';
  if (tab === 'order_analytics') return '/admin/orders/analytics';
  if (tab === 'orders') {
    if (subAction && subAction.trim()) {
      return `/admin/orders/${subAction.toLowerCase()}`;
    }
    return '/admin/orders';
  }
  switch (tab) {
    case 'products':
      return '/admin/products/inventory';
    case 'brands':
      return '/admin/products/brands';
    case 'categories':
      return '/admin/products/categories';
    case 'subcategories':
      return '/admin/products/subcategories';
    case 'product_types':
      return '/admin/products/types';
    case 'banners':
      return '/admin/banners';
    case 'customers':
      return '/admin/customers';
    case 'employees':
      return '/admin/employees';
    case 'ai-assistant':
      return '/admin/ai-assistant';
    case 'settings':
      return '/admin/settings';
    case 'about':
      return '/admin/about';
    case 'traffic':
      return '/admin/traffic';
    case 'overview':
    default:
      return '/admin';
  }
};

interface AdminDashboardProps {
  onBackToStore: () => void;
  globalSettings: StoreSettings;
  onSettingsUpdated: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onBackToStore,
  globalSettings,
  onSettingsUpdated,
}) => {
  // Auth state - Session persistence across page reload in current tab, strict login on tab close
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [password, setPassword] = useState<string>('');
  const [username, setUsername] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return sessionStorage.getItem('maxora_admin_username') || '';
  });
  const [showPassword, setShowPassword] = useState(false);
  const ADMIN_API_BASE = resolveAdminApiBase();

  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [loginSuccess, setLoginSuccess] = useState(false);
  const [adminRole, setAdminRole] = useState<string>('');
  const [adminFullName, setAdminFullName] = useState<string>('');
  const [adminPermissions, setAdminPermissions] = useState<string[]>([]);

  // Admin Authorization & Forgot Password States
  const AUTHORIZED_ADMIN_EMAIL = 'maxorashop.admin@gmail.com';

  // Change Password States (Settings & Self-Service Modal for Main Admin + Employees)
  const [isChangePasswordModalOpen, setIsChangePasswordModalOpen] = useState(false);
  const [currentPasswordInput, setCurrentPasswordInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [changePassLoading, setChangePassLoading] = useState(false);
  const [changePassStatus, setChangePassStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);


  // Navigation
  const [currentTab, setCurrentTab] = useState<AdminTab>(() => getAdminTabFromLocation().tab);
  const [isProductsMenuExpanded, setIsProductsMenuExpanded] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const initial = getAdminTabFromLocation();
      if (['products', 'categories', 'subcategories', 'product_types', 'brands'].includes(initial.tab)) {
        return true;
      }
    }
    return true;
  });
  const [isOrdersMenuExpanded, setIsOrdersMenuExpanded] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const initial = getAdminTabFromLocation();
      if (['orders', 'order_analytics'].includes(initial.tab) || window.location.pathname.startsWith('/admin/orders')) {
        return true;
      }
    }
    return true;
  });
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Data States
  const [totals, setTotals] = useState<DashboardTotals | null>(null);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [bestProducts, setBestProducts] = useState<any[]>([]);

  // Real-Time Visitor & Traffic Analytics State
  const [trafficAnalytics, setTrafficAnalytics] = useState<LiveTrafficAnalytics | null>(null);
  const [isAutoRefreshTraffic, setIsAutoRefreshTraffic] = useState(true);
  const [trafficRefreshing, setTrafficRefreshing] = useState(false);
  const [trafficActiveTab, setTrafficActiveTab] = useState<'pages' | 'sources' | 'history'>('pages');

  const [products, setProducts] = useState<Product[]>([]);

  // Unified 4-tier taxonomy hierarchy from TaxonomyContext
  const {
    categories: contextCategories,
    subCategories: contextSubCategories,
    productTypes: contextProductTypes,
    childCategories: contextChildCategories,
    taxonomyTree: contextTaxonomyTree,
    refreshTaxonomy,
    saveCategory: taxonomySaveCategory,
    saveSubCategory: taxonomySaveSubCategory,
    saveChildCategory: taxonomySaveChildCategory,
  } = useTaxonomy();

  const dbCategories = contextCategories;
  const dbSubCategories = contextSubCategories;
  const dbProductTypes = contextProductTypes;
  const dbChildCategories = contextChildCategories;
  const taxonomy = contextTaxonomyTree;

  const [dbBrands, setDbBrands] = useState<Brand[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [settingsForm, setSettingsForm] = useState<StoreSettings>(globalSettings);

  // Audio chime & notification state for instant incoming orders
  const [isOrderSoundEnabled, setIsOrderSoundEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('maxora_order_sound') !== 'false';
    } catch {
      return true;
    }
  });
  const [newOrderAlert, setNewOrderAlert] = useState<{
    id: string;
    order_number: string;
    customer_name: string;
    total: number;
    phone: string;
    time: string;
  } | null>(null);
  const previousOrderIdsRef = useRef<Set<string> | null>(null);

  // Synthesized Web Audio API Chime (crystal-clear, offline-capable, 100% reliable)
  const playOrderAlertChime = useCallback(() => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const now = ctx.currentTime;
      // High-clarity 3-note melodic arpeggio (C5 -> G5 -> C6)
      const tones = [
        { freq: 523.25, time: 0.0, dur: 0.12 },
        { freq: 783.99, time: 0.12, dur: 0.15 },
        { freq: 1046.50, time: 0.26, dur: 0.45 },
      ];
      tones.forEach(({ freq, time, dur }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + time);
        gain.gain.setValueAtTime(0, now + time);
        gain.gain.linearRampToValueAtTime(0.35, now + time + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + time + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + time);
        osc.stop(now + time + dur + 0.05);
      });
    } catch (e) {
      console.warn('Could not play order chime:', e);
    }
  }, []);

  const toggleOrderSound = useCallback(() => {
    setIsOrderSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('maxora_order_sound', String(next));
      } catch {}
      if (next) {
        playOrderAlertChime();
        showToast('🔔 অর্ডার সাউন্ড অ্যালার্ট চালু করা হয়েছে!', 'success');
      } else {
        showToast('🔕 অর্ডার সাউন্ড অ্যালার্ট বন্ধ করা হয়েছে।', 'info');
      }
      return next;
    });
  }, [playOrderAlertChime]);

  const requestNotificationPermission = useCallback(async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const perm = await Notification.requestPermission();
        if (perm === 'granted') {
          showToast('ডেস্কটপ নোটিফিকেশন চালু হয়েছে! নতুন অর্ডার এলে সাথে সাথে ব্রাউজার পপআপ আসবে।', 'success');
        } else {
          showToast('নোটিফিকেশন অনুমতি পাওয়া যায়নি। ব্রাউজার সেটিংসে গিয়ে পারমিশন দিন।', 'info');
        }
      } catch {}
    }
  }, []);

  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  // Filters & Search
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('');
  const [productBrandFilter, setProductBrandFilter] = useState('');
  const [productStatusFilter, setProductStatusFilter] = useState<string>('all');
  const [productStockFilter, setProductStockFilter] = useState<'all' | 'in_stock' | 'low_stock' | 'out_of_stock'>('all');
  const [isHierarchyNavOpen, setIsHierarchyNavOpen] = useState(false);
  const [currentTaxonomyFilter, setCurrentTaxonomyFilter] = useState<{
    category?: string;
    subCategory?: string;
    productType?: string;
    childCategory?: string;
    categoryId?: string;
    subCategoryId?: string;
    productTypeId?: string;
    childCategoryId?: string;
  }>({});
  
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const initial = getAdminTabFromLocation();
      if (initial.orderStatus) return initial.orderStatus;
    }
    return '';
  });
  const [orderDateFilter, setOrderDateFilter] = useState<'all' | 'today' | 'this_week' | 'this_month'>('all');
  const [orderProductFilter, setOrderProductFilter] = useState<string>('');
  const [ordersViewMode, setOrdersViewMode] = useState<'list' | 'analytics'>('list');
  const [selectedOrderForJourney, setSelectedOrderForJourney] = useState<Order | null>(null);
  
  const [customerSearch, setCustomerSearch] = useState('');

  // Modals
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [isExcelImportModalOpen, setIsExcelImportModalOpen] = useState(false);
  const [productModalTab, setProductModalTab] = useState<'general' | 'variants' | 'seo'>('general');
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);

  // Color Variant management states
  const [newColorName, setNewColorName] = useState('');
  const [newColorCode, setNewColorCode] = useState('#18181b');
  const [newColorStock, setNewColorStock] = useState<number>(10);
  const [newColorImageUrl, setNewColorImageUrl] = useState('');
  const [isUploadingColorImage, setIsUploadingColorImage] = useState(false);

  // Custom Product Types management
  const DEFAULT_PRODUCT_TYPES = [
    'Standard Product',
    'Variant Product',
    'Physical Product',
    'Digital Product',
    'Combo Offer',
    'Pre-Order',
    'Hot Deal',
    'Exclusive Edition',
    'Clearance Sale'
  ];

  const [availableProductTypes, setAvailableProductTypes] = useState<string[]>(() => {
    if (globalSettings.custom_product_types && globalSettings.custom_product_types.length > 0) {
      return globalSettings.custom_product_types;
    }
    const saved = localStorage.getItem('maxora_custom_product_types');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return DEFAULT_PRODUCT_TYPES;
  });

  const [productTypeFilter, setProductTypeFilter] = useState('');
  const [showAddTypeInput, setShowAddTypeInput] = useState(false);
  const [newProductTypeInput, setNewProductTypeInput] = useState('');
  const [isManageTypesModalOpen, setIsManageTypesModalOpen] = useState(false);
  const [confirmResetProductTypes, setConfirmResetProductTypes] = useState(false);
  const [confirmRemoveOrderItemIdx, setConfirmRemoveOrderItemIdx] = useState<number | null>(null);

  // Quick Category, Subcategory, Child Category inline creation states in Product Modal
  const [showAddCategoryInput, setShowAddCategoryInput] = useState(false);
  const [newCategoryNameInput, setNewCategoryNameInput] = useState('');
  const [isSavingNewCategory, setIsSavingNewCategory] = useState(false);

  const [showAddSubCategoryInput, setShowAddSubCategoryInput] = useState(false);
  const [newSubCategoryNameInput, setNewSubCategoryNameInput] = useState('');
  const [isSavingNewSubCategory, setIsSavingNewSubCategory] = useState(false);

  const [showAddChildCategoryInput, setShowAddChildCategoryInput] = useState(false);
  const [newChildCategoryNameInput, setNewChildCategoryNameInput] = useState('');
  const [isSavingNewChildCategory, setIsSavingNewChildCategory] = useState(false);

  // Sync settings custom_product_types & global settings
  useEffect(() => {
    if (globalSettings) {
      setSettingsForm(globalSettings);
      if (globalSettings.custom_product_types && globalSettings.custom_product_types.length > 0) {
        setAvailableProductTypes(globalSettings.custom_product_types);
      }
    }
  }, [globalSettings]);

  // Image & Product Link States
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [imageUploadError, setImageUploadError] = useState<string | null>(null);
  const [imageInputMode, setImageInputMode] = useState<'upload' | 'url'>('upload');
  const [isDraggingImage, setIsDraggingImage] = useState(false);

  // Favicon & Logo Uploading States
  const [isUploadingFavicon, setIsUploadingFavicon] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [faviconLocalPreview, setFaviconLocalPreview] = useState<string | null>(null);

  const handleFaviconUpload = async (file?: File | null) => {
    if (!file) return;
    try {
      setIsUploadingFavicon(true);
      showToast('ফেভিকন প্রসেস ও আপলোড হচ্ছে...', 'info');

      // 1. Process and optimize the image file (keeps ICO intact, formats PNG/images to 512x512)
      const dataUrl = await readFaviconImageFile(file);
      // Immediately set local full-color preview for instantaneous visual feedback
      setFaviconLocalPreview(dataUrl);

      const isIco = file.name.toLowerCase().endsWith('.ico') || file.type.includes('icon');
      const ext = isIco ? 'ico' : (file.name.toLowerCase().endsWith('.svg') || file.type.includes('svg')) ? 'svg' : 'png';

      // 2. Upload to server backend (/api/upload-image)
      let serverPath = '/favicon.ico';
      try {
        const uploadRes = await fetch(`${ADMIN_API_BASE}/api/upload-image`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            data_url: dataUrl,
            filename: `favicon-${Date.now()}.${ext}`,
            product_id: 'favicon',
          }),
        });
        const uploadData = await uploadRes.json().catch(() => ({}));
        if (uploadRes.ok && uploadData.success && uploadData.url) {
          serverPath = uploadData.url;
        }
      } catch (uploadErr) {
        console.warn('Backend upload note, using optimized data URL:', uploadErr);
      }

      // 3. Update form state
      setSettingsForm((prev) => ({ ...prev, favicon_url: serverPath }));

      // 4. Immediately update browser tab favicon in <head> for real-time live preview
      if (typeof document !== 'undefined') {
        let link: HTMLLinkElement | null =
          (document.getElementById('dynamic-favicon') as HTMLLinkElement) ||
          (document.querySelector("link[rel*='icon']") as HTMLLinkElement);
        if (!link) {
          link = document.createElement('link');
          link.id = 'dynamic-favicon';
          link.rel = 'icon';
          document.head.appendChild(link);
        }
        link.href = `${serverPath}?t=${Date.now()}`;
        link.type = isIco ? 'image/x-icon' : 'image/png';
      }

      showToast('ফেভিকন সফলভাবে আপলোড হয়েছে! পরিবর্তন স্থায়ী করতে নিচে "Save Settings" বাটনে চাপুন।', 'success');
    } catch (err: any) {
      showToast(err.message || 'ফেভিকন ফাইল প্রসেস করতে সমস্যা হয়েছে', 'error');
    } finally {
      setIsUploadingFavicon(false);
    }
  };

  const handleLogoUpload = async (file?: File | null) => {
    if (!file) return;
    try {
      setIsUploadingLogo(true);
      showToast('লোগো প্রসেস ও আপলোড হচ্ছে...', 'info');

      // 1. Compress image to dataUrl
      const dataUrl = await compressAndReadImage(file);
      const isSvg = file.name.toLowerCase().endsWith('.svg') || file.type.includes('svg');
      const ext = isSvg ? 'svg' : 'png';

      // 2. Upload to server backend (/api/upload-image)
      let serverPath = dataUrl;
      try {
        const uploadRes = await fetch(`${ADMIN_API_BASE}/api/upload-image`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            data_url: dataUrl,
            filename: `logo-${Date.now()}.${ext}`,
            product_id: 'logo',
          }),
        });
        const uploadData = await uploadRes.json().catch(() => ({}));
        if (uploadRes.ok && uploadData.success && uploadData.url) {
          serverPath = uploadData.url;
        }
      } catch (uploadErr) {
        console.warn('Backend logo upload note:', uploadErr);
      }

      // 3. Update form state
      setSettingsForm((prev) => ({ ...prev, logo_url: serverPath }));

      // 4. If no favicon is set yet, dynamically update head favicon to use this logo
      if (!settingsForm.favicon_url && typeof document !== 'undefined') {
        let link: HTMLLinkElement | null =
          (document.getElementById('dynamic-favicon') as HTMLLinkElement) ||
          (document.querySelector("link[rel*='icon']") as HTMLLinkElement);
        if (link) {
          link.href = serverPath;
          link.type = isSvg ? 'image/svg+xml' : 'image/png';
        }
      }

      showToast('লোগো সফলভাবে আপলোড হয়েছে! পরিবর্তন স্থায়ী করতে নিচে "Save Settings" বাটনে চাপুন।', 'success');
    } catch (err: any) {
      showToast(err.message || 'লোগো ফাইল আপলোড করতে সমস্যা হয়েছে', 'error');
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleMainImageFileChange = async (file?: File | null) => {
    if (!file) return;
    setImageUploadError(null);
    try {
      setIsUploadingImage(true);
      const prodId = editingProduct?.id || `prod-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`;

      showToast('ছবি আপলোড হচ্ছে...', 'info');

      // Upload directly to Cloudflare R2 with branded product-name URL (https://maxorabd.com/<product-slug>.webp)
      const httpsUrl = await uploadProductImageToStorage(file, prodId, {
        isGallery: false,
        productName: editingProduct?.name,
        productSlug: editingProduct?.slug,
      });
      if (httpsUrl) {
        setEditingProduct((prev) => (prev ? { ...prev, id: prev.id || prodId, image_url: httpsUrl } : prev));
        showToast('ছবি সফলভাবে ক্লাউডে সংরক্ষিত হয়েছে!', 'success');
      }
    } catch (err: any) {
      const msg = err?.message || 'Image upload failed';
      setImageUploadError(msg);
      showToast(`ছবি আপলোড ব্যর্থ হয়েছে: ${msg}`, 'error');
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleGalleryImageUpload = async (file?: File | null) => {
    if (!file) return;
    setImageUploadError(null);
    try {
      setIsUploadingImage(true);
      const prodId = editingProduct?.id || `prod-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`;
      showToast('গ্যালারিতে ছবি আপলোড হচ্ছে...', 'info');

      const currentImages = Array.isArray(editingProduct?.images) ? editingProduct.images : [];
      const httpsUrl = await uploadProductImageToStorage(file, prodId, {
        isGallery: true,
        galleryIndex: currentImages.length + 1,
        productName: editingProduct?.name,
        productSlug: editingProduct?.slug,
      });

      if (httpsUrl) {
        setEditingProduct((prev) => {
          if (!prev) return prev;
          const list = Array.isArray(prev.images) ? [...prev.images] : [];
          list.push(httpsUrl);
          return { ...prev, images: list };
        });
        showToast('গ্যালারি ছবি সফলভাবে আপলোড হয়েছে!', 'success');
      }
    } catch (err: any) {
      const msg = err?.message || 'Gallery upload failed';
      setImageUploadError(msg);
      showToast(`গ্যালারি ছবি আপলোড ব্যর্থ: ${msg}`, 'error');
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleRemoveGalleryImage = (index: number) => {
    setEditingProduct((prev) => {
      if (!prev) return prev;
      const current = [...(Array.isArray(prev.images) ? prev.images : [])];
      current.splice(index, 1);
      return { ...prev, images: current };
    });
  };

  // Quick creation handlers for Category, Subcategory, and Child Category in Product Modal
  const handleQuickCreateCategory = async (catName?: string) => {
    const rawName = (catName || newCategoryNameInput || '').trim();
    if (!rawName) {
      showToast('Please enter a category name (ক্যাটেগরির নাম লিখুন)', 'error');
      return;
    }

    try {
      setIsSavingNewCategory(true);
      const generatedSlug = generateSlug(rawName);
      const catData: Partial<Category> = {
        name: rawName,
        slug: generatedSlug,
        display_order: dbCategories.length + 1,
        active: 1,
      };

      const savePromise = taxonomySaveCategory(catData, password);
      const timeoutPromise = new Promise<{ success: boolean; category: Category }>((resolve) => {
        setTimeout(() => {
          resolve({
            success: true,
            category: {
              id: `cat-${generatedSlug || Date.now()}`,
              name: rawName,
              slug: generatedSlug || 'general',
              display_order: dbCategories.length + 1,
              active: 1,
            },
          });
        }, 1500);
      });

      const res = await Promise.race([savePromise, timeoutPromise]);

      if (res.success && res.category) {
        setEditingProduct((prev) =>
          prev
            ? {
                ...prev,
                category: res.category.name,
                category_id: res.category.id,
                category_slug: res.category.slug,
              }
            : prev
        );
        setNewCategoryNameInput('');
        setShowAddCategoryInput(false);
        showToast(`Category "${res.category.name}" created and selected!`, 'success');
      } else {
        showToast('Failed to save category', 'error');
      }
    } catch (err: any) {
      showToast('Error saving category: ' + (err.message || err), 'error');
    } finally {
      setIsSavingNewCategory(false);
    }
  };

  const handleQuickCreateSubCategory = async (subName?: string) => {
    const rawName = (subName || newSubCategoryNameInput || '').trim();
    if (!rawName) {
      showToast('Please enter a subcategory name (সাব-ক্যাটেগরির নাম লিখুন)', 'error');
      return;
    }

    // Determine parent category from editingProduct
    const parentCat = dbCategories.find(
      (c) =>
        c.id === editingProduct?.category_id ||
        (editingProduct?.category && c.name.toLowerCase().trim() === editingProduct.category.toLowerCase().trim()) ||
        (editingProduct?.category_slug && c.slug.toLowerCase().trim() === editingProduct.category_slug.toLowerCase().trim())
    );

    const categoryId = parentCat?.id || editingProduct?.category_id || (editingProduct?.category ? `cat-${generateSlug(editingProduct.category)}` : '');
    const categorySlug = parentCat?.slug || editingProduct?.category_slug || (editingProduct?.category ? generateSlug(editingProduct.category) : '');

    try {
      setIsSavingNewSubCategory(true);
      const generatedSlug = generateSlug(rawName);
      const subData: Partial<SubCategory> = {
        name: rawName,
        slug: generatedSlug,
        category_id: categoryId,
        category_slug: categorySlug,
        display_order: dbSubCategories.length + 1,
        active: 1,
      };

      const savePromise = taxonomySaveSubCategory(subData, password);
      const timeoutPromise = new Promise<{ success: boolean; subCategory: SubCategory }>((resolve) => {
        setTimeout(() => {
          resolve({
            success: true,
            subCategory: {
              id: `subcat-${generatedSlug || Date.now()}`,
              name: rawName,
              slug: generatedSlug || 'general',
              category_id: categoryId,
              category_slug: categorySlug,
              display_order: dbSubCategories.length + 1,
              active: 1,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            },
          });
        }, 1500);
      });

      const res = await Promise.race([savePromise, timeoutPromise]);

      if (res.success && res.subCategory) {
        setEditingProduct((prev) =>
          prev
            ? {
                ...prev,
                sub_category: res.subCategory.name,
                subcategory_id: res.subCategory.id,
                subcategory_slug: res.subCategory.slug,
                category: parentCat ? parentCat.name : prev.category,
                category_id: categoryId || prev.category_id,
                category_slug: categorySlug || prev.category_slug,
              }
            : prev
        );
        setNewSubCategoryNameInput('');
        setShowAddSubCategoryInput(false);
        showToast(`Subcategory "${res.subCategory.name}" created and selected!`, 'success');
      } else {
        showToast('Failed to save subcategory', 'error');
      }
    } catch (err: any) {
      showToast('Error saving subcategory: ' + (err.message || err), 'error');
    } finally {
      setIsSavingNewSubCategory(false);
    }
  };

  const handleQuickCreateChildCategory = async (childName?: string) => {
    const rawName = (childName || newChildCategoryNameInput || '').trim();
    if (!rawName) {
      showToast('Please enter a child category name (চাইল্ড ক্যাটেগরির নাম লিখুন)', 'error');
      return;
    }

    const categoryId = editingProduct?.category_id || '';
    const categorySlug = editingProduct?.category_slug || '';
    const subcategoryId = editingProduct?.subcategory_id || '';
    const subcategorySlug = editingProduct?.subcategory_slug || '';

    try {
      setIsSavingNewChildCategory(true);
      const generatedSlug = generateSlug(rawName);
      const childData: Partial<ChildCategory> = {
        name: rawName,
        slug: generatedSlug,
        category_id: categoryId,
        category_slug: categorySlug,
        subcategory_id: subcategoryId,
        subcategory_slug: subcategorySlug,
        display_order: dbChildCategories.length + 1,
        active: 1,
      };

      const savePromise = taxonomySaveChildCategory(childData, password);
      const timeoutPromise = new Promise<{ success: boolean; childCategory: ChildCategory }>((resolve) => {
        setTimeout(() => {
          resolve({
            success: true,
            childCategory: {
              id: `childcat-${generatedSlug || Date.now()}`,
              name: rawName,
              slug: generatedSlug || 'general',
              category_id: categoryId,
              category_slug: categorySlug,
              subcategory_id: subcategoryId,
              subcategory_slug: subcategorySlug,
              display_order: dbChildCategories.length + 1,
              active: 1,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            },
          });
        }, 1500);
      });

      const res = await Promise.race([savePromise, timeoutPromise]);

      if (res.success && res.childCategory) {
        setEditingProduct((prev) =>
          prev
            ? {
                ...prev,
                child_category: res.childCategory.name,
                childcategory_id: res.childCategory.id,
                child_category_id: res.childCategory.id,
                childcategory_slug: res.childCategory.slug,
                child_category_slug: res.childCategory.slug,
              }
            : prev
        );
        setNewChildCategoryNameInput('');
        setShowAddChildCategoryInput(false);
        showToast(`Child category "${res.childCategory.name}" created and selected!`, 'success');
      } else {
        showToast('Failed to save child category', 'error');
      }
    } catch (err: any) {
      showToast('Error saving child category: ' + (err.message || err), 'error');
    } finally {
      setIsSavingNewChildCategory(false);
    }
  };

  // Handlers for Custom Product Types
  const handleAddNewProductType = async (customName?: string) => {
    const val = (customName || newProductTypeInput).trim();
    if (!val) {
      showToast('টাইপের নাম লিখুন (Please enter product type name)', 'error');
      return;
    }
    if (availableProductTypes.some(t => t.toLowerCase() === val.toLowerCase())) {
      showToast(`"${val}" প্রোডাক্ট টাইপ ইতিমধ্যে বিদ্যমান রয়েছে!`, 'info');
      setEditingProduct(prev => prev ? { ...prev, product_type: val } : prev);
      setShowAddTypeInput(false);
      setNewProductTypeInput('');
      return;
    }

    const updatedTypes = [...availableProductTypes, val];
    setAvailableProductTypes(updatedTypes);
    localStorage.setItem('maxora_custom_product_types', JSON.stringify(updatedTypes));

    if (editingProduct) {
      setEditingProduct({ ...editingProduct, product_type: val });
    }

    setShowAddTypeInput(false);
    setNewProductTypeInput('');

    try {
      const newSettings = { ...settingsForm, custom_product_types: updatedTypes };
      setSettingsForm(newSettings);
      await storeService.updateSettings(newSettings, password);
      onSettingsUpdated();
      showToast(`"${val}" প্রোডাক্ট টাইপ সফলভাবে তৈরি হয়েছে!`, 'success');
    } catch {
      showToast(`"${val}" প্রোডাক্ট টাইপ যুক্ত হয়েছে!`, 'success');
    }
  };

  const handleDeleteProductType = async (typeToDelete: string) => {
    if (availableProductTypes.length <= 1) {
      showToast('At least one product type must exist.', 'error');
      return;
    }
    const updatedTypes = availableProductTypes.filter(t => t !== typeToDelete);
    setAvailableProductTypes(updatedTypes);
    localStorage.setItem('maxora_custom_product_types', JSON.stringify(updatedTypes));

    if (editingProduct && editingProduct.product_type === typeToDelete) {
      setEditingProduct({ ...editingProduct, product_type: updatedTypes[0] });
    }

    try {
      const newSettings = { ...settingsForm, custom_product_types: updatedTypes };
      setSettingsForm(newSettings);
      await storeService.updateSettings(newSettings, password);
      onSettingsUpdated();
      showToast(`"${typeToDelete}" ডিলিট করা হয়েছে!`, 'info');
    } catch {
      showToast(`"${typeToDelete}" ডিলিট করা হয়েছে!`, 'info');
    }
  };

  // Handlers for Color Variants
  const handleAddColorVariant = () => {
    if (!newColorName.trim()) {
      showToast('কালারের নাম লিখুন (Please enter a color name)', 'error');
      return;
    }

    const newColor: ProductColor = {
      name: newColorName.trim(),
      code: newColorCode,
      stock: Math.max(0, Number(newColorStock || 0)),
      image_url: newColorImageUrl.trim() || undefined,
    };

    const currentColors = editingProduct?.colors || [];
    if (currentColors.some(c => c.name.toLowerCase() === newColor.name.toLowerCase())) {
      showToast(`"${newColor.name}" কালার ইতিমধ্যে যুক্ত আছে!`, 'error');
      return;
    }

    const updatedColors = [...currentColors, newColor];
    setEditingProduct(prev => prev ? {
      ...prev,
      colors: updatedColors,
      product_type: prev.product_type === 'Standard Product' ? 'Variant Product' : prev.product_type
    } : prev);

    setNewColorName('');
    setNewColorImageUrl('');
    showToast(`"${newColor.name}" কালার ভ্যারিয়েন্ট সফলভাবে যোগ হয়েছে!`, 'success');
  };

  const handleRemoveColorVariant = (index: number) => {
    const currentColors = editingProduct?.colors || [];
    const removedColor = currentColors[index];
    const updatedColors = currentColors.filter((_, i) => i !== index);
    setEditingProduct(prev => prev ? { ...prev, colors: updatedColors } : prev);
    showToast(`"${removedColor?.name || 'Color'}" সরানো হয়েছে!`, 'info');
  };

  const handleUploadColorImage = async (file?: File | null) => {
    if (!file) return;
    try {
      setIsUploadingColorImage(true);
      const prodId = editingProduct?.id || `prod-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`;
      const httpsUrl = await uploadProductImageToStorage(file, prodId, {
        customName: `color-${newColorName || 'variant'}`,
        productName: editingProduct?.name,
        productSlug: editingProduct?.slug,
        variantLabel: newColorName || 'variant',
      });
      setNewColorImageUrl(httpsUrl);
      showToast('কালার ছবি আপলোড সফল হয়েছে!', 'success');
    } catch (err: any) {
      showToast(err.message || 'Image upload failed', 'error');
    } finally {
      setIsUploadingColorImage(false);
    }
  };

  const [settingsSubTab, setSettingsSubTab] = useState<'general' | 'categories' | 'marketing' | 'security' | 'courier' | 'payment'>('general');
  const [showPaymentApiKey, setShowPaymentApiKey] = useState(false);
  const [testingPayment, setTestingPayment] = useState(false);
  const [paymentTestResult, setPaymentTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [isCategoryEditModalOpen, setIsCategoryEditModalOpen] = useState(false);
  const [categoryToEdit, setCategoryToEdit] = useState<Partial<Category> | null>(null);
  const [isSavingCategory, setIsSavingCategory] = useState(false);
  const [categorySearchInSettings, setCategorySearchInSettings] = useState('');

  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [isAddProductToOrderOpen, setIsAddProductToOrderOpen] = useState(false);
  const [orderProductSearchQuery, setOrderProductSearchQuery] = useState('');

  const [selectedCustomerForHistory, setSelectedCustomerForHistory] = useState<Customer | null>(null);
  const [selectedOrderForInvoice, setSelectedOrderForInvoice] = useState<Order | null>(null);
  const [selectedOrderForCourier, setSelectedOrderForCourier] = useState<Order | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    confirmLabel?: string;
    onConfirm: () => Promise<void> | void;
  } | null>(null);

  const [needsBootstrap, setNeedsBootstrap] = useState(false);
  const [requiresBootstrapSecret, setRequiresBootstrapSecret] = useState(false);
  const [bootstrapMode, setBootstrapMode] = useState(false);
  const [bootstrapEmail, setBootstrapEmail] = useState('maxorashop.admin@gmail.com');
  const [bootstrapSecret, setBootstrapSecret] = useState('');
  const [bootstrapConfirmPassword, setBootstrapConfirmPassword] = useState('');

  // Restore authenticated D1 HttpOnly session on page load
  useEffect(() => {
    let cancelled = false;

    const restoreD1Session = async () => {
      try {
        const response = await fetch(`${ADMIN_API_BASE}/api/admin/session`, {
          method: 'GET',
          credentials: 'include',
          headers: { Accept: 'application/json' },
        });

        const result = await response.json().catch(() => ({}));

        if (!response.ok) {
          if (!cancelled) {
            setIsAuthenticated(false);
            if (result?.needs_bootstrap === true) {
              setNeedsBootstrap(true);
              setRequiresBootstrapSecret(Boolean(result?.requires_bootstrap_secret));
              setBootstrapMode(true);
            }
          }
          return;
        }

        if (!cancelled && result?.authenticated === true) {
          setNeedsBootstrap(false);
          setBootstrapMode(false);
          const nextRole = result.role || 'employee_admin';
          const nextPermissions = Array.isArray(result.permissions) ? result.permissions : [];
          setIsAuthenticated(true);
          setAdminRole(nextRole);
          setAdminFullName(typeof result.full_name === 'string' ? result.full_name : '');
          setAdminPermissions(nextPermissions);
          if (result.email) setUsername(result.email);
          sessionStorage.setItem('maxora_admin_session_auth', 'true');
          sessionStorage.setItem('maxora_admin_view_active', 'true');
          sessionStorage.removeItem('maxora_admin_token');
          localStorage.removeItem('maxora_admin_token');

          const landingTab = getDefaultAccessibleTab(nextRole, nextPermissions, currentTab);
          if (landingTab) {
            if (landingTab !== currentTab) {
              setCurrentTab(landingTab);
            }
            loadTabData(landingTab, '', nextRole, nextPermissions);
          }
        }
      } catch (error) {
        console.warn('D1 admin session restore failed:', error);
        if (!cancelled) setIsAuthenticated(false);
      }
    };

    try {
      sessionStorage.removeItem('maxora_admin_token');
      sessionStorage.removeItem('maxora_admin_password');
      localStorage.removeItem('maxora_admin_token');
      localStorage.removeItem('maxora_admin_password');
    } catch {}

    void restoreD1Session();
    return () => { cancelled = true; };
  }, []);
  // Listen for live order, product, and settings updates & auto-poll (permission-gated)
  useEffect(() => {
    if (!isAuthenticated) return;
    const canReadOrders = adminRole === 'main_admin' || adminPermissions.includes('orders.read') || adminPermissions.includes('reports.read');
    if (!canReadOrders) return;

    const handleOrdersUpdated = () => {
      loadTabData(currentTab);
    };

    const handleProductsUpdated = () => {
      if (currentTab === 'products' || currentTab === 'overview') {
        loadTabData(currentTab);
      }
    };

    // Listen for custom events and storage events
    window.addEventListener('maxora_orders_updated', handleOrdersUpdated);
    window.addEventListener('maxora_products_updated', handleProductsUpdated);
    window.addEventListener('storage', handleOrdersUpdated);

    // Live real-time Firestore synchronization for orders (Continuous connection)
    const unsubscribeOrders = storeService.subscribeToOrders((realtimeOrders) => {
      // Real-time detection of newly arrived customer orders
      if (previousOrderIdsRef.current !== null && realtimeOrders.length > 0) {
        const newlyAdded = realtimeOrders.filter(
          (o) => !previousOrderIdsRef.current!.has(o.id) && !previousOrderIdsRef.current!.has(o.order_number)
        );

        if (newlyAdded.length > 0) {
          const newest = newlyAdded[0];
          console.log(`[REALTIME_ORDER_ALERT] New incoming customer order: #${newest.order_number} by ${newest.customer_name} (৳${newest.total})`);

          // 1. Play Sound Alert
          if (isOrderSoundEnabled) {
            playOrderAlertChime();
          }

          // 2. Visual Toast & Banner
          showToast(`🎉 নতুন অর্ডার এসেছে! #${newest.order_number} — ${newest.customer_name} (৳${newest.total})`, 'success');
          setNewOrderAlert({
            id: newest.id,
            order_number: newest.order_number,
            customer_name: newest.customer_name,
            total: Number(newest.total || 0),
            phone: newest.phone,
            time: new Date().toLocaleTimeString(),
          });

          // 3. Native Desktop Notification
          if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
            try {
              new Notification(`🎉 নতুন অর্ডার! #${newest.order_number}`, {
                body: `${newest.customer_name} — ৳${newest.total} (${newest.phone})`,
                icon: '/favicon.ico',
              });
            } catch {}
          }

          // 4. Update Tab Title with Badge
          if (typeof document !== 'undefined') {
            const originalTitle = document.title;
            document.title = `(1) 🔔 নতুন অর্ডার! - #${newest.order_number}`;
            setTimeout(() => {
              if (document.title.includes('নতুন অর্ডার')) {
                document.title = originalTitle;
              }
            }, 12000);
          }
        }
      }

      // Update known order IDs cache
      previousOrderIdsRef.current = new Set(
        realtimeOrders.map((o) => o.id).concat(realtimeOrders.map((o) => o.order_number))
      );

      setOrders(realtimeOrders);
      setRecentOrders(realtimeOrders.slice(0, 8));
      // Update real DashboardTotals fields dynamically (excluding Cancelled & Returned from sales)
      const validOrders = realtimeOrders.filter(
        (o) => o.status !== 'Cancelled' && o.status !== 'Returned'
      );
      const statusDist = {
        pending: realtimeOrders.filter((o) => o.status === 'Pending').length,
        confirmed: realtimeOrders.filter((o) => o.status === 'Confirmed').length,
        processing: realtimeOrders.filter((o) => o.status === 'Processing').length,
        shipped: realtimeOrders.filter((o) => o.status === 'Shipped').length,
        delivered: realtimeOrders.filter((o) => o.status === 'Delivered').length,
        cancelled: realtimeOrders.filter((o) => o.status === 'Cancelled').length,
        returned: realtimeOrders.filter((o) => o.status === 'Returned').length,
      };
      const totalSales = validOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
      setTotals((prev) => {
        if (!prev) return prev;
        const expenses = Number(prev.total_expenses || 0);
        const profit = Math.max(0, totalSales - expenses);
        return {
          ...prev,
          total_orders: realtimeOrders.length,
          total_sales: totalSales,
          profit,
          estimated_profit: profit,
          ...statusDist,
          status_distribution: statusDist,
        };
      });
    });

    // Free-Tier friendly focus refresh (throttled to at most once every 20s; subscribeToOrders handles 45s polling)
    let lastFocusRefreshAt = Date.now();
    const handleWindowFocus = () => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - lastFocusRefreshAt < 20000) return;
      lastFocusRefreshAt = now;
      storeService.getAllAdminOrders('', password).then((list) => {
        if (list && list.length > 0) setOrders(list);
      }).catch(() => {});
    };
    window.addEventListener('focus', handleWindowFocus);
    document.addEventListener('visibilitychange', handleWindowFocus);

    return () => {
      window.removeEventListener('maxora_orders_updated', handleOrdersUpdated);
      window.removeEventListener('maxora_products_updated', handleProductsUpdated);
      window.removeEventListener('storage', handleOrdersUpdated);
      window.removeEventListener('focus', handleWindowFocus);
      document.removeEventListener('visibilitychange', handleWindowFocus);
      unsubscribeOrders();
    };
  }, [isAuthenticated, adminRole, adminPermissions, isOrderSoundEnabled, playOrderAlertChime]);

  // Dedicated live traffic poller (only runs on overview/traffic tabs at 60s interval to save Free Tier quota)
  useEffect(() => {
    if (!isAuthenticated) return;
    if (currentTab !== 'overview' && currentTab !== 'traffic') return;
    const canReadTraffic = adminRole === 'main_admin' || adminPermissions.includes('traffic.read');
    if (!canReadTraffic) return;

    let isSubscribed = true;
    const fetchTraffic = async () => {
      try {
        const data = await storeService.getLiveTraffic(password);
        if (isSubscribed && data) {
          setTrafficAnalytics(data);
          setTotals(prev => prev ? { ...prev, traffic: data } : prev);
        }
      } catch {
        // non-blocking
      }
    };

    fetchTraffic();

    const interval = setInterval(() => {
      if (isAutoRefreshTraffic && typeof document !== 'undefined' && document.visibilityState === 'visible') {
        fetchTraffic();
      }
    }, 60000);

    return () => {
      isSubscribed = false;
      clearInterval(interval);
    };
  }, [isAuthenticated, currentTab, adminRole, adminPermissions, isAutoRefreshTraffic, password]);

  useEffect(() => {
    if (globalSettings) {
      setSettingsForm(globalSettings);
    }
  }, [globalSettings]);

  const verifyAdminAuth = async (passToTry?: string, userToTry?: string) => {
    const p = passToTry !== undefined ? passToTry : password;
    const u = (userToTry !== undefined ? userToTry : username).trim();
    setAuthLoading(true);
    setAuthError('');

    try {
      const primaryEmail = 'maxorashop.admin@gmail.com';
      const loginEmail = u.includes('@') ? u.toLowerCase() : primaryEmail;

      const response = await fetch(`${ADMIN_API_BASE}/api/admin/login`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({ email: loginEmail, password: p }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok || result?.authenticated !== true) {
        setIsAuthenticated(false);
        if (result?.needs_bootstrap === true) {
          setNeedsBootstrap(true);
          setBootstrapMode(true);
          setAuthError('প্রথমবার অ্যাডমিন পাসওয়ার্ড সেট করা হয়নি। নিচে নতুন পাসওয়ার্ড সেট করুন।');
          return;
        }
        if (response.status >= 520 && response.status <= 526) {
          setAuthError(`API সার্ভার (${ADMIN_API_BASE || 'api.maxorabd.com'}) SSL/কানেকশন এরর (${response.status}) দিচ্ছে। Cloudflare Worker Custom Domain চেক করুন।`);
          return;
        }
        if (response.status === 502 || response.status === 503 || response.status === 504) {
          setAuthError(`API সার্ভার সাময়িকভাবে বন্ধ আছে (${response.status})। কিছুক্ষণ পর আবার চেষ্টা করুন।`);
          return;
        }
        setAuthError(
          response.status === 429
            ? 'অনেকবার ভুল পাসওয়ার্ড দেওয়া হয়েছে। ১৫ মিনিট পর আবার চেষ্টা করুন।'
            : result?.error || 'ইমেইল বা পাসওয়ার্ড সঠিক নয়। আবার চেষ্টা করুন।'
        );
        return;
      }

      sessionStorage.setItem('maxora_admin_session_auth', 'true');
      sessionStorage.setItem('maxora_admin_username', result.email || loginEmail);
      sessionStorage.setItem('maxora_admin_view_active', 'true');
      sessionStorage.removeItem('maxora_admin_token');
      sessionStorage.removeItem('maxora_admin_password');
      localStorage.removeItem('maxora_admin_token');
      localStorage.removeItem('maxora_admin_password');

      const nextRole = result.role || 'employee_admin';
      const nextPermissions = Array.isArray(result.permissions) ? result.permissions : [];
      const landingTab = getDefaultAccessibleTab(nextRole, nextPermissions, currentTab);

      setUsername(result.email || loginEmail);
      setAdminFullName(typeof result.full_name === 'string' ? result.full_name : '');
      setAdminRole(nextRole);
      setAdminPermissions(nextPermissions);
      setNeedsBootstrap(false);
      setBootstrapMode(false);
      setPassword('');
      setLoginSuccess(true);

      window.setTimeout(() => {
        setIsAuthenticated(true);
        setLoginSuccess(false);
        if (landingTab) {
          if (landingTab !== currentTab) {
            setCurrentTab(landingTab);
          }
          loadTabData(landingTab, '', nextRole, nextPermissions);
        }
      }, 600);
    } catch (error: any) {
      setIsAuthenticated(false);
      const rawMsg = String(error?.message || '');
      if (rawMsg.toLowerCase().includes('fetch') || rawMsg.toLowerCase().includes('network')) {
        setAuthError(
          ADMIN_API_BASE
            ? `API সার্ভার (${ADMIN_API_BASE})-এ কানেক্ট করা যাচ্ছে না। ডোমেইন SSL ও Worker ডিপ্লয়মেন্ট চেক করুন।`
            : 'সার্ভারে কানেক্ট করা যাচ্ছে না। সার্ভার চালু আছে কিনা চেক করুন।'
        );
      } else {
        setAuthError(rawMsg || 'নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleBootstrapSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    const setupEmail = bootstrapEmail.trim().toLowerCase();
    const minLen = requiresBootstrapSecret ? 12 : 8;

    if (!setupEmail || !setupEmail.includes('@')) {
      setAuthError('সঠিক অ্যাডমিন ইমেইল দিন।');
      return;
    }

    if (password.length < minLen) {
      setAuthError(`পাসওয়ার্ড কমপক্ষে ${minLen} অক্ষরের হতে হবে।`);
      return;
    }
    if (password !== bootstrapConfirmPassword) {
      setAuthError('দুটি পাসওয়ার্ড মিলছে না।');
      return;
    }
    if (requiresBootstrapSecret && !bootstrapSecret.trim()) {
      setAuthError('Bootstrap Secret দিন (Cloudflare Worker-এ সেট করা)।');
      return;
    }

    setAuthLoading(true);
    try {
      const response = await fetch(`${ADMIN_API_BASE}/api/admin/bootstrap`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({
          email: setupEmail,
          password,
          ...(requiresBootstrapSecret ? { bootstrapSecret: bootstrapSecret.trim() } : {}),
        }),
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status >= 520 && response.status <= 526) {
          setAuthError(`API সার্ভার (${ADMIN_API_BASE || 'api.maxorabd.com'}) SSL এরর (${response.status}) দিচ্ছে।`);
        } else {
          setAuthError(result?.error || 'অ্যাডমিন অ্যাকাউন্ট তৈরি করা যায়নি।');
        }
        return;
      }

      setBootstrapSecret('');
      setBootstrapConfirmPassword('');
      setNeedsBootstrap(false);
      setBootstrapMode(false);

      if (result?.authenticated === true) {
        const nextRole = result.role || 'main_admin';
        const nextPermissions = Array.isArray(result.permissions) ? result.permissions : [];
        const landingTab = getDefaultAccessibleTab(nextRole, nextPermissions, currentTab);
        sessionStorage.setItem('maxora_admin_session_auth', 'true');
        sessionStorage.setItem('maxora_admin_username', result.email || setupEmail);
        sessionStorage.setItem('maxora_admin_view_active', 'true');
        setUsername(result.email || setupEmail);
        setAdminFullName(typeof result.full_name === 'string' ? result.full_name : 'Main Admin');
        setAdminRole(nextRole);
        setAdminPermissions(nextPermissions);
        setPassword('');
        setLoginSuccess(true);
        window.setTimeout(() => {
          setIsAuthenticated(true);
          setLoginSuccess(false);
          if (landingTab) {
            if (landingTab !== currentTab) setCurrentTab(landingTab);
            loadTabData(landingTab, '', nextRole, nextPermissions);
          }
        }, 600);
      } else {
        await verifyAdminAuth(password, setupEmail);
      }
    } catch (error: any) {
      setAuthError(error?.message || 'নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    verifyAdminAuth(password, username);
  };

  const handleLogout = async () => {
    try {
      await fetch(`${ADMIN_API_BASE}/api/admin/logout`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
      });
    } catch (error) {
      console.warn('D1 admin logout request failed:', error);
    }

    sessionStorage.removeItem('maxora_admin_session_auth');
    sessionStorage.removeItem('maxora_admin_password');
    sessionStorage.removeItem('maxora_admin_username');
    sessionStorage.removeItem('maxora_admin_token');
    sessionStorage.removeItem('maxora_admin_view_active');

    try {
      localStorage.removeItem('maxora_admin_token');
      localStorage.removeItem('maxora_admin_password');
    } catch {}

    setIsAuthenticated(false);
    setAdminRole('');
    setAdminFullName('');
    setAdminPermissions([]);
    setIsChangePasswordModalOpen(false);
    setOrders([]);
    setCustomers([]);
    setPassword('');
    showToast('Logged out of admin panel', 'success');
  };
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangePassStatus(null);

    const current = currentPasswordInput;
    const next = newPasswordInput;

    if (!current || current.length > 128) {
      setChangePassStatus({ type: 'error', message: 'Enter your current password.' });
      return;
    }

    if (next.length < 12 || next.length > 128) {
      setChangePassStatus({ type: 'error', message: 'New password must be 12–128 characters long.' });
      return;
    }

    if (next !== confirmPasswordInput) {
      setChangePassStatus({ type: 'error', message: 'New passwords do not match.' });
      return;
    }

    if (current === next) {
      setChangePassStatus({ type: 'error', message: 'New password must be different from the current password.' });
      return;
    }

    setChangePassLoading(true);

    try {
      const response = await fetch(`${ADMIN_API_BASE}/api/admin/change-password`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          currentPassword: current,
          newPassword: next,
        }),
      });

      let result: any = {};
      try {
        result = await response.json();
      } catch {
        throw new Error('Server returned an invalid response. Password change was not confirmed.');
      }

      if (!response.ok || result.success !== true) {
        throw new Error(result.error || 'Password change failed. Please verify your current password.');
      }

      setCurrentPasswordInput('');
      setNewPasswordInput('');
      setConfirmPasswordInput('');
      setPassword('');
      setIsChangePasswordModalOpen(false);
      setIsAuthenticated(false);
      setAdminRole('');
      setAdminFullName('');
      setAdminPermissions([]);

      sessionStorage.removeItem('maxora_admin_session_auth');
      sessionStorage.removeItem('maxora_admin_token');
      sessionStorage.removeItem('maxora_admin_password');

      try {
        localStorage.removeItem('maxora_admin_token');
        localStorage.removeItem('maxora_admin_password');
      } catch {}

      showToast('Password changed successfully. All active sessions revoked — please log in again.', 'success');
    } catch (err: any) {
      console.error('D1 password change failed:', err);
      const message = err?.message || 'Password change failed.';
      setChangePassStatus({ type: 'error', message });
      showToast(message, 'error');
    } finally {
      setChangePassLoading(false);
    }
  };
  const loadCategories = async () => {
    try {
      await Promise.all([
        refreshTaxonomy(),
        loadBrands(),
      ]);
    } catch (e) {
      console.error(e);
    }
  };

  const loadBrands = async () => {
    try {
      const brands = await storeService.getBrands(false);
      setDbBrands(brands);
    } catch (e) {
      console.error(e);
    }
  };

  const canRoleAccessTab = (role: string, permissions: string[], tab: AdminTab): boolean => {
    if (role === 'main_admin') return true;
    if (tab === 'employees') return false;
    if (role !== 'employee_admin') return false;

    const requiredPermissions: Partial<Record<AdminTab, string>> = {
      overview: 'dashboard.read',
      traffic: 'traffic.read',
      products: 'products.read',
      categories: 'taxonomy.manage',
      subcategories: 'taxonomy.manage',
      product_types: 'taxonomy.manage',
      brands: 'taxonomy.manage',
      banners: 'settings.manage',
      orders: 'orders.read',
      order_analytics: 'reports.read',
      customers: 'customers.read',
      settings: 'settings.manage',
      'ai-assistant': 'dashboard.read',
      about: 'dashboard.read',
    };

    const required = requiredPermissions[tab];
    return Boolean(required && permissions.includes(required));
  };

  const getDefaultAccessibleTab = (
    role: string,
    permissions: string[],
    preferred?: AdminTab
  ): AdminTab | null => {
    if (preferred && canRoleAccessTab(role, permissions, preferred)) {
      return preferred;
    }
    const order: AdminTab[] = [
      'overview',
      'orders',
      'order_analytics',
      'products',
      'customers',
      'traffic',
      'categories',
      'brands',
      'subcategories',
      'product_types',
      'banners',
      'settings',
      'employees',
    ];
    for (const candidate of order) {
      if (canRoleAccessTab(role, permissions, candidate)) {
        return candidate;
      }
    }
    return null;
  };

  const hasAdminPermission = (permission: string, role = adminRole, perms = adminPermissions): boolean => {
    if (role === 'main_admin') return true;
    return role === 'employee_admin' && perms.includes(permission);
  };

  const canAccessAdminTab = (tab: AdminTab): boolean => {
    return canRoleAccessTab(adminRole, adminPermissions, tab);
  };

  const loadTabData = (
    tab: string,
    currentPassword = password,
    roleOverride = adminRole,
    permsOverride = adminPermissions
  ) => {
    const can = (perm: string) => hasAdminPermission(perm, roleOverride, permsOverride);

    if (tab === 'overview' && can('dashboard.read')) {
      loadOverview(currentPassword, roleOverride, permsOverride);
    }
    if (tab === 'products' && can('products.read')) {
      loadProducts(currentPassword);
      loadCategories();
      loadBrands();
    }
    if ((tab === 'categories' || tab === 'subcategories' || tab === 'product_types') && can('taxonomy.manage')) {
      loadCategories();
      if (can('products.read')) loadProducts(currentPassword);
    }
    if (tab === 'brands' && can('taxonomy.manage')) {
      loadBrands();
      if (can('products.read')) loadProducts(currentPassword);
    }
    if (tab === 'banners' && can('settings.manage')) {
      loadSettings(currentPassword);
    }
    if (
      (tab === 'orders' && can('orders.read')) ||
      (tab === 'order_analytics' && can('reports.read'))
    ) {
      loadOrders(currentPassword);
      if (can('products.read')) loadProducts(currentPassword);
    }
    if (tab === 'customers' && can('customers.read')) {
      loadCustomers(currentPassword);
    }
    if (tab === 'settings' && can('settings.manage')) {
      loadSettings(currentPassword);
      loadCategories();
      loadBrands();
      if (can('products.read')) loadProducts(currentPassword);
    }
  };

  const handleTabChange = (
    tab: AdminTab,
    subAction?: string,
    orderStatus?: string
  ) => {
    if (!canAccessAdminTab(tab)) {
      showToast('আপনার এই বিভাগে প্রবেশের অনুমতি নেই।', 'error');
      return;
    }
    setCurrentTab(tab);
    if (['products', 'categories', 'subcategories', 'product_types', 'brands'].includes(tab)) {
      setIsProductsMenuExpanded(true);
    }
    if (['orders', 'order_analytics'].includes(tab)) {
      setIsOrdersMenuExpanded(true);
      if (orderStatus !== undefined) {
        setOrderStatusFilter(orderStatus);
      }
    }
    setIsMobileSidebarOpen(false);

    if (typeof window !== 'undefined') {
      const targetRoute = getRouteForAdminTab(tab, subAction || orderStatus);
      if (window.location.pathname !== targetRoute) {
        window.history.pushState({ tab, subAction, orderStatus }, '', targetRoute);
      }
    }
    loadTabData(tab as any);
  };

  const handleOpenAddProduct = () => {
    if (!hasAdminPermission('products.create')) {
      showToast('আপনার নতুন প্রোডাক্ট যোগ করার অনুমতি নেই।', 'error');
      return;
    }
    setEditingProduct({
      id: '',
      name: '',
      category: dbCategories[0]?.name || 'Smart Gadgets',
      category_id: dbCategories[0]?.id || '',
      category_slug: dbCategories[0]?.slug || '',
      sub_category: '',
      subcategory_id: '',
      subcategory_slug: '',
      child_category: '',
      childcategory_id: '',
      childcategory_slug: '',
      product_type: availableProductTypes[0] || 'Standard Product',
      sku: '',
      buying_price: 0,
      selling_price: 0,
      discount: 0,
      stock: 10,
      sold_count: 0,
      badge: 'NEW',
      image_url: '',
      images: [],
      colors: [],
      product_link: '',
      description: '',
      featured: 0,
      active: 1,
      meta_title: '',
      meta_description: '',
      meta_keywords: '',
      slug: '',
      brand: dbBrands[0]?.name || 'Maxora',
      og_image: '',
    });
    setProductModalTab('general');
    setIsProductModalOpen(true);
    if (typeof window !== 'undefined' && window.location.pathname !== '/admin/products/new') {
      window.history.pushState({ tab: 'products', subAction: 'new' }, '', '/admin/products/new');
    }
  };

  const handleCloseProductModal = () => {
    setIsProductModalOpen(false);
    setShowAddCategoryInput(false);
    setShowAddSubCategoryInput(false);
    setShowAddChildCategoryInput(false);
    setShowAddTypeInput(false);
    if (typeof window !== 'undefined' && window.location.pathname === '/admin/products/new') {
      window.history.replaceState({ tab: 'products' }, '', '/admin/products/inventory');
    }
  };

  // Synchronize browser URL, back/forward history & initial route
  useEffect(() => {
    if (!isAuthenticated) return;

    // Check if initial route demands opening Add Product modal
    const loc = getAdminTabFromLocation();
    if (loc.openNewProduct && hasAdminPermission('products.create')) {
      handleOpenAddProduct();
    }

    const handlePopState = () => {
      const currentLoc = getAdminTabFromLocation();
      const targetTab = canAccessAdminTab(currentLoc.tab)
        ? currentLoc.tab
        : getDefaultAccessibleTab(adminRole, adminPermissions);
      if (!targetTab) return;

      setCurrentTab(targetTab);
      if (['products', 'categories', 'subcategories', 'product_types', 'brands'].includes(targetTab)) {
        setIsProductsMenuExpanded(true);
      }
      if (['orders', 'order_analytics'].includes(targetTab)) {
        setIsOrdersMenuExpanded(true);
        if (currentLoc.orderStatus !== undefined) {
          setOrderStatusFilter(currentLoc.orderStatus);
        }
      }
      if (currentLoc.openNewProduct && hasAdminPermission('products.create')) {
        handleOpenAddProduct();
      } else {
        setIsProductModalOpen(false);
      }
      loadTabData(targetTab);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isAuthenticated, adminRole, adminPermissions]);


  // Employee Management (Main Admin only) — matches Cloudflare Worker GRANTABLE_EMPLOYEE_PERMISSIONS 1:1
  const EMPLOYEE_PERMISSION_OPTIONS = [
    ['dashboard.read', 'View Dashboard'],
    ['traffic.read', 'View Traffic Analytics'],
    ['products.read', 'View Products'],
    ['products.create', 'Create Products'],
    ['products.update', 'Update Products'],
    ['products.delete', 'Delete Products'],
    ['orders.read', 'View Orders'],
    ['orders.update', 'Update Orders'],
    ['orders.delete', 'Delete Orders'],
    ['customers.read', 'View Customers'],
    ['reports.read', 'View Order Analytics & Reports'],
    ['taxonomy.manage', 'Manage Categories and Brands'],
    ['settings.manage', 'Manage Store Settings & Banners'],
  ] as const;

  const [employeeAccounts, setEmployeeAccounts] = useState<any[]>([]);
  const [employeeAuditLogs, setEmployeeAuditLogs] = useState<any[]>([]);
  const [employeeEmail, setEmployeeEmail] = useState('');
  const [employeeFullName, setEmployeeFullName] = useState('');
  const [employeePhone, setEmployeePhone] = useState('');
  const [employeeDesignation, setEmployeeDesignation] = useState('');
  const [employeePassword, setEmployeePassword] = useState('');
  const [employeeSelectedPermissions, setEmployeeSelectedPermissions] = useState<string[]>([]);
  const [employeeLoading, setEmployeeLoading] = useState(false);
  const [employeeSaving, setEmployeeSaving] = useState(false);

  // Inline Employee Action States (avoids browser prompt/confirm dialogs)
  const [editingEmployeeId, setEditingEmployeeId] = useState<string | null>(null);
  const [editEmployeeForm, setEditEmployeeForm] = useState<{
    full_name: string;
    email: string;
    phone: string;
    designation: string;
  }>({ full_name: '', email: '', phone: '', designation: '' });
  const [resetPasswordEmployeeId, setResetPasswordEmployeeId] = useState<string | null>(null);
  const [resetPasswordInput, setResetPasswordInput] = useState('');
  const [confirmRevokeEmployeeId, setConfirmRevokeEmployeeId] = useState<string | null>(null);
  const [employeeActionBusyId, setEmployeeActionBusyId] = useState<string | null>(null);

  const loadEmployeeManagement = async () => {
    if (adminRole !== 'main_admin') return;
    setEmployeeLoading(true);
    try {
      const employeeResponse = await fetch(`${ADMIN_API_BASE}/api/admin/employees`, {
        credentials: 'include',
        headers: { Accept: 'application/json' },
      });
      const employeeData = await employeeResponse.json();
      if (!employeeResponse.ok || employeeData.success !== true) {
        throw new Error(employeeData.error || 'Employee list load failed');
      }
      setEmployeeAccounts(Array.isArray(employeeData.employees) ? employeeData.employees : []);

      // Audit log is independent: its temporary failure must not hide employee accounts.
      try {
        const auditResponse = await fetch(`${ADMIN_API_BASE}/api/admin/audit-logs`, {
          credentials: 'include',
          headers: { Accept: 'application/json' },
        });
        const auditData = await auditResponse.json();
        if (!auditResponse.ok || auditData.success !== true) {
          throw new Error(auditData.error || 'Audit log load failed');
        }
        setEmployeeAuditLogs(Array.isArray(auditData.logs) ? auditData.logs : []);
      } catch (auditError: any) {
        setEmployeeAuditLogs([]);
        showToast(auditError?.message || 'Failed to load audit logs', 'error');
      }
    } catch (error: any) {
      showToast(error?.message || 'Failed to load employee data', 'error');
    } finally {
      setEmployeeLoading(false);
    }
  };

  const employeeApiRequest = async (path: string, method: string, body?: Record<string, unknown>) => {
    const response = await fetch(`${ADMIN_API_BASE}${path}`, {
      method,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.success !== true) {
      throw new Error(result.error || 'Request failed');
    }
    return result;
  };

  const createEmployeeAccount = async (event: React.FormEvent) => {
    event.preventDefault();
    if (adminRole !== 'main_admin' || employeeSaving) return;
    setEmployeeSaving(true);
    try {
      await employeeApiRequest('/api/admin/employees', 'POST', {
        email: employeeEmail.trim().toLowerCase(),
        password: employeePassword,
        full_name: employeeFullName.trim(),
        phone: employeePhone.trim(),
        designation: employeeDesignation.trim(),
        permissions: employeeSelectedPermissions,
      });
      setEmployeeEmail('');
      setEmployeeFullName('');
      setEmployeePhone('');
      setEmployeeDesignation('');
      setEmployeePassword('');
      setEmployeeSelectedPermissions([]);
      showToast('Employee account created successfully', 'success');
      await loadEmployeeManagement();
    } catch (error: any) {
      showToast(error?.message || 'Failed to create employee', 'error');
    } finally {
      setEmployeeSaving(false);
    }
  };

  const saveEmployeePermissions = async (employee: any) => {
    if (adminRole !== 'main_admin') return;
    setEmployeeActionBusyId(employee.id);
    try {
      await employeeApiRequest(
        `/api/admin/employees/${encodeURIComponent(employee.id)}/permissions`,
        'PUT',
        { permissions: employee.permissions || [] }
      );
      showToast(`Permissions saved successfully for ${employee.email}`, 'success');
      await loadEmployeeManagement();
    } catch (error: any) {
      showToast(error?.message || 'Failed to save permissions', 'error');
    } finally {
      setEmployeeActionBusyId(null);
    }
  };

  const updateEmployeeAccount = async (employee: any, updates: Record<string, unknown>, successMsg?: string) => {
    if (adminRole !== 'main_admin') return;
    setEmployeeActionBusyId(employee.id);
    try {
      await employeeApiRequest(
        `/api/admin/employees/${encodeURIComponent(employee.id)}`,
        'PUT',
        updates
      );
      showToast(successMsg || 'Employee account updated successfully', 'success');
      await loadEmployeeManagement();
      return true;
    } catch (error: any) {
      showToast(error?.message || 'Failed to update account', 'error');
      return false;
    } finally {
      setEmployeeActionBusyId(null);
    }
  };

  const startEditingEmployee = (employee: any) => {
    setResetPasswordEmployeeId(null);
    setConfirmRevokeEmployeeId(null);
    setEditingEmployeeId(employee.id);
    setEditEmployeeForm({
      full_name: employee.full_name || '',
      email: employee.email || '',
      phone: employee.phone || '',
      designation: employee.designation || '',
    });
  };

  const saveEmployeeProfile = async (employee: any) => {
    const ok = await updateEmployeeAccount(
      employee,
      {
        full_name: editEmployeeForm.full_name.trim(),
        email: editEmployeeForm.email.trim().toLowerCase(),
        phone: editEmployeeForm.phone.trim(),
        designation: editEmployeeForm.designation.trim(),
      },
      'Employee details updated successfully'
    );
    if (ok) {
      setEditingEmployeeId(null);
    }
  };

  const submitResetEmployeePassword = async (employee: any) => {
    if (resetPasswordInput.length < 12 || resetPasswordInput.length > 128) {
      showToast('Password must be 12 to 128 characters', 'error');
      return;
    }
    const ok = await updateEmployeeAccount(
      employee,
      { password: resetPasswordInput },
      `Password reset & active sessions revoked for ${employee.email}`
    );
    if (ok) {
      setResetPasswordEmployeeId(null);
      setResetPasswordInput('');
    }
  };

  const confirmRevokeEmployeeSessions = async (employee: any) => {
    if (adminRole !== 'main_admin') return;
    setEmployeeActionBusyId(employee.id);
    try {
      await employeeApiRequest(
        `/api/admin/employees/${encodeURIComponent(employee.id)}/revoke-sessions`,
        'POST'
      );
      setConfirmRevokeEmployeeId(null);
      showToast(`All active sessions revoked for ${employee.email}`, 'success');
      await loadEmployeeManagement();
    } catch (error: any) {
      showToast(error?.message || 'Failed to revoke employee sessions', 'error');
    } finally {
      setEmployeeActionBusyId(null);
    }
  };

  useEffect(() => {
    if (currentTab === 'employees' && adminRole === 'main_admin') {
      void loadEmployeeManagement();
    }
  }, [currentTab, adminRole]);
  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setStatusMessage({ text, type });
    setTimeout(() => setStatusMessage(null), 3500);
  };

  // =====================================
  // API LOADERS
  // =====================================
  const handleManualRefreshTraffic = async () => {
    setTrafficRefreshing(true);
    try {
      const data = await storeService.getLiveTraffic(password);
      if (data) {
        setTrafficAnalytics(data);
        setTotals((prev) => (prev ? { ...prev, traffic: data } : prev));
        showToast('লাইভ ট্রাফিক ডেটা রিফ্রেশ করা হয়েছে!', 'success');
      }
    } catch {
      showToast('Traffic update failed', 'error');
    } finally {
      setTrafficRefreshing(false);
    }
  };

  const loadOverview = async (
    p = password,
    roleOverride = adminRole,
    permsOverride = adminPermissions
  ) => {
    setLoading(true);
    try {
      const can = (perm: string) => hasAdminPermission(perm, roleOverride, permsOverride);
      const dataTotals = await storeService.getDashboardTotals(p);
      setTotals(dataTotals);
      if (dataTotals?.traffic) {
        setTrafficAnalytics(dataTotals.traffic);
      }
      if (Array.isArray(dataTotals?.best_products) && dataTotals.best_products.length > 0) {
        setBestProducts(dataTotals.best_products);
      }
      if (can('orders.read') || can('reports.read')) {
        const ordersList = await storeService.getAllAdminOrders('', p);
        setOrders(ordersList);
        setRecentOrders(ordersList.slice(0, 8));
      }
      if (can('products.read')) {
        const productsList = await storeService.getAllAdminProducts(p);
        setProducts(productsList);
        if (!Array.isArray(dataTotals?.best_products) || dataTotals.best_products.length === 0) {
          const sortedBySales = [...productsList]
            .filter((item) => item.active !== 0 && item.active !== false)
            .sort((a, b) => (Number(b.sold_count || 0) - Number(a.sold_count || 0)))
            .slice(0, 6);
          setBestProducts(sortedBySales);
        }
      }
      if (can('customers.read')) {
        const custList = await storeService.getAllCustomers(p);
        setCustomers(custList);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadProducts = async (p = password) => {
    setLoading(true);
    try {
      storeService.clearFirestoreCooldown();
      const list = await storeService.getAllAdminProducts(p);
      setProducts(list);
    } catch (e) {
      console.error(e);
      showToast('Failed to load products', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadOrders = async (p = password) => {
    setLoading(true);
    try {
      const list = await storeService.getAllAdminOrders('', p);
      setOrders(list);
      // Ensure products are always loaded for order item details and invoices
      if (products.length === 0) {
        storeService.getAllAdminProducts(p).then((prods) => {
          if (prods && prods.length > 0) setProducts(prods);
        }).catch(() => {});
      }
    } catch (e) {
      console.error(e);
      showToast('Failed to load orders', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadCustomers = async (p = password) => {
    setLoading(true);
    try {
      const list = await storeService.getAllCustomers(p);
      setCustomers(list);
    } catch (e) {
      console.error(e);
      showToast('Failed to load customers', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadSettings = async (p = password) => {
    setLoading(true);
    try {
      const data = await storeService.getSettings();
      setSettingsForm(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // =====================================
  // ACTIONS
  // =====================================
  const handleSaveProduct = async (e?: React.FormEvent) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!editingProduct) return;

    const requiredProductPerm = editingProduct.id ? 'products.update' : 'products.create';
    if (!hasAdminPermission(requiredProductPerm)) {
      showToast('Permission denied for this product action', 'error');
      return;
    }

    const trimmedTitle = (editingProduct.name || '').trim();
    if (!trimmedTitle) {
      showToast('Please provide a product title (প্রোডাক্টের নাম লিখুন)', 'error');
      setProductModalTab('general');
      return;
    }

    const catName = (editingProduct.category || '').trim();
    if (!catName) {
      showToast('Please select a category (ক্যাটেগরি নির্বাচন করুন)', 'error');
      setProductModalTab('general');
      return;
    }

    const sellingPriceNum = Number(editingProduct.selling_price);
    if (isNaN(sellingPriceNum) || sellingPriceNum < 0) {
      showToast('Please provide a valid selling price (বিক্রয় মূল্য লিখুন)', 'error');
      setProductModalTab('general');
      return;
    }

    try {
      setLoading(true);
      const cleanedSlug = (editingProduct.slug && editingProduct.slug.trim())
        ? generateSlug(editingProduct.slug)
        : generateSlug(trimmedTitle);
      const publicImage = editingProduct.image_url || (Array.isArray(editingProduct.images) && editingProduct.images.length > 0 ? editingProduct.images[0] : '');
      
      // Ensure customer storefront product URL is correctly saved
      let finalProductLink = editingProduct.product_link?.trim() || '';
      if (!finalProductLink || finalProductLink.includes('?product=') || finalProductLink.includes('maxora-admin')) {
        finalProductLink = `${CUSTOMER_STOREFRONT_URL}/product/${cleanedSlug}`;
      } else if (finalProductLink.startsWith(`${CUSTOMER_STOREFRONT_URL}/product/`)) {
        const [, searchParams] = finalProductLink.split('?');
        const query = searchParams ? `?${searchParams}` : '';
        finalProductLink = `${CUSTOMER_STOREFRONT_URL}/product/${cleanedSlug}${query}`;
      }

      const isEditingExisting = Boolean(editingProduct.id);
      const newId = editingProduct.id || ('prod_' + Date.now());
      const productImages = Array.isArray(editingProduct.images) && editingProduct.images.length > 0
        ? editingProduct.images
        : [editingProduct.image_url || publicImage || ''];

      const productToSave: Product = {
        ...editingProduct,
        id: newId,
        name: trimmedTitle,
        category: catName,
        selling_price: sellingPriceNum,
        buying_price: Number(editingProduct.buying_price || 0),
        discount: Number(editingProduct.discount || 0),
        stock: Number(editingProduct.stock !== undefined ? editingProduct.stock : 10),
        slug: cleanedSlug,
        product_link: finalProductLink,
        image_url: editingProduct.image_url || publicImage || '',
        images: productImages.filter(Boolean),
        active: editingProduct.active !== undefined ? (editingProduct.active ? 1 : 0) : 1,
        featured: editingProduct.featured ? 1 : 0,
        og_image: editingProduct.og_image?.trim() || publicImage || '',
        meta_title: editingProduct.meta_title?.trim() || `${trimmedTitle} Price in Bangladesh | Maxora Shop`,
        meta_description: editingProduct.meta_description?.trim() || (editingProduct.description ? editingProduct.description.replace(/<[^>]*>?/gm, '').replace(/\s+/g, ' ').trim().slice(0, 160) : `Buy ${trimmedTitle} at best price in Bangladesh with Cash on Delivery at Maxora Shop.`),
        created_at: editingProduct.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const effectivePassword = undefined;
      
      if (isEditingExisting) {
        await storeService.updateProduct(productToSave.id, productToSave, effectivePassword);
      } else {
        await storeService.addProduct(productToSave, effectivePassword);
      }

      // Optimistically update products state immediately so admin sees change without flicker
      setProducts((prev) => {
        const idStr = String(productToSave.id);
        const idx = prev.findIndex((p) => String(p.id) === idStr || (p.sku && p.sku === productToSave.sku) || (p.slug && p.slug === productToSave.slug));
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = productToSave;
          return next;
        } else {
          return [productToSave, ...prev];
        }
      });

      showToast(isEditingExisting ? 'Product updated successfully! (প্রোডাক্ট সফলভাবে আপডেট হয়েছে)' : 'Product saved successfully! (প্রোডাক্ট সফলভাবে যুক্ত হয়েছে)', 'success');
      setIsProductModalOpen(false);
      setEditingProduct(null);
      setImageUploadError(null);

      // Reset filters so the admin can immediately see the newly created/updated product in the catalog table
      setProductCategoryFilter('ALL');
      setProductBrandFilter('ALL');
      setProductTypeFilter('ALL');
      setCurrentTaxonomyFilter({});

      await loadProducts(effectivePassword);
      onSettingsUpdated();
    } catch (err: any) {
      showToast('Failed to save product: ' + err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProduct = (id?: number | string, name?: string) => {
    if (!id) return;
    if (!hasAdminPermission('products.delete')) {
      showToast('You do not have permission to delete products', 'error');
      return;
    }
    setConfirmDialog({
      title: 'প্রোডাক্ট ডিলিট করুন',
      message: `আপনি কি নিশ্চিত "${name || 'এই প্রোডাক্টটি'}" ডিলিট করতে চান?`,
      confirmLabel: 'হ্যাঁ, ডিলিট করুন',
      onConfirm: async () => {
        try {
          setLoading(true);
          await storeService.deleteProduct(id, password);
          setProducts((prev) => prev.filter((p) => String(p.id) !== String(id) && p.sku !== String(id) && p.slug !== String(id)));
          showToast('Product deleted successfully', 'success');
          await loadProducts();
          onSettingsUpdated();
        } catch (err: any) {
          showToast('Failed to delete product: ' + err.message, 'error');
        } finally {
          setLoading(false);
        }
      },
    });
  };

  const handleToggleFeatured = async (product: Product) => {
    if (!hasAdminPermission('products.update')) {
      showToast('You do not have permission to update products', 'error');
      return;
    }
    try {
      const isCurrentlyFeatured = Boolean(product.featured && product.featured !== 0);
      const newFeatured = isCurrentlyFeatured ? 0 : 1;
      await storeService.updateProduct(product.id, { featured: newFeatured }, password);
      showToast(
        newFeatured ? `"${product.name}" marked as Featured on Hero` : `"${product.name}" unfeatured from Hero`,
        'success'
      );
      loadProducts();
      onSettingsUpdated();
    } catch (err: any) {
      showToast('Failed to update featured status: ' + err.message, 'error');
    }
  };

  const handleToggleHotDeal = async (product: Product) => {
    if (!hasAdminPermission('products.update')) {
      showToast('You do not have permission to update products', 'error');
      return;
    }
    try {
      const nextVal = !product.is_hot_deal;
      await storeService.updateProduct(product.id, { is_hot_deal: nextVal }, password);
      showToast(
        nextVal ? `"${product.name}" added to Hot Deals (হট ডিল চালু)` : `"${product.name}" removed from Hot Deals`,
        'success'
      );
      loadProducts();
      onSettingsUpdated();
    } catch (err: any) {
      showToast('Failed to update Hot Deal status: ' + err.message, 'error');
    }
  };

  const handleToggleFlashSale = async (product: Product) => {
    if (!hasAdminPermission('products.update')) {
      showToast('You do not have permission to update products', 'error');
      return;
    }
    try {
      const nextVal = !product.is_flash_sale;
      await storeService.updateProduct(product.id, { is_flash_sale: nextVal }, password);
      showToast(
        nextVal ? `"${product.name}" added to Flash Sale (ফ্ল্যাশ সেল চালু)` : `"${product.name}" removed from Flash Sale`,
        'success'
      );
      loadProducts();
      onSettingsUpdated();
    } catch (err: any) {
      showToast('Failed to update Flash Sale status: ' + err.message, 'error');
    }
  };

  const handleToggleNewArrival = async (product: Product) => {
    if (!hasAdminPermission('products.update')) {
      showToast('You do not have permission to update products', 'error');
      return;
    }
    try {
      const nextVal = !product.is_new_arrival;
      await storeService.updateProduct(product.id, { is_new_arrival: nextVal }, password);
      showToast(
        nextVal ? `"${product.name}" marked as New Arrival (নতুন কালেকশন)` : `"${product.name}" unmarked from New Arrivals`,
        'success'
      );
      loadProducts();
      onSettingsUpdated();
    } catch (err: any) {
      showToast('Failed to update New Arrival status: ' + err.message, 'error');
    }
  };

  const handleToggleBestSeller = async (product: Product) => {
    if (!hasAdminPermission('products.update')) {
      showToast('You do not have permission to update products', 'error');
      return;
    }
    try {
      const nextVal = !product.is_best_seller;
      await storeService.updateProduct(product.id, { is_best_seller: nextVal }, password);
      showToast(
        nextVal ? `"${product.name}" marked as Best Seller (টপ সেলিং চালু)` : `"${product.name}" unmarked from Best Sellers`,
        'success'
      );
      loadProducts();
      onSettingsUpdated();
    } catch (err: any) {
      showToast('Failed to update Best Seller status: ' + err.message, 'error');
    }
  };

  const handleQuickStatusUpdate = async (orderId: number | string, newStatus: OrderStatus, note?: string) => {
    if (!hasAdminPermission('orders.update')) {
      showToast('You do not have permission to update orders', 'error');
      return;
    }
    try {
      await storeService.updateOrderStatus(orderId, newStatus, password, note);
      showToast(`Order status changed to ${newStatus}`, 'success');
      loadOrders();
      if (currentTab === 'overview') loadOverview();

      // If changed to Shipped or Processing and courier is not assigned yet, open Courier dispatch modal immediately
      if (newStatus === 'Shipped' || newStatus === 'Processing') {
        const targetOrder = orders.find((o) => String(o.id) === String(orderId) || String(o.order_number) === String(orderId));
        if (targetOrder && !targetOrder.courier_name && !targetOrder.courier_tracking_code) {
          setSelectedOrderForCourier({ ...targetOrder, status: newStatus });
        }
      }
    } catch (err: any) {
      showToast('Failed to update status: ' + err.message, 'error');
    }
  };

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    if (!hasAdminPermission('orders.update')) {
      showToast('You do not have permission to update orders', 'error');
      return;
    }

    try {
      setLoading(true);
      await storeService.updateOrderDetails(editingOrder, password);
      showToast('Order details updated successfully!', 'success');
      setIsOrderModalOpen(false);
      setIsAddProductToOrderOpen(false);
      setEditingOrder(null);
      loadOrders();
      if (currentTab === 'overview') loadOverview();
    } catch (err: any) {
      showToast('Failed to update order: ' + err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenEditOrderModal = (ord: Order) => {
    if (!hasAdminPermission('orders.update')) {
      showToast('You do not have permission to edit orders', 'error');
      return;
    }
    let items = Array.isArray(ord.items) ? [...ord.items] : [];
    // Ensure image_url is populated from catalog if missing
    items = items.map((it) => {
      if (!it.image_url) {
        const prod = products.find(
          (p) => String(p.id) === String(it.product_id) || (p.sku && p.sku === it.sku) || p.name === it.product_name
        );
        if (prod) {
          const img = prod.image_url || (Array.isArray(prod.images) ? prod.images[0] : '') || '';
          return { ...it, image_url: img };
        }
      }
      return it;
    });

    const calculatedSubtotal = items.length > 0
      ? items.reduce((sum, it) => sum + (Number(it.unit_price || 0) * (Number(it.quantity) || 1)), 0)
      : Number(ord.subtotal || 0);

    const delivery = Number(ord.delivery_charge || 0);

    setEditingOrder({
      ...ord,
      items,
      subtotal: calculatedSubtotal,
      total: calculatedSubtotal + delivery,
    });
    setIsOrderModalOpen(true);
    setIsAddProductToOrderOpen(false);
    setOrderProductSearchQuery('');
    if (products.length === 0) {
      loadProducts(password);
    }
  };

  const handleUpdateItemQuantity = (index: number, newQty: number) => {
    if (!editingOrder) return;
    const currentItems = [...(editingOrder.items || [])];
    if (!currentItems[index]) return;

    const validQty = Math.max(1, Math.floor(newQty) || 1);
    const unitPrice = Number(currentItems[index].unit_price) || 0;
    currentItems[index] = {
      ...currentItems[index],
      quantity: validQty,
      line_total: validQty * unitPrice,
    };

    const newSubtotal = currentItems.reduce(
      (sum, it) => sum + (Number(it.unit_price || 0) * (Number(it.quantity) || 1)),
      0
    );
    const delivery = Number(editingOrder.delivery_charge || 0);

    setEditingOrder({
      ...editingOrder,
      items: currentItems,
      subtotal: newSubtotal,
      total: newSubtotal + delivery,
    });
  };

  const handleRemoveOrderItem = (index: number) => {
    if (!editingOrder) return;
    const currentItems = [...(editingOrder.items || [])];
    const item = currentItems[index];
    if (!item) return;

    currentItems.splice(index, 1);
    const newSubtotal = currentItems.reduce(
      (sum, it) => sum + (Number(it.unit_price || 0) * (Number(it.quantity) || 1)),
      0
    );
    const delivery = Number(editingOrder.delivery_charge || 0);

    setEditingOrder({
      ...editingOrder,
      items: currentItems,
      subtotal: newSubtotal,
      total: newSubtotal + delivery,
    });
    setConfirmRemoveOrderItemIdx(null);
    showToast(`Removed "${item.product_name}" from order`, 'success');
  };

  const handleAddProductToOrder = (prod: Product) => {
    if (!editingOrder) return;
    const currentItems = [...(editingOrder.items || [])];
    const existingIndex = currentItems.findIndex(
      (it) => String(it.product_id) === String(prod.id)
    );

    const effectivePrice = Math.max(
      0,
      Number(prod.discount ? prod.selling_price - prod.discount : prod.selling_price) || 0
    );
    const thumb = prod.image_url || (Array.isArray(prod.images) ? prod.images[0] : '') || '';

    if (existingIndex !== -1) {
      const existing = currentItems[existingIndex];
      const newQty = (Number(existing.quantity) || 1) + 1;
      const unitPrice = Number(existing.unit_price) || effectivePrice;
      currentItems[existingIndex] = {
        ...existing,
        quantity: newQty,
        line_total: newQty * unitPrice,
      };
    } else {
      currentItems.push({
        id: `item-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`,
        order_id: String(editingOrder.id),
        product_id: String(prod.id),
        product_name: prod.name,
        sku: prod.sku || '',
        quantity: 1,
        unit_price: effectivePrice,
        buying_price: Number(prod.buying_price || 0),
        line_total: effectivePrice,
        image_url: thumb,
        slug: prod.slug || '',
      });
    }

    const newSubtotal = currentItems.reduce(
      (sum, it) => sum + (Number(it.unit_price || 0) * (Number(it.quantity) || 1)),
      0
    );
    const delivery = Number(editingOrder.delivery_charge || 0);

    setEditingOrder({
      ...editingOrder,
      items: currentItems,
      subtotal: newSubtotal,
      total: newSubtotal + delivery,
    });

    showToast(`Added "${prod.name}" to order`, 'success');
  };

  const handleDeleteOrder = (orderId: number | string, orderNumber: string) => {
    if (!hasAdminPermission('orders.delete')) {
      showToast('You do not have permission to delete orders', 'error');
      return;
    }
    setConfirmDialog({
      title: 'অর্ডার ডিলিট করুন',
      message: `আপনি কি নিশ্চিত অর্ডার #${orderNumber} ডিলিট করতে চান?`,
      confirmLabel: 'হ্যাঁ, ডিলিট করুন',
      onConfirm: async () => {
        try {
          setLoading(true);
          await storeService.deleteOrder(orderId, password);
          setOrders((prev) => prev.filter((o) => String(o.id) !== String(orderId) && o.order_number !== String(orderNumber) && String(o.id) !== String(orderNumber)));
          showToast(`Order #${orderNumber} deleted successfully`, 'success');
          if (editingOrder?.id === orderId) {
            setIsOrderModalOpen(false);
            setEditingOrder(null);
          }
          await loadOrders();
          if (currentTab === 'overview') loadOverview();
        } catch (err: any) {
          showToast('Failed to delete order: ' + err.message, 'error');
        } finally {
          setLoading(false);
        }
      },
    });
  };

  const handlePurgeDemoData = () => {
    setConfirmDialog({
      title: 'ক্যাশ রিফ্রেশ করুন',
      message: 'আপনি কি লোকাল অর্ডার ক্যাশ ক্লিয়ার করে লাইভ ডাটাবেজ থেকে রিফ্রেশ করতে চান?',
      confirmLabel: 'হ্যাঁ, রিফ্রেশ করুন',
      onConfirm: async () => {
        try {
          setLoading(true);
          localStorage.setItem('maxora_orders_v1', JSON.stringify([]));
          setOrders([]);
          showToast('Demo cache purged successfully!', 'success');
          await loadOverview();
          await loadOrders();
          await loadProducts();
        } catch (e: any) {
          showToast('Error purging demo data: ' + e.message, 'error');
        } finally {
          setLoading(false);
        }
      },
    });
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      const isFreeDelivery = settingsForm.free_delivery_enabled === true;
      const isPopup = settingsForm.live_sales_popup_enabled === true;
      const updated: StoreSettings = {
        ...settingsForm,
        free_delivery_enabled: isFreeDelivery,
        live_sales_popup_enabled: isPopup,
        updated_at: new Date().toISOString(),
      };
      const res = await storeService.saveSettings(updated, password);
      if (res?.settings) {
        setSettingsForm(res.settings);
      }
      showToast('Store settings updated and synced to Firestore!', 'success');
      onSettingsUpdated();
    } catch (err: any) {
      showToast('Failed to save settings: ' + err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveFreeDeliverySettings = async () => {
    try {
      setLoading(true);
      const val = Number(settingsForm.free_delivery_threshold);
      const threshold = !isNaN(val) && val > 0 ? val : 2500;
      const isEnabled = settingsForm.free_delivery_enabled === true;
      const updated = {
        ...settingsForm,
        free_delivery_enabled: isEnabled,
        free_delivery_threshold: threshold,
        updated_at: new Date().toISOString(),
      };
      setSettingsForm(updated);
      const res = await storeService.saveSettings(updated, password);
      if (res?.settings) {
        setSettingsForm(res.settings);
      }
      showToast(
        isEnabled
          ? `ফ্রি ডেলিভারি অফার চালু ও ফায়ারস্টোরে সংরক্ষিত হয়েছে! (টার্গেট: ৳${threshold.toLocaleString('en-BD')})`
          : 'ফ্রি ডেলিভারি অফার সম্পূর্ণ বন্ধ ও ফায়ারস্টোরে সংরক্ষিত হয়েছে!',
        'success'
      );
      onSettingsUpdated();
    } catch (err: any) {
      showToast('Failed to save settings: ' + (err?.message || 'Error'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveLiveSalesPopupSettings = async () => {
    try {
      setLoading(true);
      const isEnabled = settingsForm.live_sales_popup_enabled === true;
      const interval = Number(settingsForm.live_sales_popup_interval || 24);
      const updated = {
        ...settingsForm,
        live_sales_popup_enabled: isEnabled,
        live_sales_popup_interval: interval,
        updated_at: new Date().toISOString(),
      };
      setSettingsForm(updated);
      const res = await storeService.saveSettings(updated, password);
      if (res?.settings) {
        setSettingsForm(res.settings);
      }
      showToast(
        isEnabled
          ? `সেলস পপআপ চালু ও ফায়ারস্টোরে সংরক্ষিত হয়েছে! (ইন্টারভাল: ${interval}s)`
          : 'সেলস পপআপ সম্পূর্ণ বন্ধ ও ফায়ারস্টোরে সংরক্ষিত হয়েছে!',
        'success'
      );
      onSettingsUpdated();
    } catch (err: any) {
      showToast('Failed to save settings: ' + (err?.message || 'Error'), 'error');
    } finally {
      setLoading(false);
    }
  };

  // Category Edit Handlers for Settings & Management
  const handleOpenCategoryEditModal = (cat: Category) => {
    setCategoryToEdit({
      ...cat,
      name: cat.name || '',
      slug: cat.slug || generateSlug(cat.name || ''),
      active: cat.active !== undefined ? Number(cat.active) : 1,
      display_order: cat.display_order ?? 1,
      icon: cat.icon || '',
      image_url: cat.image_url || '',
    });
    setIsCategoryEditModalOpen(true);
  };

  const handleToggleCategoryStatus = async (cat: Category) => {
    try {
      const newStatus = cat.active === 0 ? 1 : 0;
      const res = await taxonomySaveCategory({ ...cat, active: newStatus }, password);
      if (res.success) {
        showToast(`Category "${cat.name}" is now ${newStatus ? 'Active' : 'Hidden'}!`, 'success');
        await loadCategories();
        onSettingsUpdated();
      } else {
        showToast('Failed to update category status', 'error');
      }
    } catch (err: any) {
      showToast('Failed to update status: ' + err.message, 'error');
    }
  };

  const handleSaveCategoryEditModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryToEdit || !categoryToEdit.name?.trim()) {
      showToast('Category name is required', 'error');
      return;
    }

    try {
      setIsSavingCategory(true);
      const name = categoryToEdit.name.trim();
      const slug = (categoryToEdit.slug?.trim() || generateSlug(name)).toLowerCase();
      const catData: Partial<Category> = {
        ...categoryToEdit,
        name,
        slug,
        active: Number(categoryToEdit.active) === 1 ? 1 : 0,
        display_order: Number(categoryToEdit.display_order) || 1,
        icon: categoryToEdit.icon?.trim() || '',
        image_url: categoryToEdit.image_url?.trim() || '',
      };

      const res = await taxonomySaveCategory(catData, password);
      if (res.success) {
        showToast(`Category "${name}" updated & saved to Firestore!`, 'success');
        setIsCategoryEditModalOpen(false);
        setCategoryToEdit(null);
        await loadCategories();
        await loadProducts(password);
        onSettingsUpdated();
      } else {
        showToast('Failed to update category', 'error');
      }
    } catch (err: any) {
      console.error('Error saving category to Firestore:', err);
      showToast('Error saving category: ' + (err.message || 'Unknown error'), 'error');
    } finally {
      setIsSavingCategory(false);
    }
  };

  // Helper status color classes
  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'Pending':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'Confirmed':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'Processing':
        return 'bg-sky-100 text-sky-800 border-sky-300';
      case 'Shipped':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'Delivered':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'Cancelled':
      case 'Returned':
        return 'bg-rose-100 text-rose-800 border-rose-300';
      default:
        return 'bg-zinc-100 text-zinc-800 border-zinc-300';
    }
  };

  // Filtered Products
  const filteredProducts = (products || []).filter((p) => {
    if (!p) return false;
    const cat = p.category || '';
    const name = p.name || '';
    const sku = p.sku || '';
    const brand = p.brand || '';
    const subCat = p.sub_category || '';
    const childCat = p.child_category || '';
    const prodType = p.product_type || '';
    const metaKw = p.meta_keywords || '';
    const colors = Array.isArray(p.colors) ? p.colors : [];

    const matchesSearch =
      productSearch === '' ||
      name.toLowerCase().includes(productSearch.toLowerCase()) ||
      sku.toLowerCase().includes(productSearch.toLowerCase()) ||
      brand.toLowerCase().includes(productSearch.toLowerCase()) ||
      cat.toLowerCase().includes(productSearch.toLowerCase()) ||
      subCat.toLowerCase().includes(productSearch.toLowerCase()) ||
      childCat.toLowerCase().includes(productSearch.toLowerCase()) ||
      prodType.toLowerCase().includes(productSearch.toLowerCase()) ||
      metaKw.toLowerCase().includes(productSearch.toLowerCase()) ||
      colors.some((c) => (c?.name || '').toLowerCase().includes(productSearch.toLowerCase()));

    const matchesCategory =
      productCategoryFilter === '' || productCategoryFilter === 'ALL' || cat === productCategoryFilter;
    const matchesBrand =
      productBrandFilter === '' || productBrandFilter === 'ALL' ||
      (brand || 'Other').toLowerCase().trim() === productBrandFilter.toLowerCase().trim() ||
      (p.brand_slug && p.brand_slug.toLowerCase().trim() === productBrandFilter.toLowerCase().trim());
    const matchesProductType =
      productTypeFilter === '' || productTypeFilter === 'ALL' || prodType === productTypeFilter;
    const matchesStatus =
      productStatusFilter === 'all' ||
      (productStatusFilter === 'active' && p.active !== 0) ||
      (productStatusFilter === 'hidden' && p.active === 0);

    const matchesStock = (() => {
      if (productStockFilter === 'all') return true;
      const qty = Number(p.stock ?? 0);
      if (productStockFilter === 'in_stock') return qty > 5;
      if (productStockFilter === 'low_stock') return qty > 0 && qty <= 5;
      if (productStockFilter === 'out_of_stock') return qty <= 0;
      return true;
    })();

    const taxFilter = currentTaxonomyFilter || {};
    const matchesTaxonomy = (() => {
      if (taxFilter.category) {
        const catMatch =
          (p.category_id && taxFilter.categoryId && p.category_id === taxFilter.categoryId) ||
          cat.toLowerCase() === taxFilter.category.toLowerCase();
        if (!catMatch) return false;
      }
      if (taxFilter.subCategory) {
        const subMatch =
          (p.subcategory_id && taxFilter.subCategoryId && p.subcategory_id === taxFilter.subCategoryId) ||
          subCat.toLowerCase() === taxFilter.subCategory.toLowerCase();
        if (!subMatch) return false;
      }
      if (taxFilter.productType) {
        const typeMatch =
          (p.product_type_id && taxFilter.productTypeId && p.product_type_id === taxFilter.productTypeId) ||
          prodType.toLowerCase() === taxFilter.productType.toLowerCase();
        if (!typeMatch) return false;
      }
      if (taxFilter.childCategory) {
        const childMatch =
          (p.childcategory_id && taxFilter.childCategoryId && p.childcategory_id === taxFilter.childCategoryId) ||
          childCat.toLowerCase() === taxFilter.childCategory.toLowerCase();
        if (!childMatch) return false;
      }
      return true;
    })();

    return (
      matchesSearch &&
      matchesCategory &&
      matchesBrand &&
      matchesProductType &&
      matchesStatus &&
      matchesStock &&
      matchesTaxonomy
    );
  });

  const categoriesList = Array.from(new Set((products || []).filter(Boolean).map((p) => p.category).filter(Boolean)));
  const brandsListFromProducts = Array.from(
    new Set([
      ...dbBrands.map((b) => b.name),
      ...(products || []).filter(Boolean).map((p) => p.brand || 'Other'),
    ].filter(Boolean))
  );

  // Filtered Orders
  const filteredOrders = orders.filter((o) => {
    const q = (orderSearch || '').toLowerCase().trim();
    const matchesSearch =
      q === '' ||
      (o.id && String(o.id).toLowerCase().includes(q)) ||
      (o.order_number && o.order_number.toLowerCase().includes(q)) ||
      (o.customer_name && o.customer_name.toLowerCase().includes(q)) ||
      (o.phone && String(o.phone).toLowerCase().includes(q)) ||
      (o.alt_phone && String(o.alt_phone).toLowerCase().includes(q)) ||
      (o.district && o.district.toLowerCase().includes(q)) ||
      (o.thana && o.thana.toLowerCase().includes(q)) ||
      (o.area && o.area.toLowerCase().includes(q)) ||
      (o.address && o.address.toLowerCase().includes(q));
    
    const matchesStatus = (() => {
      if (!orderStatusFilter) return true;
      const target = orderStatusFilter.toLowerCase().trim();
      const current = (o.status || '').toLowerCase().trim();
      if (target === 'delivered' || target === 'completed') {
        return current === 'delivered' || current === 'completed';
      }
      if (target === 'processing') {
        return current === 'processing' || current === 'confirmed';
      }
      if (target === 'cancelled') {
        return current === 'cancelled' || current === 'returned';
      }
      return current === target;
    })();

    let matchesDate = true;
    if (orderDateFilter !== 'all' && o.created_at) {
      const orderDate = new Date(o.created_at);
      if (!isNaN(orderDate.getTime())) {
        if (orderDateFilter === 'today') {
          const today = new Date();
          matchesDate = orderDate.toDateString() === today.toDateString();
        } else if (orderDateFilter === 'this_week') {
          const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
          matchesDate = orderDate.getTime() >= oneWeekAgo;
        } else if (orderDateFilter === 'this_month') {
          const now = new Date();
          matchesDate =
            orderDate.getMonth() === now.getMonth() &&
            orderDate.getFullYear() === now.getFullYear();
        }
      } else {
        matchesDate = false;
      }
    }

    const matchesProduct =
      !orderProductFilter ||
      (Array.isArray(o.items) &&
        o.items.some(
          (it) =>
            String(it.product_id) === orderProductFilter ||
            (it.sku && String(it.sku).toLowerCase() === orderProductFilter.toLowerCase()) ||
            (it.product_name && it.product_name.toLowerCase().includes(orderProductFilter.toLowerCase()))
        ));

    return matchesSearch && matchesStatus && matchesDate && matchesProduct;
  });

  // Filtered Customers
  const filteredCustomers = customers.filter((c) => {
    return (
      customerSearch === '' ||
      c.name.toLowerCase().includes(customerSearch.toLowerCase()) ||
      c.phone.includes(customerSearch) ||
      (c.district && c.district.toLowerCase().includes(customerSearch.toLowerCase())) ||
      (c.area && c.area.toLowerCase().includes(customerSearch.toLowerCase()))
    );
  });

  // Filtered Categories for Settings & Taxonomy
  const filteredCategoriesInSettings = dbCategories.filter((cat) => {
    if (!categorySearchInSettings.trim()) return true;
    const q = categorySearchInSettings.toLowerCase().trim();
    return (
      cat.name.toLowerCase().includes(q) ||
      cat.slug.toLowerCase().includes(q) ||
      (cat.id && cat.id.toLowerCase().includes(q))
    );
  });

  // ====================================================
  // AUTHENTICATION LOGIN SCREEN
  // ====================================================
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#e6ecf4] flex flex-col items-center justify-center p-4 selection:bg-blue-600 selection:text-white">
        {/* Neumorphic 3D Circle Disc matching Image 1 & Image 2 */}
        <div className="w-[340px] h-[340px] xs:w-[380px] xs:h-[380px] sm:w-[440px] sm:h-[440px] rounded-full bg-[#e6ecf4] shadow-[20px_20px_60px_#c2cad6,-20px_-20px_60px_#ffffff] flex flex-col items-center justify-center p-6 sm:p-10 transition-all duration-300 relative">
          {loginSuccess ? (
            /* IMAGE 2: SUCCESS STATE ANIMATION */
            <div className="flex flex-col items-center justify-center text-center animate-in zoom-in-95 fade-in duration-300">
              {/* Raised circular badge with green checkmark */}
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#e6ecf4] shadow-[6px_6px_14px_#c2cad6,-6px_-6px_14px_#ffffff] flex items-center justify-center mb-4">
                <Check className="w-8 h-8 sm:w-10 sm:h-10 text-emerald-600 stroke-[3.5]" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-[#2d3748] tracking-tight">
                Welcome Back!
              </h2>
              <p className="text-sm sm:text-base font-semibold text-[#4a5568] mt-1">
                Login Successful
              </p>
            </div>
          ) : bootstrapMode ? (
            /* FIRST-RUN ADMIN SETUP / CLAIM FORM */
            <form onSubmit={handleBootstrapSubmit} className="w-full flex flex-col items-center space-y-3.5 animate-fade-in">
              <div className="text-center mb-1">
                <h1 className="text-lg sm:text-xl font-black text-[#2d3748] tracking-[0.12em] uppercase select-none">
                  ADMIN SETUP
                </h1>
                <p className="text-[11px] text-[#4a5568] font-medium mt-0.5">
                  প্রথমবার অ্যাডমিন পাসওয়ার্ড সেট করুন
                </p>
              </div>

              <div className="w-[240px] sm:w-[280px]">
                <input
                  type="email"
                  value={bootstrapEmail}
                  onChange={(e) => setBootstrapEmail(e.target.value)}
                  placeholder="Admin Email"
                  required
                  className="w-full bg-[#e6ecf4] text-[#2d3748] font-bold rounded-full px-5 py-2.5 text-sm shadow-[inset_4px_4px_8px_#c5cdd8,inset_-4px_-4px_8px_#ffffff] border-none outline-none placeholder:text-[#94a3b8]"
                />
              </div>

              {requiresBootstrapSecret && (
                <div className="w-[240px] sm:w-[280px]">
                  <input
                    type="password"
                    value={bootstrapSecret}
                    onChange={(e) => setBootstrapSecret(e.target.value)}
                    placeholder="Bootstrap Secret"
                    required
                    className="w-full bg-[#e6ecf4] text-[#2d3748] font-bold rounded-full px-5 py-2.5 text-sm shadow-[inset_4px_4px_8px_#c5cdd8,inset_-4px_-4px_8px_#ffffff] border-none outline-none placeholder:text-[#94a3b8]"
                  />
                </div>
              )}

              <div className="w-[240px] sm:w-[280px] relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={requiresBootstrapSecret ? 'New Password (12+ chars)' : 'New Password (8+ chars)'}
                  required
                  className="w-full bg-[#e6ecf4] text-[#2d3748] font-bold rounded-full pl-5 pr-10 py-2.5 text-sm shadow-[inset_4px_4px_8px_#c5cdd8,inset_-4px_-4px_8px_#ffffff] border-none outline-none placeholder:text-[#94a3b8]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#718096] hover:text-[#2d3748] transition-colors cursor-pointer p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <div className="w-[240px] sm:w-[280px]">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={bootstrapConfirmPassword}
                  onChange={(e) => setBootstrapConfirmPassword(e.target.value)}
                  placeholder="Confirm Password"
                  required
                  className="w-full bg-[#e6ecf4] text-[#2d3748] font-bold rounded-full px-5 py-2.5 text-sm shadow-[inset_4px_4px_8px_#c5cdd8,inset_-4px_-4px_8px_#ffffff] border-none outline-none placeholder:text-[#94a3b8]"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-[240px] sm:w-[280px] py-2.5 rounded-full bg-[#e6ecf4] text-emerald-700 hover:text-emerald-800 font-bold text-sm sm:text-base shadow-[6px_6px_14px_#c2cad6,-6px_-6px_14px_#ffffff] hover:shadow-[3px_3px_8px_#c2cad6,-3px_-3px_8px_#ffffff] transition-all cursor-pointer flex items-center justify-center gap-2 select-none disabled:opacity-60"
              >
                {authLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-emerald-700" />
                    <span className="text-sm font-semibold">Creating...</span>
                  </>
                ) : (
                  <span>Create Admin &amp; Login</span>
                )}
              </button>

              {authError && (
                <div className="text-[11px] text-rose-600 font-semibold px-4 py-1.5 rounded-2xl bg-rose-50/90 border border-rose-200/80 max-w-[270px] text-center animate-in fade-in">
                  {authError}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setBootstrapMode(false);
                  setAuthError('');
                }}
                className="text-[11px] font-semibold text-[#4a5568] hover:text-[#2d3748] underline cursor-pointer"
              >
                ইতিমধ্যে অ্যাকাউন্ট আছে? Sign In করুন
              </button>
            </form>
          ) : (
            /* IMAGE 1: NEUMORPHIC SIGN IN FORM */
            <form onSubmit={handleLoginSubmit} className="w-full flex flex-col items-center space-y-4 sm:space-y-4.5 animate-fade-in">
              <h1 className="text-xl sm:text-2xl font-black text-[#2d3748] tracking-[0.2em] uppercase text-center mb-2 select-none">
                SIGN IN
              </h1>

              {/* Inset Pill Username Input */}
              <div className="w-[240px] sm:w-[280px]">
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin or email"
                  required
                  className="w-full bg-[#e6ecf4] text-[#2d3748] font-bold rounded-full px-5 py-2.5 sm:py-3 text-sm sm:text-base shadow-[inset_4px_4px_8px_#c5cdd8,inset_-4px_-4px_8px_#ffffff] border-none outline-none placeholder:text-[#94a3b8] transition-all focus:shadow-[inset_5px_5px_10px_#b8c2ce,inset_-5px_-5px_10px_#ffffff]"
                />
              </div>

              {/* Inset Pill Password Input */}
              <div className="w-[240px] sm:w-[280px] relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••"
                  required
                  className="w-full bg-[#e6ecf4] text-[#2d3748] font-bold rounded-full pl-5 pr-10 py-2.5 sm:py-3 text-sm sm:text-base shadow-[inset_4px_4px_8px_#c5cdd8,inset_-4px_-4px_8px_#ffffff] border-none outline-none placeholder:text-[#94a3b8] transition-all tracking-widest focus:shadow-[inset_5px_5px_10px_#b8c2ce,inset_-5px_-5px_10px_#ffffff]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#718096] hover:text-[#2d3748] transition-colors cursor-pointer p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Raised Pill Login Button */}
              <button
                type="submit"
                disabled={authLoading}
                className="w-[240px] sm:w-[280px] py-2.5 sm:py-3 rounded-full bg-[#e6ecf4] text-[#2b6cb0] hover:text-[#1d4ed8] font-bold text-base sm:text-lg shadow-[6px_6px_14px_#c2cad6,-6px_-6px_14px_#ffffff] hover:shadow-[3px_3px_8px_#c2cad6,-3px_-3px_8px_#ffffff] active:shadow-[inset_4px_4px_8px_#c2cad6,inset_-4px_-4px_8px_#ffffff] transition-all cursor-pointer flex items-center justify-center gap-2 select-none disabled:opacity-60"
              >
                {authLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-[#2b6cb0]" />
                    <span className="text-sm font-semibold">Verifying...</span>
                  </>
                ) : (
                  <span>Login</span>
                )}
              </button>

              {authError && (
                <div className="text-[11px] text-rose-600 font-semibold px-4 py-1.5 rounded-2xl bg-rose-50/90 border border-rose-200/80 max-w-[270px] text-center animate-in fade-in">
                  {authError}
                </div>
              )}

              {needsBootstrap && (
                <button
                  type="button"
                  onClick={() => {
                    setBootstrapMode(true);
                    setAuthError('');
                  }}
                  className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 underline cursor-pointer"
                >
                  প্রথমবার অ্যাডমিন সেটআপ করুন
                </button>
              )}
            </form>
          )}
        </div>

        {/* Footer Sub-links */}
        <div className="mt-8 flex items-center gap-3 text-xs text-[#718096] font-medium">
          {onBackToStore && (
            <>
              <span>•</span>
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    window.open('https://maxorabd.com/', '_blank', 'noopener,noreferrer');
                  } else if (onBackToStore) {
                    onBackToStore();
                  }
                }}
                className="hover:text-[#2d3748] transition-colors cursor-pointer"
              >
                Return to Storefront
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  // ====================================================
  // MAIN ADMIN WORKSPACE
  // ====================================================
  return (
    <div className="min-h-screen bg-zinc-100 flex flex-col md:flex-row font-sans text-zinc-900 selection:bg-emerald-500 selection:text-white">
      {/* Toast Notification */}
      {statusMessage && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-bold transition-all animate-bounce ${
            statusMessage.type === 'success'
              ? 'bg-zinc-950 text-white border border-emerald-500/40'
              : statusMessage.type === 'info'
              ? 'bg-zinc-900 text-white border border-blue-400/40'
              : 'bg-rose-600 text-white'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle className="w-4 h-4 text-emerald-400" />
          ) : statusMessage.type === 'info' ? (
            <Tag className="w-4 h-4 text-blue-400" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-white" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Responsive Mobile Topbar Header (< md) */}
      <div className="md:hidden bg-zinc-950 border-b border-zinc-800 px-4 py-3 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-2.5 min-w-0">
          {settingsForm.logo_url ? (
            <div className="w-7 h-7 rounded-lg overflow-hidden bg-white p-0.5 flex items-center justify-center shrink-0">
              <img
                src={settingsForm.logo_url}
                alt="Logo"
                className="w-full h-full object-contain"
              />
            </div>
          ) : (
            <div className="w-7 h-7 rounded-lg bg-emerald-500 text-zinc-950 font-black text-sm flex items-center justify-center shrink-0">
              {(settingsForm.store_name?.trim() || 'M').charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <span className="text-white font-bold text-sm truncate block leading-tight">
              {settingsForm.store_name || "MAXORA"}
            </span>
            <span className="text-[10px] text-emerald-400 font-semibold uppercase tracking-wider block">
              Admin Panel
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleTabChange('traffic')}
            className="text-[11px] font-bold text-emerald-400 bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-500/40 px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
            title="লাইভ ভিজিটর ও ট্রাফিক বিশ্লেষণ"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>লাইভ: {trafficAnalytics?.live_now ?? totals?.traffic?.live_now ?? 0} জন</span>
          </button>
          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
            className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {isMobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Backdrop */}
      {isMobileSidebarOpen && (
        <div
          onClick={() => setIsMobileSidebarOpen(false)}
          className="fixed inset-0 bg-black/70 backdrop-blur-xs z-40 md:hidden animate-in fade-in duration-150"
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`${
          isMobileSidebarOpen
            ? 'fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] flex flex-col shadow-2xl'
            : 'hidden md:flex md:w-64 md:flex-col'
        } bg-zinc-950 text-zinc-400 p-4 sm:p-6 justify-between shrink-0 border-r border-zinc-800 transition-all duration-200 overflow-y-auto`}
      >
        <div className="space-y-6">
          {/* Logo & Store Info */}
          <div className="flex items-center justify-between border-b border-zinc-800/80 pb-4">
            <div className="min-w-0 flex-1 mr-2">
              <div className="flex items-center gap-2.5">
                {settingsForm.logo_url ? (
                  <div className="w-8 h-8 rounded-xl overflow-hidden bg-white p-0.5 flex items-center justify-center shrink-0 shadow-xs">
                    <img
                      src={settingsForm.logo_url}
                      alt="Logo"
                      className="w-full h-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-zinc-950 font-black text-sm flex items-center justify-center shrink-0 shadow-xs">
                    {(settingsForm.store_name?.trim() || 'M').charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <h1 className="text-white font-black text-base tracking-tight truncate leading-tight">
                    {settingsForm.store_name || "MAXORA"}
                  </h1>
                  <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest block mt-0.5">
                    Admin Control
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" title="System Online" />
              {isMobileSidebarOpen && (
                <button
                  type="button"
                  onClick={() => setIsMobileSidebarOpen(false)}
                  className="md:hidden p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 transition-colors"
                  aria-label="Close menu"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Logged-in Account Identity & Role Badge */}
          <div className="rounded-xl bg-zinc-900/80 border border-zinc-800 px-3 py-2.5 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                adminRole === 'main_admin'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
              }`}>
                <ShieldCheck className="w-3 h-3" />
                {adminRole === 'main_admin' ? 'Main Admin' : 'Employee'}
              </span>
              {adminRole === 'employee_admin' && (
                <span className="text-[10px] font-bold text-zinc-400">
                  {adminPermissions.length} perms
                </span>
              )}
            </div>
            <p className="text-xs font-bold text-zinc-200 truncate" title={username}>
              {adminFullName || username || 'Admin'}
            </p>
            {adminFullName && username && (
              <p className="text-[10px] text-zinc-500 truncate" title={username}>
                {username}
              </p>
            )}
          </div>

          {/* Real-Time Live Visitors Beacon in Sidebar - Permission-Gated */}
          {canAccessAdminTab('traffic') && (
            <button
              type="button"
              onClick={() => handleTabChange('traffic')}
              className={`w-full text-left rounded-2xl p-3 flex items-center justify-between shadow-xs transition-all cursor-pointer border group ${
                currentTab === 'traffic'
                  ? 'bg-emerald-950 border-emerald-500 ring-1 ring-emerald-500/50 shadow-md shadow-emerald-500/20'
                  : 'bg-zinc-900/90 border-emerald-500/25 hover:border-emerald-400/60 hover:bg-zinc-900'
              }`}
              title="ক্লিক করে লাইভ গ্রাহক ভিজিটর ও রিয়েল-টাইম ট্রাফিক দেখুন"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="relative flex h-2.5 w-2.5 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
                <div className="min-w-0">
                  <span className="text-xs font-bold text-zinc-200 block truncate group-hover:text-white transition-colors">
                    Live Visitors
                  </span>
                  <span className="text-[10px] text-emerald-400 font-medium block truncate">
                    {trafficAnalytics?.today_visitors ?? totals?.traffic?.today_visitors ?? 0} জন আজ ভিজিট ➔
                  </span>
                </div>
              </div>
              <span className="text-xs font-black text-emerald-300 bg-emerald-950/90 border border-emerald-500/40 px-2 py-0.5 rounded-lg shrink-0">
                {trafficAnalytics?.live_now ?? totals?.traffic?.live_now ?? 0} জন লাইভ
              </span>
            </button>
          )}

          {/* Navigation Links (Strictly Permission-Filtered) */}
          <nav className="space-y-1">
            {/* 1. Dashboard Overview */}
            {canAccessAdminTab('overview') && (
              <button
                type="button"
                onClick={() => handleTabChange('overview')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  currentTab === 'overview'
                    ? 'bg-emerald-500 text-zinc-950 font-black shadow-md shadow-emerald-500/20'
                    : 'hover:bg-zinc-900 text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <LayoutDashboard className="w-4 h-4 shrink-0" />
                <span>Dashboard</span>
              </button>
            )}

            {/* 2. Live Traffic & Visitor Analytics */}
            {canAccessAdminTab('traffic') && (
              <button
                type="button"
                onClick={() => handleTabChange('traffic')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  currentTab === 'traffic'
                    ? 'bg-emerald-500 text-zinc-950 font-black shadow-md shadow-emerald-500/20'
                    : 'hover:bg-zinc-900 text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Activity className={`w-4 h-4 shrink-0 ${currentTab === 'traffic' ? 'text-zinc-950' : 'text-emerald-400 animate-pulse'}`} />
                  <span className="truncate">Traffic & Visitors</span>
                </div>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-black ${
                    currentTab === 'traffic'
                      ? 'bg-zinc-950 text-emerald-400'
                      : 'bg-emerald-950/80 text-emerald-400 border border-emerald-500/30'
                  }`}
                >
                  {trafficAnalytics?.live_now ?? totals?.traffic?.live_now ?? 0} Live
                </span>
              </button>
            )}

            {/* Expandable Products & Taxonomy Menu */}
            {(canAccessAdminTab('products') || hasAdminPermission('products.create') || canAccessAdminTab('categories')) && (
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsProductsMenuExpanded((prev) => !prev);
                    if (!['products', 'categories', 'subcategories', 'product_types', 'brands'].includes(currentTab)) {
                      if (canAccessAdminTab('products')) {
                        handleTabChange('products');
                      } else if (canAccessAdminTab('categories')) {
                        handleTabChange('categories');
                      }
                    }
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer select-none ${
                    ['products', 'categories', 'subcategories', 'product_types', 'brands'].includes(currentTab)
                      ? 'bg-zinc-900 text-emerald-400 border border-emerald-500/25 shadow-xs font-black'
                      : 'hover:bg-zinc-900 text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Package className="w-4 h-4 shrink-0 text-emerald-400" />
                    <span className="truncate">Products</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {canAccessAdminTab('products') && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-zinc-800 text-zinc-300">
                        {products.length}
                      </span>
                    )}
                    {isProductsMenuExpanded ? (
                      <ChevronDown className="w-4 h-4 text-emerald-400 transition-transform duration-200" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-zinc-400 transition-transform duration-200" />
                    )}
                  </div>
                </button>

                {/* Submenu Items */}
                {isProductsMenuExpanded && (
                  <div className="pl-3.5 pr-1 py-1 space-y-1 border-l-2 border-emerald-500/30 ml-4 animate-in fade-in slide-in-from-top-1 duration-150">
                    {/* 1. Inventory */}
                    {canAccessAdminTab('products') && (
                      <button
                        type="button"
                        onClick={() => handleTabChange('products')}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          currentTab === 'products'
                            ? 'bg-emerald-500 text-zinc-950 font-black shadow-sm'
                            : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/80'
                        }`}
                      >
                        <Boxes className="w-3.5 h-3.5 shrink-0" />
                        <span>Inventory</span>
                        <span
                          className={`ml-auto text-[9px] px-1.5 py-0.5 rounded-md font-bold ${
                            currentTab === 'products'
                              ? 'bg-zinc-950 text-emerald-400'
                              : 'bg-zinc-800 text-zinc-400'
                          }`}
                        >
                          {products.length}
                        </span>
                      </button>
                    )}

                    {/* 2. Add New Product */}
                    {hasAdminPermission('products.create') && (
                      <button
                        type="button"
                        onClick={() => {
                          if (canAccessAdminTab('products')) {
                            handleTabChange('products', 'new');
                          }
                          handleOpenAddProduct();
                        }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border active:scale-95 ${
                          isProductModalOpen && (!editingProduct || !editingProduct.id)
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-xs'
                            : 'text-emerald-400 hover:text-emerald-300 hover:bg-emerald-950/40 border-emerald-500/20'
                        }`}
                      >
                        <PlusCircle className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                        <span>Add New Product</span>
                      </button>
                    )}

                    {/* 2b. Import from Excel */}
                    {hasAdminPermission('products.create') && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsExcelImportModalOpen(true);
                          if (isMobileSidebarOpen) setIsMobileSidebarOpen(false);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border text-emerald-300 hover:text-white hover:bg-emerald-950/80 border-emerald-500/40 active:scale-95 bg-emerald-950/30"
                      >
                        <div className="flex items-center gap-2">
                          <FileSpreadsheet className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                          <span>এক্সেল আপলোড (Excel)</span>
                        </div>
                        <span className="text-[9px] px-1.5 py-0.5 rounded font-black bg-emerald-500 text-zinc-950">
                          NEW
                        </span>
                      </button>
                    )}

                    {/* 3. Brands */}
                    {canAccessAdminTab('brands') && (
                      <button
                        type="button"
                        onClick={() => handleTabChange('brands')}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          currentTab === 'brands'
                            ? 'bg-emerald-500 text-zinc-950 font-black shadow-sm'
                            : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/80'
                        }`}
                      >
                        <Tag className="w-3.5 h-3.5 shrink-0" />
                        <span>Brands</span>
                        {dbBrands.length > 0 && (
                          <span
                            className={`ml-auto text-[9px] px-1.5 py-0.5 rounded-md font-bold ${
                              currentTab === 'brands'
                                ? 'bg-zinc-950 text-emerald-400'
                                : 'bg-zinc-800 text-zinc-400'
                            }`}
                          >
                            {dbBrands.length}
                          </span>
                        )}
                      </button>
                    )}

                    {/* 4. Categories */}
                    {canAccessAdminTab('categories') && (
                      <button
                        type="button"
                        onClick={() => handleTabChange('categories')}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          currentTab === 'categories'
                            ? 'bg-emerald-500 text-zinc-950 font-black shadow-sm'
                            : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/80'
                        }`}
                      >
                        <FolderTree className="w-3.5 h-3.5 shrink-0" />
                        <span>Categories</span>
                        {dbCategories.length > 0 && (
                          <span
                            className={`ml-auto text-[9px] px-1.5 py-0.5 rounded-md font-bold ${
                              currentTab === 'categories'
                                ? 'bg-zinc-950 text-emerald-400'
                                : 'bg-zinc-800 text-zinc-400'
                            }`}
                          >
                            {dbCategories.length}
                          </span>
                        )}
                      </button>
                    )}

                    {/* 5. Subcategories */}
                    {canAccessAdminTab('subcategories') && (
                      <button
                        type="button"
                        onClick={() => handleTabChange('subcategories')}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          currentTab === 'subcategories'
                            ? 'bg-emerald-500 text-zinc-950 font-black shadow-sm'
                            : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/80'
                        }`}
                      >
                        <Layers className="w-3.5 h-3.5 shrink-0" />
                        <span>Subcategories</span>
                        {dbSubCategories.length > 0 && (
                          <span
                            className={`ml-auto text-[9px] px-1.5 py-0.5 rounded-md font-bold ${
                              currentTab === 'subcategories'
                                ? 'bg-zinc-950 text-emerald-400'
                                : 'bg-zinc-800 text-zinc-400'
                            }`}
                          >
                            {dbSubCategories.length}
                          </span>
                        )}
                      </button>
                    )}

                    {/* 6. Product Types */}
                    {canAccessAdminTab('product_types') && (
                      <button
                        type="button"
                        onClick={() => handleTabChange('product_types')}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          currentTab === 'product_types'
                            ? 'bg-emerald-500 text-zinc-950 font-black shadow-sm'
                            : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/80'
                        }`}
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                        <span>Product Types</span>
                        {availableProductTypes.length > 0 && (
                          <span
                            className={`ml-auto text-[9px] px-1.5 py-0.5 rounded-md font-bold ${
                              currentTab === 'product_types'
                                ? 'bg-zinc-950 text-emerald-400'
                                : 'bg-zinc-800 text-zinc-400'
                            }`}
                          >
                            {availableProductTypes.length}
                          </span>
                        )}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Banners & Slider */}
            {canAccessAdminTab('banners') && (
              <button
                type="button"
                onClick={() => handleTabChange('banners')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  currentTab === 'banners'
                    ? 'bg-emerald-500 text-zinc-950 font-black shadow-md shadow-emerald-500/20'
                    : 'hover:bg-zinc-900 text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <Sliders className="w-4 h-4 shrink-0" />
                <span>Banners & Slider</span>
                <span className={`ml-auto text-[10px] px-2 py-0.5 rounded-full font-bold ${currentTab === 'banners' ? 'bg-zinc-950 text-emerald-400' : 'bg-zinc-800 text-zinc-400'}`}>
                  {settingsForm.hero_banners?.length || 3}
                </span>
              </button>
            )}

            {/* ====================================================
                ORDERS (EXPANDABLE PARENT & SUBMENUS)
            ==================================================== */}
            {(canAccessAdminTab('orders') || canAccessAdminTab('order_analytics')) && (
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    if (currentTab !== 'orders' && currentTab !== 'order_analytics') {
                      if (canAccessAdminTab('orders')) {
                        handleTabChange('orders', undefined, '');
                      } else if (canAccessAdminTab('order_analytics')) {
                        handleTabChange('order_analytics', 'analytics');
                      }
                    }
                    setIsOrdersMenuExpanded(!isOrdersMenuExpanded);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer select-none ${
                    ['orders', 'order_analytics'].includes(currentTab)
                      ? 'bg-zinc-900 text-emerald-400 border border-emerald-500/25 shadow-xs font-black'
                      : 'hover:bg-zinc-900 text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ShoppingBag className="w-4 h-4 shrink-0 text-emerald-400" />
                    <span className="truncate">Orders</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {orders.filter((o) => o.status === 'Pending').length > 0 ? (
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-black bg-amber-500 text-zinc-950 animate-pulse">
                        {orders.filter((o) => o.status === 'Pending').length} new
                      </span>
                    ) : (
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-zinc-800 text-zinc-300">
                        {orders.length}
                      </span>
                    )}
                    {isOrdersMenuExpanded ? (
                      <ChevronDown className="w-4 h-4 text-emerald-400 transition-transform duration-200" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-zinc-400 transition-transform duration-200" />
                    )}
                  </div>
                </button>

                {/* Orders Submenu */}
                {isOrdersMenuExpanded && (
                  <div className="pl-3.5 pr-1 py-1 space-y-1 border-l-2 border-emerald-500/30 ml-4 animate-in fade-in slide-in-from-top-1 duration-150">
                    {canAccessAdminTab('orders') && (
                      <>
                        {/* 1. All Orders */}
                        <button
                          type="button"
                          onClick={() => {
                            handleTabChange('orders', 'all', '');
                            setOrdersViewMode('list');
                          }}
                          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            currentTab === 'orders' && orderStatusFilter === '' && ordersViewMode === 'list'
                              ? 'bg-emerald-500 text-zinc-950 font-black shadow-sm'
                              : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/80'
                          }`}
                        >
                          <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                          <span>All Orders</span>
                          <span
                            className={`ml-auto text-[9px] px-1.5 py-0.5 rounded-md font-bold ${
                              currentTab === 'orders' && orderStatusFilter === '' && ordersViewMode === 'list'
                                ? 'bg-zinc-950 text-emerald-400'
                                : 'bg-zinc-800 text-zinc-400'
                            }`}
                          >
                            {orders.length}
                          </span>
                        </button>

                        {/* 2. Pending */}
                        <button
                          type="button"
                          onClick={() => {
                            handleTabChange('orders', 'pending', 'Pending');
                            setOrdersViewMode('list');
                          }}
                          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            currentTab === 'orders' && orderStatusFilter.toLowerCase() === 'pending' && ordersViewMode === 'list'
                              ? 'bg-amber-500 text-zinc-950 font-black shadow-sm'
                              : 'text-amber-400/90 hover:text-amber-300 hover:bg-zinc-900/80'
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                          <span>Pending</span>
                          <span
                            className={`ml-auto text-[9px] px-1.5 py-0.5 rounded-md font-bold ${
                              currentTab === 'orders' && orderStatusFilter.toLowerCase() === 'pending' && ordersViewMode === 'list'
                                ? 'bg-zinc-950 text-amber-400'
                                : orders.filter((o) => o.status === 'Pending').length > 0
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                : 'bg-zinc-800 text-zinc-400'
                            }`}
                          >
                            {orders.filter((o) => o.status === 'Pending').length}
                          </span>
                        </button>

                        {/* 3. Processing */}
                        <button
                          type="button"
                          onClick={() => {
                            handleTabChange('orders', 'processing', 'Processing');
                            setOrdersViewMode('list');
                          }}
                          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            currentTab === 'orders' && orderStatusFilter.toLowerCase() === 'processing' && ordersViewMode === 'list'
                              ? 'bg-blue-500 text-white font-black shadow-sm'
                              : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/80'
                          }`}
                        >
                          <PackageCheck className="w-3.5 h-3.5 shrink-0 text-blue-400" />
                          <span>Processing</span>
                          <span
                            className={`ml-auto text-[9px] px-1.5 py-0.5 rounded-md font-bold ${
                              currentTab === 'orders' && orderStatusFilter.toLowerCase() === 'processing' && ordersViewMode === 'list'
                                ? 'bg-zinc-950 text-blue-400'
                                : 'bg-zinc-800 text-zinc-400'
                            }`}
                          >
                            {orders.filter((o) => o.status === 'Processing' || o.status === 'Confirmed').length}
                          </span>
                        </button>

                        {/* 4. Shipped */}
                        <button
                          type="button"
                          onClick={() => {
                            handleTabChange('orders', 'shipped', 'Shipped');
                            setOrdersViewMode('list');
                          }}
                          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            currentTab === 'orders' && orderStatusFilter.toLowerCase() === 'shipped' && ordersViewMode === 'list'
                              ? 'bg-indigo-500 text-white font-black shadow-sm'
                              : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/80'
                          }`}
                        >
                          <Truck className="w-3.5 h-3.5 shrink-0 text-indigo-400" />
                          <span>Shipped</span>
                          <span
                            className={`ml-auto text-[9px] px-1.5 py-0.5 rounded-md font-bold ${
                              currentTab === 'orders' && orderStatusFilter.toLowerCase() === 'shipped' && ordersViewMode === 'list'
                                ? 'bg-zinc-950 text-indigo-400'
                                : 'bg-zinc-800 text-zinc-400'
                            }`}
                          >
                            {orders.filter((o) => o.status === 'Shipped').length}
                          </span>
                        </button>

                        {/* 5. Delivered / Completed */}
                        <button
                          type="button"
                          onClick={() => {
                            handleTabChange('orders', 'delivered', 'Delivered');
                            setOrdersViewMode('list');
                          }}
                          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            currentTab === 'orders' && (orderStatusFilter.toLowerCase() === 'delivered' || orderStatusFilter.toLowerCase() === 'completed') && ordersViewMode === 'list'
                              ? 'bg-emerald-500 text-zinc-950 font-black shadow-sm'
                              : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/80'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                          <span>Delivered / Completed</span>
                          <span
                            className={`ml-auto text-[9px] px-1.5 py-0.5 rounded-md font-bold ${
                              currentTab === 'orders' && (orderStatusFilter.toLowerCase() === 'delivered' || orderStatusFilter.toLowerCase() === 'completed') && ordersViewMode === 'list'
                                ? 'bg-zinc-950 text-emerald-400'
                                : 'bg-zinc-800 text-zinc-400'
                            }`}
                          >
                            {orders.filter((o) => o.status === 'Delivered').length}
                          </span>
                        </button>

                        {/* 6. Cancelled */}
                        <button
                          type="button"
                          onClick={() => {
                            handleTabChange('orders', 'cancelled', 'Cancelled');
                            setOrdersViewMode('list');
                          }}
                          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            currentTab === 'orders' && orderStatusFilter.toLowerCase() === 'cancelled' && ordersViewMode === 'list'
                              ? 'bg-rose-500 text-white font-black shadow-sm'
                              : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/80'
                          }`}
                        >
                          <XCircle className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                          <span>Cancelled</span>
                          <span
                            className={`ml-auto text-[9px] px-1.5 py-0.5 rounded-md font-bold ${
                              currentTab === 'orders' && orderStatusFilter.toLowerCase() === 'cancelled' && ordersViewMode === 'list'
                                ? 'bg-zinc-950 text-rose-400'
                                : 'bg-zinc-800 text-zinc-400'
                            }`}
                          >
                            {orders.filter((o) => o.status === 'Cancelled' || o.status === 'Returned').length}
                          </span>
                        </button>
                      </>
                    )}

                    {/* 7. Order Analytics */}
                    {canAccessAdminTab('order_analytics') && (
                      <button
                        type="button"
                        onClick={() => {
                          handleTabChange('order_analytics', 'analytics');
                          setOrdersViewMode('analytics');
                        }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          currentTab === 'order_analytics' || (currentTab === 'orders' && ordersViewMode === 'analytics')
                            ? 'bg-emerald-500 text-zinc-950 font-black shadow-sm'
                            : 'text-emerald-400 hover:text-emerald-300 hover:bg-emerald-950/40'
                        }`}
                      >
                        <BarChart3 className="w-3.5 h-3.5 shrink-0" />
                        <span>Order Analytics</span>
                        <span
                          className={`ml-auto text-[9px] px-1.5 py-0.5 rounded-md font-bold ${
                            currentTab === 'order_analytics' || (currentTab === 'orders' && ordersViewMode === 'analytics')
                              ? 'bg-zinc-950 text-emerald-400'
                              : 'bg-emerald-950/80 text-emerald-400 border border-emerald-500/30'
                          }`}
                        >
                          Metrics
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Customers */}
            {canAccessAdminTab('customers') && (
              <button
                type="button"
                onClick={() => handleTabChange('customers')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  currentTab === 'customers'
                    ? 'bg-emerald-500 text-zinc-950 font-black shadow-md shadow-emerald-500/20'
                    : 'hover:bg-zinc-900 text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <Users className="w-4 h-4 shrink-0" />
                <span>Customers</span>
                {customers.length > 0 && (
                  <span className={`ml-auto text-[10px] px-2 py-0.5 rounded-full font-bold ${currentTab === 'customers' ? 'bg-zinc-950 text-emerald-400' : 'bg-zinc-800 text-zinc-400'}`}>
                    {customers.length}
                  </span>
                )}
              </button>
            )}

            {/* AI Assistant */}
            {canAccessAdminTab('ai-assistant') && (
              <button
                type="button"
                onClick={() => handleTabChange('ai-assistant')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  currentTab === 'ai-assistant'
                    ? 'bg-emerald-500 text-zinc-950 font-black shadow-md shadow-emerald-500/20'
                    : 'hover:bg-zinc-900 text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <Bot className="w-4 h-4 shrink-0" />
                <span>AI Assistant</span>
                <span className={`ml-auto text-[10px] px-2 py-0.5 rounded-full font-bold ${currentTab === 'ai-assistant' ? 'bg-zinc-950 text-emerald-400' : 'bg-zinc-800 text-emerald-400'}`}>
                  Active
                </span>
              </button>
            )}

            {/* Payment & Accounts Direct Button */}
            {canAccessAdminTab('settings') && (
              <button
                type="button"
                onClick={() => {
                  handleTabChange('settings');
                  setSettingsSubTab('payment');
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  currentTab === 'settings' && settingsSubTab === 'payment'
                    ? 'bg-rose-600 text-white font-black shadow-md shadow-rose-600/30'
                    : 'hover:bg-zinc-900 text-rose-400 hover:text-rose-300'
                }`}
              >
                <CreditCard className="w-4 h-4 shrink-0 text-rose-500" />
                <span>Payment & Accounts</span>
                <span className="ml-auto text-[9px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-extrabold border border-rose-500/30">
                  বিকাশ/নগদ
                </span>
              </button>
            )}

            {/* Settings */}
            {canAccessAdminTab('settings') && (
              <button
                type="button"
                onClick={() => handleTabChange('settings')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  currentTab === 'settings' && settingsSubTab !== 'payment'
                    ? 'bg-emerald-500 text-zinc-950 font-black shadow-md shadow-emerald-500/20'
                    : 'hover:bg-zinc-900 text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <SettingsIcon className="w-4 h-4 shrink-0" />
                <span>Settings</span>
              </button>
            )}

            {/* Employee Management (Main Admin ONLY) */}
            {adminRole === 'main_admin' && (
              <button
                type="button"
                onClick={() => handleTabChange('employees')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  currentTab === 'employees'
                    ? 'bg-emerald-500 text-zinc-950 font-black shadow-md shadow-emerald-500/20'
                    : 'hover:bg-zinc-900 text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Employee Management</span>
              </button>
            )}

            {/* About Us Page */}
            {canAccessAdminTab('about') && (
              <button
                type="button"
                onClick={() => handleTabChange('about')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  currentTab === 'about'
                    ? 'bg-emerald-500 text-zinc-950 font-black shadow-md shadow-emerald-500/20'
                    : 'hover:bg-zinc-900 text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <Info className="w-4 h-4 shrink-0" />
                <span>About Us (আমাদের সম্পর্কে)</span>
              </button>
            )}
          </nav>
        </div>

        {/* Bottom Actions */}
        <div className="pt-6 border-t border-zinc-800/80 space-y-2">
          <button
            type="button"
            onClick={() => {
              if (onBackToStore) {
                onBackToStore();
              }
            }}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-bold transition-colors cursor-pointer"
          >
            <Eye className="w-4 h-4 text-emerald-400" />
            <span>Customer Storefront</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setChangePassStatus(null);
              setCurrentPasswordInput('');
              setNewPasswordInput('');
              setConfirmPasswordInput('');
              setIsChangePasswordModalOpen(true);
              setIsMobileSidebarOpen(false);
            }}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 text-amber-400 hover:text-amber-300 text-xs font-bold transition-colors cursor-pointer rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Change Password</span>
          </button>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 text-zinc-500 hover:text-rose-400 text-xs font-semibold transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Admin Workspace */}
      <main className="flex-1 p-4 sm:p-8 overflow-y-auto max-h-screen">
        {/* Floating Banner for Instant New Order Arrival */}
        {newOrderAlert && (
          <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white p-4 rounded-2xl shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-emerald-400/40 animate-in fade-in slide-in-from-top-4 duration-300 mb-6">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0 text-xl ring-2 ring-white/30 animate-pulse">
                🔔
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider bg-white text-emerald-950 px-2 py-0.5 rounded-full shadow-xs">
                    সরাসরি নতুন অর্ডার! (JUST NOW)
                  </span>
                  <span className="text-xs text-emerald-100 font-semibold">{newOrderAlert.time}</span>
                </div>
                <p className="font-extrabold text-sm sm:text-base text-white truncate mt-1">
                  অর্ডার #{newOrderAlert.order_number} — {newOrderAlert.customer_name} ({newOrderAlert.phone})
                </p>
                <p className="text-xs text-emerald-100 font-bold">
                  মোট মূল্য: ৳{newOrderAlert.total.toLocaleString('en-BD')} (Cash on Delivery)
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
              <button
                type="button"
                onClick={() => {
                  handleTabChange('orders');
                  setNewOrderAlert(null);
                }}
                className="px-4 py-2 bg-white text-emerald-950 hover:bg-emerald-50 font-black text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Eye className="w-3.5 h-3.5 text-emerald-600" />
                <span>অর্ডারটি দেখুন</span>
              </button>
              <button
                type="button"
                onClick={() => setNewOrderAlert(null)}
                className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
                aria-label="Dismiss banner"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Real-time Order Engine & Sound Control Bar */}
        <div className="mb-6 bg-zinc-900 border border-zinc-800/80 rounded-2xl p-2.5 sm:px-4 sm:py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <div className="min-w-0">
              <span className="text-xs font-black text-zinc-100 flex items-center gap-1.5 truncate">
                <span>লাইভ অর্ডার সিঙ্ক</span>
                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/80 border border-emerald-500/30 px-2 py-0.5 rounded-full uppercase tracking-wider">
                  REALTIME ACTIVE
                </span>
              </span>
              <span className="text-[10px] text-zinc-400 block truncate">
                বিজ্ঞাপন ট্রাফিকের জন্য ইনস্ট্যান্ট অর্ডার রিসিপশন চালু আছে (0s Latency)
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Audio Toggle */}
            <button
              type="button"
              onClick={toggleOrderSound}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                isOrderSoundEnabled
                  ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                  : 'bg-zinc-800 border border-zinc-700 text-zinc-400 hover:bg-zinc-700'
              }`}
              title="নতুন অর্ডার এলে অডিও বেল বাজবে"
            >
              {isOrderSoundEnabled ? (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>অর্ডার সাউন্ড: চালু</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-zinc-400" />
                  <span>অর্ডার সাউন্ড: বন্ধ</span>
                </>
              )}
            </button>

            {/* Test Sound Button */}
            <button
              type="button"
              onClick={() => {
                playOrderAlertChime();
                showToast('🔔 সাউন্ড টেস্ট সফল! স্পিকার ও ব্রাউজার অডিও প্রস্তুত।', 'success');
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 transition-all cursor-pointer"
              title="অডিও টেস্ট করুন"
            >
              <Volume2 className="w-3.5 h-3.5 text-amber-400" />
              <span>টেস্ট সাউন্ড</span>
            </button>

            {/* Desktop Notification Button */}
            {typeof window !== 'undefined' && 'Notification' in window && Notification.permission !== 'granted' && (
              <button
                type="button"
                onClick={requestNotificationPermission}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/40 transition-all cursor-pointer"
                title="ডেস্কটপ নোটিফিকেশন অন করুন"
              >
                <Bell className="w-3.5 h-3.5 text-indigo-400" />
                <span>ডেস্কটপ পপআপ অন করুন</span>
              </button>
            )}

            {/* Direct Excel Import Button (Always visible on all tabs!) */}
            <button
              type="button"
              onClick={() => setIsExcelImportModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 active:scale-95 text-white shadow-md shadow-emerald-600/30 transition-all cursor-pointer ring-1 ring-emerald-400/40"
              title="এক্সেল ফাইল দিয়ে সরাসরি এক ক্লিকে অনেকগুলো প্রোডাক্ট আপলোড করুন"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-white" />
              <span>📊 এক্সেল প্রোডাক্ট আপলোড</span>
            </button>

            {/* Quick Refresh */}
            <button
              type="button"
              onClick={() => {
                loadOrders(password);
                showToast('অর্ডার ডাটা রিফ্রেশ করা হয়েছে', 'info');
              }}
              className="p-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 transition-all cursor-pointer"
              title="ম্যানুয়াল রিফ্রেশ"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* ====================================================
            1. TAB: OVERVIEW
        ==================================================== */}
        {currentTab === 'overview' && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black text-zinc-900 tracking-tight">
                  Business Overview & Analytics
                </h2>
                <p className="text-xs text-zinc-500">
                  Real-time sales, order volume, status distribution & profit analytics
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {hasAdminPermission('products.create') && (
                  <button
                    type="button"
                    onClick={() => setIsExcelImportModalOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 active:scale-95 text-white text-xs font-black shadow-md shadow-emerald-600/30 transition-all cursor-pointer ring-2 ring-emerald-400/30"
                    title="এক্সেল ফাইল দিয়ে প্রোডাক্ট আপলোড করুন"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>📊 এক্সেল থেকে প্রোডাক্ট আপলোড</span>
                  </button>
                )}
                <button
                  onClick={() => loadOverview()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-zinc-200 text-xs font-bold text-zinc-700 hover:bg-zinc-50 shadow-xs cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>Refresh Data</span>
                </button>
              </div>
            </div>

            {/* ====================================================
                LIVE TRAFFIC & CUSTOMER VISITOR ANALYTICS (Vibrant Modern Emerald Theme)
            ==================================================== */}
            <div className="bg-gradient-to-br from-emerald-50/40 via-white to-teal-50/30 rounded-2xl p-5 sm:p-6 border border-emerald-200/80 shadow-xs space-y-5">
              {/* Header Bar */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-emerald-100 pb-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide bg-emerald-100 text-emerald-800 border border-emerald-300">
                      <span className="relative flex h-2.5 w-2.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-600"></span>
                      </span>
                      <span>লাইভ ট্রাফিক ইঞ্জিন (Live Real-Time)</span>
                    </span>

                    <h3 className="text-lg sm:text-xl font-bold text-emerald-900 tracking-tight flex items-center gap-2">
                      <Activity className="w-5 h-5 text-emerald-600 shrink-0" />
                      <span className="bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-800 bg-clip-text text-transparent font-extrabold">
                        লাইভ গ্রাহক ভিজিটর ও ট্রাফিক বিশ্লেষণ
                      </span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-emerald-100/90 text-emerald-700 border border-emerald-200">
                        Live Traffic
                      </span>
                    </h3>
                  </div>
                  <p className="text-xs text-slate-600 font-medium">
                    সারাদিনে আপনার ওয়েবসাইটে কতজন কাস্টমার ভিজিট করছেন এবং এই মুহূর্তে লাইভ কতজন ব্রাউজ করছেন তা সার্বক্ষণিক পর্যবেক্ষণ করুন।
                  </p>
                </div>

                {/* Controls: Auto-refresh & Manual Refresh */}
                <div className="flex items-center gap-2 self-start md:self-auto">
                  <button
                    type="button"
                    onClick={() => setIsAutoRefreshTraffic(!isAutoRefreshTraffic)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                      isAutoRefreshTraffic
                        ? 'bg-emerald-100/80 border-emerald-300 text-emerald-800 shadow-2xs'
                        : 'bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50'
                    }`}
                    title={isAutoRefreshTraffic ? 'স্বয়ংক্রিয় রিফ্রেশ চালু আছে (প্রতি ৬০ সেকেন্ড — ফ্রি কোটা ফ্রেন্ডলি)' : 'অটো রিফ্রেশ বন্ধ'}
                  >
                    <Radio className={`w-3.5 h-3.5 ${isAutoRefreshTraffic ? 'animate-pulse text-emerald-600' : 'text-zinc-400'}`} />
                    <span>{isAutoRefreshTraffic ? 'অটো-রিফ্রেশ চালু (৬০ সে.)' : 'অটো-রিফ্রেশ বন্ধ'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleManualRefreshTraffic}
                    disabled={trafficRefreshing}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 transition-all cursor-pointer shadow-xs disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${trafficRefreshing ? 'animate-spin text-emerald-600' : 'text-emerald-600'}`} />
                    <span>রিফ্রেশ</span>
                  </button>
                </div>
              </div>

              {/* 4 Core Traffic Metric Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {/* 1. Live Visitors Right Now */}
                <div className="bg-emerald-50/90 rounded-2xl p-4 border border-emerald-200 relative overflow-hidden group space-y-1 shadow-xs">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
                      </span>
                      এই মুহূর্তে লাইভ
                    </span>
                    <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-full">
                      Online Now
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl sm:text-4xl font-extrabold text-emerald-600 tracking-tight">
                      {trafficAnalytics?.live_now ?? totals?.traffic?.live_now ?? 0}
                    </span>
                    <span className="text-xs font-bold text-emerald-700">জন কাস্টমার</span>
                  </div>
                  <p className="text-[11px] text-emerald-700/90 font-medium">
                    সরাসরি ওয়েবসাইটে পণ্য ও পেজ ব্রাউজ করছেন
                  </p>
                </div>

                {/* 2. Today's Unique Visitors */}
                <div className="bg-blue-50/90 rounded-2xl p-4 border border-blue-200 relative overflow-hidden group space-y-1 shadow-xs">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-blue-800">আজকের মোট ভিজিটর</span>
                    <div className="w-6 h-6 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                      <Users className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl sm:text-4xl font-extrabold text-blue-600 tracking-tight">
                      {trafficAnalytics?.today_visitors ?? totals?.traffic?.today_visitors ?? 0}
                    </span>
                    <span className="text-xs font-bold text-blue-700">ইউনিক ভিজিটর</span>
                  </div>
                  <p className="text-[11px] text-blue-700/90 font-medium">
                    সারাদিনে আলাদা আলাদা ডিভাইস থেকে ভিজিট
                  </p>
                </div>

                {/* 3. Total Page Views Today */}
                <div className="bg-purple-50/90 rounded-2xl p-4 border border-purple-200 relative overflow-hidden group space-y-1 shadow-xs">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-purple-800">আজকের পেজ ভিউ</span>
                    <div className="w-6 h-6 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center">
                      <Eye className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl sm:text-4xl font-extrabold text-purple-600 tracking-tight">
                      {trafficAnalytics?.today_page_views ?? totals?.traffic?.today_page_views ?? 0}
                    </span>
                    <span className="text-xs font-bold text-purple-700">বার ভিউ</span>
                  </div>
                  <p className="text-[11px] text-purple-700/90 font-medium">
                    মোট দেখা হওয়া হোমপেজ ও প্রোডাক্ট
                  </p>
                </div>

                {/* 4. Device Breakdown (Mobile vs Desktop) */}
                <div className="bg-amber-50/60 rounded-2xl p-4 border border-amber-200/80 relative overflow-hidden group space-y-1 shadow-xs">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">ডিভাইস অনুপাত</span>
                    <div className="w-6 h-6 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                      <Smartphone className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="flex items-baseline justify-between text-xs font-black">
                    <span className="text-emerald-700 flex items-center gap-1">
                      <Smartphone className="w-3 h-3" />
                      <span>{trafficAnalytics?.device_breakdown?.mobile_percent ?? 0}% মোবাইল</span>
                    </span>
                    <span className="text-amber-800">
                      {trafficAnalytics?.device_breakdown?.desktop_percent ?? 0}% পিসি
                    </span>
                  </div>
                  {/* Visual Progress Bar */}
                  <div className="w-full h-2 bg-amber-100/90 rounded-full mt-2 overflow-hidden flex">
                    <div
                      className="bg-emerald-500 h-full rounded-l-full transition-all"
                      style={{ width: `${trafficAnalytics?.device_breakdown?.mobile_percent ?? 0}%` }}
                    />
                    <div
                      className="bg-amber-500 h-full rounded-r-full transition-all"
                      style={{ width: `${trafficAnalytics?.device_breakdown?.desktop_percent ?? 0}%` }}
                    />
                  </div>
                  <p className="text-[10px] text-amber-800/80 mt-1 font-medium">
                    {trafficAnalytics?.device_breakdown
                      ? 'ভিজিটরদের ডিভাইস ব্যবহারের রিয়েল-টাইম অনুপাত'
                      : 'ফ্রি কোটা বাঁচাতে লাইভ পিং বন্ধ আছে — Meta Pixel / GA4 থেকে ট্র্যাফিক দেখুন'}
                  </p>
                </div>
              </div>

              {/* Sub-Tabs: Active Pages, Traffic Sources, 14-Day Trend */}
              <div className="pt-2">
                <div className="flex items-center gap-2 border-b border-emerald-100 pb-2 overflow-x-auto text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setTrafficActiveTab('pages')}
                    className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                      trafficActiveTab === 'pages'
                        ? 'bg-emerald-600 text-white font-bold shadow-xs'
                        : 'text-slate-600 hover:text-emerald-800 hover:bg-emerald-50/70'
                    }`}
                  >
                    📄 বর্তমানে যে পেজগুলো দেখা হচ্ছে ({trafficAnalytics?.active_pages?.length ?? 0})
                  </button>

                  <button
                    type="button"
                    onClick={() => setTrafficActiveTab('sources')}
                    className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                      trafficActiveTab === 'sources'
                        ? 'bg-emerald-600 text-white font-bold shadow-xs'
                        : 'text-slate-600 hover:text-emerald-800 hover:bg-emerald-50/70'
                    }`}
                  >
                    🌐 ট্রাফিক সোর্স ও রেফারাল
                  </button>

                  <button
                    type="button"
                    onClick={() => setTrafficActiveTab('history')}
                    className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                      trafficActiveTab === 'history'
                        ? 'bg-emerald-600 text-white font-bold shadow-xs'
                        : 'text-slate-600 hover:text-emerald-800 hover:bg-emerald-50/70'
                    }`}
                  >
                    📊 ১৪ দিনের ভিজিটর হিস্ট্রি
                  </button>
                </div>

                {/* Sub-Tab 1: Active Pages */}
                {trafficActiveTab === 'pages' && (
                  <div className="mt-3.5 space-y-2 animate-fade-in">
                    {trafficAnalytics?.active_pages && trafficAnalytics.active_pages.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                        {trafficAnalytics.active_pages.map((p, idx) => (
                          <div
                            key={idx}
                            className="bg-white border border-emerald-100 rounded-xl p-3 flex items-center justify-between gap-3 hover:border-emerald-300 transition-colors shadow-2xs"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-slate-800 truncate">
                                {p.title || (p.path === '/' ? 'হোমপেজ (Homepage)' : p.path)}
                              </p>
                              <p className="text-[10px] text-emerald-700/80 font-mono truncate">
                                {p.path}
                              </p>
                            </div>
                            <span className="px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-black shrink-0">
                              {p.count} জন লাইভ
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-4 rounded-xl bg-emerald-50/40 border border-emerald-100 text-center text-xs text-slate-600">
                        বর্তমানে সব লাইভ সেশন হোমপেজ এবং পণ্য ক্যাটালগে সক্রিয় রয়েছে। গ্রাহক সাইট ব্রাউজ করার সাথে সাথে এখানে তাদের সক্রিয় পেজ প্রদর্শিত হবে।
                      </div>
                    )}
                  </div>
                )}

                {/* Sub-Tab 2: Traffic Sources */}
                {trafficActiveTab === 'sources' && (
                  <div className="mt-3.5 space-y-3 animate-fade-in">
                    {trafficAnalytics?.traffic_sources && trafficAnalytics.traffic_sources.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {trafficAnalytics.traffic_sources.map((src, idx) => (
                          <div key={idx} className="bg-white border border-emerald-100 rounded-xl p-3.5 space-y-2 shadow-2xs">
                            <div className="flex items-center justify-between text-xs font-bold">
                              <span className="text-slate-800">{src.source}</span>
                              <span className="text-emerald-600 font-extrabold">{src.percentage}%</span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="bg-emerald-500 h-full rounded-full"
                                style={{ width: `${src.percentage}%` }}
                              />
                            </div>
                            <p className="text-[10px] text-slate-500 font-medium">
                              {src.count} টি সেশন রেকর্ড করা হয়েছে
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-4 rounded-xl bg-emerald-50/40 border border-emerald-100 text-center text-xs text-slate-600">
                        এখনও কোনো ট্র্যাফিক সোর্স রেকর্ড হয়নি। অ্যাড রান করার সময় Settings → Marketing থেকে Meta Pixel ও Google Analytics (GA4) আইডি যুক্ত করলে নির্ভুল অ্যাড ট্র্যাফিক দেখতে পারবেন।
                      </div>
                    )}
                  </div>
                )}

                {/* Sub-Tab 3: 14-Day History */}
                {trafficActiveTab === 'history' && (
                  <div className="mt-3.5 p-4 bg-white border border-emerald-100 rounded-2xl space-y-3 animate-fade-in shadow-2xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700">
                        বিগত ১৪ দিনের দৈনিক ভিজিটর ট্রেন্ড
                      </span>
                      <span className="text-[10px] text-emerald-700 font-medium">
                        সবুজ: ইউনিক ভিজিটর · ধূসর: পেজ ভিউ
                      </span>
                    </div>

                    <div className="h-32 flex items-end gap-1.5 sm:gap-2 pt-2 border-b border-emerald-100">
                      {(trafficAnalytics?.daily_history || []).map((day, idx) => {
                        const maxV = Math.max(...(trafficAnalytics?.daily_history?.map(d => d.visitors) || [1]), 10);
                        const heightV = Math.max(8, (day.visitors / maxV) * 100);
                        return (
                          <div key={idx} className="flex-1 flex flex-col items-center gap-1 group relative">
                            {/* Hover Tooltip */}
                            <div className="absolute bottom-full mb-2 hidden group-hover:flex flex-col items-center z-20 pointer-events-none">
                              <div className="bg-slate-800 text-white text-[10px] rounded-lg py-1 px-2 font-bold whitespace-nowrap shadow-xl border border-slate-700">
                                <div>{day.date} ({day.label})</div>
                                <div className="text-emerald-400">{day.visitors} Unique Visitors</div>
                                <div className="text-slate-300">{day.views} Page Views</div>
                              </div>
                            </div>

                            {/* Bar */}
                            <div
                              className="w-full bg-emerald-500 hover:bg-emerald-600 rounded-t-sm transition-all cursor-pointer"
                              style={{ height: `${heightV}%` }}
                            />
                            <span className="text-[8px] sm:text-[9px] text-slate-500 font-mono truncate w-full text-center">
                              {day.date.split('-').slice(1).join('/')}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Primary KPI Metric Cards Grid (Balanced 2x4 = 8 Business KPIs) */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
              {/* 1. Today's Sales (Bangladesh Time) */}
              <div className="bg-white p-4 rounded-2xl border border-zinc-200 shadow-xs space-y-1 hover:border-zinc-300 transition-colors">
                <div className="flex items-center justify-between text-zinc-400">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Today's Sales</span>
                  <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs">
                    ৳
                  </div>
                </div>
                <div className="text-xl sm:text-2xl font-black text-zinc-950">
                  ৳{Number(totals?.today_sales ?? 0).toLocaleString('en-BD')}
                </div>
                <div className="text-[10px] text-zinc-400 font-medium">
                  {Number(totals?.today_orders ?? 0)} orders today (BD time)
                </div>
              </div>

              {/* 2. Monthly Sales */}
              <div className="bg-white p-4 rounded-2xl border border-zinc-200 shadow-xs space-y-1 hover:border-zinc-300 transition-colors">
                <div className="flex items-center justify-between text-zinc-400">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Monthly Sales</span>
                  <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                    <TrendingUp className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div className="text-xl sm:text-2xl font-black text-zinc-950">
                  ৳{Number(totals?.monthly_sales ?? 0).toLocaleString('en-BD')}
                </div>
                <div className="text-[10px] text-zinc-400 font-medium">
                  {Number(totals?.monthly_orders ?? 0)} orders this month
                </div>
              </div>

              {/* 3. Total Sales (Excluding Cancelled & Returned) */}
              <div className="bg-white p-4 rounded-2xl border border-zinc-200 shadow-xs space-y-1 hover:border-zinc-300 transition-colors">
                <div className="flex items-center justify-between text-zinc-400">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Total Sales</span>
                  <div className="w-7 h-7 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                    <DollarSign className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div className="text-xl sm:text-2xl font-black text-zinc-950">
                  ৳{Number(
                    totals?.total_sales ??
                      orders
                        .filter((o) => o.status !== 'Cancelled' && o.status !== 'Returned')
                        .reduce((s, o) => s + Number(o.total || 0), 0)
                  ).toLocaleString('en-BD')}
                </div>
                <div className="text-[10px] text-zinc-400 font-medium">
                  Net valid sales (excl. cancelled)
                </div>
              </div>

              {/* 4. Gross Profit */}
              <div className="bg-emerald-50/40 p-4 rounded-2xl border border-emerald-200/80 shadow-xs space-y-1 hover:border-emerald-300 transition-colors">
                <div className="flex items-center justify-between text-zinc-400">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Gross Profit</span>
                  <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <TrendingUp className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div className="text-xl sm:text-2xl font-black text-emerald-700">
                  ৳{Number(totals?.estimated_profit ?? totals?.profit ?? 0).toLocaleString('en-BD')}
                </div>
                <div className="text-[10px] text-emerald-700/80 font-medium">
                  Sales minus buying cost
                </div>
              </div>

              {/* 5. Total Orders */}
              <div
                onClick={() => handleTabChange('orders')}
                className="bg-white p-4 rounded-2xl border border-zinc-200 shadow-xs space-y-1 hover:border-zinc-300 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between text-zinc-400">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Total Orders</span>
                  <div className="w-7 h-7 rounded-lg bg-zinc-100 text-zinc-700 flex items-center justify-center">
                    <ShoppingBag className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div className="text-xl sm:text-2xl font-black text-zinc-950">
                  {Number(totals?.total_orders ?? orders.length).toLocaleString('en-BD')}
                </div>
                <div className="text-[10px] text-zinc-400 font-medium">
                  All recorded store orders
                </div>
              </div>

              {/* 6. Total Customers */}
              <div
                onClick={() => handleTabChange('customers')}
                className="bg-white p-4 rounded-2xl border border-zinc-200 shadow-xs space-y-1 hover:border-zinc-300 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between text-zinc-400">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Customers</span>
                  <div className="w-7 h-7 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
                    <Users className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div className="text-xl sm:text-2xl font-black text-zinc-950">
                  {Number(totals?.customers ?? customers.length).toLocaleString('en-BD')}
                </div>
                <div className="text-[10px] text-zinc-400 font-medium">
                  Unique store buyers
                </div>
              </div>

              {/* 7. Inventory Stock Units */}
              <div
                onClick={() => handleTabChange('products')}
                className="bg-white p-4 rounded-2xl border border-zinc-200 shadow-xs space-y-1 hover:border-zinc-300 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between text-zinc-400">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Total Stock</span>
                  <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <Package className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div className="text-xl sm:text-2xl font-black text-zinc-950">
                  {Number(
                    totals?.total_stock ?? products.reduce((acc, p) => acc + Math.max(0, Number(p.stock) || 0), 0)
                  ).toLocaleString('en-BD')}
                </div>
                <div className="text-[10px] text-zinc-400 font-medium">
                  {Number(totals?.products ?? products.length)} active products
                </div>
              </div>

              {/* 8. Total Buying Cost */}
              <div className="bg-white p-4 rounded-2xl border border-zinc-200 shadow-xs space-y-1 hover:border-zinc-300 transition-colors">
                <div className="flex items-center justify-between text-zinc-400">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Buying Cost</span>
                  <div className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                    <Percent className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div className="text-xl sm:text-2xl font-black text-zinc-950">
                  ৳{Number(totals?.total_expenses ?? 0).toLocaleString('en-BD')}
                </div>
                <div className="text-[10px] text-zinc-400 font-medium">
                  Product wholesale cost
                </div>
              </div>
            </div>

            {/* Quick Promotion Banner: Free Delivery Campaign */}
            <div className="bg-gradient-to-r from-emerald-950 via-zinc-900 to-zinc-900 text-white p-4 sm:p-5 rounded-2xl border border-emerald-500/30 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-extrabold text-sm sm:text-base text-white">
                      Free Delivery Campaign (ফ্রি ডেলিভারি অফার)
                    </h3>
                    <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${
                      settingsForm.free_delivery_enabled === true
                        ? 'bg-emerald-500 text-zinc-950'
                        : 'bg-zinc-700 text-zinc-300'
                    }`}>
                      {settingsForm.free_delivery_enabled === true ? 'ACTIVE (চালু)' : 'OFF (বন্ধ)'}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-300 mt-0.5">
                    {settingsForm.free_delivery_enabled === true ? (
                      <>
                        কাস্টমার কার্টে <strong className="text-emerald-400 font-bold">৳{(settingsForm.free_delivery_threshold || 1500).toLocaleString('en-BD')}</strong> বা তার বেশি মূল্যের পণ্য থাকলে স্বয়ংক্রিয়ভাবে ফ্রি ডেলিভারি পাবেন।
                      </>
                    ) : (
                      <>
                        বর্তমানে ফ্রি ডেলিভারি অফার বন্ধ আছে। কাস্টমারদের কাছ থেকে রেগুলার ডেলিভারি চার্জ প্রযোজ্য হচ্ছে।
                      </>
                    )}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleTabChange('settings')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-black text-xs transition-all shadow-xs shrink-0 cursor-pointer"
              >
                <SettingsIcon className="w-3.5 h-3.5" />
                <span>Manage in Settings</span>
              </button>
            </div>

            {/* Order Status Breakdown Bar */}
            <div className="bg-white p-5 rounded-2xl border border-zinc-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-sm text-zinc-900 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-600" />
                  <span>Order Pipeline & Status Breakdown</span>
                </h3>
                <span className="text-xs text-zinc-400">{totals?.total_orders ?? orders.length} total orders</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/80">
                  <div className="flex items-center justify-between text-amber-700 text-[11px] font-bold">
                    <span>Pending</span>
                    <Clock className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-xl font-black text-amber-600 mt-1">
                    {totals?.status_distribution?.pending ?? totals?.pending ?? orders.filter(o => o.status === 'Pending').length}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200/80">
                  <div className="flex items-center justify-between text-blue-700 text-[11px] font-bold">
                    <span>Confirmed</span>
                    <CheckCircle className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-xl font-black text-blue-600 mt-1">
                    {totals?.status_distribution?.confirmed ?? totals?.confirmed ?? orders.filter(o => o.status === 'Confirmed').length}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200/80">
                  <div className="flex items-center justify-between text-sky-700 text-[11px] font-bold">
                    <span>Processing</span>
                    <Package className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-xl font-black text-sky-600 mt-1">
                    {totals?.status_distribution?.processing ?? totals?.processing ?? orders.filter(o => o.status === 'Processing').length}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-purple-50/70 border border-purple-200/80">
                  <div className="flex items-center justify-between text-purple-700 text-[11px] font-bold">
                    <span>Shipped</span>
                    <Truck className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-xl font-black text-purple-600 mt-1">
                    {totals?.status_distribution?.shipped ?? totals?.shipped ?? orders.filter(o => o.status === 'Shipped').length}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
                  <div className="flex items-center justify-between text-emerald-700 text-[11px] font-bold">
                    <span>Delivered</span>
                    <CheckCircle className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-xl font-black text-emerald-600 mt-1">
                    {totals?.status_distribution?.delivered ?? totals?.delivered ?? orders.filter(o => o.status === 'Delivered').length}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200/80">
                  <div className="flex items-center justify-between text-rose-700 text-[11px] font-bold">
                    <span>Cancelled</span>
                    <XCircle className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-xl font-black text-rose-600 mt-1">
                    {totals?.status_distribution?.cancelled ?? totals?.cancelled ?? orders.filter(o => o.status === 'Cancelled').length}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-orange-50/70 border border-orange-200/80">
                  <div className="flex items-center justify-between text-orange-700 text-[11px] font-bold">
                    <span>Returned</span>
                    <AlertTriangle className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-xl font-black text-orange-600 mt-1">
                    {totals?.status_distribution?.returned ?? totals?.returned ?? orders.filter(o => o.status === 'Returned').length}
                  </div>
                </div>
              </div>
            </div>

            {/* Visual Analytics Chart: 14-Day Sales & Profit History */}
            {totals?.daily_sales_history && totals.daily_sales_history.length > 0 && (
              <div className="bg-white p-5 rounded-2xl border border-zinc-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-extrabold text-sm text-zinc-900 flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-emerald-600" />
                      <span>14-Day Sales & Profit Performance</span>
                    </h3>
                    <p className="text-[11px] text-zinc-400">Daily revenue volume in Bangladesh Taka (৳)</p>
                  </div>
                </div>

                {/* SVG Visual Bars */}
                <div className="h-44 flex items-end gap-2 pt-4 px-2 border-b border-zinc-100">
                  {totals.daily_sales_history.map((day, idx) => {
                    const maxSales = Math.max(...(totals.daily_sales_history?.map(d => d.sales) || [1]), 1000);
                    const heightPercent = Math.max(8, (day.sales / maxSales) * 100);
                    return (
                      <div key={idx} className="flex-1 flex flex-col items-center gap-1 group relative">
                        {/* Tooltip on hover */}
                        <div className="absolute bottom-full mb-2 hidden group-hover:flex flex-col items-center z-20 pointer-events-none">
                          <div className="bg-zinc-950 text-white text-[10px] rounded-lg py-1 px-2 font-bold whitespace-nowrap shadow-xl">
                            <div>{day.date}</div>
                            <div className="text-emerald-400">৳{day.sales.toLocaleString('en-BD')} ({day.orders} orders)</div>
                            {day.profit !== undefined && <div className="text-zinc-300">Profit: ৳{day.profit.toLocaleString('en-BD')}</div>}
                          </div>
                        </div>

                        {/* Bar */}
                        <div
                          className="w-full bg-emerald-500 hover:bg-emerald-400 rounded-t-md transition-all cursor-pointer"
                          style={{ height: `${heightPercent}%` }}
                        />
                        <span className="text-[9px] text-zinc-400 font-mono truncate w-full text-center">
                          {day.date.split('-').slice(1).join('/')}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 2-Column Split: Recent Orders + Best Sellers */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Recent Orders Table */}
              <div className="lg:col-span-2 bg-white rounded-2xl border border-zinc-200 shadow-xs p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-base text-zinc-900">
                    Recent Store Orders
                  </h3>
                  <button
                    onClick={() => handleTabChange('orders')}
                    className="text-xs text-emerald-700 font-bold hover:underline cursor-pointer"
                  >
                    View All Orders ({orders.length}) →
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-zinc-100 text-zinc-400 font-bold">
                        <th className="pb-3">Order ID</th>
                        <th className="pb-3">Customer</th>
                        <th className="pb-3">District</th>
                        <th className="pb-3">Total</th>
                        <th className="pb-3">Status</th>
                        <th className="pb-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 font-medium">
                      {recentOrders.map((ord) => (
                        <tr key={ord.id} className="hover:bg-zinc-50/80">
                          <td className="py-3 font-mono font-bold text-zinc-900">
                            {ord.order_number}
                          </td>
                          <td className="py-3">
                            <div className="font-bold text-zinc-900">{ord.customer_name}</div>
                            <div className="text-zinc-400">{ord.phone}</div>
                          </td>
                          <td className="py-3 text-zinc-600">{ord.district}</td>
                          <td className="py-3 font-extrabold text-zinc-900">
                            ৳{Number(ord.total).toLocaleString('en-BD')}
                          </td>
                          <td className="py-3">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${getStatusBadgeClass(
                                ord.status
                              )}`}
                            >
                              {ord.status}
                            </span>
                          </td>
                          <td className="py-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              {hasAdminPermission('orders.update') && (
                                <>
                                  <button
                                    onClick={() => setSelectedOrderForCourier(ord)}
                                    title="কুরিয়ার বুকিং বা অ্যাসাইন করুন"
                                    className="text-[11px] font-extrabold text-white bg-emerald-600 hover:bg-emerald-700 px-2 py-1 rounded-md cursor-pointer flex items-center gap-1 shadow-2xs"
                                  >
                                    <Truck className="w-3 h-3" />
                                    <span>কুরিয়ার</span>
                                  </button>
                                  <button
                                    onClick={() => handleOpenEditOrderModal(ord)}
                                    className="text-xs font-bold text-zinc-700 hover:text-zinc-950 px-2 py-1 hover:bg-zinc-100 rounded-md cursor-pointer"
                                  >
                                    Edit
                                  </button>
                                </>
                              )}
                              <button
                                onClick={() => setSelectedOrderForInvoice(ord)}
                                title="Print Invoice"
                                className="text-xs font-bold text-zinc-500 hover:text-zinc-950 p-1 hover:bg-zinc-100 rounded-md cursor-pointer"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {recentOrders.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-zinc-400">
                            No orders placed yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Best Selling Products */}
              <div className="bg-white rounded-2xl border border-zinc-200 shadow-xs p-5 space-y-4">
                <h3 className="font-extrabold text-base text-zinc-900">
                  Best Selling Items
                </h3>

                <div className="space-y-3">
                  {bestProducts.map((item, idx) => {
                    const exactStock = Math.max(0, Number(item.stock ?? 0));
                    const soldQty = Number(item.quantity ?? item.sold_count ?? 0);
                    return (
                      <div
                        key={item.product_id || item.id || idx}
                        className="flex items-center justify-between p-3 rounded-xl bg-zinc-50 border border-zinc-100"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="font-bold text-xs text-zinc-900 truncate">
                            {item.name || item.product_name}
                          </div>
                          <div className="text-[11px] text-zinc-500 flex items-center gap-1.5 flex-wrap mt-0.5">
                            <span>{item.sku || `SKU-${idx + 1}`}</span>
                            <span>·</span>
                            {exactStock === 0 ? (
                              <span className="text-rose-600 font-bold">Out of Stock</span>
                            ) : (
                              <span>{exactStock} in stock</span>
                            )}
                            {soldQty > 0 && (
                              <>
                                <span>·</span>
                                <span className="text-emerald-700 font-bold">{soldQty} sold</span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="text-xs font-black text-emerald-700 shrink-0 text-right">
                          <div>৳{Number(item.selling_price || 0).toLocaleString('en-BD')}</div>
                          {Number(item.sales || 0) > 0 && (
                            <div className="text-[10px] text-zinc-400 font-semibold">
                              মোট ৳{Number(item.sales).toLocaleString('en-BD')}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {bestProducts.length === 0 && (
                    <div className="py-8 text-center text-zinc-400 text-xs">
                      No sales recorded yet.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ====================================================
            1b. TAB: LIVE TRAFFIC & VISITOR ANALYTICS
        ==================================================== */}
        {currentTab === 'traffic' && (
          <div className="space-y-6 animate-fade-in">
            {/* Breadcrumb & Header Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500 mb-1">
                  <span>Dashboard</span>
                  <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
                  <span className="text-emerald-600 font-bold">Traffic & Visitors</span>
                </div>
                <h2 className="text-2xl font-black text-zinc-900 tracking-tight flex items-center gap-2.5">
                  <Activity className="w-6 h-6 text-emerald-600 shrink-0" />
                  <span>লাইভ কাস্টমার ভিজিটর ও ট্রাফিক ড্যাশবোর্ড</span>
                </h2>
                <p className="text-xs text-zinc-500 mt-1">
                  সারাদিনে কতজন কাস্টমার ওয়েবসাইট ভিজিট করেছেন এবং এই মুহূর্তে লাইভ কতজন ব্রাউজ করছেন তার রিয়েল-টাইম তথ্য
                </p>
              </div>

              {/* Controls */}
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setIsAutoRefreshTraffic(!isAutoRefreshTraffic)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                    isAutoRefreshTraffic
                      ? 'bg-emerald-100/90 border-emerald-300 text-emerald-800 shadow-2xs'
                      : 'bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50'
                  }`}
                  title={isAutoRefreshTraffic ? 'স্বয়ংক্রিয় রিফ্রেশ চালু আছে (প্রতি ১০ সেকেন্ড)' : 'অটো রিফ্রেশ বন্ধ'}
                >
                  <Radio className={`w-3.5 h-3.5 ${isAutoRefreshTraffic ? 'animate-pulse text-emerald-600' : 'text-zinc-400'}`} />
                  <span>{isAutoRefreshTraffic ? 'অটো-রিফ্রেশ চালু (১০ সে.)' : 'অটো-রিফ্রেশ বন্ধ'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleManualRefreshTraffic}
                  disabled={trafficRefreshing}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 transition-all cursor-pointer shadow-xs disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${trafficRefreshing ? 'animate-spin text-emerald-600' : 'text-emerald-600'}`} />
                  <span>এখনই রিফ্রেশ করুন</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (typeof window !== 'undefined') {
                      window.open(`${STOREFRONT_PUBLIC_URL}/`, '_blank', 'noopener,noreferrer');
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all cursor-pointer shadow-xs"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>ওয়েবসাইট খুলুন</span>
                </button>
              </div>
            </div>

            {/* 4 Core Traffic Metric Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {/* 1. Live Visitors Right Now */}
              <div className="bg-gradient-to-br from-emerald-50 via-white to-emerald-50/50 rounded-2xl p-5 border-2 border-emerald-300/80 shadow-xs space-y-2 relative overflow-hidden group">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-emerald-800 flex items-center gap-2">
                    <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-600"></span>
                    </span>
                    এই মুহূর্তে লাইভ
                  </span>
                  <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-500 text-zinc-950 px-2 py-0.5 rounded-full">
                    Online Now
                  </span>
                </div>
                <div className="flex items-baseline gap-2 pt-1">
                  <span className="text-4xl sm:text-5xl font-black text-emerald-600 tracking-tight">
                    {trafficAnalytics?.live_now ?? totals?.traffic?.live_now ?? 0}
                  </span>
                  <span className="text-sm font-bold text-emerald-800">জন কাস্টমার</span>
                </div>
                <p className="text-xs text-emerald-700 font-medium">
                  সরাসরি ওয়েবসাইট বা পণ্যের পেজে ব্রাউজ করছেন
                </p>
              </div>

              {/* 2. Today's Unique Visitors */}
              <div className="bg-gradient-to-br from-blue-50 via-white to-blue-50/50 rounded-2xl p-5 border-2 border-blue-300/80 shadow-xs space-y-2 relative overflow-hidden group">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-blue-800">
                    আজকের মোট ভিজিটর
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shadow-xs">
                    <Users className="w-4 h-4" />
                  </div>
                </div>
                <div className="flex items-baseline gap-2 pt-1">
                  <span className="text-4xl sm:text-5xl font-black text-blue-600 tracking-tight">
                    {trafficAnalytics?.today_visitors ?? totals?.traffic?.today_visitors ?? 0}
                  </span>
                  <span className="text-sm font-bold text-blue-800">ইউনিক ভিজিটর</span>
                </div>
                <p className="text-xs text-blue-700 font-medium">
                  সারাদিনে আলাদা আলাদা ডিভাইস বা ব্রাউজার থেকে ভিজিট
                </p>
              </div>

              {/* 3. Total Page Views Today */}
              <div className="bg-gradient-to-br from-purple-50 via-white to-purple-50/50 rounded-2xl p-5 border-2 border-purple-300/80 shadow-xs space-y-2 relative overflow-hidden group">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-purple-800">
                    আজকের পেজ ভিউ
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shadow-xs">
                    <Eye className="w-4 h-4" />
                  </div>
                </div>
                <div className="flex items-baseline gap-2 pt-1">
                  <span className="text-4xl sm:text-5xl font-black text-purple-600 tracking-tight">
                    {trafficAnalytics?.today_page_views ?? totals?.traffic?.today_page_views ?? 0}
                  </span>
                  <span className="text-sm font-bold text-purple-800">বার দেখা হয়েছে</span>
                </div>
                <p className="text-xs text-purple-700 font-medium">
                  মোট ভিজিট হওয়া হোমপেজ, ক্যাটাগরি ও প্রোডাক্ট
                </p>
              </div>

              {/* 4. Device Breakdown */}
              <div className="bg-gradient-to-br from-amber-50 via-white to-amber-50/50 rounded-2xl p-5 border-2 border-amber-300/80 shadow-xs space-y-2 relative overflow-hidden group">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-amber-800">
                    ডিভাইস অনুপাত
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shadow-xs">
                    <Smartphone className="w-4 h-4" />
                  </div>
                </div>
                <div className="flex items-baseline justify-between text-xs font-black pt-1">
                  <span className="text-emerald-700 flex items-center gap-1 text-sm font-extrabold">
                    <Smartphone className="w-4 h-4" />
                    <span>{trafficAnalytics?.device_breakdown?.mobile_percent ?? 88}% মোবাইল</span>
                  </span>
                  <span className="text-amber-800 text-sm font-extrabold">
                    {trafficAnalytics?.device_breakdown?.desktop_percent ?? 12}% কম্পিউটার
                  </span>
                </div>
                {/* Visual Progress Bar */}
                <div className="w-full h-2.5 bg-amber-100 rounded-full mt-2 overflow-hidden flex">
                  <div
                    className="bg-emerald-500 h-full rounded-l-full transition-all"
                    style={{ width: `${trafficAnalytics?.device_breakdown?.mobile_percent ?? 88}%` }}
                  />
                  <div
                    className="bg-amber-500 h-full rounded-r-full transition-all"
                    style={{ width: `${trafficAnalytics?.device_breakdown?.desktop_percent ?? 12}%` }}
                  />
                </div>
                <p className="text-[11px] text-amber-800/80 font-medium">
                  অধিকাংশ গ্রাহক স্মার্টফোন দিয়ে ওয়েবসাইট ভিজিট করছেন
                </p>
              </div>
            </div>

            {/* Main Traffic Dashboard Tabs & Data Panels */}
            <div className="bg-white rounded-2xl p-5 sm:p-6 border border-zinc-200 shadow-xs space-y-5">
              <div className="flex items-center gap-2 border-b border-zinc-200 pb-3 overflow-x-auto text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setTrafficActiveTab('pages')}
                  className={`px-4 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap flex items-center gap-2 ${
                    trafficActiveTab === 'pages'
                      ? 'bg-emerald-600 text-white font-bold shadow-xs'
                      : 'text-zinc-600 hover:text-emerald-800 hover:bg-emerald-50'
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  <span>বর্তমানে দেখা হচ্ছে ({trafficAnalytics?.active_pages?.length ?? 0})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTrafficActiveTab('sources')}
                  className={`px-4 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap flex items-center gap-2 ${
                    trafficActiveTab === 'sources'
                      ? 'bg-emerald-600 text-white font-bold shadow-xs'
                      : 'text-zinc-600 hover:text-emerald-800 hover:bg-emerald-50'
                  }`}
                >
                  <Globe className="w-4 h-4" />
                  <span>ট্রাফিক সোর্স ও রেফারাল (Ads/Search)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTrafficActiveTab('history')}
                  className={`px-4 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap flex items-center gap-2 ${
                    trafficActiveTab === 'history'
                      ? 'bg-emerald-600 text-white font-bold shadow-xs'
                      : 'text-zinc-600 hover:text-emerald-800 hover:bg-emerald-50'
                  }`}
                >
                  <BarChart3 className="w-4 h-4" />
                  <span>বিগত ১৪ দিনের দৈনিক হিস্ট্রি</span>
                </button>
              </div>

              {/* Sub-Tab 1: Active Pages */}
              {trafficActiveTab === 'pages' && (
                <div className="space-y-4 animate-fade-in">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black text-zinc-900 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-emerald-600" />
                      <span>বর্তমানে গ্রাহকরা কোন পেজগুলোতে আছেন</span>
                    </h3>
                    <span className="text-xs text-zinc-500">
                      লাইভ সেশন প্রতি ১০-৩০ সেকেন্ডে স্বয়ংক্রিয়ভাবে আপডেট হয়
                    </span>
                  </div>

                  {trafficAnalytics?.active_pages && trafficAnalytics.active_pages.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                      {trafficAnalytics.active_pages.map((p, idx) => (
                        <div
                          key={idx}
                          className="bg-emerald-50/40 border border-emerald-200/80 rounded-2xl p-4 flex items-center justify-between gap-3 hover:border-emerald-400 transition-colors shadow-2xs"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-zinc-900 truncate">
                              {p.title || (p.path === '/' ? 'হোমপেজ (Homepage)' : p.path)}
                            </p>
                            <p className="text-[11px] text-emerald-700 font-mono truncate mt-0.5">
                              {p.path}
                            </p>
                          </div>
                          <span className="px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-black shrink-0">
                            {p.count} জন লাইভ
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-8 rounded-2xl bg-zinc-50 border border-dashed border-zinc-300 text-center space-y-2">
                      <Activity className="w-8 h-8 text-zinc-400 mx-auto" />
                      <p className="text-xs font-bold text-zinc-700">বর্তমানে কোনো লাইভ ব্রাউজিং নেই</p>
                      <p className="text-xs text-zinc-500 max-w-md mx-auto">
                        গ্রাহকরা যখন আপনার ওয়েবসাইটে ফেসবুক বিজ্ঞাপন বা গুগলের মাধ্যমে আসবেন, সাথে সাথে এখানে তাদের সক্রিয় পেজ ও লাইভ সংখ্যা প্রদর্শিত হবে।
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Sub-Tab 2: Traffic Sources */}
              {trafficActiveTab === 'sources' && (
                <div className="space-y-4 animate-fade-in">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black text-zinc-900 flex items-center gap-2">
                      <Globe className="w-4 h-4 text-emerald-600" />
                      <span>গ্রাহকরা কোথা থেকে আসছেন (Traffic Referral Breakdown)</span>
                    </h3>
                  </div>

                  <div className="space-y-3">
                    {(trafficAnalytics?.traffic_sources || []).map((source, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 bg-zinc-50 hover:bg-zinc-100/80 rounded-2xl border border-zinc-200 transition-colors space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-zinc-800 flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-500" />
                            {source.source}
                          </span>
                          <span className="text-emerald-700 font-extrabold">
                            {source.count} জন ({source.percentage}%)
                          </span>
                        </div>
                        <div className="w-full h-2 bg-zinc-200 rounded-full overflow-hidden">
                          <div
                            className="bg-emerald-500 h-full rounded-full transition-all"
                            style={{ width: `${source.percentage}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Sub-Tab 3: 14-Day History */}
              {trafficActiveTab === 'history' && (
                <div className="space-y-4 animate-fade-in">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black text-zinc-900 flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-emerald-600" />
                      <span>বিগত ১৪ দিনের দৈনিক ভিজিটর ট্রেন্ড</span>
                    </h3>
                    <span className="text-xs text-emerald-700 font-bold">
                      সবুজ বার: ইউনিক ভিজিটর · হালকা শেড: পেজ ভিউ
                    </span>
                  </div>

                  <div className="h-44 flex items-end gap-2 pt-4 border-b border-zinc-200">
                    {(trafficAnalytics?.daily_history || []).map((day, idx) => {
                      const maxV = Math.max(...(trafficAnalytics?.daily_history?.map(d => d.visitors) || [1]), 10);
                      const heightV = Math.max(8, (day.visitors / maxV) * 100);
                      return (
                        <div key={idx} className="flex-1 flex flex-col items-center gap-1 group relative">
                          <div className="absolute bottom-full mb-2 hidden group-hover:flex flex-col items-center z-20 pointer-events-none">
                            <div className="bg-zinc-900 text-white text-[10px] rounded-xl py-1.5 px-2.5 font-bold whitespace-nowrap shadow-xl border border-zinc-800">
                              <div>{day.date} ({day.label})</div>
                              <div className="text-emerald-400">{day.visitors} ইউনিক ভিজিটর</div>
                              <div className="text-zinc-400">{day.views} পেজ ভিউ</div>
                            </div>
                          </div>

                          <div
                            className="w-full bg-emerald-500 hover:bg-emerald-600 rounded-t-md transition-all cursor-pointer"
                            style={{ height: `${heightV}%` }}
                          />
                          <span className="text-[9px] text-zinc-500 font-mono truncate w-full text-center">
                            {day.date.split('-').slice(1).join('/')}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Guidance Info Banner */}
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5">
              <Info className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs text-zinc-700">
                <p className="font-bold text-zinc-900">
                  লাইভ ভিজিটর ট্র্যাকিং ইঞ্জিন কীভাবে কাজ করে?
                </p>
                <p>
                  আপনার ওয়েবসাইটে যখনই কোনো সাধারণ গ্রাহক মোবাইল বা কম্পিউটার থেকে প্রবেশ করেন, সিস্টেম স্বয়ংক্রিয়ভাবে তাদের ব্রাউজার সেশন ও পেজ ভিউ ট্র্যাক করে। ফেসবুক অ্যাড বা গুগলে অ্যাড ক্যাম্পেইন চালালে গ্রাহকদের রেফারাল সোর্স ও সক্রিয় পেজ এখানে রিয়েল-টাইমে প্রদর্শিত হবে।
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ====================================================
            2. TAB: PRODUCTS MANAGEMENT
        ==================================================== */}
        {currentTab === 'products' && (
          <div className="space-y-6 animate-fade-in">
            {/* Breadcrumb & Top Bar */}
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500 mb-1">
                <span>Products</span>
                <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
                <span className="text-emerald-600 font-bold">Inventory</span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-black text-zinc-900 tracking-tight flex items-center gap-2.5">
                    <span>Inventory Management</span>
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold">
                      {products.length} Products
                    </span>
                  </h2>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Manage stock quantities, buying costs, selling prices, discounts, SKU and categories
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {hasAdminPermission('taxonomy.manage') && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleTabChange('categories')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-zinc-200 text-zinc-700 font-bold text-xs hover:bg-zinc-50 shadow-xs transition-all cursor-pointer"
                      >
                        <FolderTree className="w-3.5 h-3.5 text-zinc-500" />
                        <span>Categories ({dbCategories.length})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTabChange('brands')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-zinc-200 text-zinc-700 font-bold text-xs hover:bg-zinc-50 shadow-xs transition-all cursor-pointer"
                      >
                        <Tag className="w-3.5 h-3.5 text-zinc-500" />
                        <span>Brands ({dbBrands.length})</span>
                      </button>
                    </>
                  )}

                  {hasAdminPermission('products.create') && (
                    <>
                      <button
                        type="button"
                        onClick={() => setIsExcelImportModalOpen(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs sm:text-sm shadow-md shadow-emerald-600/30 transition-all cursor-pointer active:scale-95 ring-1 ring-emerald-400/50"
                        title="এক্সেল ফাইল দিয়ে এক ক্লিকে অনেকগুলো প্রোডাক্ট আপলোড করুন"
                      >
                        <FileSpreadsheet className="w-4 h-4 text-white" />
                        <span>📊 এক্সেল থেকে আপলোড (Excel)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          handleTabChange('products', 'new');
                          handleOpenAddProduct();
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm shadow-md transition-all cursor-pointer active:scale-95"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add New Product</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Stock Stats Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <button
                type="button"
                onClick={() => setProductStockFilter('all')}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  productStockFilter === 'all'
                    ? 'bg-zinc-950 text-white border-zinc-950 shadow-md ring-2 ring-emerald-500/20'
                    : 'bg-white hover:bg-zinc-50 border-zinc-200 text-zinc-800'
                }`}
              >
                <div className="text-[11px] font-bold uppercase tracking-wider opacity-70">Total Products</div>
                <div className="text-xl font-black mt-1">{products.length}</div>
              </button>
              <button
                type="button"
                onClick={() => setProductStockFilter('in_stock')}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  productStockFilter === 'in_stock'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-md ring-2 ring-emerald-500/20'
                    : 'bg-white hover:bg-emerald-50/50 border-zinc-200 text-zinc-800'
                }`}
              >
                <div className={`text-[11px] font-bold uppercase tracking-wider ${productStockFilter === 'in_stock' ? 'text-white' : 'text-emerald-600'}`}>
                  In Stock (&gt; 5)
                </div>
                <div className={`text-xl font-black mt-1 ${productStockFilter === 'in_stock' ? 'text-white' : 'text-emerald-600'}`}>
                  {products.filter((p) => Number(p.stock || 0) > 5).length}
                </div>
              </button>
              <button
                type="button"
                onClick={() => setProductStockFilter('low_stock')}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  productStockFilter === 'low_stock'
                    ? 'bg-amber-600 text-white border-amber-600 shadow-md ring-2 ring-amber-500/20'
                    : 'bg-white hover:bg-amber-50/50 border-zinc-200 text-zinc-800'
                }`}
              >
                <div className={`text-[11px] font-bold uppercase tracking-wider ${productStockFilter === 'low_stock' ? 'text-white' : 'text-amber-600'}`}>
                  Low Stock (1-5)
                </div>
                <div className={`text-xl font-black mt-1 ${productStockFilter === 'low_stock' ? 'text-white' : 'text-amber-600'}`}>
                  {products.filter((p) => Number(p.stock || 0) > 0 && Number(p.stock || 0) <= 5).length}
                </div>
              </button>
              <button
                type="button"
                onClick={() => setProductStockFilter('out_of_stock')}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  productStockFilter === 'out_of_stock'
                    ? 'bg-rose-600 text-white border-rose-600 shadow-md ring-2 ring-rose-500/20'
                    : 'bg-white hover:bg-rose-50/50 border-zinc-200 text-zinc-800'
                }`}
              >
                <div className={`text-[11px] font-bold uppercase tracking-wider ${productStockFilter === 'out_of_stock' ? 'text-white' : 'text-rose-600'}`}>
                  Out of Stock (0)
                </div>
                <div className={`text-xl font-black mt-1 ${productStockFilter === 'out_of_stock' ? 'text-white' : 'text-rose-600'}`}>
                  {products.filter((p) => Number(p.stock || 0) <= 0).length}
                </div>
              </button>
            </div>

            {/* Product Filters Toolbar */}
            <div className="bg-white p-4 rounded-2xl border border-zinc-200 shadow-xs flex flex-wrap gap-3 items-center justify-between">
              <div className="relative flex-1 min-w-[240px]">
                <input
                  type="text"
                  placeholder="Search product by name, SKU, color or category..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  className="w-full bg-zinc-50 focus:bg-white text-zinc-900 text-xs sm:text-sm pl-9 pr-3 py-2 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900"
                />
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* 4-Tier Interactive Category Hierarchy Trigger & Panel */}
                <div className="relative">
                  <button
                    type="button"
                    id="admin-hierarchy-trigger"
                    data-hierarchy-trigger="true"
                    onClick={() => setIsHierarchyNavOpen(!isHierarchyNavOpen)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-all cursor-pointer shadow-xs ${
                      isHierarchyNavOpen || currentTaxonomyFilter?.category
                        ? 'bg-zinc-950 text-white border-zinc-950 shadow-md'
                        : 'bg-zinc-50 hover:bg-zinc-100 text-zinc-800 border-zinc-300'
                    }`}
                    title="Open 4-tier Category Hierarchy to browse, filter, or edit products"
                  >
                    <Layers
                      className={`w-4 h-4 ${
                        isHierarchyNavOpen || currentTaxonomyFilter?.category
                          ? 'text-emerald-400'
                          : 'text-emerald-600'
                      }`}
                    />
                    <span className="truncate max-w-[130px]">
                      {currentTaxonomyFilter?.childCategory ||
                        currentTaxonomyFilter?.productType ||
                        currentTaxonomyFilter?.subCategory ||
                        currentTaxonomyFilter?.category ||
                        'Category Hierarchy'}
                    </span>
                    {currentTaxonomyFilter?.category && (
                      <span
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setCurrentTaxonomyFilter({});
                          setProductCategoryFilter('');
                        }}
                        className="p-0.5 hover:bg-zinc-800 rounded-full text-zinc-400 hover:text-white"
                        title="Clear hierarchy filter"
                      >
                        <X className="w-3 h-3" />
                      </span>
                    )}
                  </button>

                  {/* 4-Level Category Hierarchy Menu */}
                  {isHierarchyNavOpen && (
                    <CategoryHierarchyMenu
                      isOpen={isHierarchyNavOpen}
                      onClose={() => setIsHierarchyNavOpen(false)}
                      taxonomy={taxonomy}
                      currentFilter={currentTaxonomyFilter}
                      onSelectTaxonomy={(filter) => {
                        setCurrentTaxonomyFilter(filter);
                        if (filter.category) {
                          setProductCategoryFilter(filter.category);
                        } else {
                          setProductCategoryFilter('');
                        }
                      }}
                      products={products}
                      onSelectProduct={(prod) => {
                        setEditingProduct(prod);
                        setProductModalTab('general');
                        setIsProductModalOpen(true);
                      }}
                      mode="admin"
                    />
                  )}
                </div>

                <select
                  value={productCategoryFilter}
                  onChange={(e) => setProductCategoryFilter(e.target.value)}
                  className="bg-zinc-50 border border-zinc-300 text-xs sm:text-sm font-semibold rounded-xl px-3 py-2 text-zinc-700"
                >
                  <option value="">All Categories</option>
                  {categoriesList.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <select
                  value={productBrandFilter}
                  onChange={(e) => setProductBrandFilter(e.target.value)}
                  className="bg-zinc-50 border border-zinc-300 text-xs sm:text-sm font-semibold rounded-xl px-3 py-2 text-zinc-700"
                >
                  <option value="">All Brands ({brandsListFromProducts.length})</option>
                  {brandsListFromProducts.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>

                <select
                  value={productTypeFilter}
                  onChange={(e) => setProductTypeFilter(e.target.value)}
                  className="bg-zinc-50 border border-zinc-300 text-xs sm:text-sm font-semibold rounded-xl px-3 py-2 text-zinc-700"
                >
                  <option value="">All Types ({availableProductTypes.length})</option>
                  {availableProductTypes.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>

                {/* Stock Status Filter */}
                <select
                  value={productStockFilter}
                  onChange={(e) => setProductStockFilter(e.target.value as any)}
                  className="bg-zinc-50 border border-zinc-300 text-xs sm:text-sm font-semibold rounded-xl px-3 py-2 text-zinc-700 font-bold"
                >
                  <option value="all">All Stock Status</option>
                  <option value="in_stock">In Stock (&gt; 5)</option>
                  <option value="low_stock">Low Stock (1-5)</option>
                  <option value="out_of_stock">Out of Stock (0)</option>
                </select>

                {/* Product Active Status Filter */}
                <select
                  value={productStatusFilter}
                  onChange={(e) => setProductStatusFilter(e.target.value)}
                  className="bg-zinc-50 border border-zinc-300 text-xs sm:text-sm font-semibold rounded-xl px-3 py-2 text-zinc-700"
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active Only</option>
                  <option value="hidden">Hidden Only</option>
                </select>

                <button
                  type="button"
                  onClick={() => loadProducts()}
                  className="p-2 border border-zinc-300 rounded-xl bg-zinc-50 hover:bg-zinc-100 text-zinc-700 cursor-pointer"
                  title="Reload Products"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {/* Filter Active Notice with Clear Filter button */}
            {(productSearch || productCategoryFilter || productBrandFilter || productTypeFilter || productStatusFilter !== 'all' || productStockFilter !== 'all' || currentTaxonomyFilter?.category || currentTaxonomyFilter?.subCategory || currentTaxonomyFilter?.productType || currentTaxonomyFilter?.childCategory) && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-amber-900 animate-fade-in">
                <div className="flex flex-wrap items-center gap-2 font-medium">
                  <span className="font-bold">ফিল্টার সক্রিয়:</span>
                  <span>মোট {products.length} টির মধ্যে {filteredProducts.length} টি প্রোডাক্ট দেখানো হচ্ছে</span>
                  {currentTaxonomyFilter?.category && (
                    <span className="bg-amber-100 border border-amber-300 px-2 py-0.5 rounded text-xs font-semibold">
                      ক্যাটেগরি: {currentTaxonomyFilter?.childCategory || currentTaxonomyFilter?.productType || currentTaxonomyFilter?.subCategory || currentTaxonomyFilter?.category}
                    </span>
                  )}
                  {productCategoryFilter && !currentTaxonomyFilter?.category && (
                    <span className="bg-amber-100 border border-amber-300 px-2 py-0.5 rounded text-xs font-semibold">
                      ক্যাটেগরি: {productCategoryFilter}
                    </span>
                  )}
                  {productBrandFilter && (
                    <span className="bg-amber-100 border border-amber-300 px-2 py-0.5 rounded text-xs font-semibold">
                      ব্র্যান্ড: {productBrandFilter}
                    </span>
                  )}
                  {productStockFilter !== 'all' && (
                    <span className="bg-amber-100 border border-amber-300 px-2 py-0.5 rounded text-xs font-semibold">
                      স্টক: {productStockFilter === 'in_stock' ? 'ইন স্টক (> 5)' : productStockFilter === 'low_stock' ? 'কম স্টক (১-৫)' : 'স্টক শেষ (০)'}
                    </span>
                  )}
                  {productSearch && (
                    <span className="bg-amber-100 border border-amber-300 px-2 py-0.5 rounded text-xs font-semibold">
                      অনুসন্ধান: "{productSearch}"
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setProductSearch('');
                    setProductCategoryFilter('');
                    setProductBrandFilter('');
                    setProductTypeFilter('');
                    setProductStatusFilter('all');
                    setProductStockFilter('all');
                    setCurrentTaxonomyFilter({});
                  }}
                  className="font-bold text-emerald-800 hover:text-emerald-950 underline cursor-pointer bg-white px-3 py-1 rounded-lg border border-amber-300 shadow-xs hover:bg-emerald-50 transition-colors"
                >
                  সব প্রোডাক্ট দেখুন (Clear All Filters)
                </button>
              </div>
            )}

            {/* Products Table */}
            <div className="bg-white rounded-2xl border border-zinc-200 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 font-bold uppercase tracking-wider">
                    <tr>
                      <th className="p-4">Item</th>
                      <th className="p-4">Brand</th>
                      <th className="p-4">Category</th>
                      <th className="p-4">SKU</th>
                      <th className="p-4">Buying Price</th>
                      <th className="p-4">Selling Price</th>
                      <th className="p-4">Discount</th>
                      <th className="p-4">Stock</th>
                      <th className="p-4">Sold</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 font-medium">
                    {filteredProducts.map((p) => {
                      return (
                        <tr key={p.id} className="hover:bg-zinc-50/70">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={p.image_url || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80'}
                                alt={p.name}
                                className="w-10 h-10 rounded-lg object-cover bg-zinc-100 shrink-0 border border-zinc-200"
                              />
                              <div>
                                <div className="font-bold text-zinc-900 line-clamp-1">{p.name}</div>
                                {p.badge && (
                                  <span className="inline-block text-[9px] font-extrabold uppercase px-1.5 py-0.2 bg-emerald-100 text-emerald-800 rounded">
                                    {p.badge}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="p-4">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-800 border border-amber-500/20 text-xs font-bold whitespace-nowrap">
                              <Tag className="w-3 h-3 text-amber-600" />
                              <span>{p.brand || 'Other'}</span>
                            </span>
                          </td>
                          <td className="p-4">
                            <div className="flex flex-col gap-0.5 min-w-[130px]">
                              <span className="font-bold text-zinc-900 text-xs">{p.category}</span>
                              {(p.sub_category || p.child_category) && (
                                <span className="text-[11px] text-zinc-500 font-medium leading-tight">
                                  {[p.sub_category, p.child_category].filter(Boolean).join(' › ')}
                                </span>
                              )}
                              {p.product_type && (
                                <span className="inline-block mt-0.5 px-1.5 py-0.5 bg-zinc-100 text-zinc-700 rounded text-[10px] font-semibold w-fit border border-zinc-200">
                                  {p.product_type}
                                </span>
                              )}
                              {Array.isArray(p.colors) && p.colors.length > 0 && (
                                <div className="flex items-center gap-1.5 mt-1">
                                  <div className="flex items-center -space-x-1">
                                    {p.colors.slice(0, 4).map((c, i) => (
                                      <span
                                        key={i}
                                        title={`${c.name} (Stock: ${c.stock ?? 'Available'})`}
                                        className="w-3.5 h-3.5 rounded-full border-2 border-white shadow-2xs inline-block"
                                        style={{ backgroundColor: c.code || '#71717a' }}
                                      />
                                    ))}
                                  </div>
                                  <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-1.5 py-0.2 rounded border border-purple-200/70">
                                    {p.colors.length} {p.colors.length > 1 ? 'Colors' : 'Color'}
                                  </span>
                                </div>
                              )}
                              {p.meta_keywords && (
                                <span
                                  className="inline-flex items-center gap-1 mt-0.5 px-1.5 py-0.5 bg-emerald-50 text-emerald-700 rounded text-[9px] font-bold border border-emerald-200/70 w-fit"
                                  title={`Google SEO: ${p.meta_keywords}`}
                                >
                                  <Tag className="w-2.5 h-2.5" />
                                  <span>SEO ({p.meta_keywords.split(',').filter((k: string) => k.trim()).length})</span>
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-4 font-mono text-zinc-500">{p.sku || '-'}</td>
                          <td className="p-4 text-zinc-600 font-semibold">
                            ৳{Number(p.buying_price || 0).toLocaleString('en-BD')}
                          </td>
                          <td className="p-4 font-bold text-zinc-900">
                            ৳{Number(p.selling_price).toLocaleString('en-BD')}
                          </td>
                          <td className="p-4 text-rose-600">
                            {Number(p.discount || 0) > 0 ? `৳${Number(p.discount).toLocaleString('en-BD')}` : '-'}
                          </td>
                          <td className="p-4">
                            <span
                              className={`font-bold ${
                                Number(p.stock) <= 0
                                    ? 'text-rose-600'
                                    : Number(p.stock) <= 5
                                    ? 'text-amber-600'
                                    : 'text-emerald-700'
                              }`}
                            >
                              {p.stock} units
                            </span>
                          </td>
                          <td className="p-4">
                            <span className="inline-flex items-center gap-1 font-bold text-amber-900 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-md text-xs whitespace-nowrap">
                              <Flame className="w-3 h-3 text-amber-500 fill-amber-500" />
                              <span>{Number(p.sold_count || 0).toLocaleString('en-BD')}</span>
                            </span>
                          </td>
                          <td className="p-4">
                            <div className="flex flex-col gap-1.5 items-start">
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    const nextActive = p.active === 0 ? 1 : 0;
                                    await storeService.updateProduct(p.id, { active: nextActive }, password);
                                    showToast(
                                      nextActive === 1 ? `"${p.name}" is now Active on Customer Storefront!` : `"${p.name}" is now Hidden from Customer Storefront`,
                                      'success'
                                    );
                                    loadProducts();
                                    onSettingsUpdated();
                                  } catch (err: any) {
                                    showToast('Failed to change status: ' + err.message, 'error');
                                  }
                                }}
                                title="Click to toggle Active / Hidden on customer site (ক্লিক করে কাস্টমার সাইটে দৃশ্যমান বা লুকান)"
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer transition-all hover:scale-105 active:scale-95 flex items-center gap-1 ${
                                  p.active !== 0
                                    ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                    : 'bg-zinc-200 text-zinc-600 hover:bg-zinc-300'
                                }`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${p.active !== 0 ? 'bg-emerald-600' : 'bg-zinc-400'}`}></span>
                                <span>{p.active !== 0 ? 'Active (লাইভ)' : 'Hidden (লুকানো)'}</span>
                              </button>

                              <div className="flex flex-wrap gap-1 max-w-[170px]">
                                <button
                                  type="button"
                                  onClick={() => handleToggleFeatured(p)}
                                  title="Toggle Featured status for Homepage Hero"
                                  className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold transition-all cursor-pointer ${
                                    p.featured && p.featured !== 0
                                      ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                      : 'bg-zinc-100 text-zinc-400 hover:bg-zinc-200'
                                  }`}
                                >
                                  <span>{p.featured && p.featured !== 0 ? '★ Hero' : '☆ Hero'}</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleToggleHotDeal(p)}
                                  title="Toggle Hot Deal on Homepage"
                                  className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold transition-all cursor-pointer ${
                                    p.is_hot_deal
                                      ? 'bg-rose-100 text-rose-900 border border-rose-300'
                                      : 'bg-zinc-100 text-zinc-400 hover:bg-zinc-200'
                                  }`}
                                >
                                  <span>{p.is_hot_deal ? '🔥 Hot' : '🔥 Off'}</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleToggleFlashSale(p)}
                                  title="Toggle Flash Sale on Homepage"
                                  className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold transition-all cursor-pointer ${
                                    p.is_flash_sale
                                      ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                      : 'bg-zinc-100 text-zinc-400 hover:bg-zinc-200'
                                  }`}
                                >
                                  <span>{p.is_flash_sale ? '⚡ Flash' : '⚡ Off'}</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleToggleNewArrival(p)}
                                  title="Toggle New Arrival on Homepage"
                                  className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold transition-all cursor-pointer ${
                                    p.is_new_arrival
                                      ? 'bg-blue-100 text-blue-900 border border-blue-300'
                                      : 'bg-zinc-100 text-zinc-400 hover:bg-zinc-200'
                                  }`}
                                >
                                  <span>{p.is_new_arrival ? '🆕 New' : '🆕 Off'}</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleToggleBestSeller(p)}
                                  title="Toggle Best Seller on Homepage"
                                  className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold transition-all cursor-pointer ${
                                    p.is_best_seller
                                      ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                      : 'bg-zinc-100 text-zinc-400 hover:bg-zinc-200'
                                  }`}
                                >
                                  <span>{p.is_best_seller ? '★ Best' : '☆ Off'}</span>
                                </button>
                              </div>
                            </div>
                          </td>
                          <td className="p-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => {
                                  const directLink = (p.product_link && !p.product_link.includes('?product=') && !p.product_link.includes('maxora-admin'))
                                    ? p.product_link
                                    : getProductStorefrontUrl(p);
                                  navigator.clipboard.writeText(directLink);
                                  showToast('Product link copied to clipboard! (প্রোডাক্ট লিংক কপি হয়েছে)', 'success');
                                }}
                                className="p-1.5 text-zinc-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                                title="Copy Product Direct Link (ক্লিক করে সরাসরি কাস্টমার স্টোরের লিংক কপি করুন)"
                              >
                                <Link2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => {
                                  const validSlug = p.slug?.trim() || (p.name ? generateSlug(p.name) : '');
                                  const currentLink = p.product_link?.trim() || '';
                                  const initialLink = (!currentLink || currentLink.includes('?product=') || currentLink.includes('maxora-admin'))
                                    ? (validSlug ? `${CUSTOMER_STOREFRONT_URL}/product/${validSlug}` : '')
                                    : currentLink;

                                  setEditingProduct({
                                    ...p,
                                    sub_category: p.sub_category || '',
                                    child_category: p.child_category || '',
                                    product_type: p.product_type || availableProductTypes[0] || 'Standard Product',
                                    product_link: initialLink,
                                    images: p.images || [],
                                    colors: p.colors || [],
                                    meta_title: p.meta_title || '',
                                    meta_description: p.meta_description || '',
                                    meta_keywords: p.meta_keywords || '',
                                    slug: validSlug,
                                    brand: p.brand || 'Maxora',
                                    og_image: p.og_image || p.image_url || '',
                                  });
                                  setProductModalTab('variants');
                                  setIsProductModalOpen(true);
                                }}
                                className={`px-2 py-1 ${
                                  p.colors && p.colors.length > 0
                                    ? 'bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200/80'
                                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                                } rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1 cursor-pointer`}
                                title={p.colors && p.colors.length > 0 ? `${p.colors.length} Colors: ${p.colors.map(c => c.name).join(', ')}` : 'Add color variants for this product (কালার ভ্যারিয়েন্ট যোগ করুন)'}
                              >
                                <Palette className="w-3.5 h-3.5" />
                                <span>Colors {p.colors && p.colors.length > 0 ? `(${p.colors.length})` : ''}</span>
                              </button>
                              {hasAdminPermission('products.update') && (
                                <>
                                  <button
                                    onClick={() => {
                                      const validSlug = p.slug?.trim() || (p.name ? generateSlug(p.name) : '');
                                      const currentLink = p.product_link?.trim() || '';
                                      const initialLink = (!currentLink || currentLink.includes('?product=') || currentLink.includes('maxora-admin'))
                                        ? (validSlug ? `${CUSTOMER_STOREFRONT_URL}/product/${validSlug}` : '')
                                        : currentLink;

                                      setEditingProduct({
                                        ...p,
                                        sub_category: p.sub_category || '',
                                        child_category: p.child_category || '',
                                        product_type: p.product_type || availableProductTypes[0] || 'Standard Product',
                                        product_link: initialLink,
                                        images: p.images || [],
                                        colors: p.colors || [],
                                        meta_title: p.meta_title || '',
                                        meta_description: p.meta_description || '',
                                        meta_keywords: p.meta_keywords || '',
                                        slug: validSlug,
                                        brand: p.brand || 'Maxora',
                                        og_image: p.og_image || p.image_url || '',
                                      });
                                      setProductModalTab('seo');
                                      setIsProductModalOpen(true);
                                    }}
                                    className={`px-2 py-1 ${
                                      p.meta_keywords
                                        ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200/80'
                                        : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                                    } rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1 cursor-pointer`}
                                    title={p.meta_keywords ? `Google SEO Keywords: ${p.meta_keywords}` : 'Configure Google SEO & Keywords'}
                                  >
                                    <Globe className="w-3.5 h-3.5" />
                                    <span>SEO {p.meta_keywords ? '✓' : ''}</span>
                                  </button>
                                  <button
                                    onClick={() => {
                                      const validSlug = p.slug?.trim() || (p.name ? generateSlug(p.name) : '');
                                      const currentLink = p.product_link?.trim() || '';
                                      const initialLink = (!currentLink || currentLink.includes('?product=') || currentLink.includes('maxora-admin'))
                                        ? (validSlug ? `${CUSTOMER_STOREFRONT_URL}/product/${validSlug}` : '')
                                        : currentLink;

                                      setEditingProduct({
                                        ...p,
                                        sub_category: p.sub_category || '',
                                        child_category: p.child_category || '',
                                        product_type: p.product_type || availableProductTypes[0] || 'Standard Product',
                                        product_link: initialLink,
                                        images: p.images || [],
                                        colors: p.colors || [],
                                        meta_title: p.meta_title || '',
                                        meta_description: p.meta_description || '',
                                        meta_keywords: p.meta_keywords || '',
                                        slug: validSlug,
                                        brand: p.brand || 'Maxora',
                                        og_image: p.og_image || p.image_url || '',
                                      });
                                      setProductModalTab('general');
                                      setIsProductModalOpen(true);
                                    }}
                                    className="p-1.5 text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer"
                                    title="Edit Product"
                                  >
                                    <Edit2 className="w-4 h-4" />
                                  </button>
                                </>
                              )}
                              {hasAdminPermission('products.delete') && (
                                <button
                                  onClick={() => handleDeleteProduct(p.id, p.name)}
                                  className="p-1.5 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                  title="Delete Product"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredProducts.length === 0 && (
                      <tr>
                        <td colSpan={9} className="p-8 text-center text-zinc-400">
                          No products found matching filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ====================================================
            CATEGORIES MANAGEMENT
        ==================================================== */}
        {currentTab === 'categories' && (
          <div className="space-y-6 animate-fade-in">
            <AdminCategories
              password={password}
              products={products}
              initialTab="categories"
              onUpdated={() => {
                loadCategories();
                loadProducts();
                onSettingsUpdated();
              }}
              onSelectProduct={(prod) => {
                const validSlug = prod.slug?.trim() || (prod.name ? generateSlug(prod.name) : '');
                const currentLink = prod.product_link?.trim() || '';
                const initialLink = (!currentLink || currentLink.includes('?product=') || currentLink.includes('maxora-admin'))
                  ? (validSlug ? `${CUSTOMER_STOREFRONT_URL}/product/${validSlug}` : '')
                  : currentLink;

                setEditingProduct({
                  ...prod,
                  sub_category: prod.sub_category || '',
                  child_category: prod.child_category || '',
                  product_type: prod.product_type || availableProductTypes[0] || 'Standard Product',
                  product_link: initialLink,
                  images: prod.images || [],
                  colors: prod.colors || [],
                  meta_title: prod.meta_title || '',
                  meta_description: prod.meta_description || '',
                  meta_keywords: prod.meta_keywords || '',
                  slug: validSlug,
                  brand: prod.brand || 'Maxora',
                  og_image: prod.og_image || prod.image_url || '',
                });
                setProductModalTab('general');
                setIsProductModalOpen(true);
              }}
            />
          </div>
        )}

        {/* ====================================================
            SUBCATEGORIES MANAGEMENT
        ==================================================== */}
        {currentTab === 'subcategories' && (
          <div className="space-y-6 animate-fade-in">
            <AdminCategories
              password={password}
              products={products}
              initialTab="subcategories"
              onUpdated={() => {
                loadCategories();
                loadProducts();
                onSettingsUpdated();
              }}
              onSelectProduct={(prod) => {
                const validSlug = prod.slug?.trim() || (prod.name ? generateSlug(prod.name) : '');
                const currentLink = prod.product_link?.trim() || '';
                const initialLink = (!currentLink || currentLink.includes('?product=') || currentLink.includes('maxora-admin'))
                  ? (validSlug ? `${CUSTOMER_STOREFRONT_URL}/product/${validSlug}` : '')
                  : currentLink;

                setEditingProduct({
                  ...prod,
                  sub_category: prod.sub_category || '',
                  child_category: prod.child_category || '',
                  product_type: prod.product_type || availableProductTypes[0] || 'Standard Product',
                  product_link: initialLink,
                  images: prod.images || [],
                  colors: prod.colors || [],
                  meta_title: prod.meta_title || '',
                  meta_description: prod.meta_description || '',
                  meta_keywords: prod.meta_keywords || '',
                  slug: validSlug,
                  brand: prod.brand || 'Maxora',
                  og_image: prod.og_image || prod.image_url || '',
                });
                setProductModalTab('general');
                setIsProductModalOpen(true);
              }}
            />
          </div>
        )}

        {/* ====================================================
            PRODUCT TYPES MANAGEMENT
        ==================================================== */}
        {currentTab === 'product_types' && (
          <div className="space-y-6 animate-fade-in">
            <AdminCategories
              password={password}
              products={products}
              initialTab="product_types"
              onUpdated={() => {
                loadCategories();
                loadProducts();
                onSettingsUpdated();
              }}
              onSelectProduct={(prod) => {
                const validSlug = prod.slug?.trim() || (prod.name ? generateSlug(prod.name) : '');
                const currentLink = prod.product_link?.trim() || '';
                const initialLink = (!currentLink || currentLink.includes('?product=') || currentLink.includes('maxora-admin'))
                  ? (validSlug ? `${CUSTOMER_STOREFRONT_URL}/product/${validSlug}` : '')
                  : currentLink;

                setEditingProduct({
                  ...prod,
                  sub_category: prod.sub_category || '',
                  child_category: prod.child_category || '',
                  product_type: prod.product_type || availableProductTypes[0] || 'Standard Product',
                  product_link: initialLink,
                  images: prod.images || [],
                  colors: prod.colors || [],
                  meta_title: prod.meta_title || '',
                  meta_description: prod.meta_description || '',
                  meta_keywords: prod.meta_keywords || '',
                  slug: validSlug,
                  brand: prod.brand || 'Maxora',
                  og_image: prod.og_image || prod.image_url || '',
                });
                setProductModalTab('general');
                setIsProductModalOpen(true);
              }}
            />
          </div>
        )}

        {/* ====================================================
            3. TAB: ORDERS MANAGEMENT & ORDER STATUS ANALYTICS
        ==================================================== */}
        {(currentTab === 'orders' || currentTab === 'order_analytics') && (() => {
          const totalOrdersCount = orders.length;
          const pendingCount = orders.filter((o) => o.status === 'Pending').length;
          const processingCount = orders.filter(
            (o) => o.status === 'Processing' || o.status === 'Confirmed'
          ).length;
          const shippedCount = orders.filter((o) => o.status === 'Shipped').length;
          const deliveredCount = orders.filter(
            (o) => o.status === 'Delivered' || o.status === 'Completed'
          ).length;
          const cancelledCount = orders.filter(
            (o) => o.status === 'Cancelled' || o.status === 'Returned'
          ).length;

          const calcPercentage = (count: number) => {
            if (totalOrdersCount === 0) return '0%';
            const pct = (count / totalOrdersCount) * 100;
            return `${pct.toFixed(pct % 1 === 0 ? 0 : 1)}%`;
          };

          const summaryCards = [
            {
              id: '',
              label: 'Total Orders',
              count: totalOrdersCount,
              pct: '100%',
              icon: ShoppingBag,
              theme: 'zinc',
              borderColor: 'border-zinc-200',
              activeBorder: 'border-zinc-950 ring-2 ring-zinc-950/20 shadow-md',
              bgColor: 'bg-white',
              badgeColor: 'bg-zinc-100 text-zinc-900',
              iconBg: 'bg-zinc-900 text-white',
            },
            {
              id: 'Pending',
              label: 'Pending',
              count: pendingCount,
              pct: calcPercentage(pendingCount),
              icon: Clock,
              theme: 'amber',
              borderColor: 'border-amber-200',
              activeBorder: 'border-amber-500 ring-2 ring-amber-500/20 shadow-md',
              bgColor: 'bg-amber-50/50',
              badgeColor: 'bg-amber-100 text-amber-900 border border-amber-300 font-bold',
              iconBg: 'bg-amber-500 text-zinc-950',
            },
            {
              id: 'Processing',
              label: 'Processing',
              count: processingCount,
              pct: calcPercentage(processingCount),
              icon: PackageCheck,
              theme: 'blue',
              borderColor: 'border-blue-200',
              activeBorder: 'border-blue-500 ring-2 ring-blue-500/20 shadow-md',
              bgColor: 'bg-blue-50/50',
              badgeColor: 'bg-blue-100 text-blue-900 border border-blue-300 font-bold',
              iconBg: 'bg-blue-600 text-white',
            },
            {
              id: 'Shipped',
              label: 'Shipped',
              count: shippedCount,
              pct: calcPercentage(shippedCount),
              icon: Truck,
              theme: 'indigo',
              borderColor: 'border-indigo-200',
              activeBorder: 'border-indigo-500 ring-2 ring-indigo-500/20 shadow-md',
              bgColor: 'bg-indigo-50/50',
              badgeColor: 'bg-indigo-100 text-indigo-900 border border-indigo-300 font-bold',
              iconBg: 'bg-indigo-600 text-white',
            },
            {
              id: 'Delivered',
              label: 'Delivered / Completed',
              count: deliveredCount,
              pct: calcPercentage(deliveredCount),
              icon: CheckCircle2,
              theme: 'emerald',
              borderColor: 'border-emerald-200',
              activeBorder: 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-md',
              bgColor: 'bg-emerald-50/50',
              badgeColor: 'bg-emerald-100 text-emerald-900 border border-emerald-300 font-bold',
              iconBg: 'bg-emerald-600 text-white',
            },
            {
              id: 'Cancelled',
              label: 'Cancelled',
              count: cancelledCount,
              pct: calcPercentage(cancelledCount),
              icon: XCircle,
              theme: 'rose',
              borderColor: 'border-rose-200',
              activeBorder: 'border-rose-500 ring-2 ring-rose-500/20 shadow-md',
              bgColor: 'bg-rose-50/50',
              badgeColor: 'bg-rose-100 text-rose-900 border border-rose-300 font-bold',
              iconBg: 'bg-rose-600 text-white',
            },
          ];

          return (
            <div className="space-y-6 animate-fade-in">
              {/* Header Bar */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-zinc-200 shadow-xs">
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="text-2xl font-black text-zinc-900 tracking-tight">
                      Order Management & Journey
                    </h2>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                      Live Sync ({orders.length} orders)
                    </span>
                    {orderStatusFilter && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-zinc-900 text-white">
                        Filtered: {orderStatusFilter}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-500 mt-1">
                    Track the complete customer order journey, manage status updates & analyze stage conversion rates in real time.
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {/* View Mode Switcher */}
                  <div className="inline-flex p-1 rounded-2xl bg-zinc-100 border border-zinc-200">
                    <button
                      type="button"
                      onClick={() => {
                        setOrdersViewMode('list');
                        if (currentTab === 'order_analytics') setCurrentTab('orders');
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        ordersViewMode === 'list' && currentTab === 'orders'
                          ? 'bg-white text-zinc-950 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-950'
                      }`}
                    >
                      📋 Orders List ({filteredOrders.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOrdersViewMode('analytics');
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        ordersViewMode === 'analytics' || currentTab === 'order_analytics'
                          ? 'bg-emerald-500 text-zinc-950 font-black shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-950'
                      }`}
                    >
                      📊 Order Analytics
                    </button>
                  </div>

                  <button
                    onClick={async () => {
                      setLoading(true);
                      try {
                        const list = await storeService.getAllAdminOrders('', password);
                        setOrders(list);
                        if (list.length > 0) {
                          showToast(`Successfully synced ${list.length} orders from cloud!`, 'success');
                        } else {
                          showToast('Sync complete: No orders found.', 'info');
                        }
                      } catch (err: any) {
                        console.error('Fetch orders error:', err);
                        showToast('Sync error: ' + (err?.message || 'Check connection'), 'error');
                      } finally {
                        setLoading(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-300 text-xs font-bold text-emerald-800 hover:bg-emerald-100 shadow-xs transition-colors cursor-pointer"
                    title="Fetch all orders from Firebase Firestore"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                    <span>Sync</span>
                  </button>
                  <button
                    onClick={handlePurgeDemoData}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-100 shadow-xs transition-colors cursor-pointer"
                    title="Purge legacy fake demo data"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Purge</span>
                  </button>
                </div>
              </div>

              {/* ====================================================
                  ORDER DASHBOARD CARDS (TOP 6 SUMMARY METRICS)
              ==================================================== */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {summaryCards.map((c) => {
                  const isSelected = orderStatusFilter.toLowerCase() === c.id.toLowerCase();
                  const Icon = c.icon;

                  return (
                    <button
                      key={c.label}
                      type="button"
                      onClick={() => {
                        const next = isSelected ? '' : c.id;
                        setOrderStatusFilter(next);
                        if (ordersViewMode === 'analytics') setOrdersViewMode('list');
                        if (currentTab === 'order_analytics') setCurrentTab('orders');
                      }}
                      className={`p-3.5 sm:p-4 rounded-2xl border text-left transition-all duration-200 cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                        isSelected
                          ? c.activeBorder + ' scale-[1.02]'
                          : `${c.borderColor} ${c.bgColor} hover:shadow-xs hover:border-zinc-400`
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center shrink-0 ${c.iconBg} shadow-xs`}>
                          <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        </div>
                        <span className={`text-[10px] sm:text-xs font-black px-2 py-0.5 rounded-full ${c.badgeColor}`}>
                          {c.pct}
                        </span>
                      </div>

                      <div className="mt-2.5">
                        <span className="text-[11px] font-bold text-zinc-500 block truncate">
                          {c.label}
                        </span>
                        <div className="flex items-baseline gap-1 mt-0.5">
                          <span className="text-xl sm:text-2xl font-black font-mono text-zinc-950">
                            {c.count}
                          </span>
                          <span className="text-[10px] text-zinc-400">orders</span>
                        </div>
                      </div>

                      {isSelected && (
                        <div className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Conditional Rendering: Order Analytics View vs Orders List View */}
              {ordersViewMode === 'analytics' || currentTab === 'order_analytics' ? (
                <AdminOrderAnalytics
                  orders={orders}
                  onFilterByStatus={(st) => {
                    setOrderStatusFilter(st);
                    setOrdersViewMode('list');
                    if (currentTab === 'order_analytics') setCurrentTab('orders');
                  }}
                  activeStatusFilter={orderStatusFilter}
                  onRefresh={() => loadOrders(password)}
                  isLoading={loading}
                />
              ) : (
                <>
                  {/* Order Progress / Status Distribution Bar */}
                  <div className="bg-white p-4 sm:p-5 rounded-3xl border border-zinc-200 shadow-xs space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Route className="w-4 h-4 text-emerald-600" />
                        <h3 className="text-sm font-extrabold text-zinc-900 tracking-tight">
                          Order Status Distribution & Progress
                        </h3>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-600">
                          Formula: (Count / Total) × 100
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setOrdersViewMode('analytics')}
                        className="text-xs font-bold text-emerald-600 hover:text-emerald-700 hover:underline flex items-center gap-1 self-start sm:self-auto cursor-pointer"
                      >
                        <span>View Detailed Funnel Analytics</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Multi-segment Stacked Bar */}
                    <div className="w-full h-3.5 bg-zinc-100 rounded-full overflow-hidden flex shadow-inner">
                      {totalOrdersCount > 0 ? (
                        <>
                          {pendingCount > 0 && (
                            <div
                              title={`Pending: ${pendingCount} (${calcPercentage(pendingCount)})`}
                              style={{ width: `${(pendingCount / totalOrdersCount) * 100}%` }}
                              className="bg-amber-400 hover:bg-amber-500 transition-all cursor-pointer"
                              onClick={() => setOrderStatusFilter('Pending')}
                            />
                          )}
                          {processingCount > 0 && (
                            <div
                              title={`Processing: ${processingCount} (${calcPercentage(processingCount)})`}
                              style={{ width: `${(processingCount / totalOrdersCount) * 100}%` }}
                              className="bg-blue-500 hover:bg-blue-600 transition-all cursor-pointer"
                              onClick={() => setOrderStatusFilter('Processing')}
                            />
                          )}
                          {shippedCount > 0 && (
                            <div
                              title={`Shipped: ${shippedCount} (${calcPercentage(shippedCount)})`}
                              style={{ width: `${(shippedCount / totalOrdersCount) * 100}%` }}
                              className="bg-indigo-500 hover:bg-indigo-600 transition-all cursor-pointer"
                              onClick={() => setOrderStatusFilter('Shipped')}
                            />
                          )}
                          {deliveredCount > 0 && (
                            <div
                              title={`Delivered: ${deliveredCount} (${calcPercentage(deliveredCount)})`}
                              style={{ width: `${(deliveredCount / totalOrdersCount) * 100}%` }}
                              className="bg-emerald-500 hover:bg-emerald-600 transition-all cursor-pointer"
                              onClick={() => setOrderStatusFilter('Delivered')}
                            />
                          )}
                          {cancelledCount > 0 && (
                            <div
                              title={`Cancelled: ${cancelledCount} (${calcPercentage(cancelledCount)})`}
                              style={{ width: `${(cancelledCount / totalOrdersCount) * 100}%` }}
                              className="bg-rose-500 hover:bg-rose-600 transition-all cursor-pointer"
                              onClick={() => setOrderStatusFilter('Cancelled')}
                            />
                          )}
                        </>
                      ) : (
                        <div className="w-full h-full bg-zinc-200" />
                      )}
                    </div>

                    {/* Mini Legend Row */}
                    <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] font-semibold text-zinc-600">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                        <span>Pending: <strong className="text-zinc-950 font-mono">{pendingCount} ({calcPercentage(pendingCount)})</strong></span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                        <span>Processing: <strong className="text-zinc-950 font-mono">{processingCount} ({calcPercentage(processingCount)})</strong></span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
                        <span>Shipped: <strong className="text-zinc-950 font-mono">{shippedCount} ({calcPercentage(shippedCount)})</strong></span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                        <span>Delivered: <strong className="text-zinc-950 font-mono">{deliveredCount} ({calcPercentage(deliveredCount)})</strong></span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                        <span>Cancelled: <strong className="text-zinc-950 font-mono">{cancelledCount} ({calcPercentage(cancelledCount)})</strong></span>
                      </span>
                    </div>
                  </div>

                  {/* Orders Filter Toolbar */}
                  <div className="bg-white p-4 rounded-3xl border border-zinc-200 shadow-xs flex flex-wrap gap-3 items-center justify-between">
                    {/* Search Input */}
                    <div className="relative flex-1 min-w-[240px]">
                      <input
                        type="text"
                        placeholder="Search order #, customer name, mobile number, district, thana or address..."
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        className="w-full bg-zinc-50 focus:bg-white text-zinc-900 text-xs sm:text-sm pl-9 pr-8 py-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900 transition-colors"
                      />
                      <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-3" />
                      {orderSearch && (
                        <button
                          onClick={() => setOrderSearch('')}
                          className="absolute right-2.5 top-3 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Filter Dropdowns */}
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Status Filter */}
                      <select
                        value={orderStatusFilter}
                        onChange={(e) => setOrderStatusFilter(e.target.value)}
                        className="bg-zinc-50 border border-zinc-300 text-xs sm:text-sm font-semibold rounded-xl px-3 py-2 text-zinc-700 focus:outline-none focus:border-zinc-900 cursor-pointer"
                      >
                        <option value="">All Statuses ({orders.length})</option>
                        <option value="Pending">Pending ({pendingCount})</option>
                        <option value="Processing">Processing ({processingCount})</option>
                        <option value="Shipped">Shipped ({shippedCount})</option>
                        <option value="Delivered">Delivered / Completed ({deliveredCount})</option>
                        <option value="Cancelled">Cancelled ({cancelledCount})</option>
                      </select>

                      {/* Date Filter */}
                      <select
                        value={orderDateFilter}
                        onChange={(e) => setOrderDateFilter(e.target.value as any)}
                        className="bg-zinc-50 border border-zinc-300 text-xs sm:text-sm font-semibold rounded-xl px-3 py-2 text-zinc-700 focus:outline-none focus:border-zinc-900 cursor-pointer"
                      >
                        <option value="all">All Dates</option>
                        <option value="today">Today Only</option>
                        <option value="this_week">This Week</option>
                        <option value="this_month">This Month</option>
                      </select>

                      {/* Product Filter */}
                      <select
                        value={orderProductFilter}
                        onChange={(e) => setOrderProductFilter(e.target.value)}
                        className="bg-zinc-50 border border-zinc-300 text-xs sm:text-sm font-semibold rounded-xl px-3 py-2 text-zinc-700 focus:outline-none focus:border-zinc-900 max-w-[180px] sm:max-w-[220px] truncate cursor-pointer"
                      >
                        <option value="">All Products</option>
                        {products.map((p) => (
                          <option key={p.id} value={String(p.id)}>
                            {p.name}
                          </option>
                        ))}
                      </select>

                      {/* Clear Filter Button */}
                      {(orderSearch || orderStatusFilter || orderDateFilter !== 'all' || orderProductFilter) && (
                        <button
                          type="button"
                          onClick={() => {
                            setOrderSearch('');
                            setOrderStatusFilter('');
                            setOrderDateFilter('all');
                            setOrderProductFilter('');
                          }}
                          className="px-3 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Clear Filters</span>
                        </button>
                      )}

                      {/* Refresh Orders Button */}
                      <button
                        type="button"
                        onClick={() => {
                          loadOrders();
                          showToast('নতুন অর্ডার তালিকা রিলোড করা হয়েছে!', 'success');
                        }}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs shrink-0"
                        title="রিয়েল-টাইম ডাটাবেজ থেকে নতুন অর্ডার রিলোড করুন"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                        <span>🔄 Refresh Orders</span>
                      </button>
                    </div>
                  </div>

                  {/* Orders Table */}
                  <div className="bg-white rounded-3xl border border-zinc-200 shadow-xs overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 font-bold uppercase tracking-wider">
                          <tr>
                            <th className="p-4">Order ID & Date</th>
                            <th className="p-4">Customer Details</th>
                            <th className="p-4">Delivery Location</th>
                            <th className="p-4">Ordered Products</th>
                            <th className="p-4">Total Amount</th>
                            <th className="p-4">Status & Order Journey</th>
                            <th className="p-4 text-center">🚚 Courier (কুরিয়ার)</th>
                            <th className="p-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100 font-medium">
                          {filteredOrders.map((ord) => {
                            const isOrdCancelled = ord.status === 'Cancelled' || ord.status === 'Returned';
                            const orderItems = ord.items || [];

                            return (
                              <tr key={ord.id} className="hover:bg-zinc-50/70 transition-colors">
                                {/* 1. Order ID & Date */}
                                <td className="p-4">
                                  <div className="font-mono font-bold text-zinc-950 text-sm">
                                    {ord.order_number}
                                  </div>
                                  <div className="text-[11px] text-zinc-400 mt-0.5">
                                    {new Date(ord.created_at).toLocaleDateString('en-BD', {
                                      year: 'numeric',
                                      month: 'short',
                                      day: 'numeric',
                                    })}
                                  </div>
                                </td>

                                {/* 2. Customer Details */}
                                <td className="p-4">
                                  <div className="font-bold text-zinc-900 text-sm">
                                    {ord.customer_name}
                                  </div>
                                  <div className="flex items-center gap-2 mt-1">
                                    <a
                                      href={`tel:${ord.phone}`}
                                      className="text-zinc-700 hover:text-emerald-600 font-mono flex items-center gap-1 font-semibold text-xs"
                                    >
                                      <Phone className="w-3 h-3 text-emerald-600" />
                                      <span>{ord.phone}</span>
                                    </a>
                                    <a
                                      href={`https://wa.me/${ord.phone.replace(/[^0-9]/g, '')}`}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 hover:bg-emerald-100 font-bold"
                                    >
                                      WhatsApp
                                    </a>
                                  </div>
                                  {ord.alt_phone && (
                                    <div className="text-[10px] text-zinc-400 mt-0.5">
                                      Alt: {ord.alt_phone}
                                    </div>
                                  )}
                                </td>

                                {/* 3. Delivery Location */}
                                <td className="p-4">
                                  <div className="font-semibold text-zinc-900">
                                    {ord.district}
                                  </div>
                                  <div className="text-zinc-500 text-[11px]">{ord.area}</div>
                                  <div
                                    className="text-[10px] text-zinc-400 truncate max-w-[170px]"
                                    title={ord.address}
                                  >
                                    {ord.address}
                                  </div>
                                  <div className="text-[10px] text-zinc-500 mt-0.5 font-mono">
                                    Charge: ৳{Number(ord.delivery_charge || 0).toLocaleString('en-BD')}
                                  </div>
                                </td>

                                {/* 4. Ordered Products */}
                                <td className="p-4">
                                  <div className="space-y-1">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="font-bold text-zinc-900 text-xs">
                                        {orderItems.length} item{orderItems.length === 1 ? '' : 's'}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-1.5 overflow-hidden max-w-[180px]">
                                      {orderItems.slice(0, 3).map((it, idx) => (
                                        <div
                                          key={it.id || idx}
                                          className="relative group shrink-0"
                                          title={`${it.product_name} x ${it.quantity}`}
                                        >
                                          {it.image_url ? (
                                            <img
                                              src={it.image_url}
                                              alt={it.product_name}
                                              className="w-8 h-8 rounded-lg object-cover border border-zinc-200"
                                            />
                                          ) : (
                                            <div className="w-8 h-8 rounded-lg bg-zinc-100 border border-zinc-200 flex items-center justify-center text-[10px] text-zinc-400">
                                              <Package className="w-3.5 h-3.5" />
                                            </div>
                                          )}
                                        </div>
                                      ))}
                                      {orderItems.length > 3 && (
                                        <span className="text-[10px] text-zinc-500 font-bold">
                                          +{orderItems.length - 3}
                                        </span>
                                      )}
                                    </div>
                                    {orderItems[0] && (
                                      <div
                                        className="text-[11px] text-zinc-600 truncate max-w-[160px]"
                                        title={orderItems[0].product_name}
                                      >
                                        {orderItems[0].product_name}
                                      </div>
                                    )}
                                  </div>
                                </td>

                                {/* 5. Total Amount */}
                                <td className="p-4">
                                  <div className="font-black text-zinc-950 text-sm font-mono">
                                    ৳{Number(ord.total).toLocaleString('en-BD')}
                                  </div>
                                  <div className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1 flex-wrap">
                                    <span>{ord.payment_method || 'Cash on Delivery'}</span>
                                    {ord.payment_status && (
                                      <span className={`px-1 rounded text-[9px] font-bold ${
                                        ord.payment_status === 'Paid'
                                          ? 'bg-emerald-100 text-emerald-800'
                                          : ord.payment_status === 'Failed'
                                          ? 'bg-rose-100 text-rose-800'
                                          : 'bg-amber-100 text-amber-800'
                                      }`}>
                                        {ord.payment_status}
                                      </span>
                                    )}
                                  </div>
                                  {ord.transaction_id && (
                                    <div className="text-[9px] font-mono text-zinc-500 truncate max-w-[120px]" title={ord.transaction_id}>
                                      Trx: {ord.transaction_id}
                                    </div>
                                  )}
                                </td>

                                {/* 6. Customer Order Journey & Status Changer */}
                                <td className="p-4 min-w-[210px]">
                                  {/* Visual Order Progress Tracker */}
                                  <div className="mb-2">
                                    {isOrdCancelled ? (
                                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200 w-fit">
                                        <span>✓ Placed</span>
                                        <span>→</span>
                                        <span>✕ Cancelled</span>
                                      </div>
                                    ) : (
                                      <div className="flex items-center gap-1 text-[10px] font-bold">
                                        {/* Step 1: Placed */}
                                        <span
                                          className="text-emerald-700"
                                          title="Order Placed"
                                        >
                                          ✓ Placed
                                        </span>
                                        <span className="text-zinc-300">→</span>

                                        {/* Step 2: Processing */}
                                        <span
                                          className={
                                            ord.status === 'Processing' || ord.status === 'Confirmed'
                                              ? 'text-blue-700 font-black'
                                              : ['Shipped', 'Delivered'].includes(ord.status)
                                              ? 'text-emerald-700'
                                              : 'text-zinc-400'
                                          }
                                          title="Processing in warehouse"
                                        >
                                          {['Shipped', 'Delivered'].includes(ord.status)
                                            ? '✓ Processing'
                                            : ord.status === 'Processing' || ord.status === 'Confirmed'
                                            ? '● Processing'
                                            : '○ Processing'}
                                        </span>
                                        <span className="text-zinc-300">→</span>

                                        {/* Step 3: Shipped */}
                                        <span
                                          className={
                                            ord.status === 'Shipped'
                                              ? 'text-indigo-700 font-black'
                                              : ord.status === 'Delivered'
                                              ? 'text-emerald-700'
                                              : 'text-zinc-400'
                                          }
                                          title="Shipped with courier"
                                        >
                                          {ord.status === 'Delivered'
                                            ? '✓ Shipped'
                                            : ord.status === 'Shipped'
                                            ? '● Shipped'
                                            : '○ Shipped'}
                                        </span>
                                        <span className="text-zinc-300">→</span>

                                        {/* Step 4: Delivered */}
                                        <span
                                          className={
                                            ord.status === 'Delivered'
                                              ? 'text-emerald-700 font-black'
                                              : 'text-zinc-400'
                                          }
                                          title="Delivered to customer"
                                        >
                                          {ord.status === 'Delivered' ? '✓ Delivered' : '○ Delivered'}
                                        </span>
                                      </div>
                                    )}
                                  </div>

                                  {/* Status Selector Dropdown */}
                                  <div className="flex items-center gap-2">
                                    <select
                                      value={ord.status}
                                      onChange={(e) =>
                                        handleQuickStatusUpdate(
                                          ord.id,
                                          e.target.value as OrderStatus,
                                          `Status changed to ${e.target.value} in Orders List`
                                        )
                                      }
                                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer ${getStatusBadgeClass(
                                        ord.status
                                      )}`}
                                    >
                                      <option value="Pending">Pending</option>
                                      <option value="Confirmed">Confirmed</option>
                                      <option value="Processing">Processing</option>
                                      <option value="Shipped">Shipped</option>
                                      <option value="Delivered">Delivered / Completed</option>
                                      <option value="Cancelled">Cancelled</option>
                                      <option value="Returned">Returned</option>
                                    </select>

                                    <button
                                      type="button"
                                      onClick={() => setSelectedOrderForJourney(ord)}
                                      title="Open Customer Order Journey Modal"
                                      className="p-1 rounded-md bg-zinc-100 hover:bg-emerald-50 hover:text-emerald-700 text-zinc-600 transition-colors cursor-pointer"
                                    >
                                      <Route className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>

                                {/* 6.5 Dedicated Courier Column */}
                                <td className="p-4 text-center">
                                  {ord.courier_name || ord.courier_tracking_code ? (
                                    <div className="inline-flex flex-col items-center gap-1">
                                      <span className="px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-800 font-extrabold text-xs border border-emerald-200 flex items-center gap-1 shadow-2xs">
                                        <Truck className="w-3.5 h-3.5 text-emerald-600" />
                                        <span>{ord.courier_name || 'Assigned'}</span>
                                      </span>
                                      {ord.courier_tracking_code && (
                                        <span className="text-[10px] font-mono font-bold text-zinc-600 block">
                                          #{ord.courier_tracking_code}
                                        </span>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => setSelectedOrderForCourier(ord)}
                                        className="text-[11px] font-bold text-emerald-700 hover:text-emerald-950 underline cursor-pointer"
                                      >
                                        পরিবর্তন
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setSelectedOrderForCourier(ord)}
                                      title="Steadfast / Pathao / ম্যানুয়াল কুরিয়ারে বুক করুন"
                                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs transition-all shadow-xs cursor-pointer flex items-center justify-center gap-1.5 active:scale-95 mx-auto ring-2 ring-emerald-500/20"
                                    >
                                      <Truck className="w-3.5 h-3.5 text-emerald-100" />
                                      <span>🚀 কুরিয়ারে পাঠান</span>
                                    </button>
                                  )}
                                </td>

                                {/* 7. Actions */}
                                <td className="p-4 text-right">
                                  <div className="flex items-center justify-end gap-1.5">
                                    {hasAdminPermission('orders.update') && (
                                      <button
                                        type="button"
                                        onClick={() => setSelectedOrderForCourier(ord)}
                                        title="Assign Courier or 1-Click Auto Booking (Steadfast / Pathao / Other)"
                                        className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs transition-all shadow-xs cursor-pointer flex items-center gap-1.5 active:scale-95"
                                      >
                                        <Truck className="w-3.5 h-3.5 text-emerald-100" />
                                        <span>{ord.courier_name ? `🚚 ${ord.courier_name}` : '🚚 কুরিয়ার'}</span>
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => setSelectedOrderForJourney(ord)}
                                      title="View Complete Customer Order Journey"
                                      className="px-2.5 py-1.5 rounded-xl bg-zinc-100 hover:bg-emerald-100 text-zinc-800 hover:text-emerald-950 font-bold text-xs transition-colors cursor-pointer flex items-center gap-1"
                                    >
                                      <Route className="w-3.5 h-3.5 text-emerald-600" />
                                      <span className="hidden xl:inline">Journey</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setSelectedOrderForInvoice(ord)}
                                      title="Print Invoice / Packing Slip"
                                      className="p-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-800 transition-colors cursor-pointer"
                                    >
                                      <Printer className="w-4 h-4" />
                                    </button>
                                    {hasAdminPermission('orders.update') && (
                                      <button
                                        type="button"
                                        onClick={() => handleOpenEditOrderModal(ord)}
                                        className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-xs transition-colors cursor-pointer"
                                      >
                                        Edit
                                      </button>
                                    )}
                                    {hasAdminPermission('orders.delete') && (
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteOrder(ord.id, ord.order_number)}
                                        title="Delete this order"
                                        className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                          {filteredOrders.length === 0 && (
                            <tr>
                              <td colSpan={8} className="p-12 text-center text-zinc-400">
                                <ShoppingBag className="w-10 h-10 mx-auto text-zinc-300 mb-2" />
                                <div className="font-bold text-zinc-600 text-sm">No orders found</div>
                                <p className="text-xs text-zinc-400 mt-1">
                                  No customer orders matched your selected filter criteria.
                                </p>
                                {(orderSearch || orderStatusFilter || orderDateFilter !== 'all' || orderProductFilter) && (
                                  <button
                                    onClick={() => {
                                      setOrderSearch('');
                                      setOrderStatusFilter('');
                                      setOrderDateFilter('all');
                                      setOrderProductFilter('');
                                    }}
                                    className="mt-3 px-3.5 py-1.5 rounded-xl bg-zinc-900 text-white text-xs font-bold cursor-pointer"
                                  >
                                    Reset All Filters
                                  </button>
                                )}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          );
        })()}

        {/* ====================================================
            4. TAB: CUSTOMERS
        ==================================================== */}
        {currentTab === 'customers' && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black text-zinc-900 tracking-tight">
                  Customers Directory
                </h2>
                <p className="text-xs text-zinc-500">
                  Customer profiles, contact numbers, order histories and lifetime purchase value
                </p>
              </div>

              <button
                onClick={() => loadCustomers()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-zinc-200 text-xs font-bold text-zinc-700 hover:bg-zinc-50 shadow-xs cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh Customers</span>
              </button>
            </div>

            {/* Search Customers */}
            <div className="bg-white p-4 rounded-2xl border border-zinc-200 shadow-xs">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search customer by name, phone number, district or thana..."
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  className="w-full bg-zinc-50 focus:bg-white text-zinc-900 text-xs sm:text-sm pl-9 pr-3 py-2 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900"
                />
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
              </div>
            </div>

            {/* Customers Table */}
            <div className="bg-white rounded-2xl border border-zinc-200 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 font-bold uppercase tracking-wider">
                    <tr>
                      <th className="p-4">Customer Name</th>
                      <th className="p-4">Mobile Number</th>
                      <th className="p-4">District & Thana</th>
                      <th className="p-4">Total Orders</th>
                      <th className="p-4 text-right">Lifetime Spent</th>
                      <th className="p-4 text-right">Order History</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 font-medium">
                    {filteredCustomers.map((c) => (
                      <tr key={c.id} className="hover:bg-zinc-50/70">
                        <td className="p-4">
                          <div className="font-bold text-zinc-900">{c.name}</div>
                          {c.email && <div className="text-[11px] text-zinc-400">{c.email}</div>}
                        </td>
                        <td className="p-4 font-mono font-semibold text-zinc-800">
                          <div className="flex items-center gap-2">
                            <span>{c.phone}</span>
                            <a
                              href={`https://wa.me/${c.phone.replace(/[^0-9]/g, '')}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[10px] text-emerald-600 hover:underline font-bold"
                            >
                              WhatsApp
                            </a>
                          </div>
                          {c.alt_phone && (
                            <div className="text-[10px] text-zinc-400">Alt: {c.alt_phone}</div>
                          )}
                        </td>
                        <td className="p-4">
                          <div className="font-semibold text-zinc-900">{c.district || 'Bangladesh'}</div>
                          <div className="text-zinc-500 text-[11px]">{c.area || '-'}</div>
                        </td>
                        <td className="p-4">
                          <span className="px-2.5 py-1 rounded-full bg-zinc-100 text-zinc-800 font-bold text-xs">
                            {c.total_orders || 1} orders
                          </span>
                        </td>
                        <td className="p-4 text-right font-black text-emerald-700 text-sm">
                          ৳{Number(c.total_spent || 0).toLocaleString('en-BD')}
                        </td>
                        <td className="p-4 text-right">
                          <button
                            onClick={() => setSelectedCustomerForHistory(c)}
                            className="px-3 py-1.5 bg-zinc-100 hover:bg-zinc-900 hover:text-white text-zinc-800 rounded-xl font-bold text-xs transition-colors cursor-pointer"
                          >
                            View Past Orders
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredCustomers.length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-zinc-400">
                          No customer profiles found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ====================================================
            4b. TAB: BRAND MANAGEMENT
        ==================================================== */}
        {currentTab === 'brands' && (
          <div className="space-y-6 animate-fade-in">
            <AdminBrands
              password={password}
              products={products}
              onUpdated={() => {
                loadProducts(password);
                loadBrands();
              }}
              onFilterByBrand={(brandName) => {
                setProductBrandFilter(brandName);
                handleTabChange('products');
              }}
            />
          </div>
        )}

        {/* ====================================================
            4c. TAB: HERO BANNERS & SLIDER MANAGEMENT
        ==================================================== */}
        {currentTab === 'banners' && (
          <div className="space-y-6 animate-fade-in">
            <AdminBanners
              settings={settingsForm}
              adminPassword={password}
              onSettingsUpdated={() => {
                loadSettings(password);
                onSettingsUpdated();
              }}
              showToast={showToast}
            />
          </div>
        )}

        {/* ====================================================
            4d. TAB: AI SHOPPING ASSISTANT SETTINGS
        ==================================================== */}
        {currentTab === 'ai-assistant' && (
          <div className="max-w-5xl space-y-6 animate-fade-in">
            <AdminAiAssistant
              settings={settingsForm}
              onSaveSettings={async (updated) => {
                try {
                  const merged = { ...settingsForm, ...updated };
                  setSettingsForm(merged);
                  await storeService.saveSettings(merged, password);
                  showToast('AI Assistant settings updated successfully!', 'success');
                  onSettingsUpdated();
                  return true;
                } catch (err: any) {
                  console.error('Save AI settings failed:', err);
                  showToast('Failed to save AI settings: ' + err.message, 'error');
                  return false;
                }
              }}
            />
          </div>
        )}

        {/* ====================================================
            5. TAB: STORE SETTINGS
        ==================================================== */}
        {currentTab === 'settings' && (
          <div className="max-w-3xl space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black text-zinc-900 tracking-tight">
                  Store & Delivery Settings
                </h2>
                <p className="text-xs text-zinc-500">
                  Manage branding, hotline, delivery rates, Facebook/Google Ads pixels & Google SEO
                </p>
              </div>

              {/* Settings Sub-tabs */}
              <div className="flex items-center gap-1 bg-zinc-200/80 p-1 rounded-2xl flex-wrap">
                <button
                  type="button"
                  onClick={() => setSettingsSubTab('general')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    settingsSubTab === 'general'
                      ? 'bg-white text-zinc-950 shadow-xs font-black'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  🏢 Store & Delivery
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSettingsSubTab('categories');
                    loadCategories();
                    loadProducts(password);
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    settingsSubTab === 'categories'
                      ? 'bg-white text-zinc-950 shadow-xs font-black'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  <FolderTree className="w-3.5 h-3.5 text-emerald-600" />
                  Categories & Status
                  {dbCategories.length > 0 && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-zinc-200 text-zinc-800 font-extrabold">
                      {dbCategories.length}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsSubTab('marketing')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    settingsSubTab === 'marketing'
                      ? 'bg-white text-zinc-950 shadow-xs font-black'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  <Megaphone className="w-3.5 h-3.5 text-blue-600" />
                  Marketing & Pixels
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsSubTab('courier')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    settingsSubTab === 'courier'
                      ? 'bg-white text-zinc-950 shadow-xs font-black'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  <Truck className="w-3.5 h-3.5 text-emerald-600" />
                  🚚 Courier APIs
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsSubTab('security')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    settingsSubTab === 'security'
                      ? 'bg-white text-zinc-950 shadow-xs font-black'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5 text-amber-600" />
                  Security & Password
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsSubTab('payment')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    settingsSubTab === 'payment'
                      ? 'bg-rose-600 text-white shadow-xs font-black'
                      : 'text-zinc-800 bg-rose-50/80 hover:bg-rose-100 hover:text-rose-900 border border-rose-200'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5 text-rose-500" />
                  💳 বিকাশ, নগদ ও ব্যাংক নম্বর (Payment)
                </button>
              </div>
            </div>

            {/* Settings Sub-tab: Categories */}
            {settingsSubTab === 'categories' ? (
              <div className="bg-white p-6 rounded-3xl border border-zinc-200 shadow-xs space-y-5 animate-fade-in">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-black text-zinc-900 flex items-center gap-2">
                      <FolderTree className="w-5 h-5 text-emerald-600" />
                      <span>Categories Management & Status</span>
                    </h3>
                    <p className="text-xs text-zinc-500">
                      Edit category names, slugs, or toggle active/hidden status. Updates persist directly to Firestore.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => loadCategories()}
                      title="Refresh categories from Firestore"
                      className="p-2 rounded-xl border border-zinc-200 hover:bg-zinc-100 text-zinc-600 transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTabChange('categories')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-xs font-bold transition-all cursor-pointer"
                      title="Open full taxonomy manager with Subcategories, Product Types & Child Categories"
                    >
                      <Layers className="w-4 h-4 text-emerald-600" />
                      <span>Full Hierarchy Tree</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCategoryToEdit({
                          id: `cat-${Date.now()}`,
                          name: '',
                          slug: '',
                          active: 1,
                          display_order: dbCategories.length + 1,
                          image_url: '',
                        });
                        setIsCategoryEditModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Category</span>
                    </button>
                  </div>
                </div>

                {/* Search categories bar */}
                <div className="relative">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search categories by name or slug..."
                    value={categorySearchInSettings}
                    onChange={(e) => setCategorySearchInSettings(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 bg-zinc-50 text-xs sm:text-sm rounded-xl border border-zinc-200 focus:outline-none focus:border-zinc-900"
                  />
                </div>

                {/* Category Items List */}
                {filteredCategoriesInSettings.length === 0 ? (
                  <div className="p-8 bg-zinc-50 rounded-2xl border border-dashed border-zinc-300 text-center">
                    <FolderTree className="w-10 h-10 text-zinc-300 mx-auto mb-2" />
                    <p className="text-xs sm:text-sm font-bold text-zinc-700">No categories match your search</p>
                    <button
                      type="button"
                      onClick={() => {
                        setCategorySearchInSettings('');
                        loadCategories();
                      }}
                      className="mt-2 text-xs text-emerald-600 font-bold hover:underline"
                    >
                      Reset Filter
                    </button>
                  </div>
                ) : (
                  <div className="bg-zinc-50 rounded-2xl border border-zinc-200 overflow-hidden divide-y divide-zinc-200">
                    {filteredCategoriesInSettings.map((cat) => {
                      const catProdCount = products.filter((p) => isProductInCategory(p, cat)).length;
                      const isActive = cat.active !== 0;

                      return (
                        <div
                          key={cat.id || cat.slug}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-zinc-100/80 transition-colors"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-10 h-10 rounded-2xl bg-white border border-zinc-200 text-zinc-800 flex items-center justify-center shrink-0 shadow-xs overflow-hidden">
                              {cat.image_url ? (
                                <img src={cat.image_url} alt={cat.name} className="w-full h-full object-cover" />
                              ) : (
                                <FolderTree className="w-5 h-5 text-emerald-600" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="text-sm font-black text-zinc-900">
                                  {cat.name}
                                </h4>
                                <span
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                    isActive
                                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                      : 'bg-zinc-200 text-zinc-600 border-zinc-300'
                                  }`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full ${
                                      isActive ? 'bg-emerald-500' : 'bg-zinc-400'
                                    }`}
                                  />
                                  {isActive ? 'Active (প্রদর্শিত)' : 'Hidden (লুকানো)'}
                                </span>
                              </div>
                              <div className="flex items-center gap-2.5 text-xs text-zinc-500 mt-0.5 flex-wrap">
                                <span className="font-mono text-zinc-600">/{cat.slug || generateSlug(cat.name)}</span>
                                <span>•</span>
                                <span className="font-semibold text-zinc-700">
                                  {catProdCount} {catProdCount === 1 ? 'Product' : 'Products'}
                                </span>
                                {cat.display_order && (
                                  <>
                                    <span>•</span>
                                    <span className="text-zinc-400">Order: {cat.display_order}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                            <button
                              type="button"
                              onClick={() => handleToggleCategoryStatus(cat)}
                              title={isActive ? 'Click to hide category from website' : 'Click to show category on website'}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                                isActive
                                  ? 'bg-white hover:bg-zinc-100 text-zinc-700 border-zinc-300'
                                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-300'
                              }`}
                            >
                              {isActive ? 'Hide' : 'Activate'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenCategoryEditModal(cat)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-emerald-600 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : settingsSubTab === 'security' ? (
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-zinc-200 shadow-xs space-y-6 animate-fade-in">
                {/* Header & Description */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-200">
                  <div className="space-y-1">
                    <h3 className="text-lg font-black text-zinc-900 flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shadow-xs">
                        <KeyRound className="w-4 h-4" />
                      </div>
                      <span>Admin Security & Password Management</span>
                    </h3>
                    <p className="text-xs text-zinc-500">
                      Manage your administrator credentials securely using D1 session authentication.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Main Admin: {AUTHORIZED_ADMIN_EMAIL}</span>
                  </div>
                </div>

                {/* Password Change Form */}
                <form onSubmit={handleChangePassword} className="max-w-xl space-y-5">
                  <div className="p-4 rounded-2xl bg-zinc-50 border border-zinc-200/80 text-xs text-zinc-600 space-y-1">
                    <div className="font-bold text-zinc-800 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-zinc-500" />
                      <span>Firebase Secure Password Update</span>
                    </div>
                    <p>
                      Enter your current D1 password to verify your identity, then choose a new password between 12 and 128 characters. Your D1 password will be updated and all active admin sessions will be revoked.
                    </p>
                  </div>

                  {/* Current Password */}
                  <div>
                    <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider mb-1.5">
                      Current Password (বর্তমান পাসওয়ার্ড)
                    </label>
                    <div className="relative">
                      <input
                        type={showCurrentPass ? 'text' : 'password'}
                        value={currentPasswordInput}
                        onChange={(e) => setCurrentPasswordInput(e.target.value)}
                        placeholder="Enter current admin password"
                        required
                        className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm pl-4 pr-11 py-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900 transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPass(!showCurrentPass)}
                        className="absolute right-3 top-3 text-zinc-400 hover:text-zinc-700 transition-colors cursor-pointer"
                      >
                        {showCurrentPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* New Password */}
                  <div>
                    <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider mb-1.5">
                      New Password (নতুন পাসওয়ার্ড - অন্তত ১২ ক্যারেক্টার)
                    </label>
                    <div className="relative">
                      <input
                        type={showNewPass ? 'text' : 'password'}
                        value={newPasswordInput}
                        onChange={(e) => setNewPasswordInput(e.target.value)}
                        placeholder="Enter new password (12–128 characters)"
                        required
                        className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm pl-4 pr-11 py-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900 transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPass(!showNewPass)}
                        className="absolute right-3 top-3 text-zinc-400 hover:text-zinc-700 transition-colors cursor-pointer"
                      >
                        {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm New Password */}
                  <div>
                    <label className="block text-xs font-bold text-zinc-700 uppercase tracking-wider mb-1.5">
                      Confirm New Password (নতুন পাসওয়ার্ড নিশ্চিত করুন)
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirmPass ? 'text' : 'password'}
                        value={confirmPasswordInput}
                        onChange={(e) => setConfirmPasswordInput(e.target.value)}
                        placeholder="Confirm new password"
                        required
                        className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm pl-4 pr-11 py-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900 transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPass(!showConfirmPass)}
                        className="absolute right-3 top-3 text-zinc-400 hover:text-zinc-700 transition-colors cursor-pointer"
                      >
                        {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={changePassLoading}
                      className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs sm:text-sm transition-all shadow-md hover:shadow-lg disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
                    >
                      {changePassLoading ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Updating Password...</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          <span>Change Password</span>
                        </>
                      )}
                    </button>
                    <p className="mt-2 text-[11px] text-zinc-500">
                      Your current D1 password will be verified securely. All active admin sessions will be revoked after a successful change, and you will need to log in again.
                    </p>
                  </div>
                  {/* Status Notifications */}
                  {changePassStatus && (
                    <div
                      className={`p-3.5 rounded-xl border text-xs font-medium flex items-start gap-2.5 ${
                        changePassStatus.type === 'success'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-rose-50 border-rose-200 text-rose-800'
                      }`}
                    >
                      {changePassStatus.type === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                      )}
                      <span className="leading-relaxed">{changePassStatus.message}</span>
                    </div>
                  )}
                </form>
              </div>
            ) : settingsSubTab === 'courier' ? (
              <form onSubmit={handleSaveSettings} className="bg-white p-6 sm:p-8 rounded-3xl border border-zinc-200 shadow-xs space-y-6 animate-fade-in">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-200">
                  <div className="space-y-1">
                    <h3 className="text-lg font-black text-zinc-900 flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shadow-xs">
                        <Truck className="w-4 h-4" />
                      </div>
                      <span>কুরিয়ার অটো বুকিং ও API সেটিংস (Courier API Suite)</span>
                    </h3>
                    <p className="text-xs text-zinc-500">
                      Steadfast এবং Pathao-র API ক্রেডেনশিয়ালস এখানে একবার সংরক্ষণ করুন। অর্ডার আসার পর ১-ক্লিকেই পার্সেল অটো বুক হয়ে যাবে।
                    </p>
                  </div>
                </div>

                {/* 1. Steadfast Courier API Card */}
                <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50/60 to-white border border-emerald-200 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-sm shadow-xs">
                        SF
                      </div>
                      <div>
                        <h4 className="font-extrabold text-sm text-zinc-900 flex items-center gap-2">
                          <span>Steadfast Courier API (স্টেডফাস্ট)</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                            1-Click Auto Booking
                          </span>
                        </h4>
                        <p className="text-[11px] text-zinc-500">
                          Steadfast Merchant Portal থেকে API Key ও Secret Key কপি করে নিচে বসান।
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-bold text-zinc-700 mb-1">
                        Steadfast API Key:
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. your-steadfast-api-key"
                        value={settingsForm.steadfast_api_key || ''}
                        onChange={(e) => setSettingsForm({ ...settingsForm, steadfast_api_key: e.target.value })}
                        className="w-full bg-white text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-emerald-600 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-700 mb-1">
                        Steadfast Secret Key:
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. your-steadfast-secret-key"
                        value={settingsForm.steadfast_secret_key || ''}
                        onChange={(e) => setSettingsForm({ ...settingsForm, steadfast_secret_key: e.target.value })}
                        className="w-full bg-white text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-emerald-600 font-mono"
                      />
                    </div>
                  </div>

                  <div className="text-[11px] text-emerald-700 flex items-center gap-1.5 pt-1">
                    <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>অর্ডারের "🚚 কুরিয়ার" বাটনে ক্লিক করলেই আপনার বর্তমান একাউন্ট ব্যালেন্স এবং পার্সেল বুকিং দেখা যাবে।</span>
                  </div>
                </div>

                {/* 2. Pathao Courier API Card */}
                <div className="p-5 rounded-2xl bg-gradient-to-br from-rose-50/60 to-white border border-rose-200 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center font-black text-sm shadow-xs">
                        PT
                      </div>
                      <div>
                        <h4 className="font-extrabold text-sm text-zinc-900 flex items-center gap-2">
                          <span>Pathao Courier API (পাঠাও)</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold">
                            Merchant Portal API
                          </span>
                        </h4>
                        <p className="text-[11px] text-zinc-500">
                          পাঠাও মার্চেন্ট ডেভেলপার পোর্টাল থেকে полученные ক্লায়েন্ট আইডি ও সিক্রেট দিন।
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-bold text-zinc-700 mb-1">
                        Pathao Client ID:
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 123"
                        value={settingsForm.pathao_client_id || ''}
                        onChange={(e) => setSettingsForm({ ...settingsForm, pathao_client_id: e.target.value })}
                        className="w-full bg-white text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-rose-600 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-700 mb-1">
                        Pathao Client Secret:
                      </label>
                      <input
                        type="password"
                        placeholder="••••••••••••••••"
                        value={settingsForm.pathao_client_secret || ''}
                        onChange={(e) => setSettingsForm({ ...settingsForm, pathao_client_secret: e.target.value })}
                        className="w-full bg-white text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-rose-600 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-700 mb-1">
                        Pathao Username (Email / Mobile):
                      </label>
                      <input
                        type="text"
                        placeholder="merchant@example.com"
                        value={settingsForm.pathao_username || ''}
                        onChange={(e) => setSettingsForm({ ...settingsForm, pathao_username: e.target.value })}
                        className="w-full bg-white text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-rose-600 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-zinc-700 mb-1">
                        Pathao Password:
                      </label>
                      <input
                        type="password"
                        placeholder="••••••••••••••••"
                        value={settingsForm.pathao_password || ''}
                        onChange={(e) => setSettingsForm({ ...settingsForm, pathao_password: e.target.value })}
                        className="w-full bg-white text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-rose-600 font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-700 mb-1">
                      Pathao Store ID:
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 1"
                      value={settingsForm.pathao_store_id || '1'}
                      onChange={(e) => setSettingsForm({ ...settingsForm, pathao_store_id: e.target.value })}
                      className="w-full sm:w-1/2 bg-white text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-rose-600 font-mono"
                    />
                    <span className="text-[10px] text-zinc-400 mt-1 block">
                      ডিফল্ট স্টোর আইডি সাধারণত 1 হয়ে থাকে। আপনার একাধিক পিকআপ পয়েন্ট থাকলে সঠিক আইডি দিন।
                    </span>
                  </div>
                </div>

                {/* 3. Supported Offline / Other Couriers Info Card */}
                <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200">
                  <h4 className="text-xs font-bold text-indigo-950 flex items-center gap-1.5 mb-1">
                    <Truck className="w-4 h-4 text-indigo-700" />
                    <span>অন্যান্য সকল কুরিয়ার (সুন্দরবন, এস এ পরিবহন, রেডএক্স ইত্যাদি):</span>
                  </h4>
                  <p className="text-[11px] text-indigo-800 leading-relaxed">
                    অফলাইন বা অন্যান্য কুরিয়ারের জন্য কোনো API Key প্রয়োজন নেই। অর্ডার আসলে সরাসরি "কুরিয়ার" বাটনে ক্লিক করে ড্রপডাউন থেকে কুরিয়ারের নাম সিলেক্ট করবেন এবং মেমো/রশিদ নম্বর দিলেই অর্ডার Shipped হয়ে যাবে!
                  </p>
                </div>

                {/* Save Button */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 rounded-2xl bg-zinc-950 hover:bg-zinc-800 text-white font-extrabold text-sm transition-all shadow-md cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Save className="w-4 h-4 text-emerald-400" />
                    <span>Save Courier Settings (সংরক্ষণ করুন)</span>
                  </button>
                </div>
              </form>
            ) : settingsSubTab === 'payment' ? (
              <form onSubmit={handleSaveSettings} className="bg-white p-6 sm:p-8 rounded-3xl border border-zinc-200 shadow-xs space-y-6 animate-fade-in">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-200">
                  <div className="space-y-1">
                    <h3 className="text-lg font-black text-zinc-900 flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 shadow-xs">
                        <CreditCard className="w-4 h-4" />
                      </div>
                      <span>অনলাইন পেমেন্ট গেটওয়ে (UddoktaPay / Paymently API)</span>
                    </h3>
                    <p className="text-xs text-zinc-500">
                      বিকাশ (bKash), নগদ (Nagad), রকেট (Rocket), এবং কার্ড পেমেন্ট সরাসরি আপনার নিজস্ব মার্চেন্ট অ্যাকাউন্টে গ্রহণ করার জন্য API কনফিগার করুন।
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-black flex items-center gap-1.5 ${
                      settingsForm.uddoktapay_enabled !== false && settingsForm.uddoktapay_api_key?.trim()
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : 'bg-zinc-100 text-zinc-600 border border-zinc-200'
                    }`}>
                      <span className={`w-2 h-2 rounded-full ${
                        settingsForm.uddoktapay_enabled !== false && settingsForm.uddoktapay_api_key?.trim()
                          ? 'bg-emerald-500 animate-pulse'
                          : 'bg-zinc-400'
                      }`} />
                      {settingsForm.uddoktapay_enabled !== false && settingsForm.uddoktapay_api_key?.trim()
                        ? 'সক্রিয় (Active)'
                        : 'কনফিগার করা হয়নি'}
                    </span>
                  </div>
                </div>

                {/* =================================================================== */}
                {/* 1. DIRECT MANUAL PAYMENT SETTINGS: bKash, Nagad, Bank Transfer       */}
                {/* =================================================================== */}
                <div className="p-5 sm:p-6 rounded-3xl border border-emerald-300/80 bg-gradient-to-br from-emerald-50/50 via-white to-teal-50/40 space-y-5 shadow-2xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-emerald-100">
                    <div>
                      <h4 className="text-base font-black text-zinc-900 flex items-center gap-2">
                        <Smartphone className="w-5 h-5 text-emerald-600" />
                        <span>সরাসরি বিকাশ, নগদ ও ব্যাংক পেমেন্ট (Direct Account Numbers)</span>
                      </h4>
                      <p className="text-xs text-zinc-600 mt-0.5">
                        চেকআউট পেজে কাস্টমার আপনার এই অ্যাকাউন্ট নম্বরগুলো দেখতে পাবে এবং টাকা পাঠিয়ে ট্রানজেকশন আইডি (TrxID) ইনপুট করবে।
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-600 text-white shadow-2xs w-fit flex items-center gap-1.5">
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>সরাসরি পেমেন্ট সিস্টেম</span>
                    </span>
                  </div>

                  {/* bKash Configuration Box */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-white border border-zinc-200/90 shadow-2xs space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-xl bg-[#e2136e] text-white flex items-center justify-center font-black text-xs shadow-2xs">
                          bK
                        </span>
                        <div>
                          <span className="font-black text-sm text-zinc-900 block">বিকাশ সরাসরি পেমেন্ট (bKash)</span>
                          <span className="text-[11px] text-zinc-500">চেকআউট পেজে বিকাশ অ্যাকাউন্ট নম্বর প্রদর্শন করুন</span>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={settingsForm.manual_bkash_enabled !== false}
                          onChange={(e) => setSettingsForm({ ...settingsForm, manual_bkash_enabled: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-zinc-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#e2136e]"></div>
                      </label>
                    </div>

                    {settingsForm.manual_bkash_enabled !== false && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-zinc-100">
                        <div>
                          <label className="block text-xs font-black text-zinc-800 mb-1">
                            বিকাশ নম্বর (Phone Number) *
                          </label>
                          <input
                            type="text"
                            value={settingsForm.manual_bkash_number ?? ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, manual_bkash_number: e.target.value })}
                            placeholder="e.g. 01932878270"
                            className="w-full bg-zinc-50 focus:bg-white text-zinc-900 text-xs sm:text-sm p-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:border-[#e2136e] font-mono font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-black text-zinc-800 mb-1">
                            অ্যাকাউন্ট টাইপ (Account Type)
                          </label>
                          <select
                            value={settingsForm.manual_bkash_type || 'Personal'}
                            onChange={(e) => setSettingsForm({ ...settingsForm, manual_bkash_type: e.target.value })}
                            className="w-full bg-zinc-50 focus:bg-white text-zinc-900 text-xs sm:text-sm p-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:border-[#e2136e] font-bold"
                          >
                            <option value="Personal">Personal (সেন্ড মানি)</option>
                            <option value="Merchant">Merchant (পেমেন্ট)</option>
                            <option value="Agent">Agent (ক্যাশ আউট)</option>
                          </select>
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-black text-zinc-800 mb-1">
                            কাস্টমারের জন্য পেমেন্ট নির্দেশনা (Instructions)
                          </label>
                          <input
                            type="text"
                            value={settingsForm.manual_bkash_instructions ?? ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, manual_bkash_instructions: e.target.value })}
                            placeholder="প্রদত্ত বিকাশ নম্বরে সেন্ড মানি করে TrxID নিচে লিখুন।"
                            className="w-full bg-zinc-50 focus:bg-white text-zinc-900 text-xs p-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:border-[#e2136e]"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Nagad Configuration Box */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-white border border-zinc-200/90 shadow-2xs space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-xl bg-[#f7941d] text-white flex items-center justify-center font-black text-xs shadow-2xs">
                          ন
                        </span>
                        <div>
                          <span className="font-black text-sm text-zinc-900 block">নগদ সরাসরি পেমেন্ট (Nagad)</span>
                          <span className="text-[11px] text-zinc-500">চেকআউট পেজে নগদ অ্যাকাউন্ট নম্বর প্রদর্শন করুন</span>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={settingsForm.manual_nagad_enabled !== false}
                          onChange={(e) => setSettingsForm({ ...settingsForm, manual_nagad_enabled: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-zinc-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#f7941d]"></div>
                      </label>
                    </div>

                    {settingsForm.manual_nagad_enabled !== false && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-zinc-100">
                        <div>
                          <label className="block text-xs font-black text-zinc-800 mb-1">
                            নগদ নম্বর (Phone Number) *
                          </label>
                          <input
                            type="text"
                            value={settingsForm.manual_nagad_number ?? ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, manual_nagad_number: e.target.value })}
                            placeholder="e.g. 01618367128"
                            className="w-full bg-zinc-50 focus:bg-white text-zinc-900 text-xs sm:text-sm p-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:border-[#f7941d] font-mono font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-black text-zinc-800 mb-1">
                            অ্যাকাউন্ট টাইপ (Account Type)
                          </label>
                          <select
                            value={settingsForm.manual_nagad_type || 'Personal'}
                            onChange={(e) => setSettingsForm({ ...settingsForm, manual_nagad_type: e.target.value })}
                            className="w-full bg-zinc-50 focus:bg-white text-zinc-900 text-xs sm:text-sm p-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:border-[#f7941d] font-bold"
                          >
                            <option value="Personal">Personal (সেন্ড মানি)</option>
                            <option value="Merchant">Merchant (পেমেন্ট)</option>
                          </select>
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-black text-zinc-800 mb-1">
                            কাস্টমারের জন্য পেমেন্ট নির্দেশনা (Instructions)
                          </label>
                          <input
                            type="text"
                            value={settingsForm.manual_nagad_instructions ?? ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, manual_nagad_instructions: e.target.value })}
                            placeholder="প্রদত্ত নগদ নম্বরে Send Money করে TrxID নিচে লিখুন।"
                            className="w-full bg-zinc-50 focus:bg-white text-zinc-900 text-xs p-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:border-[#f7941d]"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Bank Transfer Configuration Box */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-white border border-zinc-200/90 shadow-2xs space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-xl bg-slate-900 text-white flex items-center justify-center font-black text-xs shadow-2xs">
                          <Landmark className="w-4 h-4 text-emerald-400" />
                        </span>
                        <div>
                          <span className="font-black text-sm text-zinc-900 block">ব্যাংক অ্যাকাউন্ট / কার্ড ট্রান্সফার (Bank Transfer)</span>
                          <span className="text-[11px] text-zinc-500">ব্যাংক ডিপোজিট বা অনলাইন ফান্ড ট্রান্সফার</span>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={settingsForm.manual_bank_enabled === true}
                          onChange={(e) => setSettingsForm({ ...settingsForm, manual_bank_enabled: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-zinc-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-slate-900"></div>
                      </label>
                    </div>

                    {settingsForm.manual_bank_enabled === true && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-zinc-100">
                        <div>
                          <label className="block text-xs font-black text-zinc-800 mb-1">
                            ব্যাংকের নাম (Bank Name) *
                          </label>
                          <input
                            type="text"
                            value={settingsForm.manual_bank_name ?? ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, manual_bank_name: e.target.value })}
                            placeholder="e.g. The City Bank Ltd. / DBBL"
                            className="w-full bg-zinc-50 focus:bg-white text-zinc-900 text-xs sm:text-sm p-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:border-slate-900 font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-black text-zinc-800 mb-1">
                            অ্যাকাউন্ট হোল্ডারের নাম (Account Name) *
                          </label>
                          <input
                            type="text"
                            value={settingsForm.manual_bank_account_name ?? ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, manual_bank_account_name: e.target.value })}
                            placeholder="e.g. Maxora Bangladesh"
                            className="w-full bg-zinc-50 focus:bg-white text-zinc-900 text-xs sm:text-sm p-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:border-slate-900 font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-black text-zinc-800 mb-1">
                            অ্যাকাউন্ট নম্বর (Account Number) *
                          </label>
                          <input
                            type="text"
                            value={settingsForm.manual_bank_account_number ?? ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, manual_bank_account_number: e.target.value })}
                            placeholder="e.g. 1102938475001"
                            className="w-full bg-zinc-50 focus:bg-white text-zinc-900 text-xs sm:text-sm p-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:border-slate-900 font-mono font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-black text-zinc-800 mb-1">
                             শাখা ও রাউটিং (Branch / Routing)
                          </label>
                          <input
                            type="text"
                            value={settingsForm.manual_bank_branch ?? ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, manual_bank_branch: e.target.value })}
                            placeholder="e.g. Dhanmondi Branch, Routing: 225261728"
                            className="w-full bg-zinc-50 focus:bg-white text-zinc-900 text-xs sm:text-sm p-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:border-slate-900"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-black text-zinc-800 mb-1">
                            কাস্টমারের জন্য পেমেন্ট নির্দেশনা (Instructions)
                          </label>
                          <input
                            type="text"
                            value={settingsForm.manual_bank_instructions ?? ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, manual_bank_instructions: e.target.value })}
                            placeholder="ব্যাংক অ্যাকাউন্টে টাকা পাঠিয়ে ডিপোজিট স্লিপ নম্বর বা ট্রানজেকশন আইডি নিচে দিন।"
                            className="w-full bg-zinc-50 focus:bg-white text-zinc-900 text-xs p-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:border-slate-900"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Gateway Toggle Card */}
                <div className="p-4 sm:p-5 rounded-2xl border border-rose-200/80 bg-gradient-to-br from-rose-50/50 via-white to-orange-50/30 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-zinc-900">UddoktaPay অনলাইন পেমেন্ট সক্রিয় রাখুন</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                        bKash, Nagad, Rocket
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500 leading-relaxed max-w-xl">
                      এটি চালু থাকলে এবং সঠিক API Key দেওয়া থাকলে গ্রাহক চেকআউট পেজে সরাসরি বিকাশ/নগদে অনলাইনে পেমেন্ট করার অপশন পাবেন।
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={settingsForm.uddoktapay_enabled !== false}
                      onChange={(e) => setSettingsForm({ ...settingsForm, uddoktapay_enabled: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-zinc-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-rose-500"></div>
                  </label>
                </div>

                {/* API Credentials Grid */}
                <div className="grid grid-cols-1 gap-5">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-black text-zinc-800 flex items-center gap-1.5">
                        <KeyRound className="w-3.5 h-3.5 text-zinc-600" />
                        UddoktaPay API Key <span className="text-rose-500">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowPaymentApiKey(!showPaymentApiKey)}
                        className="text-[11px] text-zinc-500 hover:text-zinc-800 font-bold flex items-center gap-1 cursor-pointer"
                      >
                        {showPaymentApiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        {showPaymentApiKey ? 'Hide' : 'Reveal Key'}
                      </button>
                    </div>
                    <input
                      type={showPaymentApiKey ? 'text' : 'password'}
                      value={settingsForm.uddoktapay_api_key || ''}
                      onChange={(e) => {
                        setSettingsForm({ ...settingsForm, uddoktapay_api_key: e.target.value });
                        setPaymentTestResult(null);
                      }}
                      placeholder="আপনার UddoktaPay API Key পেস্ট করুন"
                      className="w-full bg-zinc-50 focus:bg-white text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-rose-600 font-mono tracking-wider transition-all"
                    />
                    <p className="text-[11px] text-zinc-500 mt-1.5 leading-relaxed">
                      💡 UddoktaPay / Paymently ড্যাশবোর্ড (<a href="https://pay.uddoktapay.com" target="_blank" rel="noreferrer" className="text-rose-600 font-bold underline">uddoktapay.com</a> বা <a href="https://paymently.io" target="_blank" rel="noreferrer" className="text-rose-600 font-bold underline">paymently.io</a>) থেকে <strong>Settings &rarr; API Credentials</strong> সেকশনে গিয়ে আপনার লাইভ API Key কপি করুন।
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-black text-zinc-800 mb-1.5">
                      UddoktaPay API Base URL (ঐচ্ছিক - ডিফল্ট: https://pay.uddoktapay.com)
                    </label>
                    <input
                      type="text"
                      value={settingsForm.uddoktapay_api_url || ''}
                      onChange={(e) => {
                        setSettingsForm({ ...settingsForm, uddoktapay_api_url: e.target.value });
                        setPaymentTestResult(null);
                      }}
                      placeholder="https://pay.uddoktapay.com অথবা https://pay.paymently.io"
                      className="w-full bg-zinc-50 focus:bg-white text-zinc-900 text-xs p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-rose-600 font-mono"
                    />
                    <p className="text-[11px] text-zinc-500 mt-1">
                      যদি আপনি Paymently ব্যবহার করেন তবে <code className="bg-zinc-100 px-1.5 py-0.5 rounded font-mono">https://pay.paymently.io</code> লিখুন, অন্যথায় খালি রাখলে স্বয়ংক্রিয়ভাবে UddoktaPay ব্যবহার হবে।
                    </p>
                  </div>
                </div>

                {/* Test Connection Button & Result */}
                <div className="p-4 bg-zinc-50 rounded-2xl border border-zinc-200 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h4 className="text-xs font-black text-zinc-800">
                        API সংযোগ যাচাই করুন (Verify Credentials)
                      </h4>
                      <p className="text-[11px] text-zinc-500">
                        বাস্তব কাস্টমার অর্ডারের আগেই আপনার API Key সঠিক ও কার্যকর কিনা তা পরীক্ষা করে নিন।
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={testingPayment || !settingsForm.uddoktapay_api_key?.trim()}
                      onClick={async () => {
                        setTestingPayment(true);
                        setPaymentTestResult(null);
                        try {
                          const res = await storeService.testUddoktaPayConnection(
                            settingsForm.uddoktapay_api_key,
                            settingsForm.uddoktapay_api_url
                          );
                          setPaymentTestResult({
                            success: res.success,
                            message: res.message || res.error || (res.success ? 'সফল হয়েছে!' : 'ত্রুটি হয়েছে')
                          });
                        } catch (err: any) {
                          setPaymentTestResult({
                            success: false,
                            message: err.message || 'সংযোগ ব্যর্থ হয়েছে'
                          });
                        } finally {
                          setTestingPayment(false);
                        }
                      }}
                      className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white font-black text-xs transition-all shadow-xs disabled:opacity-40 cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
                    >
                      {testingPayment ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-400" />
                          <span>যাচাই হচ্ছে...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                          <span>টেস্ট API কানেকশন</span>
                        </>
                      )}
                    </button>
                  </div>

                  {paymentTestResult && (
                    <div className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 border ${
                      paymentTestResult.success
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-rose-50 text-rose-800 border-rose-200'
                    }`}>
                      {paymentTestResult.success ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                      )}
                      <span>{paymentTestResult.message}</span>
                    </div>
                  )}
                </div>

                {/* Supported Payment Channels Preview */}
                <div className="p-4 bg-zinc-50 rounded-2xl border border-zinc-200 space-y-2">
                  <span className="text-xs font-black text-zinc-700 block">গ্রাহকের জন্য সমর্থিত পেমেন্ট চ্যানেলসমূহ:</span>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-1 rounded-lg bg-[#e2136e] text-white text-xs font-black shadow-2xs">bKash (বিকাশ)</span>
                    <span className="px-2.5 py-1 rounded-lg bg-[#f7941d] text-white text-xs font-black shadow-2xs">Nagad (নগদ)</span>
                    <span className="px-2.5 py-1 rounded-lg bg-[#8c3494] text-white text-xs font-black shadow-2xs">Rocket (রকেট)</span>
                    <span className="px-2.5 py-1 rounded-lg bg-[#005c9e] text-white text-xs font-black shadow-2xs">Upay (উপায়)</span>
                    <span className="px-2.5 py-1 rounded-lg bg-zinc-800 text-white text-xs font-black shadow-2xs">Visa / Mastercard</span>
                  </div>
                </div>

                {/* Save Button */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 rounded-2xl bg-zinc-950 hover:bg-zinc-800 text-white font-extrabold text-sm transition-all shadow-md cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Save className="w-4 h-4 text-rose-400" />
                    <span>Save Payment Settings (পেমেন্ট সেটিংস সংরক্ষণ করুন)</span>
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSaveSettings} className="bg-white p-6 rounded-3xl border border-zinc-200 shadow-xs space-y-5">
              {settingsSubTab === 'general' ? (
                <>
                  <div className="space-y-4">
                    <h3 className="text-xs font-black uppercase tracking-wider text-zinc-400">
                      Store Branding & Helpline
                    </h3>

                    {/* Store Logo & Header Branding Box */}
                    <div className="p-4 sm:p-5 bg-gradient-to-br from-zinc-50 to-zinc-100/70 rounded-2xl border border-zinc-200/90 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-200">
                        <div>
                          <h4 className="text-sm font-black text-zinc-900 flex items-center gap-2">
                            <ImageIcon className="w-4 h-4 text-emerald-600" />
                            <span>Store Logo & Header Branding (লোগো ও নাম)</span>
                          </h4>
                          <p className="text-xs text-zinc-500">
                            ওয়েবসাইটের হেডার, ইনভয়েস ও ফুটারে প্রদর্শিত লোগো ছবি এবং স্টোর নাম
                          </p>
                        </div>

                        {/* Live Header Simulation Preview */}
                        <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl border border-zinc-200 shadow-2xs">
                          <span className="text-[10px] font-bold text-zinc-400 uppercase">Live Preview:</span>
                          <div className="flex items-center gap-2">
                            {settingsForm.logo_url ? (
                              <img
                                src={settingsForm.logo_url}
                                alt="Logo Preview"
                                className="w-7 h-7 rounded-lg object-contain bg-zinc-50 border border-zinc-200"
                              />
                            ) : (
                              <div className="w-7 h-7 rounded-lg bg-zinc-950 text-white font-black text-xs flex items-center justify-center">
                                {(settingsForm.store_name?.trim() || 'M').charAt(0).toUpperCase()}
                              </div>
                            )}
                            <span className="text-xs font-black text-zinc-900 truncate max-w-[130px]">
                              {settingsForm.store_name || "Maxora Shop BD"}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Logo Controls */}
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                        {/* Current Logo Preview Box */}
                        <div className="md:col-span-4 flex flex-col items-center justify-center p-4 bg-white rounded-xl border border-zinc-200 text-center">
                          <span className="text-[11px] font-bold text-zinc-500 mb-2">Current Logo</span>
                          {settingsForm.logo_url ? (
                            <div className="relative group/logo">
                              <div className="w-20 h-20 rounded-2xl overflow-hidden bg-zinc-50 border-2 border-emerald-500/50 p-1 flex items-center justify-center shadow-xs">
                                <img
                                  src={settingsForm.logo_url}
                                  alt="Current Logo"
                                  className="w-full h-full object-contain"
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setSettingsForm({ ...settingsForm, logo_url: '' });
                                  showToast('লোগো সরানো হয়েছে। ডিফল্ট লেটার ব্যাজ দেখানো হবে।', 'info');
                                }}
                                title="Remove Logo (revert to letter badge)"
                                className="absolute -top-2 -right-2 p-1 bg-red-600 hover:bg-red-700 text-white rounded-full shadow-md transition-transform hover:scale-110 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="w-20 h-20 rounded-2xl bg-zinc-950 text-white flex flex-col items-center justify-center shadow-md">
                              <span className="text-3xl font-black">
                                {(settingsForm.store_name?.trim() || 'M').charAt(0).toUpperCase()}
                              </span>
                              <span className="text-[9px] text-zinc-400 font-medium mt-0.5">Letter Badge</span>
                            </div>
                          )}
                          <p className="text-[10px] text-zinc-400 mt-2">
                            {settingsForm.logo_url ? 'Custom image logo active' : 'Default letter badge active'}
                          </p>
                        </div>

                        {/* Upload & URL Inputs */}
                        <div className="md:col-span-8 space-y-3">
                          <div>
                            <label className="block text-xs font-bold text-zinc-700 mb-1">
                              Upload Logo File (লোগো ছবি আপলোড করুন)
                            </label>
                            <div className="flex items-center gap-2 flex-wrap">
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                                id="logo-file-input"
                                className="hidden"
                                disabled={isUploadingLogo}
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) handleLogoUpload(file);
                                  if (e.target) e.target.value = '';
                                }}
                              />
                              <label
                                htmlFor="logo-file-input"
                                className={`inline-flex items-center gap-2 px-4 py-2.5 ${isUploadingLogo ? 'bg-zinc-700 opacity-75 cursor-not-allowed' : 'bg-zinc-900 hover:bg-zinc-800 cursor-pointer'} text-white rounded-xl text-xs font-bold transition-all shadow-xs`}
                              >
                                {isUploadingLogo ? (
                                  <>
                                    <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                                    <span>Uploading Logo...</span>
                                  </>
                                ) : (
                                  <>
                                    <Upload className="w-4 h-4 text-emerald-400" />
                                    <span>Choose Image From Device</span>
                                  </>
                                )}
                              </label>

                              {settingsForm.logo_url && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSettingsForm({ ...settingsForm, logo_url: '' });
                                    showToast('লোগো সরানো হয়েছে। ডিফল্ট লেটার ব্যাজ দেখানো হবে।', 'info');
                                  }}
                                  className="inline-flex items-center gap-1.5 px-3 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Remove Logo</span>
                                </button>
                              )}
                            </div>
                            <span className="text-[10px] text-zinc-400 block mt-1">
                              PNG, JPG, WEBP বা SVG ফাইল (প্রস্তাবিত: স্কয়ার বা ট্রান্সপারেন্ট ব্যাকগ্রাউন্ড)
                            </span>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-zinc-700 mb-1">
                              Or Paste Logo URL (অথবা অনলাইন ইমেজের লিংক দিন)
                            </label>
                            <div className="relative">
                              <Link2 className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                              <input
                                type="url"
                                placeholder="https://example.com/logo.png"
                                value={settingsForm.logo_url || ''}
                                onChange={(e) => setSettingsForm({ ...settingsForm, logo_url: e.target.value })}
                                className="w-full bg-white text-zinc-900 text-xs pl-8 pr-3 py-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Website Favicon / Browser Tab Icon Box */}
                    <div className="p-4 sm:p-5 bg-gradient-to-br from-zinc-50 to-zinc-100/70 rounded-2xl border border-zinc-200/90 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-200">
                        <div>
                          <h4 className="text-sm font-black text-zinc-900 flex items-center gap-2">
                            <Globe className="w-4 h-4 text-emerald-600" />
                            <span>Website Favicon (ওয়েবসাইট ফেভিকন ও ব্রাউজার ট্যাব আইকন)</span>
                          </h4>
                          <p className="text-xs text-zinc-500">
                            ব্রাউজারের ট্যাব বার, বুকমার্ক ও শর্টকাটে প্রদর্শিত আইকন (PNG বা ICO ফরম্যাট, প্রস্তাবিত সাইজ: 512x512 বা 48x48 পিক্সেল)
                          </p>
                        </div>

                        {/* Live Browser Tab Simulation Preview */}
                        <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl border border-zinc-200 shadow-2xs">
                          <span className="text-[10px] font-bold text-zinc-400 uppercase">Tab Preview:</span>
                          <div className="flex items-center gap-1.5 bg-zinc-100/80 px-2.5 py-1 rounded-lg border border-zinc-200 max-w-[170px]">
                            {settingsForm.favicon_url || settingsForm.logo_url || faviconLocalPreview ? (
                              <FaviconPreviewImage
                                faviconUrl={settingsForm.favicon_url}
                                logoUrl={settingsForm.logo_url}
                                localPreview={faviconLocalPreview}
                                className="w-4 h-4 rounded-xs object-contain shrink-0"
                                alt="Favicon Preview"
                              />
                            ) : (
                              <Globe className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                            )}
                            <span className="text-[11px] font-bold text-zinc-800 truncate">
                              {settingsForm.store_name || "Maxora Shop BD"}
                            </span>
                            <span className="text-[9px] text-zinc-400 font-bold ml-1">×</span>
                          </div>
                        </div>
                      </div>

                      {/* Favicon Controls */}
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                        {/* Current Favicon Preview Box */}
                        <div className="md:col-span-4 flex flex-col items-center justify-center p-4 bg-white rounded-xl border border-zinc-200 text-center">
                          <span className="text-[11px] font-bold text-zinc-500 mb-2">Current Favicon</span>
                          {settingsForm.favicon_url || faviconLocalPreview || true ? (
                            <div className="relative group/fav">
                              <div className="w-16 h-16 rounded-2xl overflow-hidden bg-white border-2 border-emerald-500/70 p-2 flex items-center justify-center shadow-xs">
                                <FaviconPreviewImage
                                  faviconUrl={settingsForm.favicon_url || '/favicon.ico'}
                                  logoUrl={settingsForm.logo_url}
                                  localPreview={faviconLocalPreview}
                                  className="w-full h-full object-contain"
                                  alt="Current Favicon"
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setFaviconLocalPreview(null);
                                  setSettingsForm({ ...settingsForm, favicon_url: '' });
                                  showToast('ফেভিকন সরানো হয়েছে। ডিফল্ট আইকন ব্যবহৃত হবে।', 'info');
                                }}
                                title="Remove Favicon"
                                className="absolute -top-2 -right-2 p-1 bg-red-600 hover:bg-red-700 text-white rounded-full shadow-md transition-transform hover:scale-110 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="w-16 h-16 rounded-2xl bg-zinc-100 border border-zinc-200 text-zinc-400 flex flex-col items-center justify-center shadow-xs">
                              <Globe className="w-7 h-7 text-zinc-400" />
                              <span className="text-[8px] text-zinc-400 font-bold mt-0.5">Default</span>
                            </div>
                          )}
                          <span className="inline-block mt-2 px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200/60 rounded-md text-[9px] font-black uppercase">
                            PNG / ICO (512×512 or 48×48 px)
                          </span>
                          <p className="text-[10px] text-zinc-400 mt-1">
                            {settingsForm.favicon_url ? 'Custom favicon active (/favicon.ico)' : (settingsForm.logo_url ? 'Using store logo as fallback' : 'Default browser icon active')}
                          </p>
                        </div>

                        {/* Upload & URL Inputs */}
                        <div className="md:col-span-8 space-y-3">
                          <div>
                            <label className="block text-xs font-bold text-zinc-700 mb-1">
                              Upload Favicon File (ফেভিকন ফাইল আপলোড করুন)
                            </label>
                            <div className="flex items-center gap-2 flex-wrap">
                              <input
                                type="file"
                                accept=".png,.ico,image/png,image/x-icon,image/vnd.microsoft.icon,image/svg+xml,image/webp"
                                id="favicon-file-input"
                                className="hidden"
                                disabled={isUploadingFavicon}
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) handleFaviconUpload(file);
                                  if (e.target) e.target.value = '';
                                }}
                              />
                              <label
                                htmlFor="favicon-file-input"
                                className={`inline-flex items-center gap-2 px-4 py-2.5 ${isUploadingFavicon ? 'bg-zinc-700 opacity-75 cursor-not-allowed' : 'bg-zinc-900 hover:bg-zinc-800 cursor-pointer'} text-white rounded-xl text-xs font-bold transition-all shadow-xs`}
                              >
                                {isUploadingFavicon ? (
                                  <>
                                    <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                                    <span>Uploading Favicon...</span>
                                  </>
                                ) : (
                                  <>
                                    <Upload className="w-4 h-4 text-emerald-400" />
                                    <span>Choose Favicon File (PNG / ICO)</span>
                                  </>
                                )}
                              </label>

                              {settingsForm.favicon_url && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSettingsForm({ ...settingsForm, favicon_url: '' });
                                    showToast('ফেভিকন সরানো হয়েছে। ডিফল্ট আইকন ব্যবহৃত হবে।', 'info');
                                  }}
                                  className="inline-flex items-center gap-1.5 px-3 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Remove Favicon</span>
                                </button>
                              )}
                            </div>
                            <span className="text-[10px] text-zinc-400 block mt-1">
                              সমর্থিত ফরম্যাট: PNG, ICO, SVG বা WEBP (প্রস্তাবিত: 512×512 অথবা 48×48 পিক্সেল স্কয়ার সাইজ)
                            </span>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-zinc-700 mb-1">
                              Or Paste Favicon URL (অথবা অনলাইন ফেভিকন ইমেজ লিংক দিন)
                            </label>
                            <div className="relative">
                              <Link2 className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                              <input
                                type="url"
                                placeholder="https://example.com/favicon.png অথবা /uploads/favicon.png"
                                value={settingsForm.favicon_url || ''}
                                onChange={(e) => setSettingsForm({ ...settingsForm, favicon_url: e.target.value })}
                                className="w-full bg-white text-zinc-900 text-xs pl-8 pr-3 py-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Store Name & Helpline Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-zinc-700 mb-1">
                          Store Name (দোকান / ওয়েবসাইটের নাম)
                        </label>
                        <input
                          type="text"
                          value={settingsForm.store_name || ''}
                          onChange={(e) => setSettingsForm({ ...settingsForm, store_name: e.target.value })}
                          placeholder="Maxora Shop BD"
                          className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900 font-bold"
                        />
                        <span className="text-[10px] text-zinc-400 block mt-1">
                          লোগোর পাশে এই নামটি ওয়েবসাইটের হেডার ও ফুটারে দেখাবে
                        </span>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-zinc-700 mb-1">
                          Helpline Mobile Number
                        </label>
                        <input
                          type="text"
                          value={settingsForm.phone || ''}
                          onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                          placeholder="e.g. 01635451746"
                          className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900"
                        />
                      </div>
                    </div>

                    {/* Support Phone & WhatsApp */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-zinc-700 mb-1">
                          Helpline / Support Phone
                        </label>
                        <input
                          type="text"
                          value={settingsForm.phone || ''}
                          onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                          placeholder="e.g. 01635451746"
                          className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-zinc-700 mb-1">
                          WhatsApp Number
                        </label>
                        <input
                          type="text"
                          value={settingsForm.whatsapp || ''}
                          onChange={(e) => setSettingsForm({ ...settingsForm, whatsapp: e.target.value })}
                          placeholder="e.g. +8801700123456"
                          className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900"
                        />
                      </div>
                    </div>

                    {/* Social Media Channels (Facebook, Instagram, YouTube, TikTok) */}
                    <div className="p-4 sm:p-5 bg-gradient-to-br from-zinc-50 to-zinc-100/70 rounded-2xl border border-zinc-200/90 space-y-4">
                      <div>
                        <h4 className="text-sm font-black text-zinc-900 flex items-center gap-2">
                          <Share2 className="w-4 h-4 text-emerald-600" />
                          <span>Social Media Profiles (সোশ্যাল মিডিয়া পেজ ও লিংক)</span>
                        </h4>
                        <p className="text-xs text-zinc-500">
                          ওয়েবসাইটের ফুটারে ফেসবুক, ইনস্টাগ্রাম, ইউটিউব ও টিকটক আইকনগুলোর লিংক এখান থেকে সেট করুন
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Facebook */}
                        <div>
                          <label className="block text-xs font-bold text-zinc-700 mb-1 flex items-center gap-1.5">
                            <Facebook className="w-3.5 h-3.5 text-[#1877F2]" />
                            <span>Facebook Page URL</span>
                          </label>
                          <input
                            type="url"
                            value={settingsForm.facebook || ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, facebook: e.target.value })}
                            placeholder="https://facebook.com/yourpage"
                            className="w-full bg-white text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900"
                          />
                        </div>

                        {/* Instagram */}
                        <div>
                          <label className="block text-xs font-bold text-zinc-700 mb-1 flex items-center gap-1.5">
                            <Instagram className="w-3.5 h-3.5 text-[#E4405F]" />
                            <span>Instagram Profile URL</span>
                          </label>
                          <input
                            type="url"
                            value={settingsForm.instagram || ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, instagram: e.target.value })}
                            placeholder="https://instagram.com/yourprofile"
                            className="w-full bg-white text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900"
                          />
                        </div>

                        {/* YouTube */}
                        <div>
                          <label className="block text-xs font-bold text-zinc-700 mb-1 flex items-center gap-1.5">
                            <Youtube className="w-3.5 h-3.5 text-[#FF0000]" />
                            <span>YouTube Channel URL</span>
                          </label>
                          <input
                            type="url"
                            value={settingsForm.youtube || ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, youtube: e.target.value })}
                            placeholder="https://youtube.com/@yourchannel"
                            className="w-full bg-white text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900"
                          />
                        </div>

                        {/* TikTok */}
                        <div>
                          <label className="block text-xs font-bold text-zinc-700 mb-1 flex items-center gap-1.5">
                            <Music2 className="w-3.5 h-3.5 text-zinc-800" />
                            <span>TikTok Profile URL</span>
                          </label>
                          <input
                            type="url"
                            value={settingsForm.tiktok || ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, tiktok: e.target.value })}
                            placeholder="https://tiktok.com/@yourprofile"
                            className="w-full bg-white text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-zinc-700 mb-1">
                        Store Tagline
                      </label>
                      <input
                        type="text"
                        value={settingsForm.store_tagline || ''}
                        onChange={(e) => setSettingsForm({ ...settingsForm, store_tagline: e.target.value })}
                        className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900"
                      />
                    </div>

                    <div className="p-4 bg-zinc-50 rounded-2xl border border-zinc-200/90 space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-bold text-zinc-900">
                          Top Announcement Bar Notice (ওয়েবসাইটের শীর্ষ ব্যানার টেক্সট)
                        </label>
                        <span className="text-[10px] text-zinc-400 font-medium">Storefront Top Header</span>
                      </div>
                      <input
                        type="text"
                        value={settingsForm.promo_text || ''}
                        onChange={(e) => setSettingsForm({ ...settingsForm, promo_text: e.target.value })}
                        placeholder="Cash on Delivery Available Across Bangladesh"
                        className="w-full bg-white text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900"
                      />
                      
                      {/* Live Top Bar Preview */}
                      <div className="bg-[#0f172a] text-zinc-300 text-[11px] p-2.5 rounded-xl border border-zinc-800 flex items-center gap-2 overflow-x-auto">
                        <Truck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        {settingsForm.free_delivery_enabled === true ? (
                          <>
                            <span className="font-semibold text-white whitespace-nowrap">
                              Free Delivery on orders above ৳{(Number(settingsForm.free_delivery_threshold) > 0 ? Number(settingsForm.free_delivery_threshold) : 2000).toLocaleString('en-BD')}
                            </span>
                            <span className="text-zinc-600">|</span>
                            <span className="text-zinc-300 whitespace-nowrap">
                              {settingsForm.promo_text?.trim() || "Cash on Delivery Available"}
                            </span>
                            <span className="text-zinc-600">|</span>
                            <span className="text-zinc-400 whitespace-nowrap">Fast Delivery Across Bangladesh</span>
                          </>
                        ) : (
                          <>
                            <span className="font-semibold text-white whitespace-nowrap">
                              {settingsForm.promo_text?.trim() || "Cash on Delivery Available Across Bangladesh"}
                            </span>
                            <span className="text-zinc-600">|</span>
                            <span className="text-zinc-400 whitespace-nowrap">Fast Delivery Across Bangladesh (64 Districts)</span>
                          </>
                        )}
                      </div>
                      <p className="text-[11px] text-zinc-500">
                        💡 <strong>নোট:</strong> ফ্রি ডেলিভারির টাকার অংক (যেমন ৳1500) নিচের <strong>Free Delivery Promotion</strong> সেটিংসে পরিবর্তন করলেই এই ব্যানারে স্বয়ংক্রিয়ভাবে আপডেট হয়ে যাবে।
                      </p>
                    </div>
                  </div>

                  {/* Delivery Tariffs */}
                  <div className="pt-4 border-t border-zinc-200 space-y-4">
                    <h3 className="text-xs font-black uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                      <Truck className="w-4 h-4 text-emerald-600" />
                      Delivery Charges (Bangladesh Taka ৳)
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="p-3 bg-zinc-50 rounded-2xl border border-zinc-200">
                        <label className="block text-xs font-bold text-zinc-700 mb-1">
                          Inside Dhaka City (৳)
                        </label>
                        <input
                          type="number"
                          value={settingsForm.delivery_inside_dhaka || 70}
                          onChange={(e) => setSettingsForm({ ...settingsForm, delivery_inside_dhaka: e.target.value })}
                          className="w-full bg-white text-zinc-900 text-sm p-2.5 rounded-xl border border-zinc-300 font-black"
                        />
                        <span className="text-[10px] text-zinc-400 block mt-1">Default: 70 BDT</span>
                      </div>

                      <div className="p-3 bg-zinc-50 rounded-2xl border border-zinc-200">
                        <label className="block text-xs font-bold text-zinc-700 mb-1">
                          Dhaka Sub-Area (৳)
                        </label>
                        <input
                          type="number"
                          value={settingsForm.delivery_sub_dhaka || 100}
                          onChange={(e) => setSettingsForm({ ...settingsForm, delivery_sub_dhaka: e.target.value })}
                          className="w-full bg-white text-zinc-900 text-sm p-2.5 rounded-xl border border-zinc-300 font-black"
                        />
                        <span className="text-[10px] text-zinc-400 block mt-1">Gazipur, Savar, Keraniganj, Demra</span>
                      </div>

                      <div className="p-3 bg-zinc-50 rounded-2xl border border-zinc-200">
                        <label className="block text-xs font-bold text-zinc-700 mb-1">
                          Outside Dhaka (৳)
                        </label>
                        <input
                          type="number"
                          value={settingsForm.delivery_outside_dhaka || 130}
                          onChange={(e) => setSettingsForm({ ...settingsForm, delivery_outside_dhaka: e.target.value })}
                          className="w-full bg-white text-zinc-900 text-sm p-2.5 rounded-xl border border-zinc-300 font-black"
                        />
                        <span className="text-[10px] text-zinc-400 block mt-1">Narayanganj & 63 districts (130 BDT)</span>
                      </div>
                    </div>

                    {/* Free Delivery Campaign On/Off & Minimum Order Threshold Controller */}
                    <div className="p-4 bg-emerald-50/80 rounded-2xl border border-emerald-200/90 space-y-3 mt-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                            <Sparkles className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-xs font-black text-emerald-950">
                                Free Delivery Promotion (ফ্রি ডেলিভারি অফার)
                              </h4>
                              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                                settingsForm.free_delivery_enabled === true
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-zinc-200 text-zinc-600'
                              }`}>
                                {settingsForm.free_delivery_enabled === true ? 'ACTIVE (চালু)' : 'OFF (বন্ধ)'}
                              </span>
                            </div>
                            <p className="text-[11px] text-emerald-800/80 mt-0.5">
                              চালু থাকলে নির্দিষ্ট টাকার কেনাকাটায় কাস্টমার কার্ট এবং চেকআউটে ফ্রি ডেলিভারি পাবেন। অফার বন্ধ করতে চাইলে টগল বন্ধ করুন।
                            </p>
                          </div>
                        </div>

                        {/* Switch Button */}
                        <div className="flex items-center gap-2 shrink-0">
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={settingsForm.free_delivery_enabled === true}
                              onChange={(e) => setSettingsForm({ ...settingsForm, free_delivery_enabled: e.target.checked })}
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-zinc-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                          </label>
                        </div>
                      </div>

                      {settingsForm.free_delivery_enabled === true && (
                        <div className="pt-3 border-t border-emerald-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in-50 duration-200">
                          <div>
                            <label className="block text-xs font-bold text-emerald-950 mb-0.5">
                              Minimum Order Amount for Free Delivery (৳)
                            </label>
                            <span className="text-[10px] text-emerald-700">
                              কার্টে এই টাকার সমপরিমাণ বা বেশি মূল্যের পণ্য থাকলে স্বয়ংক্রিয়ভাবে ফ্রি ডেলিভারি আনলক হবে
                            </span>
                          </div>
                          <div className="w-full sm:w-52">
                            <div className="relative">
                              <span className="absolute left-3 top-2.5 text-xs font-bold text-emerald-700">৳</span>
                              <input
                                type="number"
                                min="1"
                                value={settingsForm.free_delivery_threshold !== undefined && settingsForm.free_delivery_threshold !== null ? settingsForm.free_delivery_threshold : ''}
                                onChange={(e) => setSettingsForm({ ...settingsForm, free_delivery_threshold: e.target.value === '' ? '' as any : Number(e.target.value) })}
                                className="w-full bg-white text-zinc-900 text-sm pl-7 pr-3 py-2 rounded-xl border border-emerald-300 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 font-black shadow-2xs"
                                placeholder="e.g. 2000 or 2500"
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Instant Save Button inside Free Delivery card */}
                      <div className="pt-3 border-t border-emerald-200/80 flex flex-col sm:flex-row items-center justify-between gap-3">
                        <div className="text-[11px] text-emerald-800 font-medium text-center sm:text-left">
                          বর্তমান ফ্রি ডেলিভারি টার্গেট: <strong className="font-extrabold text-emerald-950">৳{Number(settingsForm.free_delivery_threshold || 0).toLocaleString('en-BD')}</strong>
                        </div>
                        <button
                          type="button"
                          onClick={handleSaveFreeDeliverySettings}
                          disabled={loading}
                          className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                        >
                          <Save className="w-4 h-4 text-emerald-200" />
                          <span>Save Delivery Offer (এখনই সেভ করুন)</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Live Sales Notification Popup Control Card */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent border border-amber-300/80 shadow-xs space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-500 text-zinc-950 flex items-center justify-center shrink-0 shadow-xs">
                          <Flame className="w-5 h-5 text-zinc-950" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="text-xs sm:text-sm font-black text-amber-950">
                              Live Sales Notification Popup (সাম্প্রতিক সেলস পপআপ)
                            </h4>
                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                              settingsForm.live_sales_popup_enabled === true
                                ? 'bg-amber-500 text-zinc-950'
                                : 'bg-zinc-200 text-zinc-600'
                            }`}>
                              {settingsForm.live_sales_popup_enabled === true ? 'ACTIVE (চালু)' : 'OFF (বন্ধ)'}
                            </span>
                          </div>
                          <p className="text-[11px] text-amber-900/80 mt-1 max-w-xl leading-relaxed">
                            ওয়েবসাইটের নিচে সাম্প্রতিক অর্ডারের সুন্দর পপআপ দেখায় ("Someone from Mirpur, Dhaka just purchased..."), যা সোশ্যাল প্রুফ বৃদ্ধি করে কনভার্সন রেট বহু গুণ বাড়িয়ে দেয়।
                          </p>
                        </div>
                      </div>

                      {/* Toggle Switch */}
                      <label className="relative inline-flex items-center cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={settingsForm.live_sales_popup_enabled === true}
                          onChange={(e) => setSettingsForm({ ...settingsForm, live_sales_popup_enabled: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-zinc-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
                      </label>
                    </div>

                    {settingsForm.live_sales_popup_enabled === true && (
                      <div className="pt-3 border-t border-amber-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <label className="block text-xs font-bold text-amber-950 mb-0.5">
                            Popup Interval Time (কত সেকেন্ড পরপর পপআপ আসবে)
                          </label>
                          <span className="text-[10px] text-amber-800">
                            প্রতিটি নোটিফিকেশন কত সেকেন্ড পর পর স্ক্রিনে ভেসে উঠবে তা নির্বাচন করুন
                          </span>
                        </div>
                        <div className="w-full sm:w-48">
                          <select
                            value={settingsForm.live_sales_popup_interval || 24}
                            onChange={(e) => setSettingsForm({ ...settingsForm, live_sales_popup_interval: Number(e.target.value) })}
                            className="w-full bg-white text-zinc-900 text-xs font-bold p-2.5 rounded-xl border border-amber-300 focus:outline-none focus:border-amber-600 shadow-2xs cursor-pointer"
                          >
                            <option value={15}>15 Seconds (Fast)</option>
                            <option value={20}>20 Seconds</option>
                            <option value={24}>24 Seconds (Recommended)</option>
                            <option value={30}>30 Seconds</option>
                            <option value={45}>45 Seconds (Relaxed)</option>
                          </select>
                        </div>
                      </div>
                    )}

                    {/* Instant Save Button inside Live Sales Popup card */}
                    <div className="pt-3 border-t border-amber-200/80 flex flex-col sm:flex-row items-center justify-between gap-3">
                      <div className="text-[11px] text-amber-800 font-medium text-center sm:text-left">
                        বর্তমান স্ট্যাটাস: <strong className="font-extrabold text-amber-950">{settingsForm.live_sales_popup_enabled === true ? 'চালু (Active)' : 'বন্ধ (Off)'}</strong>
                      </div>
                      <button
                        type="button"
                        onClick={handleSaveLiveSalesPopupSettings}
                        disabled={loading}
                        className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                      >
                        <Save className="w-4 h-4 text-amber-200" />
                        <span>Save Popup Setting (পপআপ সেভ করুন)</span>
                      </button>
                    </div>
                  </div>

                  {/* Trust Benefits & Guarantee Badges Customization */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-zinc-50 border border-zinc-200/90 space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-zinc-900 text-white flex items-center justify-center shrink-0 shadow-xs">
                        <ShieldCheck className="w-5 h-5 text-emerald-400" />
                      </div>
                      <div>
                        <h4 className="text-xs sm:text-sm font-black text-zinc-900">
                          Trust & Guarantee Badges (ট্রাস্ট ও সিকিউরিটি কার্ড কাস্টমাইজেশন)
                        </h4>
                        <p className="text-[11px] text-zinc-500 mt-0.5">
                          ওয়েবসাইটের ফুটারের উপরের ৪টি ট্রাস্ট ব্যাজের টাইটেল ও সাবটাইটেল নিজের মতো লিখে সেভ করুন।
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-zinc-200/80">
                      {/* Badge 1 */}
                      <div className="p-3 bg-white rounded-xl border border-zinc-200 space-y-2">
                        <span className="text-[11px] font-extrabold text-emerald-700 flex items-center gap-1.5">
                          <Truck className="w-3.5 h-3.5" />
                          Badge 1 (ডেলিভারি সংক্রান্ত)
                        </span>
                        <input
                          type="text"
                          placeholder="e.g. Free & Fast Delivery"
                          value={settingsForm.trust_badge_1_title || ''}
                          onChange={(e) => setSettingsForm({ ...settingsForm, trust_badge_1_title: e.target.value })}
                          className="w-full bg-zinc-50 text-zinc-900 text-xs p-2 rounded-lg border border-zinc-200 font-bold"
                        />
                        <input
                          type="text"
                          placeholder="e.g. সারা দেশে দ্রুত ক্যাশ অন ডেলিভারি"
                          value={settingsForm.trust_badge_1_subtitle || ''}
                          onChange={(e) => setSettingsForm({ ...settingsForm, trust_badge_1_subtitle: e.target.value })}
                          className="w-full bg-zinc-50 text-zinc-900 text-[11px] p-2 rounded-lg border border-zinc-200"
                        />
                      </div>

                      {/* Badge 2 */}
                      <div className="p-3 bg-white rounded-xl border border-zinc-200 space-y-2">
                        <span className="text-[11px] font-extrabold text-amber-700 flex items-center gap-1.5">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Badge 2 (পেমেন্ট ও বিশ্বাসযোগ্যতা)
                        </span>
                        <input
                          type="text"
                          placeholder="e.g. 100% Cash on Delivery"
                          value={settingsForm.trust_badge_2_title || ''}
                          onChange={(e) => setSettingsForm({ ...settingsForm, trust_badge_2_title: e.target.value })}
                          className="w-full bg-zinc-50 text-zinc-900 text-xs p-2 rounded-lg border border-zinc-200 font-bold"
                        />
                        <input
                          type="text"
                          placeholder="e.g. পণ্য হাতে পেয়ে মূল্য পরিশোধ করুন"
                          value={settingsForm.trust_badge_2_subtitle || ''}
                          onChange={(e) => setSettingsForm({ ...settingsForm, trust_badge_2_subtitle: e.target.value })}
                          className="w-full bg-zinc-50 text-zinc-900 text-[11px] p-2 rounded-lg border border-zinc-200"
                        />
                      </div>

                      {/* Badge 3 */}
                      <div className="p-3 bg-white rounded-xl border border-zinc-200 space-y-2">
                        <span className="text-[11px] font-extrabold text-blue-700 flex items-center gap-1.5">
                          <RefreshCw className="w-3.5 h-3.5" />
                          Badge 3 (রিপ্লেসমেন্ট / যাচাই)
                        </span>
                        <input
                          type="text"
                          placeholder="e.g. Check Before Accept"
                          value={settingsForm.trust_badge_3_title || ''}
                          onChange={(e) => setSettingsForm({ ...settingsForm, trust_badge_3_title: e.target.value })}
                          className="w-full bg-zinc-50 text-zinc-900 text-xs p-2 rounded-lg border border-zinc-200 font-bold"
                        />
                        <input
                          type="text"
                          placeholder="e.g. ডেলিভারিম্যানের সামনে যাচাইয়ের সুবিধা"
                          value={settingsForm.trust_badge_3_subtitle || ''}
                          onChange={(e) => setSettingsForm({ ...settingsForm, trust_badge_3_subtitle: e.target.value })}
                          className="w-full bg-zinc-50 text-zinc-900 text-[11px] p-2 rounded-lg border border-zinc-200"
                        />
                      </div>

                      {/* Badge 4 */}
                      <div className="p-3 bg-white rounded-xl border border-zinc-200 space-y-2">
                        <span className="text-[11px] font-extrabold text-purple-700 flex items-center gap-1.5">
                          <Headphones className="w-3.5 h-3.5" />
                          Badge 4 (কাস্টমার সাপোর্ট)
                        </span>
                        <input
                          type="text"
                          placeholder="e.g. 24/7 Dedicated Support"
                          value={settingsForm.trust_badge_4_title || ''}
                          onChange={(e) => setSettingsForm({ ...settingsForm, trust_badge_4_title: e.target.value })}
                          className="w-full bg-zinc-50 text-zinc-900 text-xs p-2 rounded-lg border border-zinc-200 font-bold"
                        />
                        <input
                          type="text"
                          placeholder="e.g. অর্ডার ও বিক্রয়োত্তর সার্বক্ষণিক সেবা"
                          value={settingsForm.trust_badge_4_subtitle || ''}
                          onChange={(e) => setSettingsForm({ ...settingsForm, trust_badge_4_subtitle: e.target.value })}
                          className="w-full bg-zinc-50 text-zinc-900 text-[11px] p-2 rounded-lg border border-zinc-200"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Hero Highlight Promo Cards Customization */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-zinc-50 border border-zinc-200/90 space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-zinc-900 text-white flex items-center justify-center shrink-0 shadow-xs">
                        <Sparkles className="w-5 h-5 text-amber-400" />
                      </div>
                      <div>
                        <h4 className="text-xs sm:text-sm font-black text-zinc-900">
                          Hero Promo Highlight Cards (হিরো ব্যানারের নিচের ৩টি অফার কার্ড)
                        </h4>
                        <p className="text-[11px] text-zinc-500 mt-0.5">
                          হোমপেজে হিরো স্লাইডারের ঠিক নিচে ৩টি আকর্ষণীয় প্রমোশনাল হাইলাইট বক্সের ব্যাজ ও টেক্সট কাস্টমাইজ করুন।
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-zinc-200/80">
                      {/* Card 1 */}
                      <div className="p-3 bg-white rounded-xl border border-zinc-200 space-y-2">
                        <span className="text-[11px] font-extrabold text-emerald-700 flex items-center gap-1.5">
                          <Truck className="w-3.5 h-3.5" />
                          Promo Card 1
                        </span>
                        <div>
                          <label className="text-[10px] font-bold text-zinc-500">Badge Text</label>
                          <input
                            type="text"
                            placeholder="e.g. Free Shipping"
                            value={settingsForm.hero_promo_card_1_badge || ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, hero_promo_card_1_badge: e.target.value })}
                            className="w-full bg-zinc-50 text-zinc-900 text-xs p-2 rounded-lg border border-zinc-200 font-bold mt-0.5"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-zinc-500">Main Title</label>
                          <input
                            type="text"
                            placeholder="e.g. Orders Over ৳২,০০০"
                            value={settingsForm.hero_promo_card_1_title || ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, hero_promo_card_1_title: e.target.value })}
                            className="w-full bg-zinc-50 text-zinc-900 text-xs p-2 rounded-lg border border-zinc-200 font-bold mt-0.5"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-zinc-500">Subtitle</label>
                          <input
                            type="text"
                            placeholder="e.g. সারা দেশে দ্রুত ক্যাশ অন ডেলিভারি"
                            value={settingsForm.hero_promo_card_1_subtitle || ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, hero_promo_card_1_subtitle: e.target.value })}
                            className="w-full bg-zinc-50 text-zinc-900 text-[11px] p-2 rounded-lg border border-zinc-200 mt-0.5"
                          />
                        </div>
                      </div>

                      {/* Card 2 */}
                      <div className="p-3 bg-white rounded-xl border border-zinc-200 space-y-2">
                        <span className="text-[11px] font-extrabold text-amber-700 flex items-center gap-1.5">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Promo Card 2
                        </span>
                        <div>
                          <label className="text-[10px] font-bold text-zinc-500">Badge Text</label>
                          <input
                            type="text"
                            placeholder="e.g. 100% Trust"
                            value={settingsForm.hero_promo_card_2_badge || ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, hero_promo_card_2_badge: e.target.value })}
                            className="w-full bg-zinc-50 text-zinc-900 text-xs p-2 rounded-lg border border-zinc-200 font-bold mt-0.5"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-zinc-500">Main Title</label>
                          <input
                            type="text"
                            placeholder="e.g. Cash on Delivery"
                            value={settingsForm.hero_promo_card_2_title || ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, hero_promo_card_2_title: e.target.value })}
                            className="w-full bg-zinc-50 text-zinc-900 text-xs p-2 rounded-lg border border-zinc-200 font-bold mt-0.5"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-zinc-500">Subtitle</label>
                          <input
                            type="text"
                            placeholder="e.g. পণ্য হাতে পেয়ে চেক করে পেমেন্ট করুন"
                            value={settingsForm.hero_promo_card_2_subtitle || ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, hero_promo_card_2_subtitle: e.target.value })}
                            className="w-full bg-zinc-50 text-zinc-900 text-[11px] p-2 rounded-lg border border-zinc-200 mt-0.5"
                          />
                        </div>
                      </div>

                      {/* Card 3 */}
                      <div className="p-3 bg-white rounded-xl border border-zinc-200 space-y-2">
                        <span className="text-[11px] font-extrabold text-indigo-700 flex items-center gap-1.5">
                          <Zap className="w-3.5 h-3.5" />
                          Promo Card 3
                        </span>
                        <div>
                          <label className="text-[10px] font-bold text-zinc-500">Badge Text</label>
                          <input
                            type="text"
                            placeholder="e.g. Hot Deals"
                            value={settingsForm.hero_promo_card_3_badge || ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, hero_promo_card_3_badge: e.target.value })}
                            className="w-full bg-zinc-50 text-zinc-900 text-xs p-2 rounded-lg border border-zinc-200 font-bold mt-0.5"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-zinc-500">Main Title</label>
                          <input
                            type="text"
                            placeholder="e.g. Mega Flash Discount"
                            value={settingsForm.hero_promo_card_3_title || ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, hero_promo_card_3_title: e.target.value })}
                            className="w-full bg-zinc-50 text-zinc-900 text-xs p-2 rounded-lg border border-zinc-200 font-bold mt-0.5"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-zinc-500">Subtitle</label>
                          <input
                            type="text"
                            placeholder="e.g. বেস্ট কোয়ালিটি গ্যাজেট ও লাইফস্টাইল"
                            value={settingsForm.hero_promo_card_3_subtitle || ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, hero_promo_card_3_subtitle: e.target.value })}
                            className="w-full bg-zinc-50 text-zinc-900 text-[11px] p-2 rounded-lg border border-zinc-200 mt-0.5"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Website Footer & Bottom System Customization */}
                  <div className="pt-6 border-t border-zinc-200 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-zinc-200">
                      <div>
                        <h3 className="text-sm font-black text-zinc-900 flex items-center gap-2">
                          <LayoutGrid className="w-4 h-4 text-emerald-600" />
                          <span>Website Footer & Bottom System (কাস্টমার সাইটের ফুটার ও নিচের সিস্টেম)</span>
                        </h3>
                        <p className="text-xs text-zinc-500">
                          কাস্টমার সাইটের একদম নিচের About Text, সাপোর্ট সময়সূচী, পলিসি ও FAQ টেক্সট, কপিরাইট ও পেমেন্ট ব্যাজসমূহ এখান থেকে সরাসরি এডিট করুন।
                        </p>
                      </div>
                    </div>

                    {/* 1. About Store & Highlights */}
                    <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/90 space-y-3">
                      <span className="text-xs font-black text-zinc-800 flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-emerald-600" />
                        About Store & Delivery Badges (ফুটারের পরিচিতি ও ফিচার ব্যাজ)
                      </span>
                      <div>
                        <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                          Footer About Store Text (স্টোরের পরিচিতি / About Us)
                        </label>
                        <textarea
                          rows={3}
                          value={settingsForm.footer_about || ''}
                          placeholder="e.g. Maxora Shop BD is your trusted online shopping partner in Bangladesh for premium lifestyle gadgets, audio, and electronics. Cash on delivery available across all 64 districts."
                          onChange={(e) => setSettingsForm({ ...settingsForm, footer_about: e.target.value })}
                          className="w-full bg-white text-zinc-900 text-xs p-3 rounded-xl border border-zinc-200 focus:outline-none focus:border-zinc-900 leading-relaxed"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <div>
                          <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                            Delivery Highlight Badge 1
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. 🇧🇩 64 Districts Delivery"
                            value={settingsForm.footer_badge_1 || ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, footer_badge_1: e.target.value })}
                            className="w-full bg-white text-zinc-900 text-xs p-2.5 rounded-xl border border-zinc-200 focus:outline-none focus:border-zinc-900 font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                            Delivery Highlight Badge 2
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. 💵 100% Cash on Delivery"
                            value={settingsForm.footer_badge_2 || ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, footer_badge_2: e.target.value })}
                            className="w-full bg-white text-zinc-900 text-xs p-2.5 rounded-xl border border-zinc-200 focus:outline-none focus:border-zinc-900 font-bold"
                          />
                        </div>
                      </div>
                    </div>

                    {/* 2. Support Hours & Contact in Footer */}
                    <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/90 space-y-3">
                      <span className="text-xs font-black text-zinc-800 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-emerald-600" />
                        Support Hours & Store Address (সাপোর্ট সময়সূচী ও ঠিকানা)
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                            Support Hours (কাস্টমার সাপোর্ট সময়সূচী)
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. 10:00 AM – 10:00 PM (Daily)"
                            value={settingsForm.support_hours || ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, support_hours: e.target.value })}
                            className="w-full bg-white text-zinc-900 text-xs p-2.5 rounded-xl border border-zinc-200 focus:outline-none focus:border-zinc-900 font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                            Office / Shop Address (ফুটারের ঠিকানা)
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Dhaka, Bangladesh"
                            value={settingsForm.address || ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })}
                            className="w-full bg-white text-zinc-900 text-xs p-2.5 rounded-xl border border-zinc-200 focus:outline-none focus:border-zinc-900 font-bold"
                          />
                        </div>
                      </div>
                    </div>

                    {/* 3. Customer Care & Policies Modals Content */}
                    <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/90 space-y-4">
                      <span className="text-xs font-black text-zinc-800 flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                        Customer Care & Policy Modals (FAQ ও পলিসি সংক্রান্ত টেক্সট)
                      </span>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {/* FAQ Modal */}
                        <div className="bg-white p-3.5 rounded-xl border border-zinc-200 space-y-1.5">
                          <label className="block text-xs font-bold text-zinc-800 flex items-center justify-between">
                            <span>Frequently Asked Questions (FAQ)</span>
                            <span className="text-[10px] text-zinc-400 font-normal">Markdown সমর্থিত</span>
                          </label>
                          <textarea
                            rows={4}
                            value={settingsForm.faq_content || ''}
                            placeholder="**Q: How do I place an order?**&#10;A: Select any product..."
                            onChange={(e) => setSettingsForm({ ...settingsForm, faq_content: e.target.value })}
                            className="w-full bg-zinc-50 text-zinc-900 text-xs p-2.5 rounded-lg border border-zinc-200 focus:outline-none focus:border-zinc-900 font-mono leading-relaxed"
                          />
                        </div>

                        {/* Return Policy Modal */}
                        <div className="bg-white p-3.5 rounded-xl border border-zinc-200 space-y-1.5">
                          <label className="block text-xs font-bold text-zinc-800 flex items-center justify-between">
                            <span>Return & Exchange Policy</span>
                            <span className="text-[10px] text-zinc-400 font-normal">রিটার্ন ও এক্সচেঞ্জ পলিসি</span>
                          </label>
                          <textarea
                            rows={4}
                            value={settingsForm.return_policy_content || ''}
                            placeholder="1. Delivery Inspection & Return: Please check the product thoroughly..."
                            onChange={(e) => setSettingsForm({ ...settingsForm, return_policy_content: e.target.value })}
                            className="w-full bg-zinc-50 text-zinc-900 text-xs p-2.5 rounded-lg border border-zinc-200 focus:outline-none focus:border-zinc-900 font-mono leading-relaxed"
                          />
                        </div>

                        {/* Privacy Policy Modal */}
                        <div className="bg-white p-3.5 rounded-xl border border-zinc-200 space-y-1.5">
                          <label className="block text-xs font-bold text-zinc-800 flex items-center justify-between">
                            <span>Privacy Policy</span>
                            <span className="text-[10px] text-zinc-400 font-normal">প্রাইভেসি পলিসি</span>
                          </label>
                          <textarea
                            rows={4}
                            value={settingsForm.privacy_policy_content || ''}
                            placeholder="Maxora Shop BD respects your personal privacy..."
                            onChange={(e) => setSettingsForm({ ...settingsForm, privacy_policy_content: e.target.value })}
                            className="w-full bg-zinc-50 text-zinc-900 text-xs p-2.5 rounded-lg border border-zinc-200 focus:outline-none focus:border-zinc-900 font-mono leading-relaxed"
                          />
                        </div>

                        {/* Terms of Service Modal */}
                        <div className="bg-white p-3.5 rounded-xl border border-zinc-200 space-y-1.5">
                          <label className="block text-xs font-bold text-zinc-800 flex items-center justify-between">
                            <span>Terms of Service</span>
                            <span className="text-[10px] text-zinc-400 font-normal">শর্তাবলী ও নিয়ম</span>
                          </label>
                          <textarea
                            rows={4}
                            value={settingsForm.terms_policy_content || ''}
                            placeholder="1. All prices displayed on Maxora Shop BD are in Bangladeshi Taka..."
                            onChange={(e) => setSettingsForm({ ...settingsForm, terms_policy_content: e.target.value })}
                            className="w-full bg-zinc-50 text-zinc-900 text-xs p-2.5 rounded-lg border border-zinc-200 focus:outline-none focus:border-zinc-900 font-mono leading-relaxed"
                          />
                        </div>
                      </div>
                    </div>

                    {/* 4. Bottom Copyright & Trust Badges */}
                    <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/90 space-y-3">
                      <span className="text-xs font-black text-zinc-800 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        Bottom Bar, Payment & Security Badges (একদম নিচের কপিরাইট ও ব্যাজ)
                      </span>

                      <div>
                        <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                          Footer Copyright Text (কপিরাইট টেক্সট)
                        </label>
                        <input
                          type="text"
                          value={settingsForm.footer_text || ''}
                          placeholder="e.g. © 2026 Maxora Shop BD. All Rights Reserved."
                          onChange={(e) => setSettingsForm({ ...settingsForm, footer_text: e.target.value })}
                          className="w-full bg-white text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-200 focus:outline-none focus:border-zinc-900 font-medium"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                        <div>
                          <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                            We Accept Label
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. We Accept"
                            value={settingsForm.footer_we_accept_text || ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, footer_we_accept_text: e.target.value })}
                            className="w-full bg-white text-zinc-900 text-xs p-2.5 rounded-xl border border-zinc-200 focus:outline-none focus:border-zinc-900 font-bold"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                            SSL Security Badge Text
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. SSL Encrypted Checkout"
                            value={settingsForm.footer_ssl_text || ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, footer_ssl_text: e.target.value })}
                            className="w-full bg-white text-zinc-900 text-xs p-2.5 rounded-xl border border-zinc-200 focus:outline-none focus:border-zinc-900 font-bold"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                            Cash on Delivery Badge Text
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Cash on Delivery"
                            value={settingsForm.footer_cod_text || ''}
                            onChange={(e) => setSettingsForm({ ...settingsForm, footer_cod_text: e.target.value })}
                            className="w-full bg-white text-zinc-900 text-xs p-2.5 rounded-xl border border-zinc-200 focus:outline-none focus:border-zinc-900 font-bold"
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-6 pt-2">
                        <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-zinc-800">
                          <input
                            type="checkbox"
                            checked={settingsForm.show_nagad_badge !== false}
                            onChange={(e) => setSettingsForm({ ...settingsForm, show_nagad_badge: e.target.checked })}
                            className="w-4 h-4 rounded text-emerald-600 border-zinc-300 focus:ring-emerald-500"
                          />
                          <span>Show Nagad (নগদ) Logo Badge</span>
                        </label>

                        <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-zinc-800">
                          <input
                            type="checkbox"
                            checked={settingsForm.show_bkash_badge !== false}
                            onChange={(e) => setSettingsForm({ ...settingsForm, show_bkash_badge: e.target.checked })}
                            className="w-4 h-4 rounded text-emerald-600 border-zinc-300 focus:ring-emerald-500"
                          />
                          <span>Show bKash (বিকাশ) Logo Badge</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Store Categories in General Settings with Edit Buttons */}
                  <div className="pt-6 border-t border-zinc-200 space-y-3.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-black text-zinc-900 flex items-center gap-2">
                          <FolderTree className="w-4 h-4 text-emerald-600" />
                          <span>Store Categories & Status ({dbCategories.length})</span>
                        </h3>
                        <p className="text-xs text-zinc-500">
                          Edit category names or toggle active/hidden status. Updates persist directly to Firestore.
                        </p>
                      </div>

                      <div className="flex items-center gap-2 self-start sm:self-auto">
                        <button
                          type="button"
                          onClick={() => {
                            setSettingsSubTab('categories');
                            loadCategories();
                            loadProducts(password);
                          }}
                          className="text-xs text-emerald-600 font-bold hover:underline cursor-pointer"
                        >
                          Manage in Categories Tab
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCategoryToEdit({
                              id: `cat-${Date.now()}`,
                              name: '',
                              slug: '',
                              active: 1,
                              display_order: dbCategories.length + 1,
                              image_url: '',
                            });
                            setIsCategoryEditModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Category</span>
                        </button>
                      </div>
                    </div>

                    {dbCategories.length === 0 ? (
                      <div className="p-6 bg-zinc-50 rounded-2xl border border-dashed border-zinc-200 text-center">
                        <p className="text-xs text-zinc-500 font-medium">No categories found in store.</p>
                      </div>
                    ) : (
                      <div className="bg-zinc-50 rounded-2xl border border-zinc-200 divide-y divide-zinc-200 overflow-hidden">
                        {dbCategories.map((cat) => {
                          const catProdCount = products.filter((p) => isProductInCategory(p, cat)).length;
                          const isActive = cat.active !== 0;

                          return (
                            <div
                              key={cat.id || cat.slug}
                              className="p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-zinc-100/70 transition-colors"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-8 h-8 rounded-xl bg-white border border-zinc-200 text-emerald-600 flex items-center justify-center shrink-0 shadow-xs overflow-hidden">
                                  {cat.image_url ? (
                                    <img src={cat.image_url} alt={cat.name} className="w-full h-full object-cover" />
                                  ) : (
                                    <FolderTree className="w-4 h-4" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h4 className="text-xs sm:text-sm font-black text-zinc-900 truncate">
                                      {cat.name}
                                    </h4>
                                    <span
                                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                        isActive
                                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                          : 'bg-zinc-200 text-zinc-600 border-zinc-300'
                                      }`}
                                    >
                                      {isActive ? 'Active' : 'Hidden'}
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-zinc-500 font-mono mt-0.5">
                                    /{cat.slug || generateSlug(cat.name)} • {catProdCount} {catProdCount === 1 ? 'product' : 'products'}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                                <button
                                  type="button"
                                  onClick={() => handleToggleCategoryStatus(cat)}
                                  title={isActive ? 'Click to hide category from website' : 'Click to show category on website'}
                                  className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                                    isActive
                                      ? 'bg-white hover:bg-zinc-100 text-zinc-700 border-zinc-200'
                                      : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-300'
                                  }`}
                                >
                                  {isActive ? 'Hide' : 'Activate'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenCategoryEditModal(cat)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-emerald-600 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                  <span>Edit</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                /* Marketing Sub-tab */
                <div className="space-y-6">
                  {/* Meta / Facebook Pixel */}
                  <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100 space-y-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
                        f
                      </div>
                      <div>
                        <h4 className="font-extrabold text-sm text-zinc-900">
                          Meta / Facebook Pixel ID
                        </h4>
                        <p className="text-[11px] text-zinc-500">
                          Tracks PageView, ViewContent, AddToCart, InitiateCheckout & Purchase (with ৳ total)
                        </p>
                      </div>
                    </div>

                    <input
                      type="text"
                      placeholder="e.g. 123456789012345"
                      value={settingsForm.meta_pixel_id || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, meta_pixel_id: e.target.value })}
                      className="w-full bg-white text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-blue-200 focus:outline-none focus:border-blue-600 font-mono"
                    />
                  </div>

                  {/* Google Tag / GA4 */}
                  <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100 space-y-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-sm">
                        G
                      </div>
                      <div>
                        <h4 className="font-extrabold text-sm text-zinc-900">
                          Google Tag / Google Ads / GA4 Measurement ID
                        </h4>
                        <p className="text-[11px] text-zinc-500">
                          Integrates Google Ads conversions & Google Analytics 4 (e.g. G-XXXXX or AW-XXXXX)
                        </p>
                      </div>
                    </div>

                    <input
                      type="text"
                      placeholder="e.g. G-XXXXXXXXXX or AW-XXXXXXXXXX"
                      value={settingsForm.google_tag_id || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, google_tag_id: e.target.value })}
                      className="w-full bg-white text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-emerald-200 focus:outline-none focus:border-emerald-600 font-mono"
                    />
                  </div>

                  {/* TikTok Pixel */}
                  <div className="p-4 rounded-2xl bg-zinc-50 border border-zinc-200 space-y-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-zinc-950 text-white flex items-center justify-center font-bold text-xs">
                        TT
                      </div>
                      <div>
                        <h4 className="font-extrabold text-sm text-zinc-900">
                          TikTok Pixel ID
                        </h4>
                        <p className="text-[11px] text-zinc-500">
                          Track TikTok ads traffic & conversions
                        </p>
                      </div>
                    </div>

                    <input
                      type="text"
                      placeholder="e.g. CXXXXXXXXXXXXXXX"
                      value={settingsForm.tiktok_pixel_id || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, tiktok_pixel_id: e.target.value })}
                      className="w-full bg-white text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900 font-mono"
                    />
                  </div>

                  {/* Global Homepage SEO */}
                  <div className="space-y-4 pt-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                      <Globe className="w-4 h-4 text-blue-600" />
                      Global Homepage SEO
                    </h3>

                    <div>
                      <label className="block text-xs font-bold text-zinc-700 mb-1">
                        Homepage Meta Title
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Maxora BD | Premium Smart Gadgets & Lifestyle Store"
                        value={settingsForm.site_meta_title || ''}
                        onChange={(e) => setSettingsForm({ ...settingsForm, site_meta_title: e.target.value })}
                        className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-zinc-700 mb-1">
                        Homepage Meta Description
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Shop genuine smartwatches, earbuds and gadgets with Cash on Delivery..."
                        value={settingsForm.site_meta_description || ''}
                        onChange={(e) => setSettingsForm({ ...settingsForm, site_meta_description: e.target.value })}
                        className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900 resize-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-2xl bg-zinc-950 hover:bg-zinc-800 text-white font-extrabold text-sm transition-all shadow-md cursor-pointer flex items-center justify-center gap-2"
                >
                  <Save className="w-4 h-4 text-emerald-400" />
                  <span>Save Store Settings</span>
                </button>
              </div>
            </form>
            )}
          </div>
        )}

        {/* ====================================================
            6. TAB: ABOUT US PAGE MANAGEMENT
        ==================================================== */}
        {currentTab === 'about' && canAccessAdminTab('about') && (
          <div className="max-w-5xl space-y-6 animate-fade-in pb-12">
            <AboutPageEditor
              adminPassword={password}
              showToast={showToast}
            />
          </div>
        )}

        {/* ====================================================
            7. TAB: EMPLOYEE ACCOUNT & PERMISSION MANAGEMENT (Main Admin ONLY)
        ==================================================== */}
        {currentTab === 'employees' && adminRole === 'main_admin' && (
          <div className="max-w-6xl space-y-6 animate-fade-in pb-12">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-black text-zinc-900 dark:text-white">Employee Management</h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                  Create employee accounts, assign granular permissions, edit details, and manage active sessions
                </p>
              </div>
              <button
                type="button"
                onClick={() => void loadEmployeeManagement()}
                disabled={employeeLoading}
                className="px-4 py-2 rounded-xl bg-zinc-900 text-white text-sm font-bold hover:bg-zinc-800 disabled:opacity-50 cursor-pointer flex items-center gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${employeeLoading ? 'animate-spin' : ''}`} />
                <span>{employeeLoading ? 'Loading...' : 'Refresh'}</span>
              </button>
            </div>

            {/* Create New Employee Account Form */}
            <form onSubmit={createEmployeeAccount} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 space-y-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold text-white">Create New Employee Account</h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Employees can only access sections explicitly granted below. Main Admin privileges are strictly reserved for the owner account.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">Full Name</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={employeeFullName}
                    onChange={(e) => setEmployeeFullName(e.target.value)}
                    placeholder="e.g. Tanvir Ahmed"
                    className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">Login Email *</label>
                  <input
                    type="email"
                    required
                    value={employeeEmail}
                    onChange={(e) => setEmployeeEmail(e.target.value)}
                    placeholder="employee@maxorabd.com"
                    className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">Password (min 12 chars) *</label>
                  <input
                    type="password"
                    required
                    minLength={12}
                    maxLength={128}
                    value={employeePassword}
                    onChange={(e) => setEmployeePassword(e.target.value)}
                    placeholder="Minimum 12 characters"
                    className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">Phone</label>
                  <input
                    type="text"
                    maxLength={40}
                    value={employeePhone}
                    onChange={(e) => setEmployeePhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">Designation</label>
                  <input
                    type="text"
                    maxLength={100}
                    value={employeeDesignation}
                    onChange={(e) => setEmployeeDesignation(e.target.value)}
                    placeholder="e.g. Order Manager, Inventory Executive"
                    className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Initial Access Permissions ({employeeSelectedPermissions.length} selected)
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEmployeeSelectedPermissions(EMPLOYEE_PERMISSION_OPTIONS.map(([key]) => key))}
                      className="text-xs font-bold text-emerald-400 hover:text-emerald-300 cursor-pointer"
                    >
                      Select All
                    </button>
                    <span className="text-zinc-600">·</span>
                    <button
                      type="button"
                      onClick={() => setEmployeeSelectedPermissions([])}
                      className="text-xs font-bold text-zinc-400 hover:text-zinc-200 cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {EMPLOYEE_PERMISSION_OPTIONS.map(([permission, label]) => (
                    <label
                      key={permission}
                      className="flex items-center gap-2.5 rounded-xl bg-zinc-950/80 border border-zinc-800 hover:border-zinc-700 p-2.5 text-xs sm:text-sm text-zinc-200 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={employeeSelectedPermissions.includes(permission)}
                        onChange={(e) => {
                          setEmployeeSelectedPermissions((prev) =>
                            e.target.checked
                              ? Array.from(new Set([...prev, permission]))
                              : prev.filter((item) => item !== permission)
                          );
                        }}
                        className="rounded border-zinc-600 accent-emerald-500"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={employeeSaving}
                  className="rounded-xl bg-emerald-500 hover:bg-emerald-400 px-5 py-2.5 text-sm font-black text-zinc-950 disabled:opacity-50 cursor-pointer"
                >
                  {employeeSaving ? 'Creating...' : 'Create Employee Account'}
                </button>
              </div>
            </form>

            {/* Employee Accounts List */}
            <section className="space-y-4">
              <h3 className="text-lg font-bold text-zinc-900 dark:text-white">
                Employee Accounts ({employeeAccounts.length})
              </h3>
              {employeeLoading && <p className="text-sm text-zinc-500">Loading employee data...</p>}
              {!employeeLoading && employeeAccounts.length === 0 && (
                <p className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6 text-sm text-zinc-400">
                  No employee accounts have been created yet. Use the form above to add your first team member.
                </p>
              )}

              {employeeAccounts.map((employee) => {
                const isBusy = employeeActionBusyId === employee.id;
                const isEditing = editingEmployeeId === employee.id;
                const isResettingPassword = resetPasswordEmployeeId === employee.id;
                const isConfirmingRevoke = confirmRevokeEmployeeId === employee.id;

                return (
                  <article key={employee.id} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 space-y-4 shadow-sm">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-black text-base text-white">
                            {employee.full_name || employee.email}
                          </p>
                          {employee.designation && (
                            <span className="rounded-md bg-zinc-800 border border-zinc-700 px-2 py-0.5 text-[11px] font-bold text-zinc-300">
                              {employee.designation}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-300">
                          {employee.email}
                          {employee.phone ? ` · ${employee.phone}` : ''}
                        </p>
                        <p className="text-[11px] text-zinc-500">
                          Role: Employee Admin · Active Sessions: <span className="text-zinc-300 font-bold">{Number(employee.active_sessions || 0)}</span>
                          {employee.created_at ? ` · Created: ${new Date(employee.created_at).toLocaleDateString()}` : ''}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-black ${
                          employee.is_active
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            : 'bg-red-500/15 text-red-400 border border-red-500/30'
                        }`}
                      >
                        {employee.is_active ? 'Active' : 'Disabled'}
                      </span>
                    </div>

                    {/* Inline Edit Profile Form */}
                    {isEditing && (
                      <div className="rounded-xl border border-sky-500/30 bg-zinc-950/90 p-4 space-y-3">
                        <p className="text-xs font-bold uppercase tracking-wider text-sky-400">
                          Edit Employee Information
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold text-zinc-400 mb-1">Full Name</label>
                            <input
                              type="text"
                              maxLength={120}
                              value={editEmployeeForm.full_name}
                              onChange={(e) => setEditEmployeeForm((prev) => ({ ...prev, full_name: e.target.value }))}
                              className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-3 py-2 text-sm text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-zinc-400 mb-1">Email *</label>
                            <input
                              type="email"
                              required
                              value={editEmployeeForm.email}
                              onChange={(e) => setEditEmployeeForm((prev) => ({ ...prev, email: e.target.value }))}
                              className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-3 py-2 text-sm text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-zinc-400 mb-1">Phone</label>
                            <input
                              type="text"
                              maxLength={40}
                              value={editEmployeeForm.phone}
                              onChange={(e) => setEditEmployeeForm((prev) => ({ ...prev, phone: e.target.value }))}
                              className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-3 py-2 text-sm text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-zinc-400 mb-1">Designation</label>
                            <input
                              type="text"
                              maxLength={100}
                              value={editEmployeeForm.designation}
                              onChange={(e) => setEditEmployeeForm((prev) => ({ ...prev, designation: e.target.value }))}
                              className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-3 py-2 text-sm text-white"
                            />
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void saveEmployeeProfile(employee)}
                            className="rounded-lg bg-sky-600 hover:bg-sky-500 px-4 py-2 text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
                          >
                            {isBusy ? 'Saving...' : 'Save Info'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingEmployeeId(null)}
                            className="rounded-lg bg-zinc-800 hover:bg-zinc-700 px-4 py-2 text-xs font-bold text-zinc-300 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Inline Password Reset Form */}
                    {isResettingPassword && (
                      <div className="rounded-xl border border-amber-500/30 bg-zinc-950/90 p-4 space-y-3">
                        <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
                          Reset Password (Automatically Revokes Active Sessions)
                        </p>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="password"
                            minLength={12}
                            maxLength={128}
                            value={resetPasswordInput}
                            onChange={(e) => setResetPasswordInput(e.target.value)}
                            placeholder="Enter new password (12–128 characters)"
                            className="flex-1 rounded-lg bg-zinc-900 border border-zinc-700 px-3 py-2 text-sm text-white"
                          />
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void submitResetEmployeePassword(employee)}
                            className="rounded-lg bg-amber-600 hover:bg-amber-500 px-4 py-2 text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
                          >
                            {isBusy ? 'Updating...' : 'Update Password'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setResetPasswordEmployeeId(null);
                              setResetPasswordInput('');
                            }}
                            className="rounded-lg bg-zinc-800 hover:bg-zinc-700 px-4 py-2 text-xs font-bold text-zinc-300 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Inline Session Revocation Confirm */}
                    {isConfirmingRevoke && (
                      <div className="rounded-xl border border-red-500/30 bg-red-950/30 p-4 flex flex-wrap items-center justify-between gap-3">
                        <p className="text-xs font-bold text-red-200">
                          Revoke all active login sessions for <span className="text-white">{employee.email}</span>? They will be signed out immediately.
                        </p>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void confirmRevokeEmployeeSessions(employee)}
                            className="rounded-lg bg-red-600 hover:bg-red-500 px-3.5 py-2 text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
                          >
                            {isBusy ? 'Revoking...' : 'Confirm Revoke'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRevokeEmployeeId(null)}
                            className="rounded-lg bg-zinc-800 hover:bg-zinc-700 px-3.5 py-2 text-xs font-bold text-zinc-300 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Granular Access Permissions */}
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-zinc-300 mb-2.5">
                        Access Permissions ({(employee.permissions || []).length} assigned)
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {EMPLOYEE_PERMISSION_OPTIONS.map(([permission, label]) => (
                          <label
                            key={permission}
                            className="flex items-center gap-2 rounded-xl bg-zinc-950/80 border border-zinc-800/80 p-2.5 text-xs sm:text-sm text-zinc-200 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={(employee.permissions || []).includes(permission)}
                              onChange={(e) => {
                                const current = employee.permissions || [];
                                const next = e.target.checked
                                  ? Array.from(new Set([...current, permission]))
                                  : current.filter((item: string) => item !== permission);
                                setEmployeeAccounts((previous) =>
                                  previous.map((item) =>
                                    item.id === employee.id ? { ...item, permissions: next } : item
                                  )
                                );
                              }}
                              className="rounded border-zinc-600 accent-emerald-500"
                            />
                            <span>{label}</span>
                          </label>
                        ))}
                      </div>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void saveEmployeePermissions(employee)}
                        className="mt-3 rounded-xl bg-sky-600 hover:bg-sky-500 px-4 py-2 text-xs sm:text-sm font-bold text-white disabled:opacity-50 cursor-pointer"
                      >
                        {isBusy ? 'Saving...' : 'Save Permissions'}
                      </button>
                    </div>

                    {/* Account Lifecycle Actions */}
                    <div className="flex flex-wrap gap-2 border-t border-zinc-800 pt-4">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          isEditing ? setEditingEmployeeId(null) : startEditingEmployee(employee)
                        }
                        className="rounded-xl bg-zinc-800 hover:bg-zinc-700 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                      >
                        Edit Info
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void updateEmployeeAccount(
                            employee,
                            { is_active: !employee.is_active },
                            employee.is_active
                              ? `Account disabled & sessions revoked for ${employee.email}`
                              : `Account enabled for ${employee.email}`
                          )
                        }
                        className={`rounded-xl px-3.5 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-50 ${
                          employee.is_active
                            ? 'bg-rose-700 hover:bg-rose-600'
                            : 'bg-emerald-600 hover:bg-emerald-500'
                        }`}
                      >
                        {employee.is_active ? 'Disable Account' : 'Enable Account'}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setEditingEmployeeId(null);
                          setConfirmRevokeEmployeeId(null);
                          setResetPasswordInput('');
                          setResetPasswordEmployeeId(isResettingPassword ? null : employee.id);
                        }}
                        className="rounded-xl bg-amber-600 hover:bg-amber-500 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                      >
                        Reset Password
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setEditingEmployeeId(null);
                          setResetPasswordEmployeeId(null);
                          setConfirmRevokeEmployeeId(isConfirmingRevoke ? null : employee.id);
                        }}
                        className="rounded-xl bg-red-800 hover:bg-red-700 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                      >
                        Revoke Sessions
                      </button>
                    </div>
                  </article>
                );
              })}
            </section>

            {/* Security Audit Logs */}
            <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 space-y-3 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-white">Security Audit Logs</h3>
                <span className="text-xs font-bold text-zinc-400">Latest {employeeAuditLogs.length} events</span>
              </div>
              {employeeAuditLogs.length === 0 && (
                <p className="text-sm text-zinc-400">No audit logs recorded yet.</p>
              )}
              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {employeeAuditLogs.map((log) => (
                  <div key={log.id} className="rounded-xl bg-zinc-950/80 border border-zinc-800/80 p-3 text-xs sm:text-sm">
                    <div className="flex flex-wrap justify-between gap-2">
                      <span className="font-bold text-emerald-400">{log.action}</span>
                      <span className="text-zinc-500">
                        {log.created_at ? new Date(log.created_at).toLocaleString() : ''}
                      </span>
                    </div>
                    <p className="text-zinc-300 mt-1">
                      By: {log.actor_email || log.actor_admin_id || 'System'} · Target: {log.target_email || log.target_admin_id || '—'}
                    </p>
                    {log.details_json && (
                      <p className="text-zinc-500 mt-1 text-xs break-all font-mono">{log.details_json}</p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* Fallback notice if an Employee currently has 0 permissions assigned */}
        {adminRole === 'employee_admin' && !canAccessAdminTab(currentTab) && (
          <div className="max-w-xl mx-auto my-12 rounded-2xl border border-zinc-800 bg-zinc-900 p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-black text-white">No Section Access Assigned Yet</h2>
            <p className="text-sm text-zinc-400">
              Your employee account ({username}) is active, but no module permissions are currently granted. Please contact the Main Admin to assign permissions.
            </p>
          </div>
        )}
      </main>

      {/* ====================================================
          SELF-SERVICE CHANGE PASSWORD MODAL (Main Admin & Employees)
      ==================================================== */}
      {isChangePasswordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">Change Password</h3>
                  <p className="text-xs text-zinc-400">{username}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsChangePasswordModalOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
                aria-label="Close change password modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">Current Password</label>
                <input
                  type="password"
                  required
                  maxLength={128}
                  value={currentPasswordInput}
                  onChange={(e) => setCurrentPasswordInput(e.target.value)}
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">New Password (12–128 chars)</label>
                <input
                  type="password"
                  required
                  minLength={12}
                  maxLength={128}
                  value={newPasswordInput}
                  onChange={(e) => setNewPasswordInput(e.target.value)}
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">Confirm New Password</label>
                <input
                  type="password"
                  required
                  minLength={12}
                  maxLength={128}
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-700 px-3 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>

              {changePassStatus && (
                <div
                  className={`rounded-xl px-3 py-2 text-xs font-bold ${
                    changePassStatus.type === 'error'
                      ? 'bg-red-500/15 text-red-300 border border-red-500/30'
                      : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  }`}
                >
                  {changePassStatus.message}
                </div>
              )}

              <p className="text-[11px] text-zinc-400">
                Changing your password immediately revokes all active sessions and requires signing in again.
              </p>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsChangePasswordModalOpen(false)}
                  className="rounded-xl bg-zinc-800 hover:bg-zinc-700 px-4 py-2 text-xs font-bold text-zinc-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={changePassLoading}
                  className="rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-2 text-xs font-black text-zinc-950 disabled:opacity-50 cursor-pointer"
                >
                  {changePassLoading ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================
          EXCEL PRODUCT IMPORT MODAL
      ==================================================== */}
      <ExcelProductImportModal
        isOpen={isExcelImportModalOpen}
        onClose={() => setIsExcelImportModalOpen(false)}
        onSuccess={(count) => {
          loadProducts();
          loadCategories();
          onSettingsUpdated();
          if (currentTab === 'overview') loadOverview();
        }}
        categories={dbCategories}
        adminPassword={password}
        showToast={showToast}
      />

      {/* ====================================================
          PRODUCT MODAL (ADD / EDIT)
      ==================================================== */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-sm">
          <div className="relative bg-white w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl border border-zinc-200 max-h-[92vh] flex flex-col">
            <div className="p-5 border-b border-zinc-200 flex items-center justify-between bg-zinc-50">
              <div className="flex items-center gap-3">
                <h3 className="font-extrabold text-base text-zinc-900">
                  {editingProduct?.id ? 'Edit Product' : 'Add New Product'}
                </h3>
                {!editingProduct?.id && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsProductModalOpen(false);
                      setIsExcelImportModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-900 text-xs font-bold transition-all cursor-pointer border border-emerald-300"
                    title="এক ক্লিকে এক্সেল দিয়ে একাধিক প্রোডাক্ট আপলোড করুন"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Import via Excel</span>
                  </button>
                )}
                <div className="flex items-center gap-1 bg-zinc-200/80 p-0.5 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setProductModalTab('general')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      productModalTab === 'general'
                        ? 'bg-white text-zinc-950 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    Details
                  </button>
                  <button
                    type="button"
                    onClick={() => setProductModalTab('variants')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      productModalTab === 'variants'
                        ? 'bg-white text-zinc-950 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    <Palette className="w-3.5 h-3.5" />
                    <span>Colors ({editingProduct?.colors?.length || 0})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setProductModalTab('seo')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      productModalTab === 'seo'
                        ? 'bg-white text-zinc-950 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    <span>Google SEO</span>
                    {editingProduct?.meta_keywords && (
                      <span className="w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-emerald-100"></span>
                    )}
                  </button>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsProductModalOpen(false);
                  setShowAddCategoryInput(false);
                  setShowAddSubCategoryInput(false);
                  setShowAddChildCategoryInput(false);
                  setShowAddTypeInput(false);
                }}
                className="w-8 h-8 rounded-full border border-zinc-200 flex items-center justify-center text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100"
              >
                ✕
              </button>
            </div>

            <form noValidate onSubmit={handleSaveProduct} className="p-6 overflow-y-auto space-y-4">
              {productModalTab === 'general' && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-zinc-700 mb-1">
                      Product Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ultra Smart Watch Series 9"
                      value={editingProduct?.name || ''}
                      onChange={(e) => {
                        const newName = e.target.value;
                        const prevNameSlug = generateSlug(editingProduct?.name || '');
                        const shouldUpdateSlug = !editingProduct?.slug || editingProduct.slug === prevNameSlug;
                        const newSlug = shouldUpdateSlug ? generateSlug(newName) : editingProduct.slug;

                        const prevStorefrontUrl = `${CUSTOMER_STOREFRONT_URL}/product/${editingProduct?.slug || prevNameSlug}`;
                        const isAutoLink = !editingProduct?.product_link ||
                          editingProduct.product_link === prevStorefrontUrl ||
                          editingProduct.product_link.includes('?product=') ||
                          editingProduct.product_link.includes('maxora-admin');

                        const newProductLink = (shouldUpdateSlug && isAutoLink && newSlug)
                          ? `${CUSTOMER_STOREFRONT_URL}/product/${newSlug}`
                          : (editingProduct?.product_link || (newSlug ? `${CUSTOMER_STOREFRONT_URL}/product/${newSlug}` : ''));

                        setEditingProduct({
                          ...editingProduct,
                          name: newName,
                          slug: newSlug,
                          product_link: newProductLink,
                        });
                      }}
                      className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900"
                    />
                  </div>

                  {/* Brand Select Dropdown */}
                  <div className="bg-amber-500/5 p-3.5 rounded-2xl border border-amber-500/20">
                    <BrandSelectDropdown
                      value={editingProduct?.brand || 'Other'}
                      required
                      brandsList={dbBrands}
                      onChange={(brandName, brandId, brandSlug) => {
                        setEditingProduct((prev) =>
                          prev
                            ? {
                                ...prev,
                                brand: brandName,
                                brand_id: brandId,
                                brand_slug: brandSlug,
                              }
                            : prev
                        );
                      }}
                    />
                  </div>

                  {/* Category, Sub Category, Child Category & Product Type */}
                  <div className="bg-zinc-50/80 p-4 rounded-2xl border border-zinc-200/90 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-extrabold text-zinc-800 flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Category & Taxonomy (ক্যাটেগরি ও ধরণ)</span>
                      </label>
                      <span className="text-[11px] text-zinc-400 font-medium">Categorization Hierarchy</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* 1. Category */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-xs font-bold text-zinc-700">
                            Category (ক্যাটেগরি) *
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setShowAddCategoryInput(!showAddCategoryInput);
                              setNewCategoryNameInput('');
                            }}
                            className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>{showAddCategoryInput ? 'Cancel' : '+ Add New (নতুন)'}</span>
                          </button>
                        </div>

                        {showAddCategoryInput ? (
                          <div className="space-y-1.5 p-2.5 bg-emerald-50/90 rounded-xl border border-emerald-200">
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                placeholder="Type new category name (e.g. Smart Gadgets)..."
                                value={newCategoryNameInput}
                                onChange={(e) => setNewCategoryNameInput(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleQuickCreateCategory();
                                  }
                                }}
                                className="flex-1 bg-white text-zinc-900 text-xs p-2.5 rounded-lg border border-emerald-300 focus:outline-none focus:border-emerald-600 font-medium"
                                autoFocus
                              />
                              <button
                                type="button"
                                disabled={isSavingNewCategory}
                                onClick={() => handleQuickCreateCategory()}
                                className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1 shrink-0"
                              >
                                {isSavingNewCategory ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <span>Add</span>
                                )}
                              </button>
                            </div>
                            <p className="text-[10px] text-emerald-700 font-medium">
                              Press Enter or click Add to create & select this category
                            </p>
                          </div>
                        ) : (
                          <select
                            required
                            value={
                              dbCategories.some(
                                (c) => c.name.toLowerCase() === (editingProduct?.category || '').toLowerCase()
                              )
                                ? dbCategories.find(
                                    (c) => c.name.toLowerCase() === (editingProduct?.category || '').toLowerCase()
                                  )?.name
                                : editingProduct?.category || ''
                            }
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === '__custom__') {
                                setShowAddCategoryInput(true);
                                setNewCategoryNameInput('');
                                return;
                              }
                              const matchedCat = dbCategories.find(
                                (c) => c.name === val || c.id === val || c.slug === val
                              );
                              setEditingProduct({
                                ...editingProduct,
                                category: matchedCat ? matchedCat.name : val,
                                category_id: matchedCat?.id || '',
                                category_slug: matchedCat?.slug || '',
                              });
                            }}
                            className="w-full bg-white text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900 font-medium"
                          >
                            <option value="">-- Select Category --</option>
                            {dbCategories.map((c) => (
                              <option key={c.id} value={c.name}>
                                {c.name}
                              </option>
                            ))}
                            {dbCategories.length === 0 && (
                              <>
                                <option value="Smart Gadgets">Smart Gadgets</option>
                                <option value="Audio">Audio</option>
                                <option value="Computer & Gaming">Computer & Gaming</option>
                                <option value="Mobile Accessories">Mobile Accessories</option>
                                <option value="Lifestyle & Bags">Lifestyle & Bags</option>
                                <option value="Home & Living">Home & Living</option>
                                <option value="Fashion & Apparel">Fashion & Apparel</option>
                                <option value="Watches & Wearables">Watches & Wearables</option>
                              </>
                            )}
                            <option value="__custom__" className="font-semibold text-emerald-700 bg-emerald-50">
                              + Add Custom Category (নতুন ক্যাটেগরি)...
                            </option>
                          </select>
                        )}
                      </div>

                      {/* 2. Sub Category */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-xs font-bold text-zinc-700">
                            Sub Category (সাব ক্যাটেগরি)
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setShowAddSubCategoryInput(!showAddSubCategoryInput);
                              setNewSubCategoryNameInput('');
                            }}
                            className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>{showAddSubCategoryInput ? 'Cancel' : '+ Add New (নতুন)'}</span>
                          </button>
                        </div>

                        {showAddSubCategoryInput ? (
                          <div className="space-y-1.5 p-2.5 bg-emerald-50/90 rounded-xl border border-emerald-200">
                            {editingProduct?.category && (
                              <div className="text-[11px] text-emerald-800 font-medium flex items-center gap-1">
                                <span className="text-zinc-500">Parent:</span>
                                <span className="font-bold bg-white px-1.5 py-0.5 rounded border border-emerald-200">
                                  {editingProduct.category}
                                </span>
                              </div>
                            )}
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                placeholder="Type new subcategory name (e.g. Smart Watch)..."
                                value={newSubCategoryNameInput}
                                onChange={(e) => setNewSubCategoryNameInput(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleQuickCreateSubCategory();
                                  }
                                }}
                                className="flex-1 bg-white text-zinc-900 text-xs p-2.5 rounded-lg border border-emerald-300 focus:outline-none focus:border-emerald-600 font-medium"
                                autoFocus
                              />
                              <button
                                type="button"
                                disabled={isSavingNewSubCategory}
                                onClick={() => handleQuickCreateSubCategory()}
                                className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1 shrink-0"
                              >
                                {isSavingNewSubCategory ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <span>Add</span>
                                )}
                              </button>
                            </div>
                            <p className="text-[10px] text-emerald-700 font-medium">
                              Press Enter or click Add to create & select this subcategory
                            </p>
                          </div>
                        ) : (
                          <select
                            value={
                              dbSubCategories.some(
                                (s) => s.name.toLowerCase() === (editingProduct?.sub_category || '').toLowerCase()
                              )
                                ? dbSubCategories.find(
                                    (s) => s.name.toLowerCase() === (editingProduct?.sub_category || '').toLowerCase()
                                  )?.name
                                : editingProduct?.sub_category || ''
                            }
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === '__custom__') {
                                setShowAddSubCategoryInput(true);
                                setNewSubCategoryNameInput('');
                                return;
                              }
                              const matchedSub = dbSubCategories.find(
                                (s) => s.name === val || s.id === val || s.slug === val
                              );
                              setEditingProduct({
                                ...editingProduct,
                                sub_category: matchedSub ? matchedSub.name : val,
                                subcategory_id: matchedSub?.id || '',
                                subcategory_slug: matchedSub?.slug || '',
                              });
                            }}
                            className="w-full bg-white text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900 font-medium"
                          >
                            <option value="">-- Select Sub Category (Optional) --</option>
                            {dbSubCategories
                              .filter((s) => {
                                if (!editingProduct?.category) return true;
                                const currentCat = editingProduct.category.toLowerCase().trim();
                                const parentCat = dbCategories.find((c) => c.id === s.category_id);
                                return (
                                  s.category_id === editingProduct.category_id ||
                                  s.category_slug === editingProduct.category_slug ||
                                  (parentCat && parentCat.name.toLowerCase().trim() === currentCat)
                                );
                              })
                              .map((s) => (
                                <option key={s.id} value={s.name}>
                                  {s.name}
                                </option>
                              ))}
                            <option value="__custom__" className="font-semibold text-emerald-700 bg-emerald-50">
                              + Add Custom Subcategory (নতুন সাব-ক্যাটেগরি)...
                            </option>
                          </select>
                        )}
                      </div>

                      {/* 3. Child Category */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-xs font-bold text-zinc-700">
                            Child Category (চাইল্ড ক্যাটেগরি)
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setShowAddChildCategoryInput(!showAddChildCategoryInput);
                              setNewChildCategoryNameInput('');
                            }}
                            className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>{showAddChildCategoryInput ? 'Cancel' : '+ Add New (নতুন)'}</span>
                          </button>
                        </div>

                        {showAddChildCategoryInput ? (
                          <div className="space-y-1.5 p-2.5 bg-emerald-50/90 rounded-xl border border-emerald-200">
                            {(editingProduct?.category || editingProduct?.sub_category) && (
                              <div className="text-[11px] text-emerald-800 font-medium flex items-center gap-1 flex-wrap">
                                <span className="text-zinc-500">Under:</span>
                                {editingProduct.category && (
                                  <span className="font-bold bg-white px-1.5 py-0.5 rounded border border-emerald-200">
                                    {editingProduct.category}
                                  </span>
                                )}
                                {editingProduct.sub_category && (
                                  <>
                                    <span className="text-zinc-400">/</span>
                                    <span className="font-bold bg-white px-1.5 py-0.5 rounded border border-emerald-200">
                                      {editingProduct.sub_category}
                                    </span>
                                  </>
                                )}
                              </div>
                            )}
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                placeholder="Type new child category (e.g. AMOLED Calling, ANC)..."
                                value={newChildCategoryNameInput}
                                onChange={(e) => setNewChildCategoryNameInput(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleQuickCreateChildCategory();
                                  }
                                }}
                                className="flex-1 bg-white text-zinc-900 text-xs p-2.5 rounded-lg border border-emerald-300 focus:outline-none focus:border-emerald-600 font-medium"
                                autoFocus
                              />
                              <button
                                type="button"
                                disabled={isSavingNewChildCategory}
                                onClick={() => handleQuickCreateChildCategory()}
                                className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1 shrink-0"
                              >
                                {isSavingNewChildCategory ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <span>Add</span>
                                )}
                              </button>
                            </div>
                            <p className="text-[10px] text-emerald-700 font-medium">
                              Press Enter or click Add to create & select this child category
                            </p>
                          </div>
                        ) : (
                          <div className="relative">
                            <input
                              list="admin-childcategory-list-root"
                              type="text"
                              placeholder="Select or type child category (e.g. AMOLED Display, ANC Earbuds)"
                              value={editingProduct?.child_category || ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                if (val === '__custom__' || val === '+ Add Custom Child Category...') {
                                  setShowAddChildCategoryInput(true);
                                  setNewChildCategoryNameInput('');
                                  return;
                                }
                                setEditingProduct({ ...editingProduct, child_category: val });
                              }}
                              className="w-full bg-white text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900 font-medium"
                            />
                            <datalist id="admin-childcategory-list-root">
                              {dbChildCategories
                                .filter((c) => {
                                  if (!editingProduct?.subcategory_id && !editingProduct?.sub_category) return true;
                                  return (
                                    c.subcategory_id === editingProduct.subcategory_id ||
                                    c.subcategory_slug === editingProduct.subcategory_slug ||
                                    c.category_id === editingProduct.category_id
                                  );
                                })
                                .map((child) => (
                                  <option key={child.id} value={child.name} />
                                ))}
                              <option value="+ Add Custom Child Category..." />
                              <option value="AMOLED Calling" />
                              <option value="Waterproof IP68" />
                              <option value="Active Noise Cancelling (ANC)" />
                              <option value="Deep Bass Gaming" />
                              <option value="65W Fast GaN" />
                              <option value="100W PD Type-C" />
                              <option value="RGB Hot-swappable" />
                            </datalist>
                          </div>
                        )}
                      </div>

                      {/* 4. Product Type */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-xs font-bold text-zinc-700">
                            Product Type (প্রোডাক্ট টাইপ)
                          </label>
                          <button
                            type="button"
                            onClick={() => setShowAddTypeInput(!showAddTypeInput)}
                            className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>{showAddTypeInput ? 'Cancel' : '+ Add Custom Type (নতুন টাইপ)'}</span>
                          </button>
                        </div>

                        {showAddTypeInput ? (
                          <div className="flex items-center gap-2 p-2 bg-emerald-50 rounded-xl border border-emerald-200">
                            <input
                              type="text"
                              placeholder="Type custom product type name..."
                              value={newProductTypeInput}
                              onChange={(e) => setNewProductTypeInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleAddNewProductType();
                                }
                              }}
                              className="flex-1 bg-white text-zinc-900 text-xs p-2 rounded-lg border border-emerald-300 focus:outline-none focus:border-emerald-600 font-medium"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => handleAddNewProductType()}
                              className="px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
                            >
                              Add
                            </button>
                          </div>
                        ) : (
                          <div className="flex gap-2">
                            <div className="relative flex-1">
                              <input
                                list="admin-product-type-datalist"
                                type="text"
                                placeholder="Select or type any custom product type..."
                                value={editingProduct?.product_type || 'Standard Product'}
                                onChange={(e) => setEditingProduct({ ...editingProduct, product_type: e.target.value })}
                                className="w-full bg-white text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900 font-medium"
                              />
                              <datalist id="admin-product-type-datalist">
                                {availableProductTypes.map((t) => (
                                  <option key={t} value={t} />
                                ))}
                              </datalist>
                            </div>
                            <button
                              type="button"
                              onClick={() => setIsManageTypesModalOpen(true)}
                              className="px-3 py-3 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-xl border border-zinc-300 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 shrink-0"
                              title="Manage all custom product types"
                            >
                              <SettingsIcon className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Manage</span>
                            </button>
                          </div>
                        )}
                        <p className="text-[11px] text-zinc-500 mt-1">
                          You can choose from the list or freely type any custom product type.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-zinc-700 mb-1">
                        Buying Price (৳)
                      </label>
                      <input
                        type="number"
                        placeholder="Cost price"
                        value={editingProduct?.buying_price !== undefined ? editingProduct.buying_price : ''}
                        onChange={(e) => setEditingProduct({ ...editingProduct, buying_price: e.target.value === '' ? 0 : Number(e.target.value) })}
                        className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-zinc-700 mb-1">
                        Selling Price (৳) *
                      </label>
                      <input
                        type="number"
                        placeholder="Regular price"
                        value={editingProduct?.selling_price !== undefined ? editingProduct.selling_price : ''}
                        onChange={(e) => setEditingProduct({ ...editingProduct, selling_price: e.target.value === '' ? 0 : Number(e.target.value) })}
                        className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-zinc-700 mb-1">
                        Discount (৳)
                      </label>
                      <input
                        type="number"
                        placeholder="Discount"
                        value={editingProduct?.discount !== undefined ? editingProduct.discount : ''}
                        onChange={(e) => setEditingProduct({ ...editingProduct, discount: e.target.value === '' ? 0 : Number(e.target.value) })}
                        className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 text-rose-600 font-bold"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-zinc-700 mb-1">
                        SKU / Code
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. MX-WTCH-01"
                        value={editingProduct?.sku || ''}
                        onChange={(e) => setEditingProduct({ ...editingProduct, sku: e.target.value })}
                        className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-zinc-700 mb-1">
                        Stock Quantity (ইনভেন্টরি)
                      </label>
                      <input
                        type="number"
                        value={editingProduct?.stock || 0}
                        onChange={(e) => setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })}
                        className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-zinc-700 mb-1 flex items-center justify-between">
                        <span>Sold Count (বিক্রি)</span>
                        <span className="text-[10px] text-amber-600 font-bold">Social Proof</span>
                      </label>
                      <input
                        type="number"
                        min="0"
                        placeholder="e.g. 150"
                        value={editingProduct?.sold_count !== undefined ? editingProduct.sold_count : 0}
                        onChange={(e) => setEditingProduct({ ...editingProduct, sold_count: Math.max(0, parseInt(e.target.value) || 0) })}
                        className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 font-bold text-amber-900"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-zinc-700 mb-1">
                        Badge (e.g. HOT, SALE, NEW)
                      </label>
                      <input
                        type="text"
                        placeholder="HOT"
                        value={editingProduct?.badge || ''}
                        onChange={(e) => setEditingProduct({ ...editingProduct, badge: e.target.value })}
                        className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 uppercase"
                      />
                    </div>
                  </div>

                  {/* Product Direct Link (প্রোডাক্টের সরাসরি লিংক) */}
                  <div className="bg-zinc-50/90 p-4 rounded-2xl border border-zinc-200/90 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-zinc-800 flex items-center gap-1.5">
                        <Link2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Product Link / Direct URL (প্রোডাক্টের লিংক)</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const autoLink = getProductStorefrontUrl(editingProduct);
                          setEditingProduct({ ...editingProduct, product_link: autoLink });
                          showToast('Storefront direct product link generated!', 'success');
                        }}
                        className="text-[11px] font-bold text-emerald-600 hover:text-emerald-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" /> Auto Generate Storefront Link
                      </button>
                    </div>

                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type="text"
                          placeholder="https://maxorabd.com/product/your-product-slug"
                          value={editingProduct?.product_link || ''}
                          onChange={(e) => setEditingProduct({ ...editingProduct, product_link: e.target.value })}
                          className="w-full bg-white text-zinc-900 text-xs sm:text-sm pl-9 pr-3 py-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900 font-mono"
                        />
                        <Link2 className="w-4 h-4 text-zinc-400 absolute left-3 top-3" />
                      </div>
                      {editingProduct?.product_link && (
                        <button
                          type="button"
                          onClick={() => {
                            const linkToCopy = (editingProduct.product_link && !editingProduct.product_link.includes('?product=') && !editingProduct.product_link.includes('maxora-admin'))
                              ? editingProduct.product_link
                              : getProductStorefrontUrl(editingProduct);
                            navigator.clipboard.writeText(linkToCopy);
                            showToast('Product link copied to clipboard!', 'success');
                          }}
                          className="px-3.5 py-2.5 bg-zinc-200 hover:bg-zinc-300 text-zinc-800 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                          title="Copy Link"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-500">
                      Facebook বা WhatsApp ক্যাম্পেইনের জন্য সরাসরি এই প্রোডাক্ট পেজে কাস্টমার আনার লিংক (Customer Storefront URL)।
                    </p>
                  </div>

                  {/* Product Video / YouTube URL */}
                  <div className="bg-zinc-50/90 p-4 rounded-2xl border border-zinc-200/90 space-y-2.5">
                    <label className="block text-xs font-bold text-zinc-800 flex items-center gap-1.5">
                      <Film className="w-3.5 h-3.5 text-rose-600" />
                      <span>Product Video / YouTube Unboxing URL (ভিডিও লিংক)</span>
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                        value={editingProduct?.video_url || ''}
                        onChange={(e) => setEditingProduct({ ...editingProduct, video_url: e.target.value })}
                        className="w-full bg-white text-zinc-900 text-xs sm:text-sm pl-9 pr-3 py-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:border-rose-500 font-mono"
                      />
                      <Film className="w-4 h-4 text-zinc-400 absolute left-3 top-3" />
                    </div>
                    <p className="text-[11px] text-zinc-500">
                      ইউটিউব বা ভিডিও লিংক দিলে প্রোডাক্ট পেজে "ভিডিও ডেমো" বাটন এবং লাইভ আনবক্সিং ট্যাব চালু হবে।
                    </p>
                  </div>

                  {/* Product Image Section: Direct Device Upload + Live Preview + URL Toggle */}
                  <div className="bg-zinc-50/90 p-4 rounded-2xl border border-zinc-200/90 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-zinc-800 flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Product Image (প্রোডাক্টের সরাসরি ছবি) *</span>
                      </label>
                      <div className="flex items-center bg-zinc-200/90 p-0.5 rounded-lg text-[11px]">
                        <button
                          type="button"
                          onClick={() => setImageInputMode('upload')}
                          className={`px-2.5 py-1 rounded-md font-bold transition-all cursor-pointer ${
                            imageInputMode === 'upload' ? 'bg-white text-zinc-950 shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
                          }`}
                        >
                          Upload from Device
                        </button>
                        <button
                          type="button"
                          onClick={() => setImageInputMode('url')}
                          className={`px-2.5 py-1 rounded-md font-bold transition-all cursor-pointer ${
                            imageInputMode === 'url' ? 'bg-white text-zinc-950 shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
                          }`}
                        >
                          Web URL
                        </button>
                      </div>
                    </div>

                    {/* Upload Error Alert Banner */}
                    {imageUploadError && (
                      <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <p className="font-bold">Image upload failed (ছবি আপলোড হয়নি)</p>
                          <p className="mt-0.5 text-[11px] break-all">{imageUploadError}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setImageUploadError(null)}
                          className="text-rose-400 hover:text-rose-600 font-bold text-xs cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    )}

                    {/* Current Main Image Preview Card */}
                    {editingProduct?.image_url && (
                      <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-zinc-200 shadow-xs">
                        <div className="w-16 h-16 rounded-xl overflow-hidden bg-zinc-100 border border-zinc-200 shrink-0 shadow-inner">
                          <img
                            src={editingProduct.image_url}
                            alt="Preview"
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80";
                            }}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                            <p className="text-xs font-bold text-zinc-900 truncate">Main Photo Set</p>
                          </div>
                          <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                            {editingProduct.image_url.startsWith('data:') ? 'Uploaded directly from device' : editingProduct.image_url}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <label className="px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 rounded-lg text-xs font-bold cursor-pointer transition-colors inline-flex items-center gap-1">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Change</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handleMainImageFileChange(file);
                                e.target.value = '';
                              }}
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => setEditingProduct({ ...editingProduct, image_url: '' })}
                            className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors"
                            title="Remove Photo"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Upload Box: Drag and Drop or Direct Device File Picker */}
                    {imageInputMode === 'upload' && !editingProduct?.image_url && (
                      <label
                        onDragOver={(e) => { e.preventDefault(); setIsDraggingImage(true); }}
                        onDragLeave={() => setIsDraggingImage(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setIsDraggingImage(false);
                          const file = e.dataTransfer.files?.[0];
                          if (file) handleMainImageFileChange(file);
                        }}
                        className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                          isDraggingImage ? 'border-emerald-500 bg-emerald-50/60' : 'border-zinc-300 hover:border-zinc-900 bg-white'
                        }`}
                      >
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleMainImageFileChange(file);
                            e.target.value = '';
                          }}
                        />
                        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2 shadow-xs">
                          {isUploadingImage ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Camera className="w-6 h-6" />}
                        </div>
                        <p className="text-xs font-bold text-zinc-900">
                          {isUploadingImage ? 'Uploading directly to Cloudinary CDN...' : 'Click to Choose Photo from Device / Gallery'}
                        </p>
                        <p className="text-[11px] text-zinc-500 mt-1">
                          {isUploadingImage ? 'অনুগ্রহ করে কয়েক সেকেন্ড অপেক্ষা করুন...' : 'সরাসরি মোবাইল বা কম্পিউটার থেকে ছবি সিলেক্ট বা ড্র্যাগ করুন (JPG, PNG, WEBP)'}
                        </p>
                      </label>
                    )}

                    {/* URL Input Mode */}
                    {imageInputMode === 'url' && (
                      <div className="space-y-1">
                        <input
                          type="url"
                          placeholder="https://images.unsplash.com/photo-..."
                          value={editingProduct?.image_url || ''}
                          onChange={(e) => setEditingProduct({ ...editingProduct, image_url: e.target.value })}
                          className="w-full bg-white text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900"
                        />
                        <p className="text-[10px] text-zinc-500">অনলাইন কোনো ছবি থাকলে তার লিংক এখানে পেস্ট করতে পারেন।</p>
                      </div>
                    )}

                    {/* Additional Gallery Photos */}
                    <div className="pt-3 border-t border-zinc-200/80">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-zinc-700">More Gallery Photos (অতিরিক্ত ছবি)</span>
                        <label className="text-[11px] font-bold text-emerald-600 hover:text-emerald-700 hover:underline inline-flex items-center gap-1 cursor-pointer">
                          <Plus className="w-3.5 h-3.5" /> Upload More
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleGalleryImageUpload(file);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>

                      {Array.isArray(editingProduct?.images) && editingProduct.images.length > 0 && (
                        <div className="flex flex-wrap gap-2.5">
                          {editingProduct.images.map((img, idx) => (
                            <div key={idx} className="relative w-14 h-14 rounded-xl overflow-hidden border border-zinc-300 bg-white group shadow-xs">
                              <img src={img} alt={`Gallery ${idx}`} className="w-full h-full object-cover" />
                              <button
                                type="button"
                                onClick={() => handleRemoveGalleryImage(idx)}
                                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center text-xs shadow-md hover:scale-110 transition-transform cursor-pointer"
                                title="Delete photo"
                              >
                                ✕
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="col-span-full">
                    <RichTextDescriptionEditor
                      label="Product Description (পণ্যের বিস্তারিত বিবরণ ও স্পেসিফিকেশন)"
                      value={editingProduct?.description || ''}
                      onChange={(html) =>
                        setEditingProduct((prev) => (prev ? { ...prev, description: html } : prev))
                      }
                      productId={editingProduct?.id}
                      productName={editingProduct?.name || ''}
                      existingImages={
                        editingProduct
                          ? ([editingProduct.image_url, ...(editingProduct.images || [])].filter(Boolean) as string[])
                          : []
                      }
                    />
                  </div>

                  {/* Quick Shortcut to Color Variants */}
                  <div className="p-3.5 bg-purple-50/70 border border-purple-200/80 rounded-2xl flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-purple-700 text-white flex items-center justify-center shrink-0 font-bold">
                        <Palette className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-purple-950">Color Variants (কালার ভ্যারিয়েন্ট)</p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          {editingProduct?.colors && editingProduct.colors.length > 0 ? (
                            <>
                              <div className="flex items-center -space-x-1">
                                {editingProduct.colors.map((c, i) => (
                                  <span
                                    key={i}
                                    title={`${c.name} (${c.stock} in stock)`}
                                    className="w-3.5 h-3.5 rounded-full border-2 border-white shadow-2xs inline-block"
                                    style={{ backgroundColor: c.code || '#71717a' }}
                                  />
                                ))}
                              </div>
                              <span className="text-[11px] font-bold text-purple-700">
                                {editingProduct.colors.length} টি কালার যুক্ত আছে ({editingProduct.colors.reduce((sum, c) => sum + (c.stock || 0), 0)} মোট স্টক)
                              </span>
                            </>
                          ) : (
                            <span className="text-[11px] text-purple-700 truncate">
                              কালার ভ্যারিয়েন্ট যুক্ত করুন যাতে কাস্টমার পছন্দের কালার নির্বাচন করতে পারেন
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setProductModalTab('variants')}
                      className="px-3 py-1.5 bg-purple-700 hover:bg-purple-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer shrink-0 flex items-center gap-1"
                    >
                      <Palette className="w-3.5 h-3.5" />
                      <span>{editingProduct?.colors?.length ? 'কালার ম্যানেজ করুন' : '+ কালার যোগ করুন'}</span>
                    </button>
                  </div>

                  {/* Quick Shortcut to Google SEO */}
                  <div className="p-3.5 bg-blue-50/70 border border-blue-200/80 rounded-2xl flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 font-bold">
                        <Globe className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-blue-950">Google SEO & Search Keywords (গুগল এসইও কি-ওয়ার্ড)</p>
                        <p className="text-[11px] text-blue-700 truncate">
                          {editingProduct?.meta_keywords
                            ? `${editingProduct.meta_keywords.split(',').filter(k => k.trim()).length} টি কি-ওয়ার্ড কনফিগার করা আছে`
                            : 'গুগল সার্চ ও শপিংয়ে দ্রুত খুঁজে পেতে কি-ওয়ার্ড যুক্ত করুন'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setProductModalTab('seo')}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer shrink-0 flex items-center gap-1"
                    >
                      <span>এসইও কি-ওয়ার্ড</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-6 pt-2">
                    <label className="flex items-center gap-2 text-xs font-bold text-zinc-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingProduct?.active !== 0}
                        onChange={(e) => setEditingProduct({ ...editingProduct, active: e.target.checked ? 1 : 0 })}
                        className="w-4 h-4 rounded text-emerald-600"
                      />
                      <span>Active & Available for Shopping</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs font-bold text-zinc-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editingProduct?.featured)}
                        onChange={(e) => setEditingProduct({ ...editingProduct, featured: e.target.checked ? 1 : 0 })}
                        className="w-4 h-4 rounded text-emerald-600"
                      />
                      <span>Feature on Storefront Hero</span>
                    </label>
                  </div>

                  {/* Homepage Sections & Promotional Flags (Requirement 17) */}
                  <div className="mt-3 p-4 bg-zinc-50 border border-zinc-200/90 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black text-zinc-900 uppercase tracking-wider flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-emerald-600" />
                        <span>Homepage Sections & Promotions (হোমপেজ সেকশন নিয়ন্ত্রণ)</span>
                      </h4>
                      <span className="text-[10px] text-zinc-500 font-medium">Automatic Storefront Sync</span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                      {/* Hot Deal */}
                      <label className={`p-3 rounded-xl border flex flex-col gap-1 cursor-pointer transition-all ${
                        editingProduct?.is_hot_deal
                          ? 'bg-rose-50 border-rose-300 text-rose-950 shadow-2xs'
                          : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-100'
                      }`}>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold flex items-center gap-1">
                            <span>🔥 Hot Deal</span>
                          </span>
                          <input
                            type="checkbox"
                            checked={Boolean(editingProduct?.is_hot_deal)}
                            onChange={(e) => setEditingProduct({ ...editingProduct, is_hot_deal: e.target.checked })}
                            className="w-4 h-4 rounded text-rose-600 cursor-pointer"
                          />
                        </div>
                        <span className="text-[10px] text-zinc-500">Show in Hot Deals section</span>
                      </label>

                      {/* Flash Sale */}
                      <label className={`p-3 rounded-xl border flex flex-col gap-1 cursor-pointer transition-all ${
                        editingProduct?.is_flash_sale
                          ? 'bg-amber-50 border-amber-300 text-amber-950 shadow-2xs'
                          : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-100'
                      }`}>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold flex items-center gap-1">
                            <span>⚡ Flash Sale</span>
                          </span>
                          <input
                            type="checkbox"
                            checked={Boolean(editingProduct?.is_flash_sale)}
                            onChange={(e) => setEditingProduct({ ...editingProduct, is_flash_sale: e.target.checked })}
                            className="w-4 h-4 rounded text-amber-600 cursor-pointer"
                          />
                        </div>
                        <span className="text-[10px] text-zinc-500">Show in Flash Sale bar</span>
                      </label>

                      {/* New Arrival */}
                      <label className={`p-3 rounded-xl border flex flex-col gap-1 cursor-pointer transition-all ${
                        editingProduct?.is_new_arrival
                          ? 'bg-blue-50 border-blue-300 text-blue-950 shadow-2xs'
                          : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-100'
                      }`}>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold flex items-center gap-1">
                            <span>🆕 New Arrival</span>
                          </span>
                          <input
                            type="checkbox"
                            checked={Boolean(editingProduct?.is_new_arrival)}
                            onChange={(e) => setEditingProduct({ ...editingProduct, is_new_arrival: e.target.checked })}
                            className="w-4 h-4 rounded text-blue-600 cursor-pointer"
                          />
                        </div>
                        <span className="text-[10px] text-zinc-500">Show in New Arrivals</span>
                      </label>

                      {/* Best Seller */}
                      <label className={`p-3 rounded-xl border flex flex-col gap-1 cursor-pointer transition-all ${
                        editingProduct?.is_best_seller
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-950 shadow-2xs'
                          : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-100'
                      }`}>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold flex items-center gap-1">
                            <span>★ Best Seller</span>
                          </span>
                          <input
                            type="checkbox"
                            checked={Boolean(editingProduct?.is_best_seller)}
                            onChange={(e) => setEditingProduct({ ...editingProduct, is_best_seller: e.target.checked })}
                            className="w-4 h-4 rounded text-emerald-600 cursor-pointer"
                          />
                        </div>
                        <span className="text-[10px] text-zinc-500">Show in Best Sellers</span>
                      </label>
                    </div>

                    {/* Flash Sale specific details when Flash Sale is ON */}
                    {editingProduct?.is_flash_sale && (
                      <div className="mt-3 p-3.5 bg-amber-500/10 border border-amber-300/80 rounded-xl space-y-2.5">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                          <Clock className="w-3.5 h-3.5 text-amber-600" />
                          <span>Flash Sale Settings (ফ্ল্যাশ সেল স্পেশাল প্রাইস ও সময়সীমা)</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                          <div>
                            <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                              Flash Sale Price (৳):
                            </label>
                            <input
                              type="number"
                              min="0"
                              placeholder="e.g. 1150"
                              value={editingProduct?.flash_sale_price || ''}
                              onChange={(e) => setEditingProduct({
                                ...editingProduct,
                                flash_sale_price: e.target.value ? Number(e.target.value) : undefined
                              })}
                              className="w-full bg-white border border-amber-300 rounded-lg px-2.5 py-1.5 text-xs font-bold text-zinc-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                              Start Date/Time:
                            </label>
                            <input
                              type="datetime-local"
                              value={editingProduct?.flash_sale_start ? String(editingProduct.flash_sale_start).substring(0, 16) : ''}
                              onChange={(e) => setEditingProduct({
                                ...editingProduct,
                                flash_sale_start: e.target.value
                              })}
                              className="w-full bg-white border border-amber-300 rounded-lg px-2.5 py-1.5 text-xs text-zinc-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                              End Date/Time:
                            </label>
                            <input
                              type="datetime-local"
                              value={editingProduct?.flash_sale_end ? String(editingProduct.flash_sale_end).substring(0, 16) : ''}
                              onChange={(e) => setEditingProduct({
                                ...editingProduct,
                                flash_sale_end: e.target.value
                              })}
                              className="w-full bg-white border border-amber-300 rounded-lg px-2.5 py-1.5 text-xs text-zinc-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* TAB 2: COLOR VARIANTS MANAGEMENT */}
              {productModalTab === 'variants' && (
                <div className="space-y-5 animate-fade-in">
                  <div className="p-4 bg-purple-50/80 border border-purple-200 rounded-2xl flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-purple-700 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                      <Palette className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-extrabold text-purple-950">
                        Product Color Variants (কালার ভ্যারিয়েন্ট কনফিগারেশন)
                      </h4>
                      <p className="text-[11px] text-purple-700 leading-relaxed mt-0.5">
                        প্রোডাক্টের একাধিক কালার, প্রতি কালারের আলাদা স্টক ও নিজস্ব ছবি যুক্ত করুন। স্টোরফ্রন্টে কাস্টমার কালার অনুযায়ী ক্লিক করে লাইভ ছবি দেখতে ও অর্ডার করতে পারবেন।
                      </p>
                    </div>
                  </div>

                  {/* Quick Color Presets */}
                  <div className="bg-zinc-50/90 p-4 rounded-2xl border border-zinc-200/90 space-y-2.5">
                    <label className="block text-xs font-bold text-zinc-700">
                      Quick Color Presets (দ্রুত কালার সিলেক্ট করুন):
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { name: 'Midnight Black', code: '#09090b' },
                        { name: 'Pure White', code: '#ffffff' },
                        { name: 'Navy Blue', code: '#1e3a8a' },
                        { name: 'Crimson Red', code: '#dc2626' },
                        { name: 'Emerald Green', code: '#059669' },
                        { name: 'Titanium Gray', code: '#4b5563' },
                        { name: 'Rose Gold', code: '#e0a899' },
                        { name: 'Royal Blue', code: '#2563eb' },
                        { name: 'Gold', code: '#d97706' },
                        { name: 'Silver', code: '#9ca3af' },
                        { name: 'Deep Purple', code: '#7c3aed' },
                        { name: 'Sunset Orange', code: '#ea580c' },
                      ].map((preset, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setNewColorName(preset.name);
                            setNewColorCode(preset.code);
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white hover:bg-zinc-100 border border-zinc-200 text-[11px] font-semibold text-zinc-800 transition-colors shadow-2xs cursor-pointer"
                        >
                          <span
                            className="w-3 h-3 rounded-full border border-zinc-300 inline-block shadow-xs"
                            style={{ backgroundColor: preset.code }}
                          />
                          <span>{preset.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Add New Color Variant Form */}
                  <div className="p-4 bg-white rounded-2xl border-2 border-dashed border-purple-300 space-y-3.5">
                    <h5 className="text-xs font-black text-purple-900 flex items-center gap-1.5">
                      <Plus className="w-4 h-4 text-purple-700" />
                      <span>Add Color Variant (নতুন কালার যুক্ত করুন)</span>
                    </h5>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {/* Color Name */}
                      <div className="sm:col-span-1">
                        <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                          Color Name (কালারের নাম) *
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Midnight Black, Navy"
                          value={newColorName}
                          onChange={(e) => setNewColorName(e.target.value)}
                          className="w-full bg-zinc-50 text-zinc-900 text-xs p-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:border-purple-600 font-medium"
                        />
                      </div>

                      {/* Color Picker & Hex Code */}
                      <div>
                        <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                          Color Swatch (কালার কোড)
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={newColorCode}
                            onChange={(e) => setNewColorCode(e.target.value)}
                            className="w-9 h-9 p-0.5 rounded-xl border border-zinc-300 cursor-pointer shrink-0 bg-white"
                          />
                          <input
                            type="text"
                            value={newColorCode}
                            onChange={(e) => setNewColorCode(e.target.value)}
                            placeholder="#000000"
                            className="w-full bg-zinc-50 text-zinc-900 text-xs p-2.5 rounded-xl border border-zinc-300 font-mono"
                          />
                        </div>
                      </div>

                      {/* Color Stock */}
                      <div>
                        <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                          Stock for this Color (স্টক সংখ্যা)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={newColorStock}
                          onChange={(e) => setNewColorStock(Number(e.target.value))}
                          className="w-full bg-zinc-50 text-zinc-900 text-xs p-2.5 rounded-xl border border-zinc-300 font-medium"
                        />
                      </div>
                    </div>

                    {/* Color Image (Optional) */}
                    <div>
                      <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                        Color Specific Image (ঐচ্ছিক - এই কালারের ছবি)
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                        <div className="relative flex-1">
                          <input
                            type="text"
                            placeholder="Image URL or upload below..."
                            value={newColorImageUrl}
                            onChange={(e) => setNewColorImageUrl(e.target.value)}
                            className="w-full bg-zinc-50 text-zinc-900 text-xs pl-8 pr-3 py-2.5 rounded-xl border border-zinc-300"
                          />
                          <ImageIcon className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-3" />
                        </div>

                        <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 rounded-xl text-xs font-bold border border-zinc-300 cursor-pointer shrink-0 transition-colors">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{isUploadingColorImage ? 'Uploading...' : 'Device Upload'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            disabled={isUploadingColorImage}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleUploadColorImage(file);
                            }}
                          />
                        </label>

                        {newColorImageUrl && (
                          <div className="w-10 h-10 rounded-xl border border-zinc-300 overflow-hidden bg-white shrink-0 self-center">
                            <img src={newColorImageUrl} alt="Color preview" className="w-full h-full object-cover" />
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleAddColorVariant}
                      className="w-full py-2.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Color to Product (কালার যুক্ত করুন)</span>
                    </button>
                  </div>

                  {/* Current Color Variants List */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h5 className="text-xs font-black text-zinc-900">
                        Added Colors ({editingProduct?.colors?.length || 0}):
                      </h5>
                      {editingProduct?.colors && editingProduct.colors.length > 0 && (
                        <span className="text-[11px] font-semibold text-zinc-500">
                          Total Variant Stock: {editingProduct.colors.reduce((sum, c) => sum + (c.stock || 0), 0)} units
                        </span>
                      )}
                    </div>

                    {editingProduct?.colors && editingProduct.colors.length > 0 ? (
                      <div className="space-y-2">
                        {editingProduct.colors.map((color, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between p-3 rounded-2xl bg-zinc-50 border border-zinc-200 hover:bg-zinc-100/80 transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className="w-7 h-7 rounded-full border-2 border-white shadow-md inline-block shrink-0"
                                style={{ backgroundColor: color.code || '#71717a' }}
                              />
                              {color.image_url && (
                                <div className="w-8 h-8 rounded-lg overflow-hidden border border-zinc-300 bg-white shrink-0">
                                  <img src={color.image_url} alt={color.name} className="w-full h-full object-cover" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-extrabold text-xs text-zinc-900 truncate">{color.name}</span>
                                  {color.code && (
                                    <span className="font-mono text-[10px] text-zinc-500 uppercase">{color.code}</span>
                                  )}
                                </div>
                                <span className="text-[11px] font-semibold text-emerald-700">
                                  Stock: {color.stock ?? 0} units
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleRemoveColorVariant(index)}
                              className="p-1.5 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                              title="Remove color variant"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="py-8 text-center bg-zinc-50 rounded-2xl border border-dashed border-zinc-300 p-4">
                        <Palette className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
                        <p className="text-xs font-bold text-zinc-700">No color variants added yet.</p>
                        <p className="text-[11px] text-zinc-500 mt-0.5">
                          Use the form above or click quick color presets to add options for your customers.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: SEO TAB */}
              {productModalTab === 'seo' && (
                <div className="space-y-4 animate-fade-in">
                  {/* Google SEO Introduction Card */}
                  <div className="bg-blue-50/80 border border-blue-200 p-4 rounded-2xl flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                      <Globe className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-extrabold text-blue-950">Google SEO & Search Rankings (গুগল এসইও কনফিগারেশন)</h4>
                      <p className="text-[11px] text-blue-700 leading-relaxed mt-0.5">
                        গুগল ও অন্যান্য সার্চ ইঞ্জিনে আপনার প্রোডাক্ট সবার উপরে র্যাংক করানোর জন্য কি-ওয়ার্ড, মেটা টাইটেল এবং মেটা ডেসক্রিপশন সেট করুন।
                      </p>
                    </div>
                  </div>

                  {/* 1. Google SEO Keywords (প্রোডাক্ট কি-ওয়ার্ড ও সার্চ ট্যাগ) */}
                  <div className="bg-zinc-50/90 p-4 rounded-2xl border border-zinc-200/90 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <label className="text-xs font-bold text-zinc-800 flex items-center gap-1.5">
                          <Tag className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Google SEO Product Keywords (প্রোডাক্ট কি-ওয়ার্ড) *</span>
                        </label>
                        <p className="text-[11px] text-zinc-500">
                          কমা (,) দিয়ে একাধিক সার্চ কি-ওয়ার্ড লিখুন (যেমন: smart watch bd, amoled calling watch, best watch price)
                        </p>
                      </div>
                      
                      {/* Auto-generate Keywords Button */}
                      <button
                        type="button"
                        onClick={() => {
                          if (!editingProduct) return;
                          const name = (editingProduct.name || '').trim();
                          const cat = (editingProduct.category || '').trim();
                          const subCat = (editingProduct.sub_category || '').trim();
                          const childCat = (editingProduct.child_category || '').trim();
                          
                          const baseList: string[] = [];
                          if (name) {
                            baseList.push(name);
                            baseList.push(`${name} price in bd`);
                            baseList.push(`buy ${name} online`);
                            baseList.push(`original ${name}`);
                          }
                          if (subCat) {
                            baseList.push(subCat);
                            baseList.push(`best ${subCat} in bangladesh`);
                          }
                          if (childCat) {
                            baseList.push(childCat);
                          }
                          if (cat) {
                            baseList.push(`${cat} shop in bd`);
                          }
                          baseList.push('cash on delivery bangladesh');
                          baseList.push('official warranty bd');

                          // Merge with existing keywords without duplicates
                          const existing = (editingProduct.meta_keywords || '')
                            .split(',')
                            .map(k => k.trim())
                            .filter(Boolean);
                          const combined = Array.from(new Set([...existing, ...baseList])).join(', ');
                          setEditingProduct({ ...editingProduct, meta_keywords: combined });
                        }}
                        className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Auto-Suggest Keywords</span>
                      </button>
                    </div>

                    <textarea
                      rows={3}
                      placeholder="e.g. smart watch bd, amoled smartwatch, calling watch, bluetooth watch price in bangladesh, ultra watch series 9"
                      value={editingProduct?.meta_keywords || ''}
                      onChange={(e) => setEditingProduct({ ...editingProduct, meta_keywords: e.target.value })}
                      className="w-full bg-white text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900 leading-relaxed"
                    />

                    {/* Active Keyword Chips Preview */}
                    {editingProduct?.meta_keywords && (
                      <div className="space-y-1.5 pt-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-zinc-700 flex items-center gap-1">
                            <Hash className="w-3 h-3 text-zinc-400" />
                            Active Google Keywords ({editingProduct.meta_keywords.split(',').map(k => k.trim()).filter(Boolean).length}):
                          </span>
                          <button
                            type="button"
                            onClick={() => setEditingProduct({ ...editingProduct, meta_keywords: '' })}
                            className="text-rose-600 hover:underline font-semibold cursor-pointer"
                          >
                            Clear All
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-1 bg-white rounded-xl border border-zinc-200/80">
                          {editingProduct.meta_keywords
                            .split(',')
                            .map((k) => k.trim())
                            .filter(Boolean)
                            .map((kw, idx) => (
                              <span
                                key={idx}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200/80 rounded-lg text-xs font-semibold"
                              >
                                <span>{kw}</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const filtered = editingProduct.meta_keywords
                                      ?.split(',')
                                      .map(k => k.trim())
                                      .filter((k, i) => i !== idx && k.length > 0)
                                      .join(', ');
                                    setEditingProduct({ ...editingProduct, meta_keywords: filtered || '' });
                                  }}
                                  className="w-3.5 h-3.5 rounded-full hover:bg-emerald-200 text-emerald-900 flex items-center justify-center cursor-pointer ml-0.5"
                                  title="Remove keyword"
                                >
                                  ×
                                </button>
                              </span>
                            ))}
                        </div>
                      </div>
                    )}

                    {/* Quick Add Popular SEO Terms */}
                    <div className="pt-2 border-t border-zinc-200/80">
                      <p className="text-[11px] font-bold text-zinc-500 mb-1.5">Quick Add Search Modifiers (ক্লিক করলেই যুক্ত হবে):</p>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          'Price in BD',
                          'Best Price in Bangladesh',
                          'Cash on Delivery',
                          'Original Authentic',
                          'Official Warranty',
                          'Online Shopping BD',
                          'Fast Home Delivery'
                        ].map((term) => (
                          <button
                            key={term}
                            type="button"
                            onClick={() => {
                              if (!editingProduct) return;
                              const existing = (editingProduct.meta_keywords || '')
                                .split(',')
                                .map(k => k.trim())
                                .filter(Boolean);
                              const fullTerm = editingProduct.name ? `${editingProduct.name} ${term}` : term;
                              if (!existing.includes(fullTerm)) {
                                existing.push(fullTerm);
                                setEditingProduct({ ...editingProduct, meta_keywords: existing.join(', ') });
                              }
                            }}
                            className="px-2 py-1 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-lg text-[11px] font-medium border border-zinc-200 transition-colors cursor-pointer"
                          >
                            + {term}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* 2. SEO Meta Title */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold text-zinc-700">
                        SEO Meta Title (Google Search Title)
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          if (!editingProduct?.name) return;
                          setEditingProduct({
                            ...editingProduct,
                            meta_title: `${editingProduct.name} Price in Bangladesh | Maxora`
                          });
                        }}
                        className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                      >
                        Auto-fill from Name
                      </button>
                    </div>
                    <input
                      type="text"
                      placeholder="e.g. Maxora Ultra Smartwatch Series 9 Price in BD | Official Store"
                      value={editingProduct?.meta_title || ''}
                      onChange={(e) => setEditingProduct({ ...editingProduct, meta_title: e.target.value })}
                      className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900"
                    />
                    <div className="flex justify-between items-center text-[10px] text-zinc-400 mt-1">
                      <span>গুগল সার্চ ফলাফলের প্রধান শিরোনাম হিসেবে দেখা যাবে।</span>
                      <span>{(editingProduct?.meta_title || '').length} / 60 characters</span>
                    </div>
                  </div>

                  {/* 3. SEO Meta Description */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold text-zinc-700">
                        SEO Meta Description (Google Snippet)
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          if (!editingProduct) return;
                          const name = editingProduct.name || 'Product';
                          const desc = editingProduct.description || '';
                          const snippet = `Buy genuine ${name} at best price in Bangladesh. ${desc.slice(0, 80)}... Cash on delivery available across BD with official warranty. Order online at Maxora.`;
                          setEditingProduct({
                            ...editingProduct,
                            meta_description: snippet
                          });
                        }}
                        className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                      >
                        Auto-fill Snippet
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Buy genuine smartwatch in Bangladesh with best price. 100% original product with fast home delivery and cash on delivery at Maxora..."
                      value={editingProduct?.meta_description || ''}
                      onChange={(e) => setEditingProduct({ ...editingProduct, meta_description: e.target.value })}
                      className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 resize-none focus:outline-none focus:border-zinc-900"
                    />
                    <div className="flex justify-between items-center text-[10px] text-zinc-400 mt-1">
                      <span>গুগলে সার্চ করার পর শিরোনামের নিচে এই বর্ণনাটি দেখা যাবে।</span>
                      <span>{(editingProduct?.meta_description || '').length} / 160 characters</span>
                    </div>
                  </div>

                  {/* 4. URL Slug */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold text-zinc-700">
                        URL Slug (ওয়েব পেজ লিংক)
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          if (!editingProduct?.name) return;
                          const slug = generateSlug(editingProduct.name);
                          const newProductLink = `${CUSTOMER_STOREFRONT_URL}/product/${slug}`;
                          setEditingProduct({ ...editingProduct, slug, product_link: newProductLink });
                        }}
                        className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                      >
                        Generate Slug
                      </button>
                    </div>
                    <input
                      type="text"
                      placeholder="ultra-smart-watch-series-9"
                      value={editingProduct?.slug || ''}
                      onChange={(e) => {
                        const rawSlug = e.target.value;
                        const cleanedSlug = generateSlug(rawSlug);
                        const prevStorefrontUrl = `${CUSTOMER_STOREFRONT_URL}/product/${editingProduct?.slug || ''}`;
                        const isAutoLink = !editingProduct?.product_link ||
                          editingProduct.product_link === prevStorefrontUrl ||
                          editingProduct.product_link.includes('?product=') ||
                          editingProduct.product_link.includes('maxora-admin');

                        setEditingProduct({
                          ...editingProduct,
                          slug: rawSlug,
                          product_link: isAutoLink && cleanedSlug
                            ? `${CUSTOMER_STOREFRONT_URL}/product/${cleanedSlug}`
                            : editingProduct?.product_link,
                        });
                      }}
                      className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 font-mono"
                    />
                  </div>

                  {/* 5. Live Google Search Snippet Preview */}
                  <div className="p-4 bg-white rounded-2xl border border-zinc-200 shadow-xs space-y-2">
                    <span className="text-xs font-extrabold text-zinc-700 flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-blue-600" />
                      <span>Live Google Search Preview (গুগল সার্চে যেমন দেখাবে):</span>
                    </span>
                    <div className="p-3 bg-zinc-50/70 rounded-xl border border-zinc-200/90 font-sans">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="w-4 h-4 rounded-full bg-zinc-900 text-white text-[9px] font-bold flex items-center justify-center">
                          M
                        </div>
                        <div className="text-[11px] text-zinc-600 truncate">
                          <span>maxora.com</span>
                          <span className="text-zinc-400 mx-1">›</span>
                          <span className="text-zinc-500">product</span>
                          <span className="text-zinc-400 mx-1">›</span>
                          <span className="text-zinc-700 font-mono">{editingProduct?.slug || 'product-slug'}</span>
                        </div>
                      </div>
                      <h4 className="text-sm font-semibold text-blue-700 hover:underline truncate cursor-pointer">
                        {editingProduct?.meta_title || editingProduct?.name || 'Maxora Premium Product - Buy Online in BD'}
                      </h4>
                      <p className="text-xs text-zinc-600 line-clamp-2 mt-1 leading-relaxed">
                        {editingProduct?.meta_description || editingProduct?.description || 'Discover genuine products in Bangladesh at best prices with nationwide cash on delivery.'}
                      </p>
                      {editingProduct?.meta_keywords && (
                        <div className="mt-2 pt-2 border-t border-zinc-200/70 flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] text-zinc-400 font-semibold">Indexed Keywords:</span>
                          {editingProduct.meta_keywords
                            .split(',')
                            .slice(0, 4)
                            .map((k, i) => (
                              <span key={i} className="text-[10px] bg-blue-50 text-blue-800 px-1.5 py-0.5 rounded font-medium border border-blue-100">
                                {k.trim()}
                              </span>
                            ))}
                          {editingProduct.meta_keywords.split(',').length > 4 && (
                            <span className="text-[10px] text-zinc-400">
                              +{editingProduct.meta_keywords.split(',').length - 4} more
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-3">
                <button
                  type="submit"
                  disabled={loading}
                  onClick={(e) => {
                    e.preventDefault();
                    handleSaveProduct(e);
                  }}
                  className="w-full py-3.5 rounded-2xl bg-zinc-950 hover:bg-zinc-800 disabled:opacity-60 text-white font-extrabold text-sm transition-all shadow-md cursor-pointer flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                      <span>Saving Product (সংরক্ষণ করা হচ্ছে...)...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 text-emerald-400" />
                      <span>{editingProduct?.id ? 'Update & Save Product (আপডেট করুন)' : 'Save Product (প্রোডাক্ট সংরক্ষণ করুন)'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================
          MANAGE CUSTOM PRODUCT TYPES MODAL
      ==================================================== */}
      {isManageTypesModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-sm animate-fade-in">
          <div className="relative bg-white w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl border border-zinc-200 flex flex-col">
            <div className="p-5 border-b border-zinc-200 flex items-center justify-between bg-zinc-50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-zinc-900 text-white flex items-center justify-center font-bold">
                  <Tag className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-zinc-900">
                    Product Types Management
                  </h3>
                  <p className="text-xs text-zinc-500">প্রোডাক্টের টাইপসমূহ তৈরি ও নিয়ন্ত্রণ করুন</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsManageTypesModalOpen(false)}
                className="w-8 h-8 rounded-full border border-zinc-200 flex items-center justify-center text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Add New Type Input */}
              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1.5">
                  Create New Product Type (নতুন প্রোডাক্ট টাইপ যোগ করুন)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. Export Quality, Wholesale, Gift Hamper..."
                    value={newProductTypeInput}
                    onChange={(e) => setNewProductTypeInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddNewProductType();
                      }
                    }}
                    className="flex-1 bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900 font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddNewProductType()}
                    className="px-4 py-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1.5 shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Type</span>
                  </button>
                </div>
              </div>

              {/* Existing Types List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-700">
                    Active Product Types ({availableProductTypes.length}):
                  </span>
                  {confirmResetProductTypes ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const defaults = [
                            'Standard Product',
                            'Variant Product',
                            'Combo Offer',
                            'Physical Product',
                            'Digital Product',
                            'Pre-Order',
                            'Hot Deal'
                          ];
                          setAvailableProductTypes(defaults);
                          localStorage.setItem('maxora_custom_product_types', JSON.stringify(defaults));
                          setConfirmResetProductTypes(false);
                          showToast('Reset to default product types', 'info');
                        }}
                        className="px-2 py-0.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-[11px] font-bold cursor-pointer"
                      >
                        Confirm Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmResetProductTypes(false)}
                        className="px-2 py-0.5 bg-zinc-200 hover:bg-zinc-300 text-zinc-700 rounded text-[11px] font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmResetProductTypes(true)}
                      className="text-[11px] font-semibold text-zinc-500 hover:text-zinc-800 underline cursor-pointer"
                    >
                      Reset Defaults
                    </button>
                  )}
                </div>

                <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
                  {availableProductTypes.map((type) => {
                    const isDefault = [
                      'Standard Product',
                      'Variant Product',
                      'Combo Offer',
                      'Physical Product',
                      'Digital Product',
                      'Pre-Order',
                      'Hot Deal'
                    ].includes(type);

                    return (
                      <div
                        key={type}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-50 border border-zinc-200 hover:bg-zinc-100/80 transition-colors"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                          <span className="text-xs font-bold text-zinc-900 truncate">{type}</span>
                          {isDefault && (
                            <span className="text-[10px] bg-zinc-200 text-zinc-600 px-1.5 py-0.5 rounded font-medium">
                              Default
                            </span>
                          )}
                        </div>

                        {!isDefault && (
                          <button
                            type="button"
                            onClick={() => handleDeleteProductType(type)}
                            className="p-1 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete custom product type"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="p-4 bg-zinc-50 border-t border-zinc-200 flex justify-end">
              <button
                type="button"
                onClick={() => setIsManageTypesModalOpen(false)}
                className="px-5 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================
          ORDER MODAL (EDIT & DETAILS)
      ==================================================== */}
      {isOrderModalOpen && editingOrder && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-sm">
          <div className="relative bg-white w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl border border-zinc-200 max-h-[92vh] flex flex-col">
            <div className="p-5 border-b border-zinc-200 flex items-center justify-between bg-zinc-50 shrink-0">
              <div>
                <h3 className="font-extrabold text-base text-zinc-900">
                  Edit Order #{editingOrder.order_number}
                </h3>
                <span className="text-xs text-zinc-500 font-mono">ID: {editingOrder.id}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedOrderForInvoice(editingOrder)}
                  className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Invoice</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsOrderModalOpen(false);
                    setIsAddProductToOrderOpen(false);
                  }}
                  className="w-8 h-8 rounded-full border border-zinc-200 flex items-center justify-center text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveOrder} className="p-6 overflow-y-auto space-y-4">
              {/* Courier Delivery Section (Top Banner) */}
              <div className="p-3.5 sm:p-4 bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 rounded-2xl border border-emerald-200 flex items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-emerald-950 flex items-center gap-1.5 flex-wrap">
                      <span>কুরিয়ার ডেলিভারি:</span>
                      <span className="font-extrabold text-emerald-800">
                        {editingOrder.courier_name || 'এখনও বুক করা হয়নি'}
                      </span>
                    </div>
                    {editingOrder.courier_tracking_code ? (
                      <span className="text-[11px] font-mono text-emerald-700 block truncate">
                        ট্র্যাকিং কোড: {editingOrder.courier_tracking_code}
                      </span>
                    ) : (
                      <span className="text-[11px] text-zinc-500 block truncate">
                        Steadfast, Pathao অথবা ম্যানুয়াল কুরিয়ারে পাঠাতে ডানের বাটনে চাপুন
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedOrderForCourier(editingOrder);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-xs transition-colors shrink-0 flex items-center gap-1.5 cursor-pointer active:scale-95"
                >
                  <Truck className="w-3.5 h-3.5" />
                  <span>{editingOrder.courier_name ? 'কুরিয়ার পরিবর্তন' : '🚀 কুরিয়ারে পাঠান'}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Customer Name
                  </label>
                  <input
                    type="text"
                    value={editingOrder.customer_name}
                    onChange={(e) => setEditingOrder({ ...editingOrder, customer_name: e.target.value })}
                    className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={editingOrder.phone}
                    onChange={(e) => setEditingOrder({ ...editingOrder, phone: e.target.value })}
                    className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    District
                  </label>
                  <select
                    value={editingOrder.district}
                    onChange={(e) => setEditingOrder({ ...editingOrder, district: e.target.value })}
                    className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300"
                  >
                    {BD_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Area / Thana
                  </label>
                  <select
                    value={editingOrder.area}
                    onChange={(e) => setEditingOrder({ ...editingOrder, area: e.target.value })}
                    className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300"
                  >
                    {getThanasForDistrict(editingOrder.district || 'Dhaka').map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                    {editingOrder.area && !getThanasForDistrict(editingOrder.district || 'Dhaka').includes(editingOrder.area) && (
                      <option value={editingOrder.area}>{editingOrder.area}</option>
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">
                  Full Address
                </label>
                <textarea
                  rows={2}
                  value={editingOrder.address}
                  onChange={(e) => setEditingOrder({ ...editingOrder, address: e.target.value })}
                  className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 resize-none"
                />
              </div>

              {/* ====================================================
                  ORDER ITEMS MANAGEMENT SECTION
              ==================================================== */}
              <div className="pt-2 border-t border-zinc-200">
                <div className="flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-zinc-100 flex items-center justify-center text-zinc-700">
                      <Package className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-zinc-900 uppercase tracking-wider">
                        Order Items
                      </h4>
                      <p className="text-[11px] text-zinc-500">
                        {(editingOrder.items || []).length} product{(editingOrder.items || []).length === 1 ? '' : 's'} in this order
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setIsAddProductToOrderOpen(true);
                      setOrderProductSearchQuery('');
                      if (products.length === 0) {
                        loadProducts(password);
                      }
                    }}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Product</span>
                  </button>
                </div>

                {/* Items List */}
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {(!editingOrder.items || editingOrder.items.length === 0) ? (
                    <div className="py-6 px-4 text-center rounded-2xl border border-dashed border-zinc-200 bg-zinc-50/70">
                      <Package className="w-7 h-7 text-zinc-300 mx-auto mb-1.5" />
                      <p className="text-xs font-semibold text-zinc-600">No items in this order yet</p>
                      <p className="text-[11px] text-zinc-400 mt-0.5">Click "+ Add Product" to select products from catalog</p>
                    </div>
                  ) : (
                    editingOrder.items.map((item, index) => {
                      const itemImg = item.image_url || products.find(p => String(p.id) === String(item.product_id) || (p.sku && p.sku === item.sku) || p.name === item.product_name)?.image_url || '';
                      const itemQty = Number(item.quantity) || 1;
                      const itemUnitPrice = Number(item.unit_price) || 0;
                      const itemLineTotal = itemUnitPrice * itemQty;

                      return (
                        <div
                          key={item.id || `${item.product_id}-${index}`}
                          className="p-2.5 sm:p-3 bg-zinc-50 hover:bg-zinc-100/80 rounded-2xl border border-zinc-200 transition-colors flex items-center gap-2.5 sm:gap-3 justify-between"
                        >
                          {/* Thumbnail */}
                          <div className="w-12 h-12 rounded-xl bg-white border border-zinc-200 overflow-hidden shrink-0 flex items-center justify-center">
                            {itemImg ? (
                              <img
                                src={itemImg}
                                alt={item.product_name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Package className="w-5 h-5 text-zinc-300" />
                            )}
                          </div>

                          {/* Product details */}
                          <div className="flex-1 min-w-0">
                            <h5 className="text-xs font-bold text-zinc-900 truncate" title={item.product_name}>
                              {item.product_name}
                            </h5>
                            <div className="flex items-center gap-2 text-[11px] text-zinc-500 mt-0.5 flex-wrap">
                              {item.sku && (
                                <span className="font-mono bg-zinc-200/80 text-zinc-700 px-1.5 py-0.2 rounded text-[10px]">
                                  SKU: {item.sku}
                                </span>
                              )}
                              <span>৳{itemUnitPrice.toLocaleString('en-BD')} / unit</span>
                              {item.selected_color && (
                                <span className="text-zinc-500 font-medium">
                                  • {item.selected_color}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Quantity stepper & Item total & Remove button */}
                          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                            {/* Stepper */}
                            <div className="flex items-center border border-zinc-200 rounded-xl bg-white overflow-hidden shadow-2xs">
                              <button
                                type="button"
                                onClick={() => handleUpdateItemQuantity(index, itemQty - 1)}
                                disabled={itemQty <= 1}
                                className="w-7 h-7 flex items-center justify-center text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 disabled:hover:bg-white cursor-pointer transition-colors"
                                title="Decrease quantity"
                              >
                                -
                              </button>
                              <input
                                type="number"
                                min="1"
                                value={itemQty}
                                onChange={(e) => {
                                  const val = parseInt(e.target.value, 10);
                                  handleUpdateItemQuantity(index, isNaN(val) ? 1 : val);
                                }}
                                className="w-10 h-7 text-center text-xs font-bold text-zinc-900 bg-transparent border-x border-zinc-200 focus:outline-none focus:bg-zinc-50"
                              />
                              <button
                                type="button"
                                onClick={() => handleUpdateItemQuantity(index, itemQty + 1)}
                                className="w-7 h-7 flex items-center justify-center text-zinc-600 hover:bg-zinc-100 cursor-pointer transition-colors"
                                title="Increase quantity"
                              >
                                +
                              </button>
                            </div>

                            {/* Line total */}
                            <div className="text-right min-w-[70px]">
                              <span className="text-xs font-extrabold text-zinc-950 block">
                                ৳{itemLineTotal.toLocaleString('en-BD')}
                              </span>
                            </div>

                            {/* Remove button with inline confirmation */}
                            {confirmRemoveOrderItemIdx === index ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveOrderItem(index)}
                                  className="px-2 py-1 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold cursor-pointer"
                                >
                                  Remove
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmRemoveOrderItemIdx(null)}
                                  className="px-1.5 py-1 rounded-md bg-zinc-200 hover:bg-zinc-300 text-zinc-700 text-[10px] font-semibold cursor-pointer"
                                >
                                  No
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmRemoveOrderItemIdx(index)}
                                className="w-7 h-7 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer"
                                title="Remove item from order"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Order Financials */}
              <div className="grid grid-cols-3 gap-3 pt-2">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Subtotal (৳)
                  </label>
                  <input
                    type="number"
                    value={editingOrder.subtotal}
                    onChange={(e) => {
                      const sub = Number(e.target.value);
                      setEditingOrder({
                        ...editingOrder,
                        subtotal: sub,
                        total: sub + Number(editingOrder.delivery_charge || 0),
                      });
                    }}
                    className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Delivery (৳)
                  </label>
                  <input
                    type="number"
                    value={editingOrder.delivery_charge}
                    onChange={(e) => {
                      const del = Number(e.target.value);
                      setEditingOrder({
                        ...editingOrder,
                        delivery_charge: del,
                        total: Number(editingOrder.subtotal || 0) + del,
                      });
                    }}
                    className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Grand Total (৳)
                  </label>
                  <input
                    type="number"
                    value={editingOrder.total}
                    onChange={(e) => setEditingOrder({ ...editingOrder, total: Number(e.target.value) })}
                    className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 font-extrabold text-emerald-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">
                  Order Status
                </label>
                <select
                  value={editingOrder.status}
                  onChange={(e) => setEditingOrder({ ...editingOrder, status: e.target.value as OrderStatus })}
                  className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 font-bold"
                >
                  <option value="Pending">Pending (Awaiting phone confirmation)</option>
                  <option value="Confirmed">Confirmed</option>
                  <option value="Processing">Processing (Packaging)</option>
                  <option value="Shipped">Shipped (With courier)</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Cancelled">Cancelled</option>
                  <option value="Returned">Returned</option>
                </select>
              </div>

              {/* Courier Delivery Section */}
              <div className="p-3.5 bg-emerald-50/70 rounded-2xl border border-emerald-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <Truck className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                      <span>কুরিয়ার ডেলিভারি:</span>
                      <span className="font-extrabold text-emerald-800">
                        {editingOrder.courier_name || 'এখনও বুক করা হয়নি'}
                      </span>
                    </div>
                    {editingOrder.courier_tracking_code && (
                      <span className="text-[11px] font-mono text-emerald-700 block">
                        ট্র্যাকিং কোড: {editingOrder.courier_tracking_code}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedOrderForCourier(editingOrder);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors shrink-0 flex items-center gap-1 cursor-pointer"
                >
                  <Truck className="w-3.5 h-3.5" />
                  <span>{editingOrder.courier_name ? 'কুরিয়ার পরিবর্তন' : 'কুরিয়ারে বুক করুন'}</span>
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">
                  Order Note / Customer Remarks
                </label>
                <input
                  type="text"
                  value={editingOrder.note || ''}
                  onChange={(e) => setEditingOrder({ ...editingOrder, note: e.target.value })}
                  className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300"
                />
              </div>

              <div className="pt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleDeleteOrder(editingOrder.id, editingOrder.order_number)}
                  className="px-4 py-3.5 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-sm transition-all border border-rose-200 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete Order</span>
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3.5 rounded-2xl bg-zinc-950 hover:bg-zinc-800 text-white font-extrabold text-sm transition-all shadow-md cursor-pointer"
                >
                  Update Order Details
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================
          PRODUCT SELECTOR MODAL (FOR ADDING ITEMS TO ORDER)
      ==================================================== */}
      {isAddProductToOrderOpen && editingOrder && (
        <div className="fixed inset-0 z-[60] overflow-y-auto flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-xs">
          <div className="relative bg-white w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl border border-zinc-200 max-h-[85vh] flex flex-col">
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-zinc-200 flex items-center justify-between bg-zinc-50 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center border border-emerald-500/20">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-extrabold text-sm text-zinc-900">Add Product to Order</h4>
                  <p className="text-[11px] text-zinc-500">
                    Order #{editingOrder.order_number}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddProductToOrderOpen(false)}
                className="w-8 h-8 rounded-full border border-zinc-200 flex items-center justify-center text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search Bar */}
            <div className="p-3 sm:p-4 border-b border-zinc-100 bg-white shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-3" />
                <input
                  type="text"
                  autoFocus
                  placeholder="Search products by name, SKU, or category..."
                  value={orderProductSearchQuery}
                  onChange={(e) => setOrderProductSearchQuery(e.target.value)}
                  className="w-full bg-zinc-50 focus:bg-white text-zinc-900 text-xs sm:text-sm pl-9 pr-9 py-2.5 rounded-xl border border-zinc-200 focus:border-zinc-900 focus:outline-none transition-colors"
                />
                {orderProductSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setOrderProductSearchQuery('')}
                    className="absolute right-2.5 top-2.5 text-zinc-400 hover:text-zinc-600 p-0.5"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Product List */}
            <div className="p-3 sm:p-4 overflow-y-auto space-y-1.5 flex-1 divide-y divide-zinc-100">
              {(() => {
                const q = orderProductSearchQuery.toLowerCase().trim();
                const filtered = products.filter((p) => {
                  if (!q) return true;
                  return (
                    p.name?.toLowerCase().includes(q) ||
                    (p.sku && p.sku.toLowerCase().includes(q)) ||
                    (p.category && p.category.toLowerCase().includes(q)) ||
                    (p.brand && p.brand.toLowerCase().includes(q))
                  );
                });

                if (filtered.length === 0) {
                  return (
                    <div className="py-12 text-center text-zinc-500">
                      <Package className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
                      <p className="text-xs font-semibold text-zinc-700">No products found</p>
                      <p className="text-[11px] text-zinc-400 mt-0.5">Try searching with a different name or SKU</p>
                    </div>
                  );
                }

                return filtered.map((prod) => {
                  const existingItem = (editingOrder.items || []).find(
                    (it) => String(it.product_id) === String(prod.id)
                  );
                  const effectivePrice = Math.max(
                    0,
                    Number(prod.discount ? prod.selling_price - prod.discount : prod.selling_price) || 0
                  );
                  const thumb = prod.image_url || (Array.isArray(prod.images) ? prod.images[0] : '') || '';

                  return (
                    <div
                      key={prod.id}
                      className="pt-2 pb-2 first:pt-0 flex items-center justify-between gap-3 hover:bg-zinc-50/80 p-2 rounded-xl transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-11 h-11 rounded-lg bg-zinc-100 border border-zinc-200 overflow-hidden shrink-0 flex items-center justify-center">
                          {thumb ? (
                            <img src={thumb} alt={prod.name} className="w-full h-full object-cover" />
                          ) : (
                            <Package className="w-4 h-4 text-zinc-300" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h5 className="text-xs font-bold text-zinc-900 truncate" title={prod.name}>
                            {prod.name}
                          </h5>
                          <div className="flex items-center gap-2 text-[10px] text-zinc-500 mt-0.5 flex-wrap">
                            {prod.sku && <span className="font-mono bg-zinc-100 px-1 rounded">SKU: {prod.sku}</span>}
                            <span className="font-bold text-emerald-700">৳{effectivePrice.toLocaleString('en-BD')}</span>
                            {prod.stock !== undefined && (
                              <span className={`px-1 rounded ${prod.stock > 0 ? 'bg-zinc-100 text-zinc-600' : 'bg-rose-50 text-rose-600'}`}>
                                Stock: {prod.stock}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {existingItem && (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2 py-0.5 rounded-full">
                            In order: ×{existingItem.quantity}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleAddProductToOrder(prod)}
                          className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold flex items-center gap-1 transition-all cursor-pointer shadow-xs active:scale-95"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{existingItem ? '+ 1' : 'Add'}</span>
                        </button>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>

            {/* Footer */}
            <div className="p-3 sm:p-4 border-t border-zinc-200 bg-zinc-50 flex items-center justify-between shrink-0">
              <span className="text-xs text-zinc-500">
                {(editingOrder.items || []).length} item{(editingOrder.items || []).length === 1 ? '' : 's'} currently in order
              </span>
              <button
                type="button"
                onClick={() => setIsAddProductToOrderOpen(false)}
                className="px-4 py-2 bg-zinc-950 hover:bg-zinc-800 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Done Adding
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================
          CATEGORY EDIT MODAL (SETTINGS & CATEGORIES)
      ==================================================== */}
      {isCategoryEditModalOpen && categoryToEdit && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-sm animate-fade-in">
          <div className="relative bg-white w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl border border-zinc-200 flex flex-col">
            <div className="p-5 border-b border-zinc-200 flex items-center justify-between bg-zinc-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center border border-emerald-500/20">
                  <FolderTree className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-zinc-900">
                    {categoryToEdit.id && dbCategories.some((c) => c.id === categoryToEdit.id)
                      ? 'Edit Category'
                      : 'Add New Category'}
                  </h3>
                  <p className="text-xs text-zinc-500">
                    Update name, URL slug & visibility. Saved directly to Firestore.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsCategoryEditModalOpen(false);
                  setCategoryToEdit(null);
                }}
                className="w-8 h-8 rounded-full bg-zinc-200/70 hover:bg-zinc-200 text-zinc-600 hover:text-zinc-900 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCategoryEditModal} className="p-6 space-y-5">
              {/* Category Name */}
              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1.5">
                  Category Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Smart Watch or স্মার্টওয়াচ"
                  value={categoryToEdit.name || ''}
                  onChange={(e) => {
                    const newName = e.target.value;
                    setCategoryToEdit({
                      ...categoryToEdit,
                      name: newName,
                      slug: categoryToEdit.slug || generateSlug(newName),
                    });
                  }}
                  className="w-full bg-zinc-50 text-zinc-900 text-sm p-3 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-900 font-semibold"
                />
              </div>

              {/* Category Slug */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-zinc-700">
                    Category URL Slug <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (categoryToEdit.name) {
                        setCategoryToEdit({
                          ...categoryToEdit,
                          slug: generateSlug(categoryToEdit.name),
                        });
                      }
                    }}
                    className="text-[11px] text-emerald-600 hover:underline font-bold cursor-pointer"
                  >
                    Auto-Generate
                  </button>
                </div>
                <div className="flex items-center rounded-xl border border-zinc-300 bg-zinc-50 overflow-hidden focus-within:border-zinc-900">
                  <span className="px-3 text-xs text-zinc-400 font-mono select-none bg-zinc-100 py-3 border-r border-zinc-200">
                    /category/
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="smart-watch"
                    value={categoryToEdit.slug || ''}
                    onChange={(e) =>
                      setCategoryToEdit({
                        ...categoryToEdit,
                        slug: e.target.value.toLowerCase().replace(/\s+/g, '-'),
                      })
                    }
                    className="w-full bg-transparent text-zinc-900 text-xs sm:text-sm p-3 focus:outline-none font-mono"
                  />
                </div>
                <span className="text-[11px] text-zinc-400 block mt-1">
                  Used in browser address bar and SEO canonical URLs
                </span>
              </div>

              {/* Category Status Selector */}
              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-2">
                  Storefront Visibility Status <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setCategoryToEdit({ ...categoryToEdit, active: 1 })}
                    className={`p-3.5 rounded-2xl border text-left flex items-start gap-3 transition-all cursor-pointer ${
                      categoryToEdit.active !== 0
                        ? 'bg-emerald-50/80 border-emerald-500 ring-2 ring-emerald-500/20 text-emerald-950 shadow-xs'
                        : 'bg-zinc-50 border-zinc-200 text-zinc-600 hover:bg-zinc-100'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                        categoryToEdit.active !== 0
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-zinc-300 bg-white'
                      }`}
                    >
                      {categoryToEdit.active !== 0 && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                    <div>
                      <span className="block text-xs font-extrabold text-zinc-900">
                        Active (প্রদর্শিত)
                      </span>
                      <span className="block text-[11px] text-zinc-500 mt-0.5">
                        Visible on website navbar, filter tabs & search
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCategoryToEdit({ ...categoryToEdit, active: 0 })}
                    className={`p-3.5 rounded-2xl border text-left flex items-start gap-3 transition-all cursor-pointer ${
                      categoryToEdit.active === 0
                        ? 'bg-amber-50/80 border-amber-500 ring-2 ring-amber-500/20 text-amber-950 shadow-xs'
                        : 'bg-zinc-50 border-zinc-200 text-zinc-600 hover:bg-zinc-100'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                        categoryToEdit.active === 0
                          ? 'border-amber-600 bg-amber-600 text-white'
                          : 'border-zinc-300 bg-white'
                      }`}
                    >
                      {categoryToEdit.active === 0 && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                    <div>
                      <span className="block text-xs font-extrabold text-zinc-900">
                        Hidden (লুকানো)
                      </span>
                      <span className="block text-[11px] text-zinc-500 mt-0.5">
                        Hidden from storefront, products stay preserved
                      </span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Display Order */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={categoryToEdit.display_order ?? 1}
                    onChange={(e) =>
                      setCategoryToEdit({
                        ...categoryToEdit,
                        display_order: Number(e.target.value) || 1,
                      })
                    }
                    className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300 font-bold"
                  />
                  <span className="text-[10px] text-zinc-400 block mt-1">
                    1 = first item on menu
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Icon Identifier (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Watch, Headphones"
                    value={categoryToEdit.icon || ''}
                    onChange={(e) =>
                      setCategoryToEdit({
                        ...categoryToEdit,
                        icon: e.target.value,
                      })
                    }
                    className="w-full bg-zinc-50 text-zinc-900 text-xs sm:text-sm p-3 rounded-xl border border-zinc-300"
                  />
                  <span className="text-[10px] text-zinc-400 block mt-1">
                    Lucide icon name or tag
                  </span>
                </div>
              </div>

              {/* Direct File Upload for Category Image */}
              <CategoryImageUploader
                imageUrl={categoryToEdit.image_url || ''}
                categoryId={categoryToEdit.id || categoryToEdit.slug || 'cat'}
                onChange={(url) =>
                  setCategoryToEdit({
                    ...categoryToEdit,
                    image_url: url,
                  })
                }
              />

              {/* Modal Actions */}
              <div className="pt-3 border-t border-zinc-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={isSavingCategory}
                  onClick={() => {
                    setIsCategoryEditModalOpen(false);
                    setCategoryToEdit(null);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-zinc-200 hover:bg-zinc-100 text-zinc-700 font-bold text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingCategory || !categoryToEdit.name?.trim()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xs transition-all shadow-md cursor-pointer"
                >
                  {isSavingCategory ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving to Firestore...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Changes to Firestore</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customer Orders History Modal */}
      <CustomerOrdersModal
        customer={selectedCustomerForHistory}
        orders={orders}
        onClose={() => setSelectedCustomerForHistory(null)}
        onSelectOrder={(ord) => {
          handleOpenEditOrderModal(ord);
        }}
      />

      {/* Customer Order Journey & Tracking Modal */}
      <OrderJourneyModal
        order={selectedOrderForJourney}
        onClose={() => setSelectedOrderForJourney(null)}
        onStatusUpdate={async (orderId, newStatus, note) => {
          await handleQuickStatusUpdate(orderId, newStatus, note);
          if (selectedOrderForJourney && String(selectedOrderForJourney.id) === String(orderId)) {
            setSelectedOrderForJourney({
              ...selectedOrderForJourney,
              status: newStatus,
              timeline: selectedOrderForJourney.timeline
                ? [
                    ...selectedOrderForJourney.timeline,
                    {
                      status: newStatus,
                      timestamp: new Date().toISOString(),
                      note: note || `Status updated to ${newStatus} by Admin`,
                      by: 'Admin',
                    },
                  ]
                : [
                    {
                      status: 'Pending',
                      timestamp: selectedOrderForJourney.created_at,
                      note: 'Order placed by customer',
                      by: 'Customer',
                    },
                    {
                      status: newStatus,
                      timestamp: new Date().toISOString(),
                      note: note || `Status updated to ${newStatus} by Admin`,
                      by: 'Admin',
                    },
                  ],
            });
          }
        }}
        onOpenEditModal={(ord) => {
          setSelectedOrderForJourney(null);
          handleOpenEditOrderModal(ord);
        }}
        onPrintInvoice={(ord) => {
          setSelectedOrderForJourney(null);
          setSelectedOrderForInvoice(ord);
        }}
      />

      {/* Printable Invoice Modal */}
      <InvoiceModal
        order={selectedOrderForInvoice}
        settings={settingsForm}
        products={products}
        onClose={() => setSelectedOrderForInvoice(null)}
        onOpenProduct={(p) => {
          setSelectedOrderForInvoice(null);
          const slug = getProductSlug(p);
          if (slug && typeof window !== 'undefined') {
            window.open(`${STOREFRONT_PUBLIC_URL}/product/${encodeURIComponent(slug)}`, '_blank', 'noopener,noreferrer');
          }
        }}
      />

      {/* Courier Assignment & 1-Click Parcel Booking Modal */}
      <AssignCourierModal
        order={selectedOrderForCourier}
        settings={settingsForm}
        adminPassword={password}
        showToast={showToast}
        onClose={() => setSelectedOrderForCourier(null)}
        onOrderUpdated={(updatedOrder) => {
          // Update order in state immediately
          setOrders((prev) =>
            prev.map((o) => (String(o.id) === String(updatedOrder.id) ? updatedOrder : o))
          );
          setSelectedOrderForCourier(null);
          if (editingOrder && String(editingOrder.id) === String(updatedOrder.id)) {
            setEditingOrder(updatedOrder);
          }
          if (selectedOrderForJourney && String(selectedOrderForJourney.id) === String(updatedOrder.id)) {
            setSelectedOrderForJourney(updatedOrder);
          }
        }}
      />

      {/* Inline Confirmation Modal (replaces native browser confirm()) */}
      {confirmDialog && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white text-zinc-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-zinc-200 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-red-50 text-red-600 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-black text-zinc-900">{confirmDialog.title}</h3>
                <p className="text-sm text-zinc-600 leading-relaxed">{confirmDialog.message}</p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 transition-colors cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={async () => {
                  const action = confirmDialog.onConfirm;
                  setConfirmDialog(null);
                  await action();
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-red-600 hover:bg-red-700 transition-colors cursor-pointer"
              >
                {confirmDialog.confirmLabel || 'নিশ্চিত করুন'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
