import { createContext, useContext, useEffect, useState } from "react";
const Ctx = createContext();
export const useApp = () => useContext(Ctx);
const load = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d;
  } catch {
    return d;
  }
};
export function Provider({ children }) {
  const [user, setUser] = useState(load("wk_user", null));
  const [cart, setCart] = useState(load("wk_cart", []));
  useEffect(
    () => localStorage.setItem("wk_cart", JSON.stringify(cart)),
    [cart],
  );
  const login = (d) => {
    localStorage.setItem("wk_token", d.token);
    localStorage.setItem("wk_user", JSON.stringify(d.user));
    setUser(d.user);
  };
  const logout = () => {
    localStorage.removeItem("wk_token");
    localStorage.removeItem("wk_user");
    setUser(null);
  };
  const add = (d) =>
    setCart((c) =>
      c.some((i) => i._id === d._id)
        ? c
        : [
            ...c,
            {
              _id: d._id,
              name: d.name,
              price: d.price,
              image: d.image,
              category: d.category,
              qty: 1,
            },
          ],
    );
  const setQty = (id, q) =>
    setCart((c) =>
      q < 1
        ? c.filter((i) => i._id !== id)
        : c.map((i) => (i._id === id ? { ...i, qty: q } : i)),
    );
  const clear = () => setCart([]);
  return (
    <Ctx.Provider value={{ user, cart, login, logout, add, setQty, clear }}>
      {children}
    </Ctx.Provider>
  );
}
