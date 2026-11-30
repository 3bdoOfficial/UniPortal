import { getServiceId, useCart } from "../context/CartCtx";

export default function AddToCartButton({ service, style = {} }) {
  const { addToCart, isInCart } = useCart();
  const serviceId = getServiceId(service);
  const alreadyAdded = isInCart(serviceId);

  const handleClick = () => {
    if (alreadyAdded) return;
    addToCart(service);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={alreadyAdded}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "0.45rem",
        padding: "0.55rem 1rem",
        borderRadius: "8px",
        border: alreadyAdded ? "1px solid #10b981" : "1px solid #1A3E6C",
        backgroundColor: alreadyAdded ? "#ecfdf5" : "#1A3E6C",
        color: alreadyAdded ? "#065f46" : "#ffffff",
        fontWeight: "700",
        fontSize: "0.9rem",
        cursor: alreadyAdded ? "default" : "pointer",
        ...style,
      }}
    >
      {alreadyAdded ? "✓ Added to Cart" : "+ Add to Cart"}
    </button>
  );
}
