import { useState, useEffect, useRef, ChangeEvent, FC } from 'react';
import { 
  ShoppingCart, User, Users, LogOut, Plus, Minus, Search, 
  Utensils, Gift, Briefcase, Phone, Lock, ChevronRight, MapPin, Loader2,
  Trash2, CreditCard, Settings, Camera, X, CheckCircle, AlertCircle, Info, Volume2, QrCode,
  Clock, ChefHat, Bike, Download, Image as ImageIcon, Eye, Share2, RefreshCw, AlertTriangle, XCircle, Power, Play,
  ChevronLeft, Receipt, Home, DollarSign, Heart, CalendarClock, Edit3, Printer, Copy
} from 'lucide-react';
import ImageGenerator from './components/ImageGenerator';
import { 
  getMenu, getStoreSettings, registerCustomer, loginCustomer, createOrder, 
  subscribeToSettings, getOrders, updateOrderStatus, saveMenuItem, deleteMenuItem,
  updateStoreSettings, getAffiliates, markAffiliatePaid, seedDatabase, clearOrders,
  verifyReferralCode, subscribeToOrders, fetchMonthlyRewards, getAllCustomers,
  isFirebaseConnected, subscribeToMenu, testGoogleSheetConnection, updateAffiliateMarkup, getPublicAffiliateInfo,
  getCustomerById
} from './services/dataService';
import { MenuItem, CartItem, Order, StoreSettings, Affiliate, Customer, MonthlyReward, MenuOption, OrderStatus } from './types';

interface ToastProps {
  message: string;
  type: 'success' | 'error' | 'info';
  onClose: () => void;
}

const Toast: FC<ToastProps> = ({ message, type, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const bg = type === 'success' ? 'bg-green-500' : type === 'error' ? 'bg-red-500' : 'bg-blue-500';
  const icon = type === 'success' ? <CheckCircle size={18} /> : type === 'error' ? <AlertCircle size={18} /> : <Info size={18} />;

  return (
    <div className={`fixed top-4 right-4 ${bg} text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 animate-in slide-in-from-right z-[100]`}>
      {icon}
      <span className="font-medium">{message}</span>
      <button onClick={onClose} className="ml-2 opacity-80 hover:opacity-100"><X size={16} /></button>
    </div>
  );
};

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; 
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c; 
  return d;
}

function deg2rad(deg: number) {
  return deg * (Math.PI / 180);
}

const App = () => {
  const [view, setView] = useState<'customer' | 'admin' | 'checkout' | 'order-status'>('customer');
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [currentUser, setCurrentUser] = useState<Customer | null>(null);
  const [monthlyReward, setMonthlyReward] = useState<MonthlyReward | null>(null);
  const [isRewardLoading, setIsRewardLoading] = useState(false);
  
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);

  const [isMenuLoading, setIsMenuLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('ทั้งหมด');
  const [showCart, setShowCart] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [showItemModal, setShowItemModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [selectedOptions, setSelectedOptions] = useState<MenuOption[]>([]);
  const [showProfile, setShowProfile] = useState(false);
  const [toasts, setToasts] = useState<{id: number, message: string, type: 'success'|'error'|'info'}[]>([]);
  const [activeTab, setActiveTab] = useState<'orders' | 'menu' | 'settings' | 'affiliates'>('orders');

  const [checkoutName, setCheckoutName] = useState('');
  const [checkoutPhone, setCheckoutPhone] = useState('');
  const [checkoutAddress, setCheckoutAddress] = useState('');
  const [checkoutLocation, setCheckoutLocation] = useState<{lat:number, lng:number} | null>(null);
  const [checkoutSlip, setCheckoutSlip] = useState<string | null>(null);
  const [referralCodeInput, setReferralCodeInput] = useState('');
  const [isReferralValid, setIsReferralValid] = useState<boolean | null>(null);
  const [useMonthlyReward, setUseMonthlyReward] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPaymentQr, setShowPaymentQr] = useState(false);

  const [loginPhone, setLoginPhone] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPass, setRegPass] = useState('');
  const [regReferral, setRegReferral] = useState('');
  const [showPartnerInput, setShowPartnerInput] = useState(false);
  const [partnerSecret, setPartnerSecret] = useState('');

  const [adminPass, setAdminPass] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [affiliates, setAffiliates] = useState<Affiliate[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]); 
  const [editingMenuId, setEditingMenuId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formCategory, setFormCategory] = useState('อาหารจานเดียว');
  const [formDesc, setFormDesc] = useState('');
  const [formImage, setFormImage] = useState('');
  const [formIsAvailable, setFormIsAvailable] = useState(true);
  const [formOptions, setFormOptions] = useState<MenuOption[]>([]);
  const [newOptionName, setNewOptionName] = useState('');
  const [newOptionPrice, setNewOptionPrice] = useState('');
  const [showSlipModal, setShowSlipModal] = useState<string | null>(null);
  const [showPartnerQrModal, setShowPartnerQrModal] = useState<Affiliate | null>(null);
  
  // New state for Markup Modal
  const [showMarkupModal, setShowMarkupModal] = useState<Affiliate | null>(null);
  const [markupInputValue, setMarkupInputValue] = useState('');

  const [settingName, setSettingName] = useState('');
  const [settingFee, setSettingFee] = useState('');
  const [settingFeeKm, setSettingFeeKm] = useState('');
  const [settingFreeDist, setSettingFreeDist] = useState('');
  const [settingWebhook, setSettingWebhook] = useState('');
  const [settingLogo, setSettingLogo] = useState('');
  const [settingSound, setSettingSound] = useState('');
  const [settingStoreLat, setSettingStoreLat] = useState('');
  const [settingStoreLng, setSettingStoreLng] = useState('');
  const [settingQr, setSettingQr] = useState('');
  const [settingPromptPay, setSettingPromptPay] = useState('');
  const [settingIsOpen, setSettingIsOpen] = useState(true);
  const [testingWebhook, setTestingWebhook] = useState(false);

  // New state for guest markup via URL
  const [guestMarkup, setGuestMarkup] = useState<number>(0);
  const [guestReferrerName, setGuestReferrerName] = useState<string | null>(null);

  const notificationAudioRef = useRef<HTMLAudioElement | null>(null);
  const settingsRef = useRef<StoreSettings | null>(null);

  const getNextThaiMonth = () => {
      const months = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
      const nextMonthIndex = (new Date().getMonth() + 1) % 12;
      return months[nextMonthIndex];
  };

  const addToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
  };

  const removeToast = (id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const formatPrice = (num: number | undefined | null) => {
    if (num === undefined || num === null) return '0';
    return num.toLocaleString('th-TH', { maximumFractionDigits: 2, minimumFractionDigits: 0 });
  };

  const getPrice = (price: number) => {
      // Priority: Logged in User Markup > Guest Link Markup > 0
      const markup = currentUser?.markupPerItem || guestMarkup || 0;
      return price + markup;
  };

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    // 1. Load User from Local Storage (Auto Login)
    const storedUser = localStorage.getItem('cose_user');
    if (storedUser) {
        try {
            const user = JSON.parse(storedUser);
            setCurrentUser(user);
            if (user.phone) setCheckoutPhone(user.phone);
            if (user.name) setCheckoutName(user.name);

            // FIX: Refresh User Data from DB to get latest Markup/Points
            getCustomerById(user.id).then(freshUser => {
                if (freshUser) {
                    console.log("Refreshed user data", freshUser);
                    setCurrentUser(freshUser);
                    localStorage.setItem('cose_user', JSON.stringify(freshUser));
                }
            });

        } catch(e) { console.error("Error restoring user session", e); }
    }

    // 2. Handle Markup & Referral Logic (URL > Session)
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('ref');

    if (ref) {
      // Case A: User accessed via Link/QR with ?ref=CODE
      setRegReferral(ref);
      setReferralCodeInput(ref);
      sessionStorage.setItem('cose_guest_ref', ref); // Persist Ref

      // Fetch Markup info for this ref
      getPublicAffiliateInfo(ref).then(info => {
          if (info) {
              setGuestMarkup(info.markupPerItem);
              setGuestReferrerName(info.name);
              // Persist Markup info
              sessionStorage.setItem('cose_guest_markup', info.markupPerItem.toString());
              sessionStorage.setItem('cose_guest_name', info.name);
          }
      });
    } else {
      // Case B: No URL Param, check Session Storage (Persistence)
      const storedRef = sessionStorage.getItem('cose_guest_ref');
      const storedMarkup = sessionStorage.getItem('cose_guest_markup');
      const storedName = sessionStorage.getItem('cose_guest_name');

      if (storedRef) {
          setRegReferral(storedRef);
          setReferralCodeInput(storedRef);
          
          // FIX: Re-verify markup for guest session
          getPublicAffiliateInfo(storedRef).then(info => {
              if (info) {
                  setGuestMarkup(info.markupPerItem);
                  setGuestReferrerName(info.name);
                  sessionStorage.setItem('cose_guest_markup', info.markupPerItem.toString());
                  sessionStorage.setItem('cose_guest_name', info.name);
              }
          });
      } else {
         if (storedMarkup) setGuestMarkup(Number(storedMarkup));
         if (storedName) setGuestReferrerName(storedName);
      }
    }

    // 3. Load Data & Subscriptions
    loadInitialData();
    const settingsSub = subscribeToSettings((payload) => {
      if (payload.new) {
        setSettings(prev => ({ ...prev, ...payload.new } as StoreSettings));
      }
    });

    const menuSub = subscribeToMenu((updatedMenu) => {
        setMenu(updatedMenu);
        setIsMenuLoading(false);
    });

    let isInitialLoad = true;
    const initialLoadTimeout = setTimeout(() => {
      isInitialLoad = false;
    }, 2500);

    const ordersSub = subscribeToOrders((payload) => {
      if (payload.eventType === 'INSERT') {
        const newOrder = payload.new;
        const isRecent = (Date.now() - newOrder.createdAt) < 60000;
        
        if (view === 'admin' && isRecent && !isInitialLoad) {
           if (settingsRef.current?.notificationSound) {
               playNotificationSound(settingsRef.current.notificationSound);
           }
           addToast(`มีออเดอร์ใหม่! #${newOrder.id.substring(0,4)}`, 'success');
        }

        setOrders(prev => {
            if (prev.some(o => o.id === newOrder.id)) return prev;
            return [newOrder, ...prev];
        });
        
      } else if (payload.eventType === 'UPDATE') {
        setOrders(prev => prev.map(o => o.id === payload.new.id ? payload.new : o));
        setActiveOrder(prev => {
            if (prev && prev.id === payload.new.id) {
                return payload.new;
            }
            return prev;
        });
      }
    });

    return () => {
      clearTimeout(initialLoadTimeout);
      settingsSub.unsubscribe();
      menuSub.unsubscribe();
      ordersSub.unsubscribe();
    };
  }, [view]);

  // 4. Cart Price Auto-Update Effect
  // If user logs in/out or markup changes, update prices in cart immediately
  useEffect(() => {
      const activeMarkup = currentUser?.markupPerItem || guestMarkup || 0;
      
      setCart(prevCart => {
          const needsUpdate = prevCart.some(item => item.price !== (item.originalPrice + activeMarkup));
          if (needsUpdate) {
              return prevCart.map(item => ({
                  ...item,
                  price: item.originalPrice + activeMarkup
              }));
          }
          return prevCart;
      });
  }, [currentUser, guestMarkup]);

  useEffect(() => {
    if (currentUser && currentUser.referralCode) {
      setIsRewardLoading(true);
      fetchMonthlyRewards(currentUser.referralCode)
        .then(data => {
            if (data) {
                console.log("Monthly Rewards Loaded:", data);
                setMonthlyReward(data);
            }
        })
        .finally(() => setIsRewardLoading(false));
    }
  }, [currentUser]);

  const loadInitialData = async () => {
    setIsMenuLoading(true);
    const [menuData, settingsData] = await Promise.all([getMenu(), getStoreSettings()]);
    setMenu(menuData);
    setSettings(settingsData);
    setIsMenuLoading(false);
  };

  const playNotificationSound = (base64Audio: string) => {
      try {
          if (!notificationAudioRef.current) {
              notificationAudioRef.current = new Audio();
          }

          const audio = notificationAudioRef.current;
          try {
             audio.pause();
             audio.currentTime = 0;
          } catch(e) {}
          
          audio.src = base64Audio;
          
          const playPromise = audio.play();
          if (playPromise !== undefined) {
              playPromise.catch(error => {
                  if (error.name !== 'AbortError') {
                      console.error("Audio play failed", error);
                  }
              });
          }
      } catch (e) { console.error(e); }
  };

  const handleLogin = async () => {
    if (!loginPhone || !loginPass) return addToast('กรุณากรอกเบอร์โทรและรหัสผ่าน', 'error');
    const user = await loginCustomer(loginPhone, loginPass);
    if (user) {
      setCurrentUser(user);
      localStorage.setItem('cose_user', JSON.stringify(user)); // SAVE USER SESSION
      if (user.phone) setCheckoutPhone(user.phone);
      if (user.name) setCheckoutName(user.name);
      setShowAuth(false);
      addToast(`ยินดีต้อนรับคุณ ${user.name} 🎉`, 'success');
    } else {
      addToast('เบอร์โทรหรือรหัสผ่านไม่ถูกต้อง', 'error');
    }
  };

  const handleRegister = async () => {
    if (!regPhone || !regPass || !regName) return addToast('กรุณากรอกข้อมูลให้ครบ', 'error');
    const res = await registerCustomer(regPhone, regPass, regName, regReferral, showPartnerInput ? partnerSecret : undefined);
    if (res.success) {
      addToast('สมัครสมาชิกสำเร็จ! กรุณาเข้าสู่ระบบ', 'success');
      setAuthMode('login');
      setLoginPhone(regPhone);
    } else {
      addToast(res.message || 'สมัครสมาชิกไม่สำเร็จ', 'error');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setMonthlyReward(null);
    localStorage.removeItem('cose_user'); // CLEAR USER SESSION
    setView('customer');
    addToast('ออกจากระบบแล้ว', 'info');
  };

  const handleAddToCart = (item: MenuItem) => {
    if (settings && !settings.isOpen) {
        addToast('ขออภัยค่ะ ร้านปิดให้บริการชั่วคราว', 'error');
        return; 
    }
    if (item.isAvailable === false) {
        addToast('เมนูนี้หมดแล้วจ้า', 'error');
        return; 
    }
    setSelectedItem(item);
    setSelectedOptions([]);
    setShowItemModal(true);
  };

  const confirmAddToCart = () => {
    if (!selectedItem) return;

    const latestItem = menu.find(m => m.id === selectedItem.id);
    if (latestItem && latestItem.isAvailable === false) {
        addToast('ขออภัย เมนูนี้หมดพอดีค่ะ', 'error');
        setShowItemModal(false);
        setSelectedItem(null);
        return;
    }
    if (settings && !settings.isOpen) {
        addToast('ขออภัยค่ะ ร้านปิดให้บริการแล้ว', 'error');
        setShowItemModal(false);
        setSelectedItem(null);
        return;
    }

    const effectivePrice = getPrice(selectedItem.price);

    const cartId = `${selectedItem.id}-${Date.now()}`;
    const newItem: CartItem = {
      ...selectedItem,
      price: effectivePrice,
      originalPrice: selectedItem.price,
      cartId,
      quantity: 1,
      selectedOptions: selectedOptions
    };
    setCart([...cart, newItem]);
    setShowItemModal(false);
    setSelectedItem(null);
    addToast('เพิ่มลงตะกร้าแล้ว 🛒', 'success');
  };

  const handleRemoveFromCart = (cartId: string) => {
    setCart(cart.filter(item => item.cartId !== cartId));
  };

  const handleUpdateQuantity = (cartId: string, delta: number) => {
    setCart(cart.map(item => {
      if (item.cartId === cartId) {
        return { ...item, quantity: Math.max(1, item.quantity + delta) };
      }
      return item;
    }));
  };

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>, setter: (val: string) => void) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
           const canvas = document.createElement('canvas');
           let width = img.width;
           let height = img.height;
           const MAX_WIDTH = 800;
           if (width > MAX_WIDTH) {
               height *= MAX_WIDTH / width;
               width = MAX_WIDTH;
           }
           canvas.width = width;
           canvas.height = height;
           const ctx = canvas.getContext('2d');
           ctx?.drawImage(img, 0, 0, width, height);
           const base64 = canvas.toDataURL('image/jpeg', 0.7);
           setter(base64);
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGetLocation = () => {
    if (navigator.geolocation) {
       addToast('กำลังดึงพิกัด GPS...', 'info');
       navigator.geolocation.getCurrentPosition(
           (position) => {
               setCheckoutLocation({
                   lat: position.coords.latitude,
                   lng: position.coords.longitude
               });
               addToast('ดึงพิกัดสำเร็จ ✅', 'success');
           },
           (error) => {
               addToast('ไม่สามารถดึงพิกัดได้ กรุณาเปิด GPS', 'error');
           }
       );
    } else {
        addToast('เบราว์เซอร์ไม่รองรับ GPS', 'error');
    }
  };

  const handleVerifyReferral = async () => {
    if (!referralCodeInput) return;
    const res = await verifyReferralCode(referralCodeInput);
    setIsReferralValid(res.isValid);
    if (res.isValid) addToast('รหัสส่วนลดใช้ได้ ✅', 'success');
    else addToast('รหัสไม่ถูกต้อง ❌', 'error');
  };

  const handleShareLink = async () => {
      if (!currentUser?.referralCode) return;
      const url = `${window.location.origin}?ref=${currentUser.referralCode}`;
      if (navigator.share) {
          try {
              await navigator.share({
                  title: 'สั่งอาหารกับ FlavorDash',
                  text: 'สั่งอาหารอร่อยๆ แถมได้ส่วนลดด้วย! กดเลย:',
                  url: url
              });
          } catch (e) { console.error(e); }
      } else {
          navigator.clipboard.writeText(url);
          addToast('คัดลอกลิงก์แล้ว! ส่งให้เพื่อนได้เลย', 'success');
      }
  };

  const handlePlaceOrder = async () => {
    if (!checkoutName || !checkoutPhone || !checkoutAddress) {
      return addToast('กรุณากรอกชื่อ เบอร์โทร และที่อยู่จัดส่ง', 'error');
    }
    if (!checkoutSlip) {
      return addToast('กรุณาแนบสลิปการชำระเงิน', 'error');
    }
    if (settings && !settings.isOpen) {
        return addToast('ขออภัยค่ะ ตอนนี้ร้านปิดอยู่ เปิดรับออเดอร์เร็วๆ นี้นะคะ', 'error');
    }

    setIsSubmitting(true);
    
    const subtotal = cart.reduce((sum, item) => {
       const optionsPrice = item.selectedOptions.reduce((oSum, opt) => oSum + opt.price, 0);
       return sum + (item.price + optionsPrice) * item.quantity;
    }, 0);
    
    let deliveryCost = 0;
    if (settings) {
        let distance = 0;
        if (settings.storeLat && settings.storeLng && checkoutLocation) {
            distance = calculateDistance(settings.storeLat, settings.storeLng, checkoutLocation.lat, checkoutLocation.lng);
        }
        if (distance > settings.freeDeliveryDistance) {
            const extraKm = distance - settings.freeDeliveryDistance;
            deliveryCost = Math.round(settings.baseDeliveryFee + (extraKm * settings.feePerKm));
        } else {
            deliveryCost = settings.baseDeliveryFee;
        }
        if (settings.roundTripFee) {
            deliveryCost *= 2;
        }
    }

    let monthlyDiscount = 0;
    if (useMonthlyReward && monthlyReward) {
        monthlyDiscount = monthlyReward.total;
    }

    const total = Math.round(Math.max(0, subtotal + deliveryCost - monthlyDiscount));

    const newOrder: Order = {
      id: Math.random().toString(36).substr(2, 9),
      items: cart,
      totalPrice: total,
      status: 'pending',
      customerName: checkoutName,
      customerPhone: checkoutPhone,
      shippingAddress: checkoutAddress,
      customerLocation: checkoutLocation || undefined,
      deliveryFee: deliveryCost,
      paymentMethod: 'transfer', 
      slipImage: checkoutSlip || undefined,
      createdAt: Date.now(),
      referralCode: isReferralValid ? referralCodeInput : undefined,
      customerId: currentUser?.id,
      discountAmount: monthlyDiscount
    };

    try {
        const saved = await createOrder(newOrder);
        if (saved) {
            if (settings?.notificationSound) {
                playNotificationSound(settings.notificationSound);
            }
            setOrders([saved, ...orders]);
            setCart([]);
            setShowCart(false);
            setCheckoutSlip(null); 
            setReferralCodeInput(''); 
            setIsReferralValid(null);
            setUseMonthlyReward(false);
            setCheckoutLocation(null);
            setActiveOrder(saved);
            setView('order-status');
            addToast('สั่งอาหารสำเร็จ! รอร้านรับออเดอร์นะคะ 🍲', 'success');
            if (currentUser && currentUser.referralCode) {
               fetchMonthlyRewards(currentUser.referralCode).then(data => {
                   if (data) setMonthlyReward(data);
               });
            }
        } else {
            addToast('เกิดข้อผิดพลาดในการสั่งซื้อ', 'error');
        }
    } catch (e) {
        addToast('เกิดข้อผิดพลาด', 'error');
    } finally {
        setIsSubmitting(false);
    }
  };

  const handleAddOption = () => {
    if (newOptionName && newOptionPrice) {
        setFormOptions([...formOptions, { id: Date.now().toString(), name: newOptionName, price: Number(newOptionPrice) }]);
        setNewOptionName(''); 
        setNewOptionPrice('');
    }
  };

  const handleAdminLogin = () => {
    if (adminPass === 'admin123') {
      setIsAuthenticated(true);
      loadAdminData();
      addToast('เข้าสู่ระบบหลังร้านเรียบร้อย', 'success');
    } else {
      addToast('รหัสผ่านไม่ถูกต้อง', 'error');
    }
  };

  const loadAdminData = async () => {
     const [ordersData, affiliatesData, customersData] = await Promise.all([
         getOrders(), 
         getAffiliates(),
         getAllCustomers()
     ]);
     setOrders(ordersData);
     setAffiliates(affiliatesData);
     setCustomers(customersData);
     
     if (settings) {
         setSettingName(settings.name);
         setSettingFee(settings.baseDeliveryFee.toString());
         setSettingFeeKm(settings.feePerKm.toString());
         setSettingFreeDist(settings.freeDeliveryDistance.toString());
         setSettingWebhook(settings.webhookUrl);
         setSettingStoreLat(settings.storeLat?.toString() || '');
         setSettingStoreLng(settings.storeLng?.toString() || '');
         setSettingQr(settings.qrCode || '');
         setSettingPromptPay(settings.promptPayNumber || '');
         setSettingIsOpen(settings.isOpen);
     }
  };

  const handleSaveMenu = async () => {
      if (!formName || !formPrice) return addToast('กรุณากรอกชื่อและราคา', 'error');
      
      const item: MenuItem = {
          id: editingMenuId || Date.now().toString(),
          name: formName,
          price: Number(formPrice),
          category: formCategory,
          description: formDesc,
          image: formImage || 'https://via.placeholder.com/150',
          isPopular: false,
          isAvailable: formIsAvailable,
          options: formOptions
      };

      const success = await saveMenuItem(item);
      if (success) {
          addToast(editingMenuId ? 'อัปเดตเมนูแล้ว' : 'เพิ่มเมนูแล้ว', 'success');
          setEditingMenuId(null);
          setFormName(''); setFormPrice(''); setFormDesc(''); setFormImage(''); setFormOptions([]); setFormIsAvailable(true);
      } else {
          addToast('บันทึกไม่สำเร็จ โปรดลองใหม่ หรือลดขนาดรูปภาพ', 'error');
      }
  };

  const handleDeleteMenu = async (id: string) => {
      if (confirm('ยืนยันการลบเมนู?')) {
          await deleteMenuItem(id);
          addToast('ลบเมนูแล้ว', 'success');
      }
  };

  const handleEditMenu = (item: MenuItem) => {
      setEditingMenuId(item.id);
      setFormName(item.name);
      setFormPrice(item.price.toString());
      setFormCategory(item.category);
      setFormDesc(item.description);
      setFormImage(item.image);
      setFormIsAvailable(item.isAvailable !== false);
      setFormOptions(item.options || []);
      setActiveTab('menu');
  };

  const handleToggleMenuAvailability = async (item: MenuItem) => {
      const newItem = { ...item, isAvailable: !item.isAvailable };
      const success = await saveMenuItem(newItem);
      if (success) {
          addToast(newItem.isAvailable ? `เปิดขาย ${newItem.name} แล้ว` : `ปิด ${newItem.name} แล้ว`, 'success');
      } else {
          addToast('เกิดข้อผิดพลาด', 'error');
      }
  };

  const handleSaveSettings = async () => {
      const newSettings: StoreSettings = {
          ...settings!,
          name: settingName,
          baseDeliveryFee: Number(settingFee),
          feePerKm: Number(settingFeeKm),
          freeDeliveryDistance: Number(settingFreeDist),
          webhookUrl: settingWebhook,
          notificationSound: settingSound || settings?.notificationSound,
          logo: settingLogo || settings?.logo,
          storeLat: Number(settingStoreLat),
          storeLng: Number(settingStoreLng),
          qrCode: settingQr || settings?.qrCode,
          promptPayNumber: settingPromptPay,
          isOpen: settingIsOpen
      };
      
      const success = await updateStoreSettings(newSettings);
      if (success) {
          setSettings(newSettings);
          addToast('บันทึกการตั้งค่าแล้ว', 'success');
      }
  };

  const handleToggleStoreStatus = async () => {
      if (!settings) return;
      const newStatus = !settings.isOpen;
      setSettingIsOpen(newStatus);
      const newSettings = { ...settings, isOpen: newStatus };
      const success = await updateStoreSettings(newSettings);
      if (success) {
          setSettings(newSettings);
          addToast(newStatus ? 'เปิดร้านแล้ว 🟢' : 'ปิดร้านแล้ว 🔴', 'success');
      } else {
          setSettingIsOpen(!newStatus);
          addToast('เกิดข้อผิดพลาดในการเปลี่ยนสถานะ', 'error');
      }
  };

  const handleTestWebhook = async () => {
    if (!settingWebhook) return addToast('กรุณากรอก Webhook URL ก่อนทดสอบ', 'error');
    setTestingWebhook(true);
    addToast('กำลังส่งข้อมูลทดสอบ...', 'info');
    const success = await testGoogleSheetConnection(settingWebhook);
    setTestingWebhook(false);
    if (success) {
        addToast('ส่งข้อมูลสำเร็จ! (ตรวจสอบใน Sheet)', 'success');
    } else {
        addToast('ส่งข้อมูลล้มเหลว', 'error');
    }
  };

  const handleUpdateStatus = async (orderId: string, status: OrderStatus) => {
      const success = await updateOrderStatus(orderId, status);
      if (success) {
          setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));
          if (activeOrder && activeOrder.id === orderId) {
              setActiveOrder(prev => prev ? { ...prev, status } : null);
          }
          addToast('อัปเดตสถานะแล้ว', 'success');
      } else {
          addToast('เกิดข้อผิดพลาดในการอัปเดต', 'error');
      }
  };

  const handleMarkPaid = async (affiliateId: string) => {
      const aff = affiliates.find(a => a.id === affiliateId);
      if (!aff) return;

      if (confirm('ยืนยันว่าจ่ายเงินให้คนนี้ครบแล้ว?')) {
          // Optimistic Update: Update UI immediately
          setAffiliates(prev => prev.map(a => a.id === affiliateId ? { ...a, paidEarnings: a.totalEarnings } : a));

          // Pass the total earnings explicitly to force synchronization
          const success = await markAffiliatePaid(affiliateId, aff.totalEarnings);
          
          if (success) {
              addToast('เคลียร์ยอดเรียบร้อย ✅', 'success');
              // Silent Background Refresh to ensure data consistency
              getAffiliates().then(fresh => setAffiliates(fresh));
          } else {
              addToast('เกิดข้อผิดพลาดในการบันทึก', 'error');
              // Revert/Reload if failed
              loadAdminData();
          }
      }
  };

  const openMarkupModal = (affiliate: Affiliate) => {
      setShowMarkupModal(affiliate);
      setMarkupInputValue(affiliate.markupPerItem?.toString() || '0');
  };

  const handleConfirmMarkupUpdate = async () => {
      if (!showMarkupModal) return;
      
      const val = Number(markupInputValue);
      if (isNaN(val) || val < 0) {
          addToast('กรุณากรอกจำนวนเงินที่ถูกต้อง', 'error');
          return;
      }

      const success = await updateAffiliateMarkup(showMarkupModal.id, val);
      if (success) {
          setAffiliates(affiliates.map(a => a.id === showMarkupModal.id ? { ...a, markupPerItem: val } : a));
          addToast('อัปเดตราคา Markup แล้ว', 'success');
          setShowMarkupModal(null);
      } else {
          addToast('เกิดข้อผิดพลาด', 'error');
      }
  };

  const filteredOrders = orders.filter(o => true);

  const cartSubtotal = cart.reduce((sum, item) => {
      const optionsPrice = item.selectedOptions.reduce((oSum, opt) => oSum + opt.price, 0);
      return sum + (item.price + optionsPrice) * item.quantity;
  }, 0);
  
  let currentDeliveryFee = 0;
  if (settings && checkoutLocation && settings.storeLat && settings.storeLng) {
      const dist = calculateDistance(settings.storeLat, settings.storeLng, checkoutLocation.lat, checkoutLocation.lng);
      if (dist > settings.freeDeliveryDistance) {
          currentDeliveryFee = Math.round(settings.baseDeliveryFee + ((dist - settings.freeDeliveryDistance) * settings.feePerKm));
      } else {
          currentDeliveryFee = settings.baseDeliveryFee;
      }
      if (settings.roundTripFee) currentDeliveryFee *= 2;
  } else if (settings) {
      currentDeliveryFee = settings.baseDeliveryFee;
  }

  let finalDiscount = 0;
  if (useMonthlyReward && monthlyReward) finalDiscount = monthlyReward.total;
  
  const finalTotal = Math.round(Math.max(0, cartSubtotal + currentDeliveryFee - finalDiscount));

  if (view === 'customer') {
    return (
      <div className="pb-24 max-w-md mx-auto min-h-screen bg-gray-50 relative shadow-2xl overflow-hidden font-kanit">
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md px-6 py-4 rounded-b-[2rem] shadow-sm border-b border-gray-100 transition-all">
          <div className="flex justify-between items-center">
            <div 
                className="flex items-center gap-3 cursor-pointer select-none"
                onDoubleClick={() => setView('admin')}
            >
              <div className="w-12 h-12 rounded-full bg-white border-2 border-orange-100 overflow-hidden shadow-sm flex items-center justify-center">
                 {settings?.logo ? (
                    <img src={settings.logo} className="w-full h-full object-cover" alt="Logo" />
                 ) : (
                    <span className="text-2xl">🏠</span>
                 )}
              </div>
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent">
                  {settings?.name || 'Coze House'}
                </h1>
                <div className="flex items-center gap-1 text-xs text-gray-500">
                   <MapPin size={10} className={`text-orange-500 ${settings?.isOpen ? 'animate-pulse' : ''}`} />
                   {settings?.isOpen ? (
                     <span className="text-green-600 font-bold">ร้านเปิด 🟢</span>
                   ) : (
                     <span className="text-red-600 font-bold">ร้านปิด 🔴</span>
                   )}
                </div>
              </div>
            </div>
            
            <button 
              onClick={() => setShowProfile(true)}
              className={`${currentUser ? 'w-10 h-10 p-0' : 'w-auto px-4 py-2'} rounded-full bg-gray-50 flex items-center justify-center text-gray-600 hover:bg-orange-100 hover:text-orange-600 transition-colors shadow-sm border border-gray-200`}
            >
              {currentUser ? (
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-orange-400 to-red-500 flex items-center justify-center text-white font-bold shadow-sm relative">
                      {currentUser.name.charAt(0)}
                      {currentUser.markupPerItem && currentUser.markupPerItem > 0 ? (
                         <div className="absolute -top-1 -right-1 w-4 h-4 bg-yellow-400 rounded-full border-2 border-white flex items-center justify-center text-[8px] font-bold text-yellow-900">P</div>
                      ) : null}
                  </div>
              ) : (
                  <span className="font-bold text-sm">เข้าสู่ระบบ</span>
              )}
            </button>
          </div>

          <div className="mt-4 relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-orange-500 transition-colors" size={18} />
            <input 
              type="text" 
              placeholder="วันนี้กินอะไรดี?" 
              className="w-full bg-gray-100 pl-12 pr-4 py-3 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-100 focus:bg-white transition-all shadow-inner"
            />
          </div>
          
          {guestReferrerName && !currentUser && (
              <div className="mt-2 bg-yellow-50 text-yellow-800 px-3 py-1.5 rounded-lg text-xs font-bold text-center border border-yellow-200 animate-in slide-in-from-top">
                  ✨ กำลังสั่งอาหารผ่านลิ้งก์ของ: {guestReferrerName}
              </div>
          )}
        </header>

        <div className="px-6 mt-6 overflow-x-auto no-scrollbar pb-2">
            <div className="flex gap-3">
                {['ทั้งหมด', 'อาหารจานเดียว', 'กับข้าว', 'เครื่องดื่ม', 'ของทานเล่น'].map(cat => (
                    <button
                        key={cat}
                        onClick={() => setActiveCategory(cat)}
                        className={`whitespace-nowrap px-5 py-2 rounded-full text-sm font-medium transition-all transform hover:scale-105 ${
                            activeCategory === cat 
                            ? 'bg-gray-800 text-white shadow-lg shadow-gray-200' 
                            : 'bg-white text-gray-600 border border-gray-100 hover:border-orange-200'
                        }`}
                    >
                        {cat}
                    </button>
                ))}
            </div>
        </div>

        <main className="px-6 py-6 space-y-6 min-h-[500px]">
          {isMenuLoading ? (
             <div className="flex flex-col items-center justify-center h-60 gap-4 text-gray-400">
                 <Loader2 className="animate-spin text-orange-500" size={40} />
                 <p className="animate-pulse">กำลังปรุงเมนู...</p>
             </div>
          ) : (
             <div className="grid grid-cols-1 gap-6">
                {menu
                  .filter(m => activeCategory === 'ทั้งหมด' || m.category === activeCategory)
                  .map((item) => (
                  <div key={item.id} onClick={() => handleAddToCart(item)} className="bg-white rounded-3xl p-4 shadow-sm border border-gray-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group cursor-pointer relative overflow-hidden">
                    <div className="aspect-[4/3] rounded-2xl overflow-hidden mb-4 relative bg-gray-100">
                        <img 
                            src={item.image} 
                            alt={item.name} 
                            className={`w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ${!item.isAvailable || (settings && !settings.isOpen) ? 'grayscale' : ''}`} 
                        />
                        {item.isPopular && (
                            <div className="absolute top-3 right-3 bg-red-500 text-white text-[10px] font-bold px-2 py-1 rounded-full shadow-lg flex items-center gap-1">
                                <span className="animate-pulse">🔥</span> ขายดี
                            </div>
                        )}
                        {((settings && !settings.isOpen) || !item.isAvailable) && (
                            <div className="absolute inset-0 bg-black/50 flex items-center justify-center backdrop-blur-sm z-10">
                                <span className="text-white font-bold text-lg border-2 border-white px-4 py-1 rounded-lg transform -rotate-12 shadow-xl">
                                    {settings && !settings.isOpen ? 'ร้านปิด' : 'หมด'}
                                </span>
                            </div>
                        )}
                    </div>
                    
                    <div className="flex justify-between items-start">
                        <div className="flex-1">
                            <h3 className="font-bold text-gray-800 text-lg leading-tight group-hover:text-orange-600 transition-colors">{item.name}</h3>
                            <p className="text-gray-500 text-xs mt-1 line-clamp-2">{item.description}</p>
                        </div>
                        <span className="text-lg font-bold text-orange-600 bg-orange-50 px-3 py-1 rounded-lg ml-2 group-hover:bg-orange-100 transition-colors">
                            ฿{formatPrice(getPrice(item.price))}
                        </span>
                    </div>

                    <div className="mt-4 flex items-center justify-end">
                         <button 
                            onClick={(e) => {
                                e.stopPropagation();
                                handleAddToCart(item);
                            }}
                            className={`bg-gray-900 text-white p-3 rounded-full hover:bg-orange-500 transition-colors shadow-md group-hover:scale-110 active:scale-95 z-10 ${(!item.isAvailable || (settings && !settings.isOpen)) ? 'opacity-50 cursor-not-allowed bg-gray-400 pointer-events-none' : ''}`}
                            disabled={!item.isAvailable || (settings && !settings.isOpen)}
                         >
                            <Plus size={20} />
                         </button>
                    </div>
                  </div>
                ))}
             </div>
          )}
        </main>
        
        <button 
            onClick={() => {
                if(cart.length > 0) {
                    setShowCart(true); 
                    setView('checkout');
                } else {
                    addToast('ตะกร้ายังว่างอยู่เลย', 'info');
                }
            }} 
            className={`fixed bottom-6 left-6 z-40 p-4 bg-gray-900 text-white rounded-full shadow-2xl hover:bg-orange-500 transition-all duration-300 border-4 border-white group flex items-center justify-center ${cart.length === 0 ? 'scale-90 opacity-80' : 'scale-100'}`}
        >
            <ShoppingCart size={24} className="group-hover:animate-bounce" />
            {cart.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center border-2 border-white animate-bounce-slight">
                    {cart.length}
                </span>
            )}
        </button>
        
        {showProfile && (
            <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center pointer-events-none">
                <div className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity pointer-events-auto" onClick={() => setShowProfile(false)} />
                <div className="bg-white w-full max-w-md rounded-t-[2rem] sm:rounded-[2rem] p-6 shadow-2xl transform transition-transform animate-in slide-in-from-bottom-10 pointer-events-auto max-h-[90vh] overflow-y-auto">
                    {currentUser ? (
                        <div className="text-center space-y-6">
                            <div className="relative inline-block">
                                <div className="w-24 h-24 bg-gradient-to-tr from-orange-400 to-pink-500 rounded-full flex items-center justify-center text-white text-3xl font-bold shadow-xl border-4 border-white mx-auto">
                                    {currentUser.name.charAt(0)}
                                </div>
                                <div className="absolute bottom-0 right-0 bg-green-500 p-1.5 rounded-full border-2 border-white">
                                    <CheckCircle size={14} className="text-white" />
                                </div>
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold text-gray-800">{currentUser.name}</h2>
                                <p className="text-gray-500 text-sm mt-1">{currentUser.phone}</p>
                                <div className="flex justify-center gap-2 mt-2">
                                   <span className="bg-orange-100 text-orange-700 px-3 py-1 rounded-full text-xs font-bold">Member</span>
                                   <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-bold">Points: {Math.floor(currentUser.totalSpending / 100)}</span>
                                   {currentUser.markupPerItem ? (
                                       <span className="bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-xs font-bold">Partner +฿{currentUser.markupPerItem}</span>
                                   ) : null}
                                </div>
                            </div>
                            
                            {/* --- REFERRAL CODE SECTION --- */}
                            <div className="bg-orange-50 p-4 rounded-xl border border-orange-100 mt-2">
                                <p className="text-sm text-gray-500 mb-2 font-bold text-left">รหัสแนะนำของคุณ</p>
                                <div className="flex items-center gap-2">
                                    <div className="flex-1 bg-white p-3 rounded-xl border border-orange-200 text-center relative group">
                                        <span className="font-mono font-bold text-xl text-orange-600 tracking-wider">
                                            {currentUser.referralCode || '-'}
                                        </span>
                                    </div>
                                    <button 
                                        onClick={handleShareLink} 
                                        className="bg-orange-500 text-white p-3 rounded-xl shadow-lg hover:bg-orange-600 active:scale-95 transition-all"
                                    >
                                        <Share2 size={20} />
                                    </button>
                                     <button 
                                        onClick={() => {
                                            if (currentUser.referralCode) {
                                                navigator.clipboard.writeText(currentUser.referralCode);
                                                addToast('คัดลอกรหัสแล้ว', 'success');
                                            }
                                        }}
                                        className="bg-white text-gray-600 p-3 rounded-xl border border-gray-200 hover:bg-gray-50 active:scale-95 transition-all"
                                    >
                                        <Copy size={20} />
                                    </button>
                                </div>
                                <p className="text-xs text-gray-400 mt-2 text-left">
                                    ส่งรหัสนี้ให้เพื่อน หรือกดปุ่มแชร์เพื่อส่งลิงก์ รับส่วนลดทั้งคุณและเพื่อน!
                                </p>
                            </div>

                            <button onClick={handleLogout} className="w-full py-3 rounded-xl border-2 border-gray-200 text-gray-600 font-bold hover:bg-gray-50 transition-colors">
                                ออกจากระบบ
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-6">
                             <div className="text-center">
                                 <h2 className="text-2xl font-bold text-gray-800">ยินดีต้อนรับ! 👋</h2>
                                 <p className="text-gray-500 text-sm mt-1">เข้าสู่ระบบเพื่อสะสมแต้มและรับสิทธิพิเศษ</p>
                             </div>
                             {authMode === 'login' ? (
                                 <div className="space-y-4">
                                     <div className="bg-gray-50 p-3 rounded-xl flex items-center gap-3 border border-gray-100 focus-within:border-orange-300 focus-within:bg-white transition-all">
                                         <Phone size={20} className="text-gray-400" />
                                         <input type="tel" placeholder="เบอร์โทรศัพท์" value={loginPhone} onChange={e => setLoginPhone(e.target.value)} className="bg-transparent w-full outline-none text-sm font-medium" />
                                     </div>
                                     <div className="bg-gray-50 p-3 rounded-xl flex items-center gap-3 border border-gray-100 focus-within:border-orange-300 focus-within:bg-white transition-all">
                                         <Lock size={20} className="text-gray-400" />
                                         <input type="password" placeholder="รหัสผ่าน" value={loginPass} onChange={e => setLoginPass(e.target.value)} className="bg-transparent w-full outline-none text-sm font-medium" />
                                     </div>
                                     <button onClick={handleLogin} className="w-full bg-gray-900 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-gray-200 hover:scale-[1.02] active:scale-95 transition-all">
                                         เข้าสู่ระบบ
                                     </button>
                                     <div className="text-center text-sm text-gray-500">
                                         ยังไม่มีบัญชี? <button onClick={() => setAuthMode('register')} className="text-orange-500 font-bold hover:underline">สมัครสมาชิก</button>
                                     </div>
                                 </div>
                             ) : (
                                 <div className="space-y-4">
                                     <div className="bg-gray-50 p-3 rounded-xl flex items-center gap-3 border border-gray-100">
                                         <User size={20} className="text-gray-400" />
                                         <input type="text" placeholder="ชื่อเล่น" value={regName} onChange={e => setRegName(e.target.value)} className="bg-transparent w-full outline-none text-sm font-medium" />
                                     </div>
                                     <div className="bg-gray-50 p-3 rounded-xl flex items-center gap-3 border border-gray-100">
                                         <Phone size={20} className="text-gray-400" />
                                         <input type="tel" placeholder="เบอร์โทรศัพท์" value={regPhone} onChange={e => setRegPhone(e.target.value)} className="bg-transparent w-full outline-none text-sm font-medium" />
                                     </div>
                                     <div className="bg-gray-50 p-3 rounded-xl flex items-center gap-3 border border-gray-100">
                                         <Lock size={20} className="text-gray-400" />
                                         <input type="password" placeholder="รหัสผ่าน" value={regPass} onChange={e => setRegPass(e.target.value)} className="bg-transparent w-full outline-none text-sm font-medium" />
                                     </div>
                                     <div className="bg-gray-50 p-3 rounded-xl flex items-center gap-3 border border-gray-100">
                                         <Gift size={20} className="text-gray-400" />
                                         <input type="text" placeholder="รหัสแนะนำ (ถ้ามี)" value={regReferral} onChange={e => setRegReferral(e.target.value)} className="bg-transparent w-full outline-none text-sm font-medium" />
                                     </div>
                                     <div className="flex justify-end">
                                        <button onClick={() => setShowPartnerInput(!showPartnerInput)} className="text-[10px] text-gray-300 hover:text-gray-500">Partner?</button>
                                     </div>
                                     {showPartnerInput && (
                                         <div className="bg-red-50 p-3 rounded-xl flex items-center gap-3 border border-red-100 animate-in fade-in">
                                             <Briefcase size={20} className="text-red-400" />
                                             <input type="text" placeholder="รหัสลับพันธมิตร" value={partnerSecret} onChange={e => setPartnerSecret(e.target.value)} className="bg-transparent w-full outline-none text-sm font-medium text-red-600" />
                                         </div>
                                     )}
                                     <button onClick={handleRegister} className="w-full bg-orange-500 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-orange-200 hover:bg-orange-600 hover:scale-[1.02] active:scale-95 transition-all">
                                         สมัครสมาชิก
                                     </button>
                                     <div className="text-center text-sm text-gray-500">
                                         มีบัญชีแล้ว? <button onClick={() => setAuthMode('login')} className="text-gray-900 font-bold hover:underline">เข้าสู่ระบบ</button>
                                     </div>
                                 </div>
                             )}
                        </div>
                    )}
                </div>
            </div>
        )}

        {showItemModal && selectedItem && (
            <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center pointer-events-none">
                <div className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity pointer-events-auto" onClick={() => setShowItemModal(false)} />
                <div className="relative z-10 bg-white w-full max-w-md rounded-t-[2rem] sm:rounded-[2rem] p-6 shadow-2xl transform transition-transform animate-in slide-in-from-bottom-10 pointer-events-auto">
                    <div className="flex gap-4 mb-6">
                        <div className="w-24 h-24 rounded-2xl bg-gray-100 flex-shrink-0 overflow-hidden">
                            <img src={selectedItem.image} className="w-full h-full object-cover" />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-gray-800">{selectedItem.name}</h3>
                            <p className="text-gray-500 text-sm line-clamp-2">{selectedItem.description}</p>
                            <p className="text-orange-600 font-bold text-lg mt-1">฿{formatPrice(getPrice(selectedItem.price))}</p>
                        </div>
                    </div>
                    {selectedItem.options && selectedItem.options.length > 0 && (
                        <div className="space-y-3 mb-6">
                            <p className="font-bold text-gray-700">ตัวเลือกเพิ่มเติม</p>
                            {selectedItem.options.map(opt => (
                                <div key={opt.id} className="flex items-center justify-between p-3 rounded-xl border border-gray-100 hover:border-orange-200 cursor-pointer"
                                     onClick={() => {
                                         if (selectedOptions.find(o => o.id === opt.id)) {
                                             setSelectedOptions(selectedOptions.filter(o => o.id !== opt.id));
                                         } else {
                                             setSelectedOptions([...selectedOptions, opt]);
                                         }
                                     }}>
                                    <div className="flex items-center gap-3">
                                        <div className={`w-5 h-5 rounded border flex items-center justify-center ${selectedOptions.find(o => o.id === opt.id) ? 'bg-orange-500 border-orange-500' : 'border-gray-300'}`}>
                                            {selectedOptions.find(o => o.id === opt.id) && <CheckCircle size={14} className="text-white" />}
                                        </div>
                                        <span>{opt.name}</span>
                                    </div>
                                    <span className="text-gray-500">+฿{opt.price}</span>
                                </div>
                            ))}
                        </div>
                    )}
                    <button onClick={confirmAddToCart} className="w-full bg-gray-900 text-white py-4 rounded-xl font-bold shadow-lg hover:scale-[1.02] active:scale-95 transition-all">
                        เพิ่มลงตะกร้า ฿{formatPrice(getPrice(selectedItem.price) + selectedOptions.reduce((s, o) => s + o.price, 0))}
                    </button>
                </div>
            </div>
        )}

        {toasts.map(t => (
            <Toast key={t.id} message={t.message} type={t.type} onClose={() => removeToast(t.id)} />
        ))}
      </div>
    );
  } else if (view === 'checkout') {
    return (
        <div className="pb-10 max-w-md mx-auto min-h-screen bg-white relative font-kanit">
            <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md px-4 py-4 border-b border-gray-100 flex items-center gap-4">
                <button onClick={() => setView('customer')} className="p-2 hover:bg-gray-100 rounded-full transition-colors"><ChevronLeft /></button>
                <h1 className="text-lg font-bold">ตะกร้าสินค้า</h1>
            </header>
            
            <div className="p-6 space-y-6">
                 <div className="space-y-4">
                     {cart.map(item => (
                         <div key={item.cartId} className="flex gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-100 relative group">
                             <img src={item.image} className="w-16 h-16 rounded-xl object-cover bg-white" />
                             <div className="flex-1">
                                 <h3 className="font-bold text-gray-800">{item.name}</h3>
                                 <p className="text-xs text-gray-500">{item.selectedOptions.map(o => o.name).join(', ')}</p>
                                 <div className="flex items-center justify-between mt-2">
                                     <span className="font-bold text-orange-600">฿{formatPrice((item.price + item.selectedOptions.reduce((s,o)=>s+o.price,0)) * item.quantity)}</span>
                                     <div className="flex items-center gap-3 bg-white px-2 py-1 rounded-lg shadow-sm border border-gray-100">
                                         <button onClick={() => handleUpdateQuantity(item.cartId, -1)} className="p-1 hover:bg-gray-100 rounded"><Minus size={14} /></button>
                                         <span className="text-sm font-bold w-4 text-center">{item.quantity}</span>
                                         <button onClick={() => handleUpdateQuantity(item.cartId, 1)} className="p-1 hover:bg-gray-100 rounded"><Plus size={14} /></button>
                                     </div>
                                 </div>
                             </div>
                             <button onClick={() => handleRemoveFromCart(item.cartId)} className="absolute top-2 right-2 text-gray-300 hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
                         </div>
                     ))}
                 </div>

                 <div className="space-y-4 pt-4 border-t border-dashed border-gray-200">
                     <div className="bg-orange-50 p-4 rounded-xl space-y-3">
                         <div className="flex items-center gap-2 mb-2">
                             <MapPin className="text-orange-500" size={18} />
                             <span className="font-bold text-gray-700">จัดส่งที่ไหนดี?</span>
                         </div>
                         <input type="text" placeholder="ชื่อผู้รับ" value={checkoutName} onChange={e => setCheckoutName(e.target.value)} className="w-full p-2 rounded-lg border border-orange-200 focus:outline-none focus:border-orange-500 text-sm" />
                         <input type="tel" placeholder="เบอร์โทรติดต่อ" value={checkoutPhone} onChange={e => setCheckoutPhone(e.target.value)} className="w-full p-2 rounded-lg border border-orange-200 focus:outline-none focus:border-orange-500 text-sm" />
                         <textarea placeholder="ที่อยู่จัดส่ง / จุดสังเกต" value={checkoutAddress} onChange={e => setCheckoutAddress(e.target.value)} className="w-full p-2 rounded-lg border border-orange-200 focus:outline-none focus:border-orange-500 text-sm h-20 resize-none" />
                         <button onClick={handleGetLocation} className="flex items-center justify-center gap-2 w-full py-2 bg-white border border-orange-200 rounded-lg text-orange-600 text-sm font-medium hover:bg-orange-50">
                             <MapPin size={16} /> ใช้ตำแหน่งปัจจุบัน (GPS)
                         </button>
                         {checkoutLocation && <p className="text-xs text-green-600 text-center">✅ ได้รับพิกัดแล้ว</p>}
                     </div>

                     <div className="bg-gray-50 p-4 rounded-xl space-y-3">
                         <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Gift className="text-pink-500" size={18} />
                                <span className="font-bold text-gray-700">โค้ดส่วนลด</span>
                            </div>
                         </div>
                         <div className="flex gap-2">
                             <input 
                                type="text" 
                                placeholder="กรอกโค้ดส่วนลด" 
                                value={referralCodeInput} 
                                onChange={e => setReferralCodeInput(e.target.value.toUpperCase())} 
                                className="flex-1 p-2 rounded-lg border border-gray-200 text-sm uppercase" 
                             />
                             <button onClick={handleVerifyReferral} className="bg-gray-800 text-white px-4 rounded-lg text-sm font-bold">ใช้</button>
                         </div>
                         
                         {monthlyReward ? (
                             <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-xl border border-blue-100 space-y-3 animate-in slide-in-from-right">
                                 <div className="flex justify-between items-center border-b border-blue-200 pb-2">
                                     <span className="text-sm font-bold text-blue-800">💰 ส่วนลดสะสมเดือนนี้</span>
                                     <span className="text-lg font-bold text-blue-600">฿{monthlyReward.total}</span>
                                 </div>
                                 <div className="space-y-1 text-xs text-gray-600">
                                     <div className="flex justify-between">
                                         <span>จากการแนะนำเพื่อน ({formatPrice(monthlyReward.referral)})</span>
                                         <span>฿{formatPrice(monthlyReward.referral)}</span>
                                     </div>
                                     <div className="flex justify-between">
                                         <span>จากการสั่งซื้อส่วนตัว ({formatPrice(monthlyReward.personal)})</span>
                                         <span>฿{formatPrice(monthlyReward.personal)}</span>
                                     </div>
                                 </div>
                                 <div className="flex items-center gap-2 pt-2">
                                     <input 
                                        type="checkbox" 
                                        id="useReward"
                                        checked={useMonthlyReward} 
                                        onChange={(e) => setUseMonthlyReward(e.target.checked)} 
                                        className="w-5 h-5 accent-blue-600 cursor-pointer"
                                     />
                                     <label htmlFor="useReward" className="text-sm font-bold text-gray-800 cursor-pointer select-none">
                                         ใช้ส่วนลดนี้ทันที
                                     </label>
                                 </div>
                             </div>
                         ) : currentUser && (
                            <div className="text-xs text-center text-gray-400 p-2">
                                {isRewardLoading ? <span className="animate-pulse">กำลังตรวจสอบส่วนลด...</span> : <span>ไม่มีส่วนลดสะสมในเดือนนี้</span>}
                            </div>
                         )}
                     </div>

                     <div className="space-y-2 text-sm">
                         <div className="flex justify-between text-gray-500"><span>ค่าอาหาร</span><span>฿{formatPrice(cartSubtotal)}</span></div>
                         <div className="flex justify-between text-gray-500"><span>ค่าจัดส่ง</span><span>฿{formatPrice(currentDeliveryFee)}</span></div>
                         {monthlyReward && useMonthlyReward && <div className="flex justify-between text-green-600 font-medium"><span>ส่วนลดสมาชิก</span><span>-฿{monthlyReward.total}</span></div>}
                         <div className="flex justify-between text-xl font-bold text-gray-800 pt-2 border-t"><span>ยอดชำระ</span><span>฿{formatPrice(finalTotal)}</span></div>
                     </div>

                     <div className="bg-blue-50 p-4 rounded-xl text-center space-y-4">
                         <p className="font-bold text-blue-800">ชำระเงินผ่าน QR Code</p>
                         <div className="bg-white p-4 rounded-xl inline-block shadow-sm">
                             {/* DYNAMIC QR LOGIC HERE */}
                             {settings?.promptPayNumber ? (
                                <img 
                                    src={`https://promptpay.io/${settings.promptPayNumber}/${finalTotal}`} 
                                    alt="PromptPay QR" 
                                    className="w-48 h-48 object-contain mx-auto" 
                                />
                             ) : settings?.qrCode ? (
                                <img src={settings.qrCode} className="w-48 h-48 object-contain mx-auto" />
                             ) : (
                                <div className="w-48 h-48 bg-gray-100 flex items-center justify-center text-gray-400 text-xs">No QR</div>
                             )}
                         </div>
                         <p className="text-sm text-blue-600 font-bold">ยอดโอน: {formatPrice(finalTotal)} บาท</p>
                         
                         <label className="block w-full cursor-pointer">
                             <div className="flex items-center justify-center gap-2 w-full py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all">
                                 <Camera size={20} /> แนบสลิปการโอน
                             </div>
                             <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e, setCheckoutSlip)} />
                         </label>
                         {checkoutSlip && (
                             <div className="relative w-full h-32 rounded-xl overflow-hidden border-2 border-green-500">
                                 <img src={checkoutSlip} className="w-full h-full object-cover" />
                                 <div className="absolute inset-0 bg-green-500/20 flex items-center justify-center font-bold text-white shadow-sm">แนบสลิปแล้ว ✅</div>
                             </div>
                         )}
                     </div>
                 </div>
            </div>
            
            <div className="fixed bottom-0 left-0 w-full bg-white p-4 border-t border-gray-100 flex items-center gap-4 z-40 max-w-md mx-auto">
                <div className="flex-1">
                    <p className="text-gray-500 text-xs">ยอดรวมทั้งสิ้น</p>
                    <p className="text-xl font-bold text-gray-900">฿{formatPrice(finalTotal)}</p>
                </div>
                <button 
                    onClick={handlePlaceOrder} 
                    disabled={isSubmitting || !checkoutSlip} 
                    className="flex-1 bg-gray-900 text-white py-3 rounded-xl font-bold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2"
                >
                    {isSubmitting && <Loader2 className="animate-spin" size={20} />}
                    ยืนยันการสั่ง
                </button>
            </div>
            {toasts.map(t => <Toast key={t.id} message={t.message} type={t.type} onClose={() => removeToast(t.id)} />)}
        </div>
    );
  } else if (view === 'order-status') {
      return (
          <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6 text-center space-y-6 font-kanit">
              {activeOrder && (
                  <>
                      <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center text-green-600 animate-bounce">
                          {activeOrder.status === 'pending' && <Clock size={48} />}
                          {activeOrder.status === 'cooking' && <ChefHat size={48} />}
                          {activeOrder.status === 'ready' && <Bike size={48} />}
                          {activeOrder.status === 'completed' && <CheckCircle size={48} />}
                      </div>
                      <h2 className="text-2xl font-bold text-gray-800">
                          {activeOrder.status === 'pending' && 'รอร้านรับออเดอร์...'}
                          {activeOrder.status === 'cooking' && 'กำลังปรุงอาหารอย่างตั้งใจ...'}
                          {activeOrder.status === 'ready' && 'ไรเดอร์กำลังไปส่ง!'}
                          {activeOrder.status === 'completed' && 'ส่งถึงมือเรียบร้อย!'}
                      </h2>
                      <p className="text-gray-500">Order ID: #{activeOrder.id.substring(0,6)}</p>
                      <button onClick={() => setView('customer')} className="px-8 py-3 bg-gray-900 text-white rounded-full font-bold shadow-lg hover:scale-105 transition-transform">
                          กลับหน้าหลัก
                      </button>
                  </>
              )}
          </div>
      );
  }

  // --- ADMIN VIEW ---
  return (
    <div className="min-h-screen bg-gray-100 font-kanit">
      {!isAuthenticated ? (
        <div className="flex items-center justify-center min-h-screen">
          <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-sm">
            <h1 className="text-2xl font-bold mb-6 text-center">Admin Login</h1>
            <input type="password" value={adminPass} onChange={e => setAdminPass(e.target.value)} placeholder="Password" className="w-full p-3 border rounded-xl mb-4" />
            <button onClick={handleAdminLogin} className="w-full bg-black text-white py-3 rounded-xl font-bold">Login</button>
            <button onClick={() => setView('customer')} className="w-full mt-4 text-gray-500 text-sm">กลับหน้าร้าน</button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col h-screen">
          <header className="bg-white border-b px-6 py-4 flex justify-between items-center shadow-sm">
             <div className="flex items-center gap-2">
                 <Briefcase />
                 <h1 className="font-bold text-xl">ระบบจัดการร้าน</h1>
             </div>
             <button onClick={() => setView('customer')} className="text-sm bg-gray-100 px-3 py-1 rounded-lg hover:bg-gray-200">ไปหน้าร้าน</button>
          </header>
          <div className="flex-1 flex overflow-hidden">
             <aside className="w-64 bg-white border-r flex flex-col p-4 gap-2">
                 <button onClick={() => setActiveTab('orders')} className={`p-3 rounded-xl text-left font-bold flex items-center gap-3 ${activeTab === 'orders' ? 'bg-orange-50 text-orange-600' : 'hover:bg-gray-50'}`}><Receipt size={20}/> ออเดอร์</button>
                 <button onClick={() => setActiveTab('menu')} className={`p-3 rounded-xl text-left font-bold flex items-center gap-3 ${activeTab === 'menu' ? 'bg-orange-50 text-orange-600' : 'hover:bg-gray-50'}`}><Utensils size={20}/> จัดการเมนู</button>
                 <button onClick={() => setActiveTab('affiliates')} className={`p-3 rounded-xl text-left font-bold flex items-center gap-3 ${activeTab === 'affiliates' ? 'bg-orange-50 text-orange-600' : 'hover:bg-gray-50'}`}><Users size={20}/> ลูกค้า/Partner</button>
                 <button onClick={() => setActiveTab('settings')} className={`p-3 rounded-xl text-left font-bold flex items-center gap-3 ${activeTab === 'settings' ? 'bg-orange-50 text-orange-600' : 'hover:bg-gray-50'}`}><Settings size={20}/> ตั้งค่าร้าน</button>
                 <div className="mt-auto pt-4 border-t">
                     <button onClick={handleToggleStoreStatus} className={`w-full py-3 rounded-xl font-bold flex items-center justify-center gap-2 text-white shadow-lg transition-all ${settingIsOpen ? 'bg-green-500 hover:bg-green-600' : 'bg-red-500 hover:bg-red-600'}`}>
                         <Power size={20} /> {settingIsOpen ? 'เปิดร้านอยู่' : 'ปิดร้านอยู่'}
                     </button>
                 </div>
             </aside>
             <main className="flex-1 overflow-y-auto p-8 relative">
                 {activeTab === 'orders' && (
                     <div className="space-y-4">
                         {filteredOrders.map(order => (
                             <div key={order.id} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                                 <div className="flex justify-between items-start mb-4">
                                     <div>
                                         <h3 className="font-bold text-lg flex items-center gap-2">#{order.id.substring(0,6)} <span className={`text-xs px-2 py-0.5 rounded-full ${order.status==='pending'?'bg-yellow-100 text-yellow-700':'bg-green-100 text-green-700'}`}>{order.status}</span></h3>
                                         <p className="text-gray-500 text-sm">{new Date(order.createdAt).toLocaleString('th-TH')}</p>
                                         <p className="text-gray-800 mt-1 font-medium">{order.customerName} ({order.customerPhone})</p>
                                         <p className="text-gray-500 text-sm">{order.shippingAddress}</p>
                                         {order.customerLocation && (
                                             <a href={`https://www.google.com/maps/search/?api=1&query=${order.customerLocation.lat},${order.customerLocation.lng}`} target="_blank" className="text-blue-500 text-sm underline flex items-center gap-1 mt-1"><MapPin size={12}/> ดูแผนที่</a>
                                         )}
                                     </div>
                                     <div className="text-right">
                                         <p className="text-2xl font-bold text-orange-600">฿{formatPrice(order.totalPrice)}</p>
                                         {order.slipImage && (
                                             <button onClick={() => setShowSlipModal(order.slipImage!)} className="text-sm text-blue-500 underline mt-1">ดูสลิป</button>
                                         )}
                                     </div>
                                 </div>
                                 <div className="bg-gray-50 p-4 rounded-xl mb-4">
                                     {order.items.map((item, idx) => (
                                         <div key={idx} className="flex justify-between text-sm py-1 border-b border-gray-100 last:border-0">
                                             <span>{item.quantity}x {item.name} {item.selectedOptions.length > 0 && `(${item.selectedOptions.map(o=>o.name).join(',')})`}</span>
                                             <span>฿{formatPrice((item.price + item.selectedOptions.reduce((s,o)=>s+o.price,0)) * item.quantity)}</span>
                                         </div>
                                     ))}
                                 </div>
                                 <div className="flex gap-2">
                                     <button onClick={() => handleUpdateStatus(order.id, 'cooking')} className="bg-blue-100 text-blue-700 px-4 py-2 rounded-lg font-bold hover:bg-blue-200">รับออเดอร์</button>
                                     <button onClick={() => handleUpdateStatus(order.id, 'ready')} className="bg-yellow-100 text-yellow-700 px-4 py-2 rounded-lg font-bold hover:bg-yellow-200">พร้อมส่ง</button>
                                     <button onClick={() => handleUpdateStatus(order.id, 'completed')} className="bg-green-100 text-green-700 px-4 py-2 rounded-lg font-bold hover:bg-green-200">จบงาน</button>
                                     <button onClick={() => handleUpdateStatus(order.id, 'cancelled')} className="bg-red-100 text-red-700 px-4 py-2 rounded-lg font-bold hover:bg-red-200">ยกเลิก</button>
                                 </div>
                             </div>
                         ))}
                     </div>
                 )}
                 {activeTab === 'menu' && (
                     <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                         <div className="bg-white p-6 rounded-2xl shadow-sm h-fit">
                             <h2 className="font-bold text-lg mb-4">{editingMenuId ? 'แก้ไขเมนู' : 'เพิ่มเมนูใหม่'}</h2>
                             <div className="space-y-4">
                                 <div className="flex gap-4">
                                     <div className="w-24 h-24 bg-gray-100 rounded-xl overflow-hidden relative group">
                                         {formImage ? <img src={formImage} className="w-full h-full object-cover" /> : <div className="flex items-center justify-center h-full text-gray-400"><ImageIcon/></div>}
                                         <label className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer text-white transition-opacity"><Camera size={20}/><input type="file" className="hidden" onChange={(e) => handleImageUpload(e, setFormImage)} /></label>
                                     </div>
                                     <div className="flex-1 space-y-2">
                                         <input type="text" placeholder="ชื่อเมนู" value={formName} onChange={e => setFormName(e.target.value)} className="w-full p-2 border rounded-lg" />
                                         <input type="number" placeholder="ราคา" value={formPrice} onChange={e => setFormPrice(e.target.value)} className="w-full p-2 border rounded-lg" />
                                     </div>
                                 </div>
                                 <select value={formCategory} onChange={e => setFormCategory(e.target.value)} className="w-full p-2 border rounded-lg">
                                     {['อาหารจานเดียว', 'กับข้าว', 'เครื่องดื่ม', 'ของทานเล่น'].map(c => <option key={c} value={c}>{c}</option>)}
                                 </select>
                                 <textarea placeholder="รายละเอียด" value={formDesc} onChange={e => setFormDesc(e.target.value)} className="w-full p-2 border rounded-lg h-24 resize-none"></textarea>
                                 
                                 <div className="border p-3 rounded-lg bg-gray-50">
                                     <label className="flex items-center gap-2 mb-2 font-bold text-sm text-gray-700">
                                        <input type="checkbox" checked={formIsAvailable} onChange={(e) => setFormIsAvailable(e.target.checked)} />
                                        เปิดขายเมนูนี้
                                     </label>
                                     <p className="text-xs text-gray-500">หากปิด เมนูจะแสดงเป็นสีเทาและสั่งไม่ได้</p>
                                 </div>

                                 <div className="border p-3 rounded-lg bg-gray-50">
                                     <p className="font-bold text-sm mb-2">ตัวเลือกเพิ่มเติม</p>
                                     {formOptions.map((opt, idx) => (
                                         <div key={idx} className="flex justify-between text-sm mb-1">
                                             <span>{opt.name} (+{opt.price})</span>
                                             <button onClick={() => setFormOptions(formOptions.filter((_, i) => i !== idx))} className="text-red-500"><X size={14}/></button>
                                         </div>
                                     ))}
                                     <div className="flex gap-2 mt-2">
                                         <input type="text" placeholder="ชื่อตัวเลือก" value={newOptionName} onChange={e => setNewOptionName(e.target.value)} className="flex-1 p-1 border rounded text-sm" />
                                         <input type="number" placeholder="ราคา" value={newOptionPrice} onChange={e => setNewOptionPrice(e.target.value)} className="w-16 p-1 border rounded text-sm" />
                                         <button onClick={handleAddOption} className="bg-gray-800 text-white px-3 rounded text-sm">เพิ่ม</button>
                                     </div>
                                 </div>
                                 <ImageGenerator onImageGenerated={(base64) => setFormImage(base64)} />
                                 <div className="flex gap-2">
                                     <button onClick={handleSaveMenu} className="flex-1 bg-black text-white py-3 rounded-xl font-bold">บันทึก</button>
                                     {editingMenuId && <button onClick={() => { setEditingMenuId(null); setFormName(''); setFormPrice(''); setFormDesc(''); setFormImage(''); setFormOptions([]); }} className="bg-gray-200 text-gray-800 px-4 rounded-xl">ยกเลิก</button>}
                                 </div>
                             </div>
                         </div>
                         <div className="space-y-4">
                             {menu.map(item => (
                                 <div key={item.id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex gap-4">
                                     <img src={item.image} className={`w-16 h-16 rounded-lg object-cover ${!item.isAvailable ? 'grayscale opacity-50' : ''}`} />
                                     <div className="flex-1">
                                         <h3 className="font-bold">{item.name}</h3>
                                         <p className="text-sm text-gray-500">{item.price} บาท</p>
                                         <div className="flex gap-2 mt-2">
                                             <button onClick={() => handleEditMenu(item)} className="text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded"><Edit3 size={12}/> แก้ไข</button>
                                             <button onClick={() => handleToggleMenuAvailability(item)} className={`text-xs px-2 py-1 rounded ${item.isAvailable ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
                                                 {item.isAvailable ? 'ปิดของหมด' : 'เปิดขาย'}
                                             </button>
                                             <button onClick={() => handleDeleteMenu(item.id)} className="text-xs bg-red-50 text-red-600 px-2 py-1 rounded"><Trash2 size={12}/></button>
                                         </div>
                                     </div>
                                 </div>
                             ))}
                         </div>
                     </div>
                 )}
                 {activeTab === 'settings' && (
                     <div className="max-w-2xl bg-white p-8 rounded-2xl shadow-sm space-y-6">
                         <h2 className="font-bold text-xl border-b pb-4">ตั้งค่าร้านค้า</h2>
                         <div className="grid grid-cols-2 gap-4">
                             <div><label className="text-sm font-bold">ชื่อร้าน</label><input type="text" value={settingName} onChange={e => setSettingName(e.target.value)} className="w-full p-2 border rounded-lg" /></div>
                             <div><label className="text-sm font-bold">ค่าส่งเริ่มต้น</label><input type="number" value={settingFee} onChange={e => setSettingFee(e.target.value)} className="w-full p-2 border rounded-lg" /></div>
                             <div><label className="text-sm font-bold">ค่าส่ง/กม.</label><input type="number" value={settingFeeKm} onChange={e => setSettingFeeKm(e.target.value)} className="w-full p-2 border rounded-lg" /></div>
                             <div><label className="text-sm font-bold">ส่งฟรี (กม.แรก)</label><input type="number" value={settingFreeDist} onChange={e => setSettingFreeDist(e.target.value)} className="w-full p-2 border rounded-lg" /></div>
                             <div className="col-span-2">
                                 <label className="text-sm font-bold">เบอร์พร้อมเพย์ (สำหรับ QR อัตโนมัติ)</label>
                                 <input type="text" value={settingPromptPay} onChange={e => setSettingPromptPay(e.target.value)} placeholder="08XXXXXXXX หรือ เลขบัตรประชาชน" className="w-full p-2 border rounded-lg bg-blue-50 text-blue-800 font-mono" />
                                 <p className="text-xs text-gray-500 mt-1">หากใส่เบอร์นี้ ระบบจะสร้าง QR Code ตามยอดเงินจริงให้ลูกค้าสแกนทันที</p>
                             </div>
                         </div>
                         <div className="space-y-4 pt-4 border-t">
                             <h3 className="font-bold">Google Sheet Webhook (CRM)</h3>
                             <div className="flex gap-2">
                                 <input type="text" value={settingWebhook} onChange={e => setSettingWebhook(e.target.value)} placeholder="https://script.google.com/..." className="flex-1 p-2 border rounded-lg text-sm" />
                                 <button onClick={handleTestWebhook} disabled={testingWebhook} className="bg-gray-200 px-4 rounded-lg text-sm font-bold hover:bg-gray-300">
                                     {testingWebhook ? <Loader2 className="animate-spin" /> : 'Test'}
                                 </button>
                             </div>
                         </div>
                         <button onClick={handleSaveSettings} className="w-full bg-black text-white py-3 rounded-xl font-bold">บันทึกการตั้งค่า</button>
                     </div>
                 )}
                 {activeTab === 'affiliates' && (
                     <div className="space-y-4">
                         <h2 className="font-bold text-xl mb-4">รายชื่อลูกค้า & Partners</h2>
                         <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                             <table className="w-full text-left">
                                 <thead className="bg-gray-50 border-b">
                                     <tr>
                                         <th className="p-4">ชื่อ</th>
                                         <th className="p-4">รหัสแนะนำ</th>
                                         <th className="p-4">ยอดสะสม</th>
                                         <th className="p-4">จ่ายแล้ว</th>
                                         <th className="p-4 text-red-600 font-extrabold">ยอดค้างจ่าย</th>
                                         <th className="p-4">Markup</th>
                                         <th className="p-4">จัดการ</th>
                                     </tr>
                                 </thead>
                                 <tbody className="divide-y">
                                     {affiliates.map(aff => {
                                         const unpaid = Math.max(0, aff.totalEarnings - aff.paidEarnings);
                                         const isPaidOff = unpaid === 0;
                                         return (
                                             <tr key={aff.id} className={`border-b transition-colors ${isPaidOff ? 'bg-gray-50/50' : 'bg-white hover:bg-orange-50'}`}>
                                                 <td className={`p-4 font-bold ${isPaidOff ? 'text-gray-500' : 'text-gray-800'}`}>{aff.name}</td>
                                                 <td className="p-4"><span className="bg-gray-100 px-2 py-1 rounded text-xs font-mono">{aff.code}</span></td>
                                                 <td className="p-4 text-green-600 font-bold">฿{aff.totalEarnings}</td>
                                                 <td className="p-4 text-gray-400">฿{aff.paidEarnings}</td>
                                                 <td className="p-4">
                                                     {unpaid > 0 ? (
                                                         <span className="text-red-600 font-bold bg-red-50 px-3 py-1 rounded-full animate-pulse">฿{unpaid}</span>
                                                     ) : (
                                                         <span className="text-green-500 font-bold flex items-center gap-1"><CheckCircle size={14}/> ครบแล้ว</span>
                                                     )}
                                                 </td>
                                                 <td className="p-4">
                                                     <span className={`px-2 py-1 rounded text-xs font-bold ${aff.markupPerItem ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-500'}`}>
                                                         {aff.markupPerItem ? `+${aff.markupPerItem}` : '0'}
                                                     </span>
                                                 </td>
                                                 <td className="p-4 flex gap-2">
                                                     <button onClick={() => setShowPartnerQrModal(aff)} className="bg-purple-50 text-purple-600 px-3 py-1 rounded text-xs font-bold hover:bg-purple-100 flex items-center gap-1"><QrCode size={12}/> QR</button>
                                                     <button onClick={() => openMarkupModal(aff)} className="bg-blue-50 text-blue-600 px-3 py-1 rounded text-xs font-bold hover:bg-blue-100 flex items-center gap-1"><DollarSign size={12}/> ปรับราคา</button>
                                                     {unpaid > 0 ? (
                                                         <button onClick={() => handleMarkPaid(aff.id)} className="bg-green-500 text-white px-3 py-1 rounded text-xs font-bold hover:bg-green-600 shadow-md transform hover:scale-105 transition-all">เคลียร์ยอด</button>
                                                     ) : (
                                                         <button disabled className="bg-gray-100 text-gray-400 px-3 py-1 rounded text-xs font-bold cursor-not-allowed">ครบแล้ว</button>
                                                     )}
                                                 </td>
                                             </tr>
                                         );
                                     })}
                                 </tbody>
                             </table>
                         </div>
                     </div>
                 )}
                 {showPartnerQrModal && (
                    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" onClick={() => setShowPartnerQrModal(null)}>
                        <div className="bg-white p-8 rounded-3xl max-w-sm w-full text-center relative animate-in zoom-in-95" onClick={e => e.stopPropagation()}>
                           <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-24 h-24 bg-white rounded-full p-2 flex items-center justify-center shadow-2xl">
                                {settings?.logo ? <img src={settings.logo} className="w-full h-full rounded-full object-cover"/> : <span className="text-4xl">🏠</span>}
                           </div>
                           <h3 className="text-2xl font-bold mt-10 mb-1 text-gray-800">{settings?.name}</h3>
                           <p className="text-gray-500 mb-6 text-sm">สแกนเพื่อสั่งอาหาร (Partner: {showPartnerQrModal.name})</p>
                           
                           <div className="bg-white p-4 rounded-xl shadow-inner border border-gray-100 inline-block mb-6 relative group">
                              <img src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(`${window.location.origin}?ref=${showPartnerQrModal.code}`)}`} className="w-56 h-56 object-contain" />
                              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/10 pointer-events-none">
                                  <span className="bg-white px-2 py-1 rounded text-xs font-bold shadow-sm">Ref: {showPartnerQrModal.code}</span>
                              </div>
                           </div>

                           <div className="bg-yellow-50 text-yellow-800 p-3 rounded-xl text-sm font-bold mb-6">
                               ราคาพิเศษสำหรับลูกค้าของ {showPartnerQrModal.name} <br/>
                               {showPartnerQrModal.markupPerItem ? `(บวกเพิ่ม ${showPartnerQrModal.markupPerItem} บาท/รายการ)` : '(ราคาปกติ)'}
                           </div>

                           <div className="flex gap-2">
                               <button onClick={() => window.print()} className="flex-1 bg-gray-100 text-gray-800 py-3 rounded-xl font-bold hover:bg-gray-200 flex items-center justify-center gap-2">
                                   <Printer size={18}/> Print
                               </button>
                               <button onClick={() => setShowPartnerQrModal(null)} className="flex-1 bg-black text-white py-3 rounded-xl font-bold hover:bg-gray-800">
                                   Close
                               </button>
                           </div>
                        </div>
                    </div>
                 )}

                 {showMarkupModal && (
                    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setShowMarkupModal(null)}>
                        <div className="bg-white p-6 rounded-2xl max-w-sm w-full shadow-2xl animate-in zoom-in-95" onClick={e => e.stopPropagation()}>
                            <h3 className="text-xl font-bold mb-2">ตั้งราคาบวกเพิ่ม (Markup)</h3>
                            <p className="text-sm text-gray-500 mb-4">สำหรับลูกค้าที่สั่งผ่าน: <span className="font-bold text-gray-800">{showMarkupModal.name}</span></p>
                            
                            <div className="mb-4">
                                <label className="block text-sm font-bold text-gray-700 mb-2">จำนวนเงินที่บวกเพิ่ม (บาท/ชิ้น)</label>
                                <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 focus-within:ring-2 focus-within:ring-orange-200 focus-within:border-orange-400 transition-all">
                                    <span className="text-gray-500 font-bold">฿</span>
                                    <input 
                                        type="number" 
                                        value={markupInputValue} 
                                        onChange={e => setMarkupInputValue(e.target.value)} 
                                        className="bg-transparent w-full outline-none font-bold text-lg text-gray-800"
                                        placeholder="0"
                                        autoFocus
                                    />
                                </div>
                                <p className="text-xs text-orange-500 mt-2">
                                    * ราคานี้จะถูกบวกเพิ่มในทุกเมนู เมื่อลูกค้าเข้าผ่านลิงก์หรือสแกน QR ของพาร์ทเนอร์รายนี้
                                </p>
                            </div>

                            <div className="flex gap-2">
                                <button onClick={() => setShowMarkupModal(null)} className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl font-bold hover:bg-gray-200">ยกเลิก</button>
                                <button onClick={handleConfirmMarkupUpdate} className="flex-1 bg-black text-white py-3 rounded-xl font-bold hover:bg-gray-800 shadow-lg">บันทึก</button>
                            </div>
                        </div>
                    </div>
                 )}
                 {showSlipModal && (
                    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/90 backdrop-blur-md p-4" onClick={() => setShowSlipModal(null)}>
                        <div className="relative max-w-md w-full animate-in zoom-in-95" onClick={e => e.stopPropagation()}>
                            <button 
                                onClick={() => setShowSlipModal(null)} 
                                className="absolute -top-12 right-0 md:-right-12 text-white/80 hover:text-white transition-colors bg-white/10 p-2 rounded-full backdrop-blur-sm"
                            >
                                <X size={24} />
                            </button>
                            <img 
                                src={showSlipModal} 
                                className="w-full h-auto max-h-[80vh] object-contain rounded-2xl shadow-2xl border border-white/20 bg-black" 
                                alt="Slip" 
                            />
                            <div className="mt-4 text-center">
                                <a 
                                    href={showSlipModal} 
                                    download="slip.jpg" 
                                    className="inline-flex items-center gap-2 text-white/80 hover:text-white text-sm bg-white/10 px-4 py-2 rounded-full backdrop-blur-sm transition-colors"
                                >
                                    <Download size={16} /> ดาวน์โหลดรูปภาพ
                                </a>
                            </div>
                        </div>
                    </div>
                 )}
             </main>
          </div>
        </div>
      )}
      {toasts.map(t => <Toast key={t.id} message={t.message} type={t.type} onClose={() => removeToast(t.id)} />)}
    </div>
  );
};

export default App;