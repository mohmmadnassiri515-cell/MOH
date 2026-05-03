import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

type CartItem = {
  product_id: string;
  name: string;
  image: string;
  price: number;
  quantity: number;
};

type CartContextType = {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "quantity">, qty?: number) => Promise<void>;
  updateQty: (product_id: string, qty: number) => Promise<void>;
  removeItem: (product_id: string) => Promise<void>;
  clear: () => Promise<void>;
  totalItems: number;
  subtotal: number;
};

const CartContext = createContext<CartContextType | null>(null);
const CART_KEY = "rawnaq_cart";

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    (async () => {
      const raw = await AsyncStorage.getItem(CART_KEY);
      if (raw) setItems(JSON.parse(raw));
    })();
  }, []);

  const persist = async (next: CartItem[]) => {
    setItems(next);
    await AsyncStorage.setItem(CART_KEY, JSON.stringify(next));
  };

  const addItem: CartContextType["addItem"] = async (item, qty = 1) => {
    const existing = items.find(i => i.product_id === item.product_id);
    let next: CartItem[];
    if (existing) {
      next = items.map(i => i.product_id === item.product_id ? { ...i, quantity: i.quantity + qty } : i);
    } else {
      next = [...items, { ...item, quantity: qty }];
    }
    await persist(next);
  };

  const updateQty = async (product_id: string, qty: number) => {
    if (qty <= 0) { await removeItem(product_id); return; }
    await persist(items.map(i => i.product_id === product_id ? { ...i, quantity: qty } : i));
  };

  const removeItem = async (product_id: string) => {
    await persist(items.filter(i => i.product_id !== product_id));
  };

  const clear = async () => { await persist([]); };

  const totalItems = items.reduce((s, i) => s + i.quantity, 0);
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, addItem, updateQty, removeItem, clear, totalItems, subtotal }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
};
