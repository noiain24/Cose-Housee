
import { db, isFirebaseConnected } from './firebaseClient';
export { isFirebaseConnected };
import { 
  collection, doc, getDocs, getDoc, setDoc, addDoc, updateDoc, deleteDoc, 
  query, where, orderBy, limit, onSnapshot, Timestamp, increment 
} from 'firebase/firestore';
import { MenuItem, Order, OrderStatus, StoreSettings, Affiliate, Customer, MonthlyReward } from '../types';

// --- MOCK DATA FALLBACK (Used only if Firebase fails) ---
const MOCK_MENU: MenuItem[] = []; 

const DEFAULT_SETTINGS: StoreSettings = {
  name: "Cose House",
  baseDeliveryFee: 20,
  feePerKm: 10,
  freeDeliveryDistance: 2,
  roundTripFee: false,
  webhookUrl: "",
  isOpen: true,
  chatBotName: "น้อง AI",
  chatBotPersonality: "ร่าเริง เป็นกันเอง ชอบใช้อิโมจิ",
  storeLat: 0,
  storeLng: 0,
  qrCode: "",
  promptPayNumber: ""
};

// SECRET KEY FOR MAID REGISTRATION
const MAID_PARTNER_SECRET = "SUPERMOM"; 

// --- HELPER MAPPERS ---

const mapMenuFromDB = (id: string, data: any): MenuItem => ({
  id: id,
  name: data.name,
  description: data.description,
  price: Number(data.price),
  category: data.category,
  image: data.image,
  isPopular: data.isPopular,
  isAvailable: data.isAvailable !== false, // Default to true if undefined
  options: data.options || []
});

const mapMenuToDB = (item: MenuItem) => ({
    name: item.name,
    description: item.description,
    price: Number(item.price),
    category: item.category,
    image: item.image,
    isPopular: item.isPopular || false,
    isAvailable: item.isAvailable !== false,
    options: item.options || []
});

export const mapOrderFromDB = (id: string, data: any): Order => {
  return {
    id: id,
    items: Array.isArray(data.items) ? data.items : [],
    totalPrice: Number(data.totalPrice) || 0,
    status: data.status || 'pending',
    customerLocation: data.customerLocation,
    shippingAddress: data.shippingAddress || '',
    customerPhone: data.customerPhone || '',
    deliveryFee: Number(data.deliveryFee) || 0,
    paymentMethod: data.paymentMethod || 'cash',
    slipImage: data.slipImage,
    createdAt: data.createdAt, 
    customerName: data.customerName || 'ลูกค้า',
    referralCode: data.referralCode,
    customerId: data.customerId,
    discountAmount: Number(data.discountAmount) || 0
  };
};

const mapSettingsFromDB = (data: any): StoreSettings => ({
  name: data.name || DEFAULT_SETTINGS.name,
  baseDeliveryFee: data.baseDeliveryFee ?? DEFAULT_SETTINGS.baseDeliveryFee,
  feePerKm: data.feePerKm ?? DEFAULT_SETTINGS.feePerKm,
  freeDeliveryDistance: data.freeDeliveryDistance ?? DEFAULT_SETTINGS.freeDeliveryDistance,
  roundTripFee: data.roundTripFee ?? DEFAULT_SETTINGS.roundTripFee,
  webhookUrl: data.webhookUrl || "", 
  isOpen: data.isOpen ?? true,
  notificationSound: data.notificationSound,
  logo: data.logo,
  chatBotName: data.chatBotName || DEFAULT_SETTINGS.chatBotName,
  chatBotAvatar: data.chatBotAvatar,
  chatBotPersonality: data.chatBotPersonality || DEFAULT_SETTINGS.chatBotPersonality,
  storeLat: data.storeLat,
  storeLng: data.storeLng,
  qrCode: data.qrCode,
  promptPayNumber: data.promptPayNumber || ""
});

const mapSettingsToDB = (settings: StoreSettings) => ({
  name: settings.name,
  baseDeliveryFee: settings.baseDeliveryFee,
  feePerKm: settings.feePerKm,
  freeDeliveryDistance: settings.freeDeliveryDistance,
  roundTripFee: settings.roundTripFee,
  webhookUrl: settings.webhookUrl || "",
  isOpen: settings.isOpen,
  notificationSound: settings.notificationSound || null,
  logo: settings.logo || null,
  chatBotName: settings.chatBotName || "",
  chatBotAvatar: settings.chatBotAvatar || null,
  chatBotPersonality: settings.chatBotPersonality || "",
  storeLat: settings.storeLat || 0,
  storeLng: settings.storeLng || 0,
  qrCode: settings.qrCode || null,
  promptPayNumber: settings.promptPayNumber || null
});

// --- GOOGLE SHEET INTEGRATION ---

const sendToGoogleSheet = async (payload: any) => {
    try {
        const settings = await getStoreSettings();
        if (!settings.webhookUrl) {
            console.log("No Webhook URL configured in Store Settings.");
            return;
        }

        console.log("Sending to Google Sheet...", payload);

        // Change Content-Type to 'text/plain' to avoid CORS Preflight issues in GAS
        await fetch(settings.webhookUrl, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'text/plain' },
            body: JSON.stringify(payload)
        });
        
        console.log("Request sent to Google Sheet");
    } catch (e) {
        console.error("Error sending to Google Sheet:", e);
    }
};

// New Function to Test Connection from Admin Panel
export const testGoogleSheetConnection = async (webhookUrl: string): Promise<boolean> => {
    try {
        if (!webhookUrl) return false;
        
        const payload = {
            timestamp: new Date().toLocaleString('th-TH'),
            order_id: "TEST-CONN-" + Math.floor(Math.random() * 1000),
            user: "ADMIN-TEST",
            sponsor: "SYSTEM",
            amount: 999,
            discount: 50,
            status: "Connection Test",
            items: "Test Item",
            sheet: "ชีต1" // Default test sheet
        };

        // Use no-cors as well for consistency
        await fetch(webhookUrl, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'text/plain' },
            body: JSON.stringify(payload)
        });
        
        return true;
    } catch (e) {
        console.error("Test Connection Failed:", e);
        return false;
    }
};

/**
 * Clean Code for Excel/Google Sheets:
 * Removes hyphens and converts to Uppercase for stable VLOOKUP.
 */
const cleanCode = (code: string | undefined | null) => {
    if (!code) return '';
    return code.toString().replace(/-/g, '').toUpperCase().trim(); 
};

const sendRegistrationToGoogleSheet = async (user: { name: string, phone: string, referralCode: string }, sponsorCode: string, isMaid: boolean) => {
    const userString = cleanCode(user.referralCode);
    const sponsorString = sponsorCode ? cleanCode(sponsorCode) : 'Direct';
    
    const payload = {
        timestamp: new Date().toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' }),
        order_id: userString, 
        user: userString,
        sponsor: sponsorString,
        amount: 0,
        status: isMaid ? 'New Maid Partner' : 'New Member',
        items: 'Registration',
        sheet: 'ชีต1' // Target Write Sheet
    };
    sendToGoogleSheet(payload);
};

const sendOrderToGoogleSheet = async (order: Order, sponsorCodeFromProfile?: string, buyerReferralCode?: string) => {
    // 1. Identify User (Priority: Member Code > Phone)
    const userString = buyerReferralCode ? cleanCode(buyerReferralCode) : cleanCode(order.customerPhone || '');
    
    // 2. Identify Sponsor
    // Priority 1: Permanent Referrer from Profile
    // Priority 2: Code from Checkout box
    // Priority 3: Session-stored guest referrer (if browser environment)
    let rawSponsor = sponsorCodeFromProfile || order.referralCode;
    
    if (!rawSponsor && typeof sessionStorage !== 'undefined') {
        rawSponsor = sessionStorage.getItem('cose_guest_ref') || undefined;
    }
    
    const sponsorString = rawSponsor ? cleanCode(rawSponsor) : 'Direct';

    // Send Single Order Record
    const payload = {
        timestamp: new Date().toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' }),
        order_id: order.id,
        user: userString,
        sponsor: sponsorString,
        amount: order.totalPrice, // Net total paid by customer
        discount: order.discountAmount || 0, // Discount amount included here
        status: 'New Order',
        items: order.items.map(i => `${i.name} (${i.quantity})`).join(', '),
        sheet: 'ชีต1' // Target Write Sheet
    };
    sendToGoogleSheet(payload);
};

export const fetchMonthlyRewards = async (searchId: string): Promise<MonthlyReward | null> => {
    try {
        const settings = await getStoreSettings();
        if (!settings.webhookUrl) {
            return null;
        }

        const cleanId = cleanCode(searchId);
        
        const now = new Date();
        const currentMonth = now.getMonth() + 1; // 1-12
        const currentYear = now.getFullYear();

        // Robust parameter construction
        const params = new URLSearchParams({
            sheet: 'Active_Rewards',
            month: currentMonth.toString(),
            year: currentYear.toString(),
            user: cleanId,   
            code: searchId,  
            id: cleanId,     
            phone: cleanId,  
            _t: Date.now().toString()
        });

        const url = `${settings.webhookUrl}?${params.toString()}`;
        
        const response = await fetch(url, {
            method: 'GET',
            headers: { 'Accept': 'application/json' }
        });
        
        if (response.ok) {
            const data = await response.json();
            if (data && typeof data.found === 'boolean') {
                return data as MonthlyReward;
            }
        }
    } catch (e: any) {
        if (e.message !== 'Load failed' && e.message !== 'Failed to fetch') {
             console.error("Error fetching monthly rewards:", e);
        }
    }
    return null;
}

// --- API METHODS (FIREBASE) ---

export const getMenu = async (): Promise<MenuItem[]> => {
  if (isFirebaseConnected()) {
    try {
        const q = query(collection(db, "menu_items"), orderBy("name"));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => mapMenuFromDB(doc.id, doc.data()));
    } catch (err) { console.warn("Firebase Error fetching menu:", err); }
  }
  return MOCK_MENU; 
};

export const createOrder = async (order: Order): Promise<Order | null> => {
  if (isFirebaseConnected()) {
    try {
        const optimizedItems = order.items.map(item => {
            const { image, ...rest } = item; 
            return rest;
        });

        const orderData = {
            id: order.id,
            items: optimizedItems,
            totalPrice: order.totalPrice,
            status: order.status,
            customerLocation: order.customerLocation || null,
            shippingAddress: order.shippingAddress || null,
            customerPhone: order.customerPhone || null,
            deliveryFee: order.deliveryFee,
            paymentMethod: order.paymentMethod,
            slipImage: order.slipImage || null,
            createdAt: Date.now(),
            customerName: order.customerName || null,
            referralCode: order.referralCode || null,
            customerId: order.customerId || null,
            discountAmount: order.discountAmount || 0
        };

        const sanitizedData = JSON.parse(JSON.stringify(orderData));

        await setDoc(doc(db, "orders", order.id), sanitizedData);

        // --- CRM LOGIC: Update Spending & Markup Earnings ---
        try {
            let buyerReferralCode = '';
            let sponsorReferralCode = ''; // Code of the person who referred this buyer (from profile)

            // 1. Get Buyer Info & Permanent Referrer Link
            if (sanitizedData.customerId) {
                const customerRef = doc(db, "customers", sanitizedData.customerId);
                const customerSnap = await getDoc(customerRef);
                
                if (customerSnap.exists()) {
                    const customerData = customerSnap.data();
                    const newTotal = (customerData.totalSpending || 0) + sanitizedData.totalPrice;
                    await updateDoc(customerRef, { totalSpending: newTotal });
                    
                    buyerReferralCode = customerData.referralCode || '';
                    sponsorReferralCode = customerData.referredBy || '';
                }
            } 

            // 2. Identify Active Referrer for profit/commission calculation
            // We use the permanent sponsor if available, otherwise fallback to the one in order data.
            const activeReferralCode = sponsorReferralCode || sanitizedData.referralCode;

            if (activeReferralCode) {
                let referrerRef = null;
                let markupPerItem = 0;

                const qCust = query(collection(db, "customers"), where("referralCode", "==", activeReferralCode));
                const snapCust = await getDocs(qCust);
                
                if (!snapCust.empty) {
                    referrerRef = snapCust.docs[0].ref;
                    markupPerItem = Number(snapCust.docs[0].data().markupPerItem) || 0;
                } else {
                     const qAff = query(collection(db, "affiliates"), where("code", "==", activeReferralCode));
                     const snapAff = await getDocs(qAff);
                     if (!snapAff.empty) {
                         referrerRef = snapAff.docs[0].ref;
                         markupPerItem = Number(snapAff.docs[0].data().markupPerItem) || 0;
                     }
                }

                if (referrerRef && markupPerItem > 0) {
                    const totalItems = sanitizedData.items.reduce((sum: number, item: any) => sum + (item.quantity || 1), 0);
                    const profit = totalItems * markupPerItem;
                    
                    if (profit > 0) {
                        await updateDoc(referrerRef, {
                            markupEarnings: increment(profit)
                        });
                        console.log(`Credited ${profit} markup earnings to referrer.`);
                    }
                }
            }

            // 3. Send to Google Sheet
            // Pass all available identity markers. 
            // The function internally decides priority to avoid 'Direct' where possible.
            sendOrderToGoogleSheet(sanitizedData as Order, sponsorReferralCode, buyerReferralCode);

        } catch (crmError) { console.error("CRM Error:", crmError); }

        return sanitizedData as Order;
    } catch (err) { console.error("Firebase Error creating order:", err); return null; }
  }
  return null; 
};

export const getOrders = async (): Promise<Order[]> => {
  if (isFirebaseConnected()) {
    try {
        const q = query(collection(db, "orders"), orderBy("createdAt", "desc"), limit(10));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => mapOrderFromDB(doc.id, doc.data()));
    } catch (err) { console.error(`Firebase Error fetching orders:`, err); return []; }
  }
  return []; 
};

export const updateOrderStatus = async (orderId: string, status: OrderStatus): Promise<boolean> => {
  if (isFirebaseConnected()) {
    try {
        const orderRef = doc(db, "orders", orderId);
        await updateDoc(orderRef, { status: status });
        return true;
    } catch (err: any) { 
        console.error("Firebase Error updating status:", err); 
        return false; 
    }
  }
  return false; 
};

export const saveMenuItem = async (item: MenuItem): Promise<boolean> => {
    if (isFirebaseConnected()) {
        try {
            const payload = mapMenuToDB(item);
            const sanitizedPayload = JSON.parse(JSON.stringify(payload));
            await setDoc(doc(db, "menu_items", item.id), sanitizedPayload);
            return true;
        } catch (err) { 
            console.error("Firebase Error saving menu:", err); 
            return false; 
        }
    }
    return false;
}

export const deleteMenuItem = async (id: string): Promise<boolean> => {
    if (isFirebaseConnected()) {
        try {
            await deleteDoc(doc(db, "menu_items", id));
            return true;
        } catch (err) { console.error("Firebase Error deleting menu:", err); return false; }
    }
    return false;
}

export const getStoreSettings = async (): Promise<StoreSettings> => {
  if (isFirebaseConnected()) {
    try {
        const docRef = doc(db, "store_settings", "settings");
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
            return mapSettingsFromDB(docSnap.data());
        } else {
            const initialSettings = mapSettingsToDB(DEFAULT_SETTINGS);
            const sanitizedInitial = JSON.parse(JSON.stringify(initialSettings));
            await setDoc(docRef, sanitizedInitial);
            return DEFAULT_SETTINGS;
        }
    } catch (err) { console.warn("Firebase Error fetching settings:", err); }
  }
  return DEFAULT_SETTINGS;
};

export const updateStoreSettings = async (settings: StoreSettings): Promise<boolean> => {
  if (isFirebaseConnected()) {
    try {
        const docRef = doc(db, "store_settings", "settings");
        const rawData = mapSettingsToDB(settings);
        const sanitizedData = JSON.parse(JSON.stringify(rawData)); 
        await setDoc(docRef, sanitizedData, { merge: true });
        return true;
    } catch (err) { console.error("Firebase Error updating settings:", err); return false; }
  }
  return false;
};

export const getAffiliates = async (): Promise<Affiliate[]> => {
  if (isFirebaseConnected()) {
    try {
       const affiliates: Affiliate[] = [];
       const seenCodes = new Set<string>();

       const qCust = query(collection(db, "customers"), orderBy("referralCode"));
       const snapCust = await getDocs(qCust);
       snapCust.forEach(doc => {
           const data = doc.data();
           if (data.referralCode && !seenCodes.has(data.referralCode)) {
               seenCodes.add(data.referralCode);
               
               const referralEarnings = (data.referralCount || 0) * (data.referralCode.startsWith('AUNT') ? 10 : 5);
               const markupEarnings = Number(data.markupEarnings) || 0;
               const totalEarnings = referralEarnings + markupEarnings;

               affiliates.push({
                   id: doc.id,
                   code: data.referralCode,
                   name: data.name,
                   commissionRate: data.referralCode.startsWith('AUNT') ? 10 : 5,
                   totalEarnings: totalEarnings,
                   paidEarnings: Number(data.paidEarnings) || 0,
                   markupPerItem: Number(data.markupPerItem) || 0
               });
           }
       });

       const qAff = query(collection(db, "affiliates"));
       const snapAff = await getDocs(qAff);
       snapAff.forEach(doc => {
           const data = doc.data();
           if (!seenCodes.has(data.code)) {
                seenCodes.add(data.code);
                
                const referralEarnings = Number(data.totalEarnings) || 0; 
                const markupEarnings = Number(data.markupEarnings) || 0;
                
                affiliates.push({
                   id: doc.id,
                   code: data.code,
                   name: data.name,
                   commissionRate: Number(data.commissionRate) || 0.05,
                   totalEarnings: referralEarnings + markupEarnings,
                   paidEarnings: Number(data.paidEarnings) || 0,
                   markupPerItem: Number(data.markupPerItem) || 0
               });
           }
       });

       return affiliates;
    } catch (e) { console.error("Error fetching affiliates:", e); }
  }
  return [];
};

export const verifyReferralCode = async (code: string): Promise<{isValid: boolean, type: 'affiliate' | 'unknown', data?: any}> => {
  if (isFirebaseConnected()) {
      const custQuery = query(collection(db, "customers"), where("referralCode", "==", code));
      const custSnap = await getDocs(custQuery);
      if (!custSnap.empty) return { isValid: true, type: 'affiliate', data: custSnap.docs[0].data() };

      const affQuery = query(collection(db, "affiliates"), where("code", "==", code));
      const affSnap = await getDocs(affQuery);
      if (!affSnap.empty) return { isValid: true, type: 'affiliate', data: affSnap.docs[0].data() };

      return { isValid: false, type: 'unknown' };
  }
  return { isValid: false, type: 'unknown' };
};

export const getPublicAffiliateInfo = async (code: string): Promise<{markupPerItem: number, name: string} | null> => {
    if (isFirebaseConnected()) {
        try {
             const q = query(collection(db, "customers"), where("referralCode", "==", code));
             const snapshot = await getDocs(q);
             if (!snapshot.empty) {
                 const data = snapshot.docs[0].data();
                 return { 
                     markupPerItem: Number(data.markupPerItem) || 0,
                     name: data.name
                 };
             }
             
             const q2 = query(collection(db, "affiliates"), where("code", "==", code));
             const snapshot2 = await getDocs(q2);
             if (!snapshot2.empty) {
                 const data = snapshot2.docs[0].data();
                 return {
                     markupPerItem: Number(data.markupPerItem) || 0,
                     name: data.name
                 };
             }
        } catch(e) { console.error("Error fetching public affiliate info:", e); }
    }
    return null;
};

export const markAffiliatePaid = async (id: string, explicitTotal?: number): Promise<boolean> => {
   if (isFirebaseConnected()) {
      try {
         const customerRef = doc(db, "customers", id);
         const customerSnap = await getDoc(customerRef);
         
         if (customerSnap.exists()) {
             await updateDoc(customerRef, { paidEarnings: explicitTotal });
             return true;
         }
         
         const affRef = doc(db, "affiliates", id);
         const affSnap = await getDoc(affRef);
         if (affSnap.exists()) {
             await updateDoc(affRef, { paidEarnings: explicitTotal });
             return true;
         }
      } catch (e) { console.error("Error marking paid:", e); }
   }
   return false;
}

export const updateAffiliateMarkup = async (id: string, markup: number): Promise<boolean> => {
   if (isFirebaseConnected()) {
       try {
           const customerRef = doc(db, "customers", id);
           const customerSnap = await getDoc(customerRef);
           if (customerSnap.exists()) {
                await updateDoc(customerRef, { markupPerItem: markup });
                return true;
           }

           const affiliateRef = doc(db, "affiliates", id);
           const affiliateSnap = await getDoc(affiliateRef);
           if (affiliateSnap.exists()) {
               await updateDoc(affiliateRef, { markupPerItem: markup });
               return true;
           }
           
           return false;
       } catch (e) { 
           console.error("Error updating markup:", e);
           return false;
       }
   }
   return false;
}

export const registerCustomer = async (phone: string, password: string, name: string, referredByCode?: string, partnerSecret?: string): Promise<{success: boolean, message?: string}> => {
  if (isFirebaseConnected()) {
     try {
        const q = query(collection(db, "customers"), where("phone", "==", phone));
        const existing = await getDocs(q);
        if (!existing.empty) return { success: false, message: 'เบอร์โทรนี้ถูกใช้งานแล้ว' };

        let prefix = 'USER-';
        let isMaid = false;
        if (partnerSecret && partnerSecret.trim() === MAID_PARTNER_SECRET) {
            prefix = 'AUNT-';
            isMaid = true;
        }

        const newReferralCode = prefix + Math.random().toString(36).substring(2, 6).toUpperCase();
        
        let sponsorCode = '';
        let referredBy = '';

        if (referredByCode) {
           const res = await verifyReferralCode(referredByCode);
           if (res.isValid) {
               referredBy = referredByCode;
               sponsorCode = referredByCode;
               // Increment count if it was a customer
               if (res.type === 'affiliate' && res.data && !res.data.code) {
                   const qRef = query(collection(db, "customers"), where("referralCode", "==", referredByCode));
                   const snapRef = await getDocs(qRef);
                   if (!snapRef.empty) {
                       await updateDoc(snapRef.docs[0].ref, { referralCount: increment(1) });
                   }
               }
           }
        }

        const newCustomer: any = {
            phone, password, name, 
            referralCode: newReferralCode,
            totalSpending: 0,
            referralCount: 0,
            referredBy: referredBy,
            createdAt: Date.now(),
            markupPerItem: 0
        };

        const sanitizedCustomer = JSON.parse(JSON.stringify(newCustomer));
        await addDoc(collection(db, "customers"), sanitizedCustomer);

        sendRegistrationToGoogleSheet(
            { name, phone, referralCode: newReferralCode },
            sponsorCode,
            isMaid
        );
        
        return { success: true };

     } catch (e) { console.error(e); return { success: false, message: 'Network error' }; }
  }
  return { success: true };
};

export const getCustomerById = async (id: string): Promise<Customer | null> => {
  if (isFirebaseConnected()) {
    try {
      const docRef = doc(db, "customers", id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        return { 
            id: docSnap.id, 
            ...data, 
            markupPerItem: Number(data.markupPerItem) || 0 
        } as Customer;
      }
    } catch (e) { console.error("Error fetching customer:", e); }
  }
  return null;
}

export const loginCustomer = async (phone: string, password: string): Promise<Customer | null> => {
  if (isFirebaseConnected()) {
      try {
         const q = query(collection(db, "customers"), where("phone", "==", phone), where("password", "==", password));
         const snapshot = await getDocs(q);
         
         if (!snapshot.empty) {
             const docSnap = snapshot.docs[0];
             const data = docSnap.data();
             
             if (!data.referralCode) {
                 const newCode = 'USER-' + Math.random().toString(36).substring(2, 6).toUpperCase();
                 await updateDoc(docSnap.ref, { referralCode: newCode });
                 data.referralCode = newCode;
             }
             
             return { id: docSnap.id, ...data, markupPerItem: data.markupPerItem || 0 } as Customer;
         }
      } catch (e) { console.error(e); }
  }
  return null;
}

export const getAllCustomers = async (): Promise<Customer[]> => {
    if (isFirebaseConnected()) {
        try {
            const q = query(collection(db, "customers"), orderBy("createdAt", "desc"));
            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Customer));
        } catch (e) { console.error(e); }
    }
    return [];
}

export const subscribeToOrders = (onUpdate: (payload: any) => void) => {
    if (isFirebaseConnected()) {
        const q = query(collection(db, "orders"), orderBy("createdAt", "desc"), limit(20));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            snapshot.docChanges().forEach((change) => {
                if (change.type === "added") {
                    onUpdate({ eventType: 'INSERT', new: mapOrderFromDB(change.doc.id, change.doc.data()) });
                }
                if (change.type === "modified") {
                    onUpdate({ eventType: 'UPDATE', new: mapOrderFromDB(change.doc.id, change.doc.data()) });
                }
            });
        }, (error) => {
            console.warn("Firestore Order Subscription Error (Transient):", error.message);
        });
        return { unsubscribe };
    }
    return { unsubscribe: () => {} };
};

export const subscribeToSettings = (onUpdate: (payload: any) => void) => {
    if (isFirebaseConnected()) {
        const unsubscribe = onSnapshot(doc(db, "store_settings", "settings"), (doc) => {
            if (doc.exists()) {
                 onUpdate({ new: mapSettingsFromDB(doc.data()) });
            }
        }, (error) => {
            console.warn("Firestore Settings Subscription Error (Transient):", error.message);
        });
        return { unsubscribe };
    }
    return { unsubscribe: () => {} };
};

export const subscribeToMenu = (onUpdate: (items: MenuItem[]) => void) => {
    if (isFirebaseConnected()) {
        const q = query(collection(db, "menu_items"), orderBy("name"));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const items = snapshot.docs.map(doc => mapMenuFromDB(doc.id, doc.data()));
            onUpdate(items);
        }, (error) => {
            console.warn("Firestore Menu Subscription Error:", error);
        });
        return { unsubscribe };
    }
    return { unsubscribe: () => {} };
};

export const seedDatabase = async () => {
    if (isFirebaseConnected()) {
        try {
            const initialSettings = mapSettingsToDB(DEFAULT_SETTINGS);
            const sanitizedData = JSON.parse(JSON.stringify(initialSettings));
            await setDoc(doc(db, "store_settings", "settings"), sanitizedData);
            return true;
        } catch (e) { 
            console.error(e); 
            return false; 
        }
    }
    return false;
}

export const clearOrders = async () => {
    return true; 
}
