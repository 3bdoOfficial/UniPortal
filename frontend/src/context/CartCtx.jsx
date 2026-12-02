import { createContext, useCallback, useContext, useEffect, useState } from "react";

const CartCtx = createContext(null);
const CART_STORAGE_KEY = "uniportal_cart";
const CART_DRAFTS_STORAGE_KEY = "uniportal_cart_drafts";

// eslint-disable-next-line react-refresh/only-export-components
export const getServiceId = (service) => service?._id || service?.id || "";

const readStoredJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
};

const stripFileValuesForStorage = (drafts) => {
  const serializable = {};
  for (const [serviceId, fields] of Object.entries(drafts || {})) {
    if (!fields || typeof fields !== "object") continue;
    const textOnly = {};
    for (const [fieldId, val] of Object.entries(fields)) {
      if (typeof val === "string") {
        textOnly[fieldId] = val;
      }
    }
    if (Object.keys(textOnly).length > 0) {
      serializable[serviceId] = textOnly;
    }
  }
  return serializable;
};

const isFieldAnswered = (field, rawValue) => {
  if (field.type === "file") {
    return typeof File !== "undefined" && rawValue instanceof File;
  }
  const text = typeof rawValue === "string" ? rawValue.trim() : "";
  if (!text) return false;
  if (
    field.type === "select" &&
    Array.isArray(field.options) &&
    field.options.length > 0
  ) {
    return field.options.includes(text);
  }
  return true;
};

// eslint-disable-next-line react-refresh/only-export-components
export const getServiceCompletionStats = (service, draftValues = {}) => {
  const fields = Array.isArray(service?.formFields) ? service.formFields : [];
  const requiredFields = fields.filter((f) => f.required !== false);
  const missingLabels = [];
  let requiredCompleted = 0;

  for (const field of requiredFields) {
    if (isFieldAnswered(field, draftValues?.[field.fieldId])) {
      requiredCompleted += 1;
    } else {
      missingLabels.push(field.label || "Untitled field");
    }
  }

  return {
    totalFields: fields.length,
    requiredTotal: requiredFields.length,
    requiredCompleted,
    missingLabels,
    isComplete: missingLabels.length === 0,
  };
};

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState(() => {
    const parsed = readStoredJson(CART_STORAGE_KEY, []);
    return Array.isArray(parsed) ? parsed : [];
  });

  const [formDrafts, setFormDrafts] = useState(() => {
    const parsed = readStoredJson(CART_DRAFTS_STORAGE_KEY, {});
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : {};
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      /* ignore storage errors */
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      const serializable = stripFileValuesForStorage(formDrafts);
      localStorage.setItem(
        CART_DRAFTS_STORAGE_KEY,
        JSON.stringify(serializable),
      );
    } catch {
      /* ignore storage errors */
    }
  }, [formDrafts]);

  const isInCart = (serviceId) => {
    if (!serviceId) return false;
    return cartItems.some((item) => getServiceId(item) === serviceId);
  };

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
    setFormDrafts((prev) => {
      if (!prev[serviceId]) return prev;
      const next = { ...prev };
      delete next[serviceId];
      return next;
    });
  };

  const clearCart = () => {
    setCartItems([]);
    setFormDrafts({});
  };

  const syncCartServices = useCallback((latestServices) => {
    if (!Array.isArray(latestServices) || latestServices.length === 0) return;
    const byId = new Map(
      latestServices.map((srv) => [getServiceId(srv), srv]),
    );
    setCartItems((prev) =>
      prev.map((item) => {
        const fresh = byId.get(getServiceId(item));
        return fresh ? { ...item, ...fresh } : item;
      }),
    );
  }, []);

  const getServiceDraft = (serviceId) => formDrafts[serviceId] || {};

  const updateServiceDraft = (serviceId, nextValues) => {
    if (!serviceId) return;
    setFormDrafts((prev) => ({
      ...prev,
      [serviceId]: {
        ...(prev[serviceId] || {}),
        ...nextValues,
      },
    }));
  };

  const cartCount = cartItems.length;
  const totalFee = cartItems.reduce(
    (sum, item) => sum + (Number(item.fee ?? item.price) || 0),
    0,
  );
  const areAllCartFormsComplete = cartItems.every(
    (item) => getServiceCompletionStats(item, formDrafts[getServiceId(item)]).isComplete,
  );

  return (
    <CartCtx.Provider
      value={{
        cartItems,
        cartCount,
        totalFee,
        formDrafts,
        areAllCartFormsComplete,
        isInCart,
        addToCart,
        removeFromCart,
        clearCart,
        syncCartServices,
        getServiceDraft,
        updateServiceDraft,
      }}
    >
      {children}
    </CartCtx.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useCart = () => {
  const ctx = useContext(CartCtx);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
};
