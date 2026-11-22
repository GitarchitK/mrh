import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Users,
  Smartphone,
  Receipt,
  Wrench,
  CreditCard,
  PlusCircle,
  UserCheck,
  Package,
  ArrowRight,
  Sparkles,
  X,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenPinModal: () => void;
}

interface SearchResultItem {
  id: string;
  type: 'customer' | 'imei' | 'invoice' | 'repair' | 'action';
  title: string;
  subtitle: string;
  path?: string;
  action?: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose, onOpenPinModal }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  // Static quick actions
  const defaultActions: SearchResultItem[] = [
    {
      id: 'act-new-sale',
      type: 'action',
      title: 'New POS Sale',
      subtitle: 'Open fresh counter billing cart [F2]',
      path: '/admin/billing',
    },
    {
      id: 'act-new-repair',
      type: 'action',
      title: 'New Repair Intake',
      subtitle: 'Create device job sheet and intake card [F3]',
      path: '/admin/repairs/new',
    },
    {
      id: 'act-udhar',
      type: 'action',
      title: 'Udhar Khata (Customer Credit)',
      subtitle: 'View outstanding customer balances and aging reports',
      path: '/admin/customers',
    },
    {
      id: 'act-inventory',
      type: 'action',
      title: 'Inventory & Serialized Stock',
      subtitle: 'Search phone IMEIs, parts and accessory stock',
      path: '/admin/inventory',
    },
    {
      id: 'act-switch-staff',
      type: 'action',
      title: 'Switch Counter Staff PIN',
      subtitle: 'Switch active user via 4-digit PIN',
      action: () => {
        onClose();
        onOpenPinModal();
      },
    },
  ];

  // Dynamic search debounce
  useEffect(() => {
    if (!query.trim()) {
      setResults(defaultActions);
      return;
    }

    const cleanQuery = query.trim().toLowerCase();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const matchingActions = defaultActions.filter(
          (a) =>
            a.title.toLowerCase().includes(cleanQuery) ||
            a.subtitle.toLowerCase().includes(cleanQuery)
        );

        // Fetch live customers & serialized phones from server
        const [custRes, phoneRes] = await Promise.allSettled([
          apiRequest<any[]>(`/customers?q=${encodeURIComponent(cleanQuery)}`),
          apiRequest<any[]>(`/inventory?q=${encodeURIComponent(cleanQuery)}`),
        ]);

        const combined: SearchResultItem[] = [...matchingActions];

        if (custRes.status === 'fulfilled' && Array.isArray(custRes.value)) {
          custRes.value.slice(0, 4).forEach((c) => {
            combined.push({
              id: `cust-${c.id}`,
              type: 'customer',
              title: c.fullName || 'Customer',
              subtitle: `Phone: ${c.phone} | Bal: ₹${Number(c.outstandingBalance || 0).toFixed(2)}`,
              path: `/admin/customers/${c.id}`,
            });
          });
        }

        if (phoneRes.status === 'fulfilled' && Array.isArray(phoneRes.value)) {
          phoneRes.value.slice(0, 4).forEach((p) => {
            combined.push({
              id: `prod-${p.id}`,
              type: 'imei',
              title: p.name,
              subtitle: `SKU: ${p.sku} | In Stock: ${p.quantityAvailable} | ₹${(p.sellingPricePaise / 100).toFixed(2)}`,
              path: '/admin/inventory',
            });
          });
        }

        setResults(combined);
        setSelectedIndex(0);
      } catch (err) {
        console.warn('Search error in CommandPalette:', err);
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [query]);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < results.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : results.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const selected = results[selectedIndex];
      if (selected) {
        if (selected.action) {
          selected.action();
        } else if (selected.path) {
          navigate(selected.path);
          onClose();
        }
      }
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  const getIcon = (type: SearchResultItem['type']) => {
    switch (type) {
      case 'customer':
        return <Users className="w-4 h-4 text-blue-600" />;
      case 'imei':
        return <Smartphone className="w-4 h-4 text-emerald-600" />;
      case 'invoice':
        return <Receipt className="w-4 h-4 text-amber-600" />;
      case 'repair':
        return <Wrench className="w-4 h-4 text-purple-600" />;
      default:
        return <Sparkles className="w-4 h-4 text-m3-secondary" />;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-black/50 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        className="w-full max-w-xl rounded-m3-xl bg-m3-surface-container-lowest shadow-m3-elevation-4 border border-m3-outline-variant/40 overflow-hidden"
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-m3-outline-variant/30">
          <Search className="w-5 h-5 text-m3-outline" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search customers (@98300), IMEI (#35689), bills (!MRH), or type an action..."
            className="flex-1 bg-transparent text-sm font-medium text-m3-on-surface placeholder:text-m3-outline focus:outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 rounded-full text-m3-on-surface-variant hover:bg-m3-surface-container"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <span className="text-[11px] font-semibold text-m3-on-surface-variant bg-m3-surface-container px-2 py-0.5 rounded-m3-xs border border-m3-outline-variant/30">
            ESC
          </span>
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {loading && (
            <div className="p-4 text-center text-xs text-m3-on-surface-variant">
              Searching database...
            </div>
          )}

          {!loading && results.length === 0 && (
            <div className="p-8 text-center text-xs text-m3-on-surface-variant">
              No matching records found for "{query}".
            </div>
          )}

          {!loading &&
            results.map((item, index) => {
              const isSelected = index === selectedIndex;
              return (
                <div
                  key={item.id}
                  onClick={() => {
                    if (item.action) {
                      item.action();
                    } else if (item.path) {
                      navigate(item.path);
                      onClose();
                    }
                  }}
                  onMouseEnter={() => setSelectedIndex(index)}
                  className={`flex items-center justify-between p-3 rounded-m3-md cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-m3-primary-container text-m3-on-primary-container'
                      : 'hover:bg-m3-surface-container text-m3-on-surface'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-2 rounded-m3-sm ${
                        isSelected ? 'bg-white shadow-2xs' : 'bg-m3-surface-container-high'
                      }`}
                    >
                      {getIcon(item.type)}
                    </div>
                    <div>
                      <p className="text-sm font-medium leading-none mb-1">{item.title}</p>
                      <p
                        className={`text-xs ${
                          isSelected ? 'text-m3-on-primary-container/80' : 'text-m3-on-surface-variant'
                        }`}
                      >
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <ArrowRight
                    className={`w-4 h-4 opacity-0 transition-opacity ${
                      isSelected ? 'opacity-100 text-m3-on-primary-container' : ''
                    }`}
                  />
                </div>
              );
            })}
        </div>

        {/* Footer Shortcut Bar */}
        <div className="flex items-center justify-between px-4 py-2 bg-m3-surface-container-low border-t border-m3-outline-variant/20 text-[11px] text-m3-on-surface-variant">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
            <span>ESC Close</span>
          </div>
          <span className="font-medium">Rajib da Mobile Repairing House</span>
        </div>
      </motion.div>
    </div>
  );
};
