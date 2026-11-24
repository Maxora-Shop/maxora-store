import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
  ShoppingBag,
  Search,
  Truck,
  Phone,
  LayoutGrid,
  ChevronDown,
  PackageCheck,
  X,
  Heart,
  User,
  UserCheck,
  Menu,
  Home,
  Cpu,
  Watch,
  Shirt,
  Sparkles,
  Baby,
  Utensils,
  Headphones,
  Gift,
  ArrowRight,
  Tag,
} from 'lucide-react';
import { prefetchProduct } from '../utils/prefetch';
import { StoreSettings, Category, Product, Customer } from '../types';
import { TaxonomyCategory, TaxonomyFilterState, matchesTaxonomyField } from '../utils/taxonomy';
import {
  CategoryMegaMenu,
  MegaMenuCategoryItem,
  MegaMenuSubItem,
  MegaMenuProductType,
} from './CategoryMegaMenu';
import { useTaxonomy } from '../context/TaxonomyContext';

interface NavbarProps {
  settings: StoreSettings;
  cartCount: number;
  wishlistCount?: number;
  customer?: Customer | null;
  onOpenCart: () => void;
  onOpenWishlist?: () => void;
  onOpenTracker: () => void;
  onOpenCustomerAccount: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  categories?: Category[];
  selectedCategory?: string;
  onSelectCategory?: (slug: string) => void;
  taxonomy?: TaxonomyCategory[];
  currentTaxonomyFilter?: Partial<TaxonomyFilterState>;
  onSelectTaxonomy?: (filter: {
    category?: string;
    subCategory?: string;
    productType?: string;
    childCategory?: string;
  }) => void;
  products?: Product[];
  onSelectProduct?: (product: Product) => void;
  onOpenAboutUs?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  settings,
  cartCount,
  wishlistCount = 0,
  customer = null,
  onOpenCart,
  onOpenWishlist,
  onOpenTracker,
  onOpenCustomerAccount,
  onOpenAboutUs,
  searchQuery,
  onSearchChange,
  categories: propCategories = [],
  selectedCategory = '',
  onSelectCategory,
  taxonomy: propTaxonomy = [],
  currentTaxonomyFilter = {} as Partial<TaxonomyFilterState>,
  onSelectTaxonomy,
  products = [],
  onSelectProduct,
}) => {
  const taxonomyContext = useTaxonomy();
  const categories = (propCategories && propCategories.length > 0) ? propCategories : taxonomyContext.reconciledCategories;
  const taxonomy = (propTaxonomy && propTaxonomy.length > 0) ? propTaxonomy : taxonomyContext.taxonomyTree;

  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [activeMegaMenu, setActiveMegaMenu] = useState<string | null>(null);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const navContainerRef = useRef<HTMLDivElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const mobileSearchContainerRef = useRef<HTMLDivElement>(null);

  // Close mega menu and search dropdown on escape or click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      // If clicking inside the nav container or mega menu, do not close mega menu here
      if (
        navContainerRef.current &&
        (navContainerRef.current.contains(target) || target.closest('[data-mega-menu="true"]'))
      ) {
        // keep menu
      } else {
        setActiveMegaMenu(null);
      }

      // Close instant search dropdown if clicked outside
      const inDesktopSearch = searchContainerRef.current && searchContainerRef.current.contains(target);
      const inMobileSearch = mobileSearchContainerRef.current && mobileSearchContainerRef.current.contains(target);
      if (!inDesktopSearch && !inMobileSearch) {
        setIsSearchFocused(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveMegaMenu(null);
        setIsSearchFocused(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Compute live instant search results (top 6 matches)
  const instantSearchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || q.length < 1) return [];
    return products
      .filter((p) => {
        const name = (p.name || '').toLowerCase();
        const brand = (p.brand || '').toLowerCase();
        const cat = (p.category || '').toLowerCase();
        const sub = ((p as any).subcategory || p.sub_category || '').toLowerCase();
        const sku = (p.sku || '').toLowerCase();
        return name.includes(q) || brand.includes(q) || cat.includes(q) || sub.includes(q) || sku.includes(q);
      })
      .slice(0, 6);
  }, [products, searchQuery]);

  const handleSelectInstantProduct = (prod: Product) => {
    setIsSearchFocused(false);
    setMobileSearchOpen(false);
    if (onSelectProduct) {
      onSelectProduct(prod);
    }
  };

  const handleViewAllResults = () => {
    setIsSearchFocused(false);
    setMobileSearchOpen(false);
    const el = document.getElementById('products-catalog-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleLogoClick = () => {
    if (onSelectTaxonomy) {
      onSelectTaxonomy({
        category: '',
        subCategory: '',
        productType: '',
        childCategory: '',
      });
    } else if (onSelectCategory) {
      onSelectCategory('');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTaxonomySelect = (filter: {
    category?: string;
    subCategory?: string;
    productType?: string;
    childCategory?: string;
    categoryId?: string;
    subCategoryId?: string;
    productTypeId?: string;
    childCategoryId?: string;
  }) => {
    if (onSelectTaxonomy) {
      onSelectTaxonomy(filter);
    } else if (onSelectCategory && filter.category) {
      onSelectCategory(filter.category);
    }
  };

  // Dynamic Icon Resolver for any category name or slug
  const getCategoryIcon = (name: string, slug: string): React.ReactNode => {
    const s = `${slug} ${name}`.toLowerCase();
    if (s.includes('electronic') || s.includes('cpu') || s.includes('computer')) return <Cpu className="w-3.5 h-3.5" />;
    if (s.includes('gadget') || s.includes('watch')) return <Watch className="w-3.5 h-3.5" />;
    if (s.includes('audio') || s.includes('headphone') || s.includes('earbud') || s.includes('sound')) return <Headphones className="w-3.5 h-3.5" />;
    if (s.includes('beauty') || s.includes('health') || s.includes('personal') || s.includes('skin') || s.includes('hair')) return <Sparkles className="w-3.5 h-3.5" />;
    if (s.includes('kitchen') || s.includes('appliance') || s.includes('cook') || s.includes('dining')) return <Utensils className="w-3.5 h-3.5" />;
    if (s.includes('home') || s.includes('living')) return <Home className="w-3.5 h-3.5" />;
    if (s.includes('kid') || s.includes('baby') || s.includes('toy')) return <Baby className="w-3.5 h-3.5" />;
    if (s.includes('lifestyle') || s.includes('bag') || s.includes('fashion') || s.includes('backpack')) return <Shirt className="w-3.5 h-3.5" />;
    if (s.includes('accessori') || s.includes('wallet') || s.includes('charger')) return <ShoppingBag className="w-3.5 h-3.5" />;
    return <LayoutGrid className="w-3.5 h-3.5" />;
  };

  // Combine ALL active registered & taxonomy categories dynamically from the Admin Panel / Database
  const allMegaMenuCategories = useMemo<MegaMenuCategoryItem[]>(() => {
    const list: MegaMenuCategoryItem[] = [];
    const seenSlugs = new Set<string>();

    // 1. Process 4-tier taxonomy categories (includes real subcategories & product counts)
    (taxonomy || []).forEach((tCat) => {
      if (!tCat || !tCat.name) return;
      const slug = tCat.slug || tCat.name.toLowerCase().replace(/[\s_&]+/g, '-');
      if (seenSlugs.has(slug)) return;

      // Filter out if explicitly hidden in categories registry (active: 0)
      const regCat = categories.find(
        (c) =>
          c.slug === slug ||
          (c.id && tCat.id && c.id === tCat.id) ||
          c.name.toLowerCase() === tCat.name.toLowerCase()
      );
      if (regCat && (regCat.active === 0 || regCat.active === false || String(regCat.active) === '0')) {
        return; // Skip hidden categories
      }

      seenSlugs.add(slug);

      const subcategories: MegaMenuSubItem[] = (tCat.subCategories || []).map((s) => ({
        id: s.id,
        name: s.name,
        slug: s.slug,
        count: s.count,
        parentCatSlug: slug,
        parentCatId: tCat.id,
        productTypes: (s.productTypes || []).map((pt) => ({
          id: pt.id,
          name: pt.name,
          slug: pt.slug,
          count: pt.count,
        })),
      }));

      list.push({
        id: tCat.id,
        name: tCat.name,
        slug,
        icon: getCategoryIcon(tCat.name, slug),
        count: tCat.count,
        subcategories,
      });
    });

    // 2. Also include any registered categories in database that have active: 1 but might not have products yet
    (categories || []).forEach((c) => {
      if (!c || !c.name) return;
      if (c.active === 0 || c.active === false || String(c.active) === '0') return;
      const slug = c.slug || c.name.toLowerCase().replace(/[\s_&]+/g, '-');
      if (seenSlugs.has(slug)) return;
      seenSlugs.add(slug);

      list.push({
        id: c.id,
        name: c.name,
        slug,
        icon: getCategoryIcon(c.name, slug),
        count: 0,
        subcategories: [],
      });
    });

    // Sort categories according to display_order or products count
    return list.sort((a, b) => {
      const catA = categories.find((c) => c.slug === a.slug || c.id === a.id);
      const catB = categories.find((c) => c.slug === b.slug || c.id === b.id);
      const orderA = catA?.display_order ?? 999;
      const orderB = catB?.display_order ?? 999;
      if (orderA !== orderB) return orderA - orderB;
      return (b.count || 0) - (a.count || 0);
    });
  }, [taxonomy, categories]);

  // Find currently active category object when a specific category mega-menu is open
  const currentActiveCategory = useMemo<MegaMenuCategoryItem | null>(() => {
    if (!activeMegaMenu || activeMegaMenu === 'all') return null;
    return allMegaMenuCategories.find((c) => c.slug === activeMegaMenu || c.id === activeMegaMenu) || null;
  }, [activeMegaMenu, allMegaMenuCategories]);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xl shadow-sm border-b border-zinc-200/80 w-full max-w-full">
      {/* 1. Slim Announcement / Top Bar matching screenshot */}
      <div className="bg-slate-950 text-zinc-300 text-[11px] sm:text-xs py-2 px-3 sm:px-6 lg:px-8 xl:px-10 2xl:px-12 w-full border-b border-slate-800">
        <div className="max-w-[1720px] 2xl:max-w-[1840px] mx-auto flex items-center justify-between gap-3 w-full">
          <div className="flex items-center gap-2 text-[11px] sm:text-xs text-zinc-300 font-medium truncate">
            <Truck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            {settings.free_delivery_enabled === true ? (
              <>
                <span className="font-semibold text-white">
                  Free Delivery on orders above ৳{(Number(settings.free_delivery_threshold) > 0 ? Number(settings.free_delivery_threshold) : 2000).toLocaleString('en-BD')}
                </span>
                <span className="text-zinc-600 hidden xs:inline">|</span>
                <span className="hidden xs:inline">
                  {settings.promo_text?.trim() || "Cash on Delivery Available"}
                </span>
                <span className="text-zinc-600 hidden md:inline">|</span>
                <span className="hidden md:inline">Fast Delivery Across Bangladesh</span>
              </>
            ) : (
              <>
                <span className="font-semibold text-white">
                  {settings.promo_text?.trim() || "Cash on Delivery Available Across Bangladesh"}
                </span>
                <span className="text-zinc-600 hidden xs:inline">|</span>
                <span className="hidden xs:inline">Fast Delivery Across Bangladesh (64 Districts)</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3 sm:gap-5 text-zinc-300 shrink-0 text-[11px] sm:text-xs font-medium">
            <button
              onClick={onOpenTracker}
              aria-label="Track Order"
              className="hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <PackageCheck className="w-3.5 h-3.5 text-zinc-400" />
              <span>Track Order</span>
            </button>
            {settings.phone && (
              <>
                <span className="text-zinc-700 hidden md:inline">•</span>
                <a
                  href={`tel:${settings.phone}`}
                  className="hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer hidden md:flex font-semibold"
                >
                  <Phone className="w-3.5 h-3.5 text-zinc-400" />
                  <span>{settings.phone}</span>
                </a>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 2. Main Marketplace Header: [Logo] [Search] [Login] [Wishlist] [Cart] */}
      <div className="max-w-[1720px] 2xl:max-w-[1840px] mx-auto px-3 sm:px-6 lg:px-8 xl:px-10 2xl:px-12 h-[68px] sm:h-[84px] flex items-center justify-between gap-3 sm:gap-6 w-full">
        {/* Logo & Store Name */}
        <button
          onClick={handleLogoClick}
          aria-label="Maxora Home"
          className="flex items-center gap-2.5 text-left group cursor-pointer shrink-0 max-w-[220px] sm:max-w-none"
        >
          {settings.logo_url ? (
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl overflow-hidden bg-white border border-zinc-200/80 flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform shrink-0">
              <img
                src={settings.logo_url}
                alt={settings.store_name || "Store Logo"}
                width={40}
                height={40}
                fetchPriority="high"
                decoding="async"
                className="w-full h-full object-contain p-0.5"
                onError={(e) => {
                  (e.currentTarget as HTMLElement).style.display = 'none';
                  const fallback = e.currentTarget.parentElement?.querySelector('.navbar-logo-fallback') as HTMLElement;
                  if (fallback) fallback.style.display = 'flex';
                }}
              />
              <div
                className="navbar-logo-fallback hidden w-full h-full bg-zinc-950 text-white items-center justify-center font-black text-xl tracking-tight"
              >
                {(settings.store_name?.trim() || 'M').charAt(0).toUpperCase()}
              </div>
            </div>
          ) : (
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-zinc-950 text-white flex items-center justify-center font-black text-xl tracking-tight shadow-md group-hover:scale-105 transition-transform shrink-0">
              {(settings.store_name?.trim() || 'M').charAt(0).toUpperCase()}
            </div>
          )}
          <span className="text-lg sm:text-2xl font-extrabold tracking-tight text-slate-950 group-hover:text-sky-700 transition-colors truncate">
            {settings.store_name || "Maxora Shop BD"}
          </span>
        </button>

        {/* Center Search Bar with Live Instant Results Dropdown */}
        <div className="flex-1 max-w-2xl mx-2 hidden sm:block relative" ref={searchContainerRef}>
          <div className="relative flex items-center w-full">
            <input
              type="text"
              placeholder="Search for products, categories, brands..."
              value={searchQuery}
              onFocus={() => setIsSearchFocused(true)}
              onChange={(e) => {
                onSearchChange(e.target.value);
                setIsSearchFocused(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setIsSearchFocused(false);
                } else if (e.key === 'Enter') {
                  handleViewAllResults();
                }
              }}
              className="w-full bg-slate-50 hover:bg-white focus:bg-white text-slate-900 text-sm pl-5 pr-14 py-3 rounded-2xl border border-slate-200 focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 focus:outline-none transition-all placeholder:text-slate-400 shadow-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  setIsSearchFocused(false);
                }}
                aria-label="Clear Search Input"
                className="absolute right-14 text-xs text-zinc-400 hover:text-zinc-700 bg-zinc-200 rounded-full w-5 h-5 flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            )}
            <button
              type="button"
              onClick={handleViewAllResults}
              className="absolute right-1 top-1 bottom-1 px-4 bg-[#0f172a] hover:bg-zinc-800 text-white rounded-lg flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Search"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>

          {/* Live Instant Search Dropdown (Desktop) */}
          {isSearchFocused && searchQuery.trim().length >= 1 && (
            <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl border border-zinc-200/90 shadow-2xl z-50 overflow-hidden animate-in fade-in-50 slide-in-from-top-1 duration-150 divide-y divide-zinc-100">
              <div className="px-4 py-2.5 bg-zinc-50/90 flex items-center justify-between text-xs font-bold text-zinc-600">
                <span className="flex items-center gap-1.5">
                  <Search className="w-3.5 h-3.5 text-zinc-500" />
                  <span>ম্যাচিং প্রোডাক্ট ({instantSearchResults.length})</span>
                </span>
                <span className="text-[11px] text-zinc-400 font-normal">ESC দিয়ে বন্ধ করুন</span>
              </div>

              {instantSearchResults.length > 0 ? (
                <div className="max-h-[380px] overflow-y-auto divide-y divide-zinc-100">
                  {instantSearchResults.map((prod) => {
                    const sellingPrice = Number(prod.selling_price || 0);
                    const discount = Number(prod.discount || 0);
                    const finalPrice = Math.max(0, sellingPrice - discount);
                    const thumb =
                      prod.image_url ||
                      (prod.images && prod.images[0]) ||
                      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&auto=format&fit=crop&q=80';

                    return (
                      <button
                        key={prod.id}
                        type="button"
                        onClick={() => handleSelectInstantProduct(prod)}
                        onMouseEnter={() => prefetchProduct(prod)}
                        onPointerEnter={() => prefetchProduct(prod)}
                        onTouchStart={() => prefetchProduct(prod)}
                        aria-label={`View ${prod.name}`}
                        className="w-full text-left p-3 hover:bg-emerald-50/50 flex items-center gap-3 transition-colors cursor-pointer group"
                      >
                        <div className="w-12 h-12 rounded-xl bg-zinc-50 border border-zinc-200/80 overflow-hidden shrink-0 flex items-center justify-center p-0.5">
                          <img
                            src={thumb}
                            alt={prod.name}
                            width={48}
                            height={48}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-bold text-zinc-900 group-hover:text-emerald-700 truncate leading-snug">
                            {prod.name}
                          </h4>
                          <div className="flex items-center gap-2 mt-0.5 text-[11px] text-zinc-500">
                            {prod.category && (
                              <span className="truncate max-w-[120px] bg-zinc-100 px-1.5 py-0.2 rounded text-[10px] font-medium text-zinc-700">
                                {prod.category}
                              </span>
                            )}
                            {prod.brand && (
                              <span className="font-semibold text-zinc-600 truncate max-w-[100px]">
                                {prod.brand}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-xs font-black text-zinc-950">
                            ৳{finalPrice.toLocaleString('en-BD')}
                          </div>
                          {discount > 0 && (
                            <div className="text-[10px] text-zinc-400 line-through">
                              ৳{sellingPrice.toLocaleString('en-BD')}
                            </div>
                          )}
                        </div>
                        <ArrowRight className="w-4 h-4 text-zinc-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-6 text-center text-zinc-500">
                  <p className="text-xs font-semibold text-zinc-700">"{searchQuery}" দিয়ে কোনো প্রোডাক্ট মেলেনি</p>
                  <p className="text-[11px] text-zinc-400 mt-1">অন্য কোনো প্রোডাক্টের নাম বা ব্র্যান্ড লিখে চেষ্টা করুন</p>
                </div>
              )}

              {instantSearchResults.length > 0 && (
                <button
                  type="button"
                  onClick={handleViewAllResults}
                  aria-label={`View all search results (${instantSearchResults.length}+)`}
                  className="w-full py-2.5 px-4 bg-zinc-50 hover:bg-zinc-100 text-center text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>সবগুলো সার্চ ফলাফল দেখুন ({instantSearchResults.length}+)</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right utility items: [Login/Register] [Wishlist] [Cart] */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {/* Mobile Search Toggle */}
          <button
            onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
            className="sm:hidden p-2 rounded-xl border border-zinc-200 text-zinc-700 hover:bg-zinc-100 flex items-center justify-center cursor-pointer"
            aria-label="Toggle Mobile Search"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Login / Customer Account Button */}
          <button
            id="navbar-customer-account-button"
            onClick={onOpenCustomerAccount}
            aria-label={customer ? "Customer Account" : "Login or Register"}
            className={`flex items-center gap-1.5 text-xs sm:text-sm font-semibold px-2.5 py-2 rounded-xl border transition-colors cursor-pointer ${
              customer
                ? 'bg-emerald-50 text-emerald-950 border-emerald-300'
                : 'bg-white text-zinc-700 hover:text-zinc-950 hover:bg-zinc-50 border-zinc-200'
            }`}
          >
            {customer ? (
              <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <User className="w-4 h-4 text-zinc-600 shrink-0" />
            )}
            <span className="hidden md:inline">
              {customer ? (customer.name ? customer.name.split(' ')[0] : 'Account') : 'Login / Register'}
            </span>
          </button>

          {/* Wishlist Button */}
          {onOpenWishlist && (
            <button
              id="wishlist-trigger-button"
              onClick={onOpenWishlist}
              aria-label={`View Wishlist (${wishlistCount} items)`}
              className={`flex items-center gap-1.5 text-xs sm:text-sm font-semibold px-2.5 py-2 rounded-xl border transition-colors cursor-pointer relative ${
                wishlistCount > 0
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-white text-zinc-700 hover:text-zinc-950 hover:bg-zinc-50 border-zinc-200'
              }`}
              title="View Wishlist"
            >
              <Heart
                className={`w-4 h-4 shrink-0 ${
                  wishlistCount > 0 ? 'fill-rose-500 text-rose-500' : 'text-zinc-600'
                }`}
              />
              <span className="hidden md:inline">Wishlist</span>
              {wishlistCount > 0 && (
                <span className="bg-rose-600 text-white font-extrabold text-[10px] w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                  {wishlistCount}
                </span>
              )}
            </button>
          )}

          {/* Cart Trigger Button */}
          <button
            id="cart-trigger-button"
            onClick={onOpenCart}
            className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-800 hover:text-sky-700 px-3 sm:px-4 py-2.5 rounded-xl border border-slate-200 hover:border-sky-200 hover:bg-sky-50/60 transition-all cursor-pointer relative"
            aria-label={`Shopping Cart (${cartCount} items)`}
          >
            <div className="relative">
              <ShoppingBag className="w-5 h-5 text-zinc-800" />
              <span className="absolute -top-2 -right-2.5 bg-rose-600 text-white font-extrabold text-[10px] min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center shadow-xs">
                {cartCount}
              </span>
            </div>
            <span className="hidden sm:inline font-bold">Cart</span>
          </button>
        </div>
      </div>

      {/* 3. Sub-Navigation Bar (Clean Dark Navy #0f172a with responsive horizontal scroll) */}
      <div className="bg-slate-900 text-white text-xs font-semibold w-full border-t border-b border-slate-800 relative z-30 shadow-sm">
        <div
          ref={navContainerRef}
          className="max-w-[1720px] 2xl:max-w-[1840px] mx-auto px-3 sm:px-6 lg:px-8 xl:px-10 2xl:px-12 flex items-center gap-2 sm:gap-3 py-2 overflow-x-auto no-scrollbar scroll-smooth"
        >
          {/* 1. All Categories Button */}
          <button
            type="button"
            id="navbar-categories-menu-button"
            data-nav-category-button="true"
            onClick={() => {
              setActiveMegaMenu((prev) => (prev ? null : 'all'));
            }}
            className={`flex items-center gap-2 font-bold px-3 py-1.5 rounded-lg border transition-all cursor-pointer text-xs shrink-0 ${
              activeMegaMenu
                ? 'bg-slate-800 text-teal-300 border-teal-500/80 shadow-xs'
                : 'text-white hover:text-teal-300 bg-slate-800/90 hover:bg-slate-800 border-slate-700/60'
            }`}
            aria-expanded={Boolean(activeMegaMenu)}
            aria-haspopup="true"
            aria-label="All Categories Menu"
          >
            <Menu className="w-3.5 h-3.5 text-teal-400 shrink-0" />
            <span>All Categories</span>
            <ChevronDown
              className={`w-3 h-3 text-zinc-400 transition-transform shrink-0 duration-150 ${
                activeMegaMenu ? 'rotate-180 text-teal-400' : ''
              }`}
            />
          </button>

          {/* Vertical divider */}
          <div className="h-4 w-px bg-slate-800 shrink-0 hidden sm:block" />

          {/* Category Navigation Row */}
          <nav className="flex items-center gap-1 sm:gap-1.5 shrink-0 py-0.5" aria-label="Category Navigation">
            {/* 2. Home button */}
            <button
              type="button"
              id="navbar-home-button"
              data-nav-category-button="true"
              onClick={() => {
                setActiveMegaMenu(null);
                handleLogoClick();
              }}
              aria-label="Home"
              className={`px-3 py-1.5 rounded-lg text-xs transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 shrink-0 ${
                !currentTaxonomyFilter.category && !activeMegaMenu
                  ? 'text-teal-300 bg-slate-800/90 font-bold border-b-2 border-teal-400'
                  : 'text-zinc-300 hover:text-teal-300 hover:bg-slate-800/50 font-medium'
              }`}
            >
              <Home className="w-3.5 h-3.5 text-zinc-400" />
              <span>Home</span>
            </button>
            {onOpenAboutUs && (
              <button
                type="button"
                id="navbar-about-us-button"
                onClick={() => {
                  setActiveMegaMenu(null);
                  onOpenAboutUs();
                }}
                aria-label="About Us"
                className="px-3 py-1.5 rounded-lg text-xs transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 shrink-0 text-zinc-300 hover:text-teal-300 hover:bg-slate-800/50 font-medium"
              >
                <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                <span>About Us</span>
              </button>
            )}
          </nav>
        </div>

        {/* The Clean White Mega-Menu opening directly below the dark navy category bar */}
        <CategoryMegaMenu
          isOpen={Boolean(activeMegaMenu)}
          activeMenu={activeMegaMenu}
          allCategories={allMegaMenuCategories}
          currentCategory={currentActiveCategory}
          currentFilter={currentTaxonomyFilter}
          onSelectTaxonomy={handleTaxonomySelect}
          onClose={() => setActiveMegaMenu(null)}
        />
      </div>

      {/* Mobile Search Bar Expandable */}
      {mobileSearchOpen && (
        <div
          ref={mobileSearchContainerRef}
          className="sm:hidden px-3 pb-4 pt-3 border-t border-slate-100 bg-white animate-in slide-in-from-top-2 duration-200 relative shadow-lg"
        >
          <div className="relative w-full">
            <input
              type="text"
              placeholder="Search products by name..."
              value={searchQuery}
              onFocus={() => setIsSearchFocused(true)}
              onChange={(e) => {
                onSearchChange(e.target.value);
                setIsSearchFocused(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setIsSearchFocused(false);
                  setMobileSearchOpen(false);
                } else if (e.key === 'Enter') {
                  handleViewAllResults();
                }
              }}
              autoFocus
              className="w-full bg-zinc-100 text-zinc-900 text-xs sm:text-sm pl-9 pr-8 py-2.5 rounded-xl border border-zinc-300 focus:outline-none focus:border-zinc-950 focus:bg-white"
            />
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-3 shrink-0" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  setIsSearchFocused(false);
                }}
                aria-label="Clear Search Input"
                className="absolute right-3 top-2.5 text-xs text-zinc-400 hover:text-zinc-600 bg-zinc-200 rounded-full w-4 h-4 flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          {/* Mobile Instant Search Dropdown */}
          {isSearchFocused && searchQuery.trim().length >= 1 && (
            <div className="mt-2 bg-white rounded-xl border border-zinc-200 shadow-xl overflow-hidden divide-y divide-zinc-100 max-h-[60vh] overflow-y-auto">
              <div className="px-3 py-2 bg-zinc-50 flex items-center justify-between text-[11px] font-bold text-zinc-500">
                <span>ম্যাচিং প্রোডাক্ট ({instantSearchResults.length})</span>
                <button
                  type="button"
                  onClick={() => setIsSearchFocused(false)}
                  aria-label="Close search dropdown"
                  className="text-zinc-400 hover:text-zinc-700 cursor-pointer"
                >
                  ✕ বন্ধ করুন
                </button>
              </div>

              {instantSearchResults.length > 0 ? (
                <div className="divide-y divide-zinc-100">
                  {instantSearchResults.map((prod) => {
                    const sellingPrice = Number(prod.selling_price || 0);
                    const discount = Number(prod.discount || 0);
                    const finalPrice = Math.max(0, sellingPrice - discount);
                    const thumb =
                      prod.image_url ||
                      (prod.images && prod.images[0]) ||
                      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&auto=format&fit=crop&q=80';

                    return (
                      <button
                        key={prod.id}
                        type="button"
                        onClick={() => handleSelectInstantProduct(prod)}
                        aria-label={`View ${prod.name}`}
                        className="w-full text-left p-2.5 hover:bg-emerald-50/50 flex items-center gap-2.5 active:bg-zinc-100 transition-colors cursor-pointer"
                      >
                        <div className="w-10 h-10 rounded-lg bg-zinc-50 border border-zinc-200/80 overflow-hidden shrink-0 flex items-center justify-center p-0.5">
                          <img
                            src={thumb}
                            alt={prod.name}
                            width={40}
                            height={40}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-bold text-zinc-900 truncate">
                            {prod.name}
                          </h4>
                          <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-zinc-500">
                            {prod.category && <span className="truncate max-w-[100px]">{prod.category}</span>}
                            {prod.brand && <span>• {prod.brand}</span>}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-xs font-black text-zinc-950">
                            ৳{finalPrice.toLocaleString('en-BD')}
                          </div>
                          {discount > 0 && (
                            <div className="text-[9px] text-zinc-400 line-through">
                              ৳{sellingPrice.toLocaleString('en-BD')}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-4 text-center text-zinc-500 text-xs">
                  কোনো প্রোডাক্ট মেলেনি
                </div>
              )}

              {instantSearchResults.length > 0 && (
                <button
                  type="button"
                  onClick={handleViewAllResults}
                  aria-label={`View all matching products (${instantSearchResults.length}+)`}
                  className="w-full py-2.5 px-3 bg-zinc-50 hover:bg-zinc-100 text-center text-xs font-bold text-emerald-700 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <span>সবগুলো প্রোডাক্ট দেখুন ({instantSearchResults.length}+)</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </header>
  );
};
