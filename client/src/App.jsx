import {
  Link,
  Navigate,
  NavLink,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import Logo from "./Logo.jsx";
import { useApp } from "./store.jsx";
import { WHATSAPP } from "./api.js";
import {
  Home,
  Menu,
  OrderReview,
  Checkout,
  Track,
  MyOrders,
  Contact,
  Auth,
  Admin,
} from "./pages.jsx";

function RequireUser({ children }) {
  const { user } = useApp();
  const location = useLocation();
  return user ? (
    children
  ) : (
    <Navigate to="/login" state={{ from: location }} replace />
  );
}

export default function App() {
  const { user, cart, logout } = useApp();
  const count = cart.reduce((s, i) => s + i.qty, 0);
  return (
    <>
      <header className="nav">
        <Link to="/" aria-label="Winnie's Kitchen home">
          <Logo />
        </Link>
        <nav>
          <NavLink to="/menu">Menu</NavLink>
          <NavLink to="/contact">Contact</NavLink>
          {user && <NavLink to="/orders">My orders</NavLink>}
          {user?.role === "admin" && <NavLink to="/admin">Admin</NavLink>}
          {user ? (
            <button className="link" onClick={logout}>
              Log out
            </button>
          ) : (
            <NavLink to="/login">Log in</NavLink>
          )}
          <Link className="btn small" to="/order">
            Cart ({count})
          </Link>
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route
            path="/menu"
            element={
              <RequireUser>
                <Menu />
              </RequireUser>
            }
          />
          <Route
            path="/order"
            element={
              <RequireUser>
                <OrderReview />
              </RequireUser>
            }
          />
          <Route
            path="/checkout"
            element={
              <RequireUser>
                <Checkout />
              </RequireUser>
            }
          />
          <Route path="/track/:id" element={<Track />} />
          <Route
            path="/orders"
            element={
              <RequireUser>
                <MyOrders />
              </RequireUser>
            }
          />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Auth />} />
          <Route path="/admin" element={<Admin />} />
          <Route
            path="*"
            element={
              <section className="page">
                <h1>Page not found</h1>
                <Link className="btn" to="/menu">
                  See the menu
                </Link>
              </section>
            }
          />
        </Routes>
      </main>
      <footer className="foot">
        <Logo size={34} />
        <p>
          Delivering in Warri, Lagos, Port Harcourt and Abuja.
          <br />
          Open daily, 9am to 9pm.
        </p>
        <p>
          <a href={`https://wa.me/${WHATSAPP}`}>Chat on WhatsApp</a>
          <br />
          <Link to="/contact">Send a complaint or feedback</Link>
        </p>
      </footer>
      <a
        className="wa-float"
        href={`https://wa.me/${WHATSAPP}`}
        aria-label="Chat on WhatsApp"
        title="Chat on WhatsApp"
      >
        <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
          <path
            d="M16 3.2A12.6 12.6 0 0 0 5.2 22.3L3.5 28.5l6.4-1.7A12.6 12.6 0 1 0 16 3.2Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M12.1 10.1c-.4-.9-.8-.9-1.2-.9h-1c-.4 0-.9.2-1.3.7-.5.5-1.7 1.6-1.7 4s1.8 4.7 2 5c.2.3 3.5 5.5 8.6 7.4 4.2 1.6 5.1 1.3 6 .9.9-.4 2.8-1.2 3.2-2.3.4-1.1.4-2.1.3-2.3-.1-.2-.4-.3-.9-.6-.5-.2-2.8-1.4-3.3-1.6-.4-.2-.8-.2-1.1.3-.3.5-1.3 1.6-1.6 1.9-.3.3-.6.4-1.1.1-.5-.2-2-.7-3.8-2.3-1.4-1.2-2.3-2.7-2.6-3.2-.3-.5 0-.7.2-1 .2-.2.5-.6.7-.8.2-.3.3-.5.5-.8.2-.3.1-.6 0-.8-.1-.2-1-2.5-1.4-3.4Z"
            fill="currentColor"
            transform="translate(3 0) scale(.82)"
          />
        </svg>
      </a>
    </>
  );
}
