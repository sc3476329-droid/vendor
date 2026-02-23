import { createContext, useContext, useState, useCallback } from 'react';

const CartContext = createContext(null);

export function CartProvider({ children }) {
    const [items, setItems] = useState([]);
    const [paymentMode, setPaymentMode] = useState('cash');

    const addItem = useCallback((product) => {
        setItems(prev => {
            const existing = prev.find(i => i.id === product.id);
            if (existing) {
                if (existing.cartQty + 1 > product.quantity) return prev; // stock guard
                return prev.map(i =>
                    i.id === product.id ? { ...i, cartQty: i.cartQty + 1 } : i
                );
            }
            return [...prev, { ...product, cartQty: 1 }];
        });
    }, []);

    const removeItem = useCallback((productId) => {
        setItems(prev => prev.filter(i => i.id !== productId));
    }, []);

    const updateQty = useCallback((productId, qty) => {
        setItems(prev =>
            prev.map(i =>
                i.id === productId
                    ? { ...i, cartQty: Math.min(Math.max(1, qty), i.quantity) }
                    : i
            )
        );
    }, []);

    const clearCart = useCallback(() => {
        setItems([]);
        setPaymentMode('cash');
    }, []);

    const subtotal = items.reduce((sum, i) => sum + i.price * i.cartQty, 0);

    return (
        <CartContext.Provider
            value={{ items, subtotal, paymentMode, setPaymentMode, addItem, removeItem, updateQty, clearCart }}
        >
            {children}
        </CartContext.Provider>
    );
}

export function useCart() {
    return useContext(CartContext);
}
