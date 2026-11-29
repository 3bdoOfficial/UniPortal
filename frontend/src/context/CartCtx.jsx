import { createContext, useContext, useEffect, useState } from "react";

const CartCtx = createContext(null);
const CART_STORAGE_KEY = "uniportal_cart";

export const getServiceId = (service) => service?._id || service?.id || "";

const readStoredCart = () => {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState(readStoredCart);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      /* ignore storage errors (e.g. private mode or quota exceeded) */
    }
  }, [cartItems]);

  const isInCart = (serviceId) => {
    if (!serviceId) return false;
    return cartItems.some((item) => getServiceId(item) === serviceId);
  };

  // Adds a service to the cart while preventing duplicates
  const addToCart = (service) => {
    const id = getServiceId(service);
    if (!id) return { added: false, reason: "invalid" };

    if (cartItems.some((item) => getServiceId(item) === id)) {
      return { added: false, reason: "duplicate" };
    }

    setCartItems((prev) => {
      if (prev.some((item) => getServiceId(item) === id)) return prev;
      return [...prev, service];
    });
    return { added: true };
  };

  const removeFromCart = (serviceId) => {
    setCartItems((prev) =>
      prev.filter((item) => getServiceId(item) !== serviceId),
    );
  };

  const clearCart = () => {
    setCartItems([]);
  };

  const cartCount = cartItems.length;
  const totalFee = cartItems.reduce(
    (sum, item) => sum + (Number(item.fee ?? item.price) || 0),
    0,
  );

  return (
    <CartCtx.Provider
      value={{
        cartItems,
        cartCount,
        totalFee,
        isInCart,
        addToCart,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartCtx.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartCtx);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
};
