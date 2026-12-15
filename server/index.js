import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const { Schema, model } = mongoose;
const FEES = { Warri: 1500, Lagos: 2000, "Port Harcourt": 1800, Abuja: 2500 };
const PAYMENT_METHODS = ["Pay on Delivery", "Pay by Bank Transfer"];
const STATUSES = [
  "Received",
  "Preparing",
  "Ready",
  "Out for Delivery",
  "Delivered",
];

const User = model(
  "User",
  new Schema({
    name: String,
    email: { type: String, unique: true, lowercase: true },
    password: String,
    role: { type: String, default: "customer" },
  }),
);
const Dish = model(
  "Dish",
  new Schema({
    name: String,
    category: String,
    price: Number,
    description: String,
    image: String,
    spice: { type: Number, default: 1 },
    available: { type: Boolean, default: true },
  }),
);
const Order = model(
  "Order",
  new Schema(
    {
      user: { type: Schema.Types.ObjectId, ref: "User" },
      items: [{ dish: String, name: String, price: Number, qty: Number }],
      customer: {
        name: String,
        phone: String,
        email: String,
        address: String,
        city: String,
        landmark: String,
        deliveryDate: { type: String, required: true },
        deliveryTime: { type: String, required: true },
        lat: Number,
        lng: Number,
      },
      note: String,
      subtotal: Number,
      deliveryFee: Number,
      total: Number,
      paymentMethod: { type: String, default: "Pay on Delivery" },
      status: { type: String, default: "Received" },
      prepMinutes: { type: Number, default: 45 },
    },
    { timestamps: true },
  ),
);
const Message = model(
  "Message",
  new Schema(
    {
      name: String,
      email: String,
      phone: String,
      orderId: String,
      type: String,
      message: String,
      resolved: { type: Boolean, default: false },
    },
    { timestamps: true },
  ),
);
const Review = model(
  "Review",
  new Schema(
    {
      name: String,
      rating: Number,
      comment: String,
      approved: { type: Boolean, default: true },
    },
    { timestamps: true },
  ),
);

const app = express();
const clientOrigins = (process.env.CLIENT_URL || "*")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);
const allowedClientOrigins = clientOrigins.length ? clientOrigins : ["*"];
const corsOrigin = allowedClientOrigins.includes("*")
  ? "*"
  : (origin, callback) =>
      callback(null, !origin || allowedClientOrigins.includes(origin));
app.use(cors({ origin: corsOrigin }));
app.use(express.json());
let databaseConnected = false;
let databaseConnectionPromise;
mongoose.connection.on("connected", () => {
  databaseConnected = true;
});
mongoose.connection.on("disconnected", () => {
  databaseConnected = false;
});
const connectDatabase = () => {
  if (mongoose.connection.readyState === 1) {
    databaseConnected = true;
    return Promise.resolve();
  }
  if (!process.env.MONGO_URI) {
    return Promise.reject(new Error("MONGO_URI is not configured"));
  }
  if (!databaseConnectionPromise) {
    databaseConnectionPromise = mongoose
      .connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 })
      .then(() => {
        databaseConnected = true;
        console.log("MongoDB connected");
      })
      .catch((error) => {
        databaseConnected = false;
        throw error;
      })
      .finally(() => {
        databaseConnectionPromise = undefined;
      });
  }
  return databaseConnectionPromise;
};
const requireDatabase = (_req, res, next) => {
  connectDatabase()
    .then(() => next())
    .catch((error) => {
      console.error("MongoDB unavailable:", error.message);
      res
        .status(503)
        .json({ error: "Database unavailable. Check backend configuration." });
    });
};
app.get("/api/health", (_req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    status: connected ? "ok" : "unavailable",
    database: connected ? "connected" : "disconnected",
  });
});
const wrap = (fn) => (req, res) =>
  fn(req, res).catch((e) => res.status(400).json({ error: e.message }));
const sign = (u) =>
  jwt.sign({ id: u._id, role: u.role }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
const readToken = (req) => {
  try {
    return jwt.verify(
      (req.headers.authorization || "").replace("Bearer ", ""),
      process.env.JWT_SECRET,
    );
  } catch {
    return null;
  }
};
const auth = (req, res, next) => {
  const t = readToken(req);
  if (!t) return res.status(401).json({ error: "Please log in" });
  req.user = t;
  next();
};
const admin = (req, res, next) =>
  req.user.role === "admin"
    ? next()
    : res.status(403).json({ error: "Admins only" });

app.post(
  "/api/auth/register",
  requireDatabase,
  wrap(async (req, res) => {
    const { name, email, password } = req.body;
    if (!name || !email || !password || password.length < 6)
      throw new Error("Enter your name, email and a password of 6+ characters");
    const user = await User.create({
      name,
      email,
      password: await bcrypt.hash(password, 10),
    });
    res.json({ token: sign(user), user: { name, email, role: user.role } });
  }),
);
app.post(
  "/api/auth/login",
  requireDatabase,
  wrap(async (req, res) => {
    const user = await User.findOne({ email: req.body.email });
    if (
      !user ||
      !(await bcrypt.compare(req.body.password || "", user.password))
    )
      throw new Error("Wrong email or password");
    res.json({
      token: sign(user),
      user: { name: user.name, email: user.email, role: user.role },
    });
  }),
);

app.get(
  "/api/dishes",
  wrap(async (_req, res) => {
    if (!databaseConnected) {
      return res.json(
        dishesSeed.map((dish) => ({ ...dish, _id: `menu-${dish.name}` })),
      );
    }
    let dishes = await Dish.find().sort("category name");
    if (!dishes.length) {
      await ensureDishSeeds();
      dishes = await Dish.find().sort("category name");
    }
    res.json(
      dishes.map((dish) => {
        const item = dish.toObject();
        item.image =
          PINTEREST_IMAGES[item.name] || IMAGES[item.name] || item.image;
        return item;
      }),
    );
  }),
);
app.post(
  "/api/dishes",
  requireDatabase,
  auth,
  admin,
  wrap(async (req, res) => res.json(await Dish.create(req.body))),
);
app.put(
  "/api/dishes/:id",
  requireDatabase,
  auth,
  admin,
  wrap(async (req, res) =>
    res.json(
      await Dish.findByIdAndUpdate(req.params.id, req.body, { new: true }),
    ),
  ),
);
app.delete(
  "/api/dishes/:id",
  requireDatabase,
  auth,
  admin,
  wrap(async (req, res) =>
    res.json(await Dish.findByIdAndDelete(req.params.id)),
  ),
);

app.post(
  "/api/orders",
  wrap(async (req, res) => {
    const {
      items,
      customer,
      note,
      paymentMethod = "Pay on Delivery",
    } = req.body;
    if (!PAYMENT_METHODS.includes(paymentMethod))
      throw new Error("Choose a valid payment method");
    if (!items?.length) throw new Error("Your cart is empty");
    if (!Object.keys(FEES).includes(customer?.city))
      throw new Error(
        "We only deliver to Warri, Lagos, Port Harcourt and Abuja",
      );
    if (!customer.name || !customer.phone || !customer.address)
      throw new Error("Add your name, phone and address");
    if (!customer.deliveryDate || !customer.deliveryTime)
      throw new Error("Choose a delivery date and time");
    let dishes;
    let lines;
    if (!databaseConnected) {
      dishes = dishesSeed.map((dish, index) => ({
        _id: `menu-${index + 1}`,
        name: dish.name,
        price: dish[2],
        available: true,
      }));
      lines = items.map((i) => {
        const d = dishes.find((x) => String(x._id) === i.dish);
        if (!d) throw new Error("A dish in your cart is no longer available");
        return {
          dish: i.dish,
          name: d.name,
          price: d.price,
          qty: Math.max(1, i.qty),
        };
      });
    } else {
      const dbDishes = await Dish.find({
        _id: { $in: items.map((i) => i.dish) },
      });
      lines = items.map((i) => {
        const d = dbDishes.find((x) => String(x._id) === i.dish);
        if (!d || !d.available)
          throw new Error("A dish in your cart is no longer available");
        return {
          dish: i.dish,
          name: d.name,
          price: d.price,
          qty: Math.max(1, i.qty),
        };
      });
    }
    const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
    const deliveryFee = FEES[customer.city];
    const total = subtotal + deliveryFee;
    if (!databaseConnected) {
      const offlineId = `offline${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
      return res.json({
        _id: offlineId,
        items: lines,
        customer,
        note,
        paymentMethod,
        subtotal,
        deliveryFee,
        total,
        status: "Received",
        prepMinutes: 45,
      });
    }
    res.json(
      await Order.create({
        user: readToken(req)?.id,
        items: lines,
        customer,
        note,
        paymentMethod,
        subtotal,
        deliveryFee,
        total,
      }),
    );
  }),
);
app.get(
  "/api/orders/mine",
  requireDatabase,
  auth,
  wrap(async (req, res) =>
    res.json(await Order.find({ user: req.user.id }).sort("-createdAt")),
  ),
);
app.get(
  "/api/orders/:id",
  requireDatabase,
  wrap(async (req, res) => res.json(await Order.findById(req.params.id))),
);
app.get(
  "/api/admin/orders",
  requireDatabase,
  auth,
  admin,
  wrap(async (_req, res) => res.json(await Order.find().sort("-createdAt"))),
);
app.patch(
  "/api/orders/:id",
  requireDatabase,
  auth,
  admin,
  wrap(async (req, res) => {
    const { status, prepMinutes } = req.body;
    if (status && !STATUSES.includes(status)) throw new Error("Invalid status");
    res.json(
      await Order.findByIdAndUpdate(
        req.params.id,
        { ...(status && { status }), ...(prepMinutes && { prepMinutes }) },
        { new: true },
      ),
    );
  }),
);

app.post(
  "/api/messages",
  requireDatabase,
  wrap(async (req, res) => {
    if (!req.body.name || !req.body.message)
      throw new Error("Add your name and message");
    res.json(await Message.create(req.body));
  }),
);
app.get(
  "/api/messages",
  requireDatabase,
  auth,
  admin,
  wrap(async (_req, res) => res.json(await Message.find().sort("-createdAt"))),
);
app.get(
  "/api/reviews",
  requireDatabase,
  wrap(async (_req, res) =>
    res.json(
      await Review.find({ approved: true }).sort("-createdAt").limit(12),
    ),
  ),
);
app.post(
  "/api/reviews",
  requireDatabase,
  wrap(async (req, res) => {
    const { name, rating, comment } = req.body;
    if (!name || !comment || !(rating >= 1 && rating <= 5))
      throw new Error("Add your name, a rating and a comment");
    res.json(await Review.create({ name, rating, comment }));
  }),
);

const IMAGES = {
  "Egusi Soup":
    "https://i.pinimg.com/474x/cc/cd/54/cccd5478be8e778fb553e657c53291e9.jpg",
  "Banga Soup":
    "https://i.pinimg.com/474x/99/68/14/99681487a103be8aad6317b8ad3c1b36.jpg",
  "Ogbono Soup":
    "https://i.pinimg.com/474x/72/c3/36/72c33608774c8891538e0071a44324cb.jpg",
  "Efo Riro":
    "https://i.pinimg.com/474x/26/31/58/26315897d70247572e800a49ab383bca.jpg",
  "Wheat Swallow":
    "https://i.pinimg.com/474x/e8/bf/af/e8bfaf25729bfb852affa98d7cd7cbeb.jpg",
  Eba: "https://i.pinimg.com/474x/dd/82/a0/dd82a0b59099ca2109ead70fc2e14efa.jpg",
  Fufu: "https://i.pinimg.com/474x/23/33/a1/2333a177f60a382b619388a73927e499.jpg",
  "Fresh Orange Juice":
    "https://i.pinimg.com/474x/b9/92/35/b99235495393ef54a4a33e8e1dbc1f4c.jpg",
  "Pineapple Juice":
    "https://i.pinimg.com/474x/35/39/31/353931ef87cff0959631cecc83ba750e.jpg",
  "Watermelon Juice":
    "https://i.pinimg.com/474x/b7/a3/c1/b7a3c1451b0f7c85896fd2b24000d74f.jpg",
  "Ginger-Pineapple Drink":
    "https://i.pinimg.com/474x/ff/10/d7/ff10d7768a67fce8bb604040daf241b9.jpg",
  "Malt Drink":
    "https://i.pinimg.com/474x/35/55/ae/3555aebe4ae6cf0b02d88baa0c47b5eb.jpg",
  "Nsala Soup":
    "https://i.pinimg.com/474x/ec/3e/f4/ec3ef4535b6f3e83743e3a74268d99b6.jpg",
  "Jollof Spaghetti":
    "https://i.pinimg.com/474x/ed/3c/64/ed3c6454f367a1fd9c43c9b294528d55.jpg",
  "Chicken Shawarma":
    "https://i.pinimg.com/474x/25/31/6c/25316c28dfbecacdd56436e0fee7f23f.jpg",
  "Party Jollof Rice":
    "https://i.pinimg.com/474x/ed/cb/32/edcb32458dbb2fa522cd4276bd264f20.jpg",
  "Fried Rice":
    "https://i.pinimg.com/474x/4c/c7/9f/4cc79f76b53e00505c9facf01811f952.jpg",
  "Ofada Rice & Ayamase":
    "https://i.pinimg.com/474x/bc/04/44/bc04440a4c209aeeba7d9727d4880645.jpg",
  "Moi Moi":
    "https://i.pinimg.com/474x/2c/58/bb/2c58bb062fceaa8500274319bbc67a53.jpg",
  "Yam Porridge":
    "https://i.pinimg.com/474x/7f/2b/5d/7f2b5d7b177744f0a6829eb86ab00dbc.jpg",
  "Catfish Pepper Soup":
    "https://i.pinimg.com/474x/a2/60/cf/a260cfaee1aed6aae3544cb8ff96e2df.jpg",
  "Goat Meat Pepper Soup":
    "https://i.pinimg.com/474x/25/fb/23/25fb2346069b1aa91c6129d54916664e.jpg",
  Suya: "https://i.pinimg.com/474x/82/19/c8/8219c86152b792070fd13e7b5201f89c.jpg",
  Asun: "https://i.pinimg.com/474x/e0/33/fc/e033fc0268f3173e939d4e87b4400ad7.jpg",
  "Meat Pie":
    "https://i.pinimg.com/474x/01/0f/d3/010fd3463c1d5a49139c8e697043e3fb.jpg",
  "Puff Puff (10 pcs)":
    "https://i.pinimg.com/474x/42/51/36/4251363961c97d8909f06cc7e54b00b8.jpg",
  "Chin Chin":
    "https://i.pinimg.com/474x/48/13/f0/4813f03147d7a1b0ce10d4e85709bc6b.jpg",
  "Sausage Roll":
    "https://i.pinimg.com/474x/b9/17/c4/b917c4085cf552ebac6c0fa1a07878c2.jpg",
  "Akara (5 pcs)":
    "https://i.pinimg.com/474x/49/f9/ce/49f9ce72f5ef8a293731eca9112d8aeb.jpg",
  Zobo: "https://i.pinimg.com/474x/cc/2a/37/cc2a37c0b034c55e62c45888d507ebde.jpg",
  Chapman:
    "https://i.pinimg.com/474x/46/17/0c/46170c970768556da5515788f9c4bbbb.jpg",
  Kunu: "https://i.pinimg.com/474x/1e/19/87/1e1987f4978cc9d9c381d242678ef247.jpg",
  "Edikang Ikong Soup":
    "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=88",
  "Afang Soup":
    "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=88",
  "Oha Soup":
    "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=88",
  "Amala & Ewedu":
    "https://i.pinimg.com/474x/8c/eb/9d/8ceb9d63d0739b37a0d0fd5bd4f0f922.jpg",
  "Coconut Rice":
    "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=900&q=88",
  "Ewa Agoyin & Bread":
    "https://i.pinimg.com/474x/eb/2c/0e/eb2c0e2fb0da3ee5abf5e0c2b2db5d8c.jpg",
  "Abacha (African Salad)":
    "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=88",
  Nkwobi:
    "https://i.pinimg.com/474x/f1/3a/a9/f13aa9be8bb4bbef5fb7aa92a5efb3fc.jpg",
  "Grilled Fish":
    "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=900&q=88",
  "Peppered Chicken":
    "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=900&q=88",
  "Spring Rolls (5 pcs)":
    "https://images.unsplash.com/photo-1548507200-9d2c9d64b0bd?auto=format&fit=crop&w=900&q=88",
  "Samosa (5 pcs)":
    "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=88",
  "Scotch Egg":
    "https://images.unsplash.com/photo-1608039755401-742074f0548d?auto=format&fit=crop&w=900&q=88",
  "Gala & Pepsi":
    "https://i.pinimg.com/474x/3e/50/1d/3e501d2dcb0ccf2f9a80f674a6cfd62c.jpg",
  "Plantain Chips":
    "https://images.unsplash.com/photo-1528823872057-9c018a7a7553?auto=format&fit=crop&w=900&q=88",
  "Tigernut Drink (Kunnu Aya)":
    "https://i.pinimg.com/474x/90/8e/51/908e51abf2db0df4f6ef9e43d0eb64f8.jpg",
  "Fresh Fruit Smoothie":
    "https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=900&q=88",
  "Bottled Water":
    "https://i.pinimg.com/474x/9b/67/be/9b67beb2cf7d3d090753f5666ed6de38.jpg",
  Yogurt:
    "https://i.pinimg.com/474x/e1/aa/3c/e1aa3c3d4d393456746fbc93c85c1e02.jpg",
};

const PINTEREST_IMAGES = {
  "Egusi Soup":
    "https://i.pinimg.com/474x/82/39/f8/8239f8def4832946f602ae3313b98829.jpg",
  "Banga Soup":
    "https://i.pinimg.com/474x/b4/41/b7/b441b74f7335e11520beec74f3b7aacd.jpg",
  "Ogbono Soup":
    "https://i.pinimg.com/474x/4a/c6/73/4ac673710b7768d1ce5c1ec0a1fb5ac2.jpg",
  "Efo Riro":
    "https://i.pinimg.com/474x/26/31/58/26315897d70247572e800a49ab383bca.jpg",
  "Wheat Swallow":
    "https://i.pinimg.com/474x/e8/bf/af/e8bfaf25729bfb852affa98d7cd7cbeb.jpg",
  "Coconut Water":
    "https://i.pinimg.com/474x/f3/7f/46/f37f46b0512d875ed0190328023ed9eb.jpg",
  Lemonade:
    "https://i.pinimg.com/474x/43/a9/d5/43a9d5a9af369981e745e01fbb8eb4f2.jpg",
  "White Rice & Tomato Stew":
    "https://i.pinimg.com/474x/30/6c/30/306c30f651609145559ef707ce3ed1db.jpg",
  "Beans Porridge":
    "https://i.pinimg.com/474x/cd/42/47/cd42472d39b497aa73d203b21edfa82e.jpg",
  "Chicken Noodles":
    "https://i.pinimg.com/474x/67/8e/81/678e8143a0da8f28d73c2f891efe5d37.jpg",
  Doughnut:
    "https://i.pinimg.com/474x/86/db/a3/86dba30ec426eeb8fbfecd15fdb0bd82.jpg",
  "Coconut Candy":
    "https://i.pinimg.com/474x/e1/54/6d/e1546d27ef92473ab420755fc10efaca.jpg",
  "Party Jollof Rice":
    "https://i.pinimg.com/474x/ed/cb/32/edcb32458dbb2fa522cd4276bd264f20.jpg",
  "Fried Rice":
    "https://i.pinimg.com/474x/4c/c7/9f/4cc79f76b53e00505c9facf01811f952.jpg",
  "Ofada Rice & Ayamase":
    "https://i.pinimg.com/474x/bc/04/44/bc04440a4c209aeeba7d9727d4880645.jpg",
  "Moi Moi":
    "https://i.pinimg.com/474x/2c/58/bb/2c58bb062fceaa8500274319bbc67a53.jpg",
  "Yam Porridge":
    "https://i.pinimg.com/474x/7f/2b/5d/7f2b5d7b177744f0a6829eb86ab00dbc.jpg",
  "Catfish Pepper Soup":
    "https://i.pinimg.com/474x/a2/60/cf/a260cfaee1aed6aae3544cb8ff96e2df.jpg",
  "Goat Meat Pepper Soup":
    "https://i.pinimg.com/474x/25/fb/23/25fb2346069b1aa91c6129d54916664e.jpg",
  Suya: "https://i.pinimg.com/474x/82/19/c8/8219c86152b792070fd13e7b5201f89c.jpg",
  Asun: "https://i.pinimg.com/474x/25/03/ef/2503ef4d8997aa8fc7facfc1516e8c13.jpg",
  "Meat Pie":
    "https://i.pinimg.com/474x/01/0f/d3/010fd3463c1d5a49139c8e697043e3fb.jpg",
  "Puff Puff (10 pcs)":
    "https://i.pinimg.com/474x/42/51/36/4251363961c97d8909f06cc7e54b00b8.jpg",
  "Chin Chin":
    "https://i.pinimg.com/474x/48/13/f0/4813f03147d7a1b0ce10d4e85709bc6b.jpg",
  "Sausage Roll":
    "https://i.pinimg.com/474x/b9/17/c4/b917c4085cf552ebac6c0fa1a07878c2.jpg",
  "Akara (5 pcs)":
    "https://i.pinimg.com/474x/49/f9/ce/49f9ce72f5ef8a293731eca9112d8aeb.jpg",
  Zobo: "https://i.pinimg.com/474x/2c/52/49/2c5249d2d2e7b9cdd754a8ed4734fded.jpg",
  Chapman:
    "https://i.pinimg.com/474x/46/17/0c/46170c970768556da5515788f9c4bbbb.jpg",
  Kunu: "https://i.pinimg.com/474x/1e/19/87/1e1987f4978cc9d9c381d242678ef247.jpg",
  "Edikang Ikong Soup":
    "https://i.pinimg.com/474x/e2/6f/92/e26f921977e1636c4f3cda56b276c789.jpg",
  "Afang Soup":
    "https://i.pinimg.com/474x/3d/5b/d5/3d5bd598e821a4e2089ee60438b184f8.jpg",
  "Oha Soup":
    "https://i.pinimg.com/474x/a1/19/82/a11982f85b7456a7a7ec459bb6993aa3.jpg",
  "Amala & Ewedu":
    "https://i.pinimg.com/474x/5d/18/c8/5d18c8f3a6face69b8dd1ab49d5a5c9c.jpg",
  "Coconut Rice":
    "https://i.pinimg.com/474x/51/d3/eb/51d3eb0dfe03e2cb6e3711e636a1fa3d.jpg",
  "Ewa Agoyin & Bread":
    "https://i.pinimg.com/474x/15/9c/d2/159cd2a41ddaaa3517750ed68bda9ad7.jpg",
  "Abacha (African Salad)":
    "https://i.pinimg.com/474x/2a/78/f2/2a78f207b6ef55cc843b3b02dff8f7f9.jpg",
  Nkwobi:
    "https://i.pinimg.com/474x/39/44/5c/39445c301ac8e2b76abe87bdec9ed40e.jpg",
  "Grilled Fish":
    "https://i.pinimg.com/474x/cd/bb/41/cdbb41049c7d938ff76af56ad2ac08db.jpg",
  "Peppered Chicken":
    "https://i.pinimg.com/474x/33/c3/89/33c3893813e133a2ffc7af4591ffc619.jpg",
  "Spring Rolls (5 pcs)":
    "https://i.pinimg.com/474x/56/bf/94/56bf94735716d1a23aa173f18bc2cf74.jpg",
  "Samosa (5 pcs)":
    "https://i.pinimg.com/474x/e9/0b/0a/e90b0a2cce245b7fe2964cdadf5d6954.jpg",
  "Scotch Egg":
    "https://images.unsplash.com/photo-1608039755401-742074f0548d?auto=format&fit=crop&w=900&q=88",
  "Gala & Pepsi":
    "https://i.pinimg.com/474x/27/5a/17/275a17680ebb85a539ae67d787a21598.jpg",
  "Plantain Chips":
    "https://i.pinimg.com/474x/b3/9e/d5/b39ed5f0dc2fd54142c7fbcfe03781ca.jpg",
  "Tigernut Drink (Kunnu Aya)":
    "https://i.pinimg.com/474x/f2/37/7f/f2377f2450d2192192b04aa2cfd69254.jpg",
  "Fresh Fruit Smoothie":
    "https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=900&q=88",
};

const dishesSeed = [
  [
    "Egusi Soup",
    "Soups & Swallows",
    3500,
    "Melon-seed soup with spinach, assorted meat and stockfish.",
    2,
  ],
  [
    "Banga Soup",
    "Soups & Swallows",
    4000,
    "Palm-nut soup, Delta style, with catfish and starch.",
    2,
  ],
  [
    "Ogbono Soup",
    "Soups & Swallows",
    3500,
    "Draw soup with ugu, crayfish and beef.",
    1,
  ],
  [
    "Efo Riro",
    "Soups & Swallows",
    3500,
    "Rich spinach stew with locust beans and goat meat.",
    2,
  ],
  ["Wheat Swallow", "Soups & Swallows", 1500, "Soft wheat flour swallow.", 0],
  [
    "Party Jollof Rice",
    "Rice & Mains",
    2500,
    "Smoky party jollof with fried plantain.",
    2,
  ],
  [
    "Fried Rice",
    "Rice & Mains",
    2800,
    "Mixed vegetable fried rice with chicken.",
    1,
  ],
  [
    "Ofada Rice & Ayamase",
    "Rice & Mains",
    3800,
    "Local ofada rice with green pepper sauce.",
    3,
  ],
  [
    "Moi Moi",
    "Rice & Mains",
    1200,
    "Steamed bean pudding with egg and fish.",
    1,
  ],
  [
    "Yam Porridge",
    "Rice & Mains",
    2500,
    "Yam cooked in spicy palm-oil sauce.",
    2,
  ],
  [
    "Catfish Pepper Soup",
    "Grills & Pepper Soup",
    4500,
    "Peppery broth with fresh catfish.",
    3,
  ],
  [
    "Goat Meat Pepper Soup",
    "Grills & Pepper Soup",
    4000,
    "Hot, aromatic goat meat pepper soup.",
    3,
  ],
  [
    "Suya",
    "Grills & Pepper Soup",
    2500,
    "Spiced grilled beef with yaji, onions and tomato.",
    3,
  ],
  ["Asun", "Grills & Pepper Soup", 3000, "Peppered smoked goat meat.", 3],
  ["Meat Pie", "Snacks", 800, "Flaky pastry with minced beef filling.", 0],
  ["Puff Puff (10 pcs)", "Snacks", 1000, "Soft, golden fried dough balls.", 0],
  ["Chin Chin", "Snacks", 1000, "Crunchy sweet fried pastry bites.", 0],
  ["Sausage Roll", "Snacks", 700, "Sausage baked in buttery pastry.", 0],
  ["Akara (5 pcs)", "Snacks", 800, "Crispy bean fritters.", 1],
  [
    "Zobo",
    "Drinks",
    800,
    "Chilled hibiscus drink with ginger and pineapple.",
    0,
  ],
  ["Chapman", "Drinks", 1500, "Fruity Nigerian cocktail, non-alcoholic.", 0],
  ["Kunu", "Drinks", 700, "Cold millet drink with ginger.", 0],
  [
    "Edikang Ikong Soup",
    "Soups & Swallows",
    4000,
    "Vegetable soup with ugu, waterleaf, periwinkle and assorted meat.",
    2,
  ],
  [
    "Afang Soup",
    "Soups & Swallows",
    4000,
    "Afang leaves and waterleaf cooked with crayfish and smoked fish.",
    2,
  ],
  [
    "Oha Soup",
    "Soups & Swallows",
    3800,
    "Oha leaves in cocoyam-thickened soup with beef and stockfish.",
    2,
  ],
  [
    "Amala & Ewedu",
    "Soups & Swallows",
    2800,
    "Amala with ewedu, gbegiri and stew.",
    2,
  ],
  [
    "Coconut Rice",
    "Rice & Mains",
    3000,
    "Rice cooked in coconut milk with prawns.",
    1,
  ],
  [
    "Ewa Agoyin & Bread",
    "Rice & Mains",
    2000,
    "Mashed beans with spicy agoyin sauce and soft bread.",
    3,
  ],
  [
    "Abacha (African Salad)",
    "Rice & Mains",
    3000,
    "Shredded cassava with palm-oil sauce, ugba and fish.",
    2,
  ],
  [
    "Nkwobi",
    "Grills & Pepper Soup",
    4500,
    "Spiced cow foot in thick palm-oil sauce.",
    3,
  ],
  [
    "Grilled Fish",
    "Grills & Pepper Soup",
    5000,
    "Whole fish grilled with pepper and spices.",
    3,
  ],
  [
    "Peppered Chicken",
    "Grills & Pepper Soup",
    3500,
    "Fried chicken tossed in hot pepper sauce.",
    3,
  ],
  [
    "Spring Rolls (5 pcs)",
    "Snacks",
    1500,
    "Crispy rolls with vegetable and chicken filling.",
    0,
  ],
  [
    "Samosa (5 pcs)",
    "Snacks",
    1500,
    "Golden pastry parcels with spiced meat filling.",
    1,
  ],
  [
    "Scotch Egg",
    "Snacks",
    900,
    "Boiled egg wrapped in seasoned meat and fried crisp.",
    0,
  ],
  [
    "Gala & Pepsi",
    "Snacks",
    1200,
    "The classic sausage roll and cold drink combo.",
    0,
  ],
  [
    "Plantain Chips",
    "Snacks",
    700,
    "Crunchy lightly salted plantain slices.",
    0,
  ],
  [
    "Tigernut Drink (Kunnu Aya)",
    "Drinks",
    1000,
    "Creamy chilled tigernut drink with dates.",
    0,
  ],
  ["Fresh Fruit Smoothie", "Drinks", 1800, "Blended fruit, served cold.", 0],
  [
    "Nsala Soup",
    "Soups & Swallows",
    4000,
    "Light white soup with catfish and traditional spices.",
    2,
  ],
  [
    "Jollof Spaghetti",
    "Rice & Mains",
    2800,
    "Tomato-spiced spaghetti served with grilled beef.",
    2,
  ],
  [
    "Chicken Shawarma",
    "Grills & Pepper Soup",
    3500,
    "Grilled chicken wrapped with fresh vegetables and sauce.",
    1,
  ],
  [
    "Eba",
    "Soups & Swallows",
    900,
    "Smooth garri swallow, freshly prepared.",
    0,
  ],
  ["Fufu", "Soups & Swallows", 1200, "Soft cassava fufu swallow.", 0],
  [
    "Fresh Orange Juice",
    "Drinks",
    1200,
    "Freshly squeezed orange juice, served chilled.",
    0,
  ],
  [
    "Pineapple Juice",
    "Drinks",
    1200,
    "Chilled juice made from ripe pineapple.",
    0,
  ],
  [
    "Watermelon Juice",
    "Drinks",
    1200,
    "Refreshing watermelon juice served cold.",
    0,
  ],
  [
    "Ginger-Pineapple Drink",
    "Drinks",
    1400,
    "Chilled pineapple drink with a fresh ginger kick.",
    0,
  ],
  ["Malt Drink", "Drinks", 900, "Classic chilled non-alcoholic malt drink.", 0],
  ["Bottled Water", "Drinks", 500, "Chilled bottled water.", 0],
  ["Yogurt", "Drinks", 1200, "Chilled creamy yogurt drink.", 0],
  ["Coconut Water", "Drinks", 1000, "Fresh chilled coconut water.", 0],
  [
    "Lemonade",
    "Drinks",
    1000,
    "Cold lemon drink with a bright citrus taste.",
    0,
  ],
  [
    "White Rice & Tomato Stew",
    "Rice & Mains",
    2800,
    "Steamed white rice served with rich tomato stew.",
    1,
  ],
  [
    "Beans Porridge",
    "Rice & Mains",
    2500,
    "Tender beans simmered with palm oil and peppers.",
    2,
  ],
  [
    "Chicken Noodles",
    "Rice & Mains",
    2800,
    "Seasoned noodles with chicken and vegetables.",
    1,
  ],
  [
    "Doughnut",
    "Snacks",
    700,
    "Soft, golden doughnut with a light sugar finish.",
    0,
  ],
  ["Coconut Candy", "Snacks", 700, "Sweet toasted coconut bites.", 0],
].map(([name, category, price, description, spice]) => ({
  name,
  category,
  price,
  description,
  spice,
  image: PINTEREST_IMAGES[name] || IMAGES[name],
}));

const upsertDish = async (dish, update = { $setOnInsert: dish }) => {
  try {
    await Dish.updateOne({ name: dish.name }, update, { upsert: true });
  } catch (error) {
    if (error.code !== 11000 || !error.keyPattern?.name) throw error;
  }
};
const ensureDishSeeds = async () => {
  for (const dish of dishesSeed) {
    await upsertDish(dish);
  }
};
const removeDuplicateDishes = async () => {
  const duplicates = await Dish.aggregate([
    { $match: { name: { $type: "string" } } },
    { $sort: { _id: 1 } },
    {
      $group: {
        _id: "$name",
        ids: { $push: "$_id" },
        count: { $sum: 1 },
      },
    },
    { $match: { count: { $gt: 1 } } },
  ]);
  for (const duplicate of duplicates) {
    await Dish.deleteMany({ _id: { $in: duplicate.ids.slice(1) } });
  }
};

try {
  await connectDatabase();
} catch (error) {
  console.error("MongoDB unavailable:", error.message);
}

if (databaseConnected) {
  await removeDuplicateDishes();
  await Dish.collection.createIndex(
    { name: 1 },
    {
      name: "unique_dish_name",
      unique: true,
      partialFilterExpression: { name: { $type: "string" } },
    },
  );
  const poundedYam = await Dish.findOne({ name: "Pounded Yam" });
  if (poundedYam) {
    const wheatSwallow = await Dish.exists({ name: "Wheat Swallow" });
    if (wheatSwallow) {
      await Dish.deleteMany({ name: "Pounded Yam" });
    } else {
      await Dish.updateOne(
        { _id: poundedYam._id },
        {
          $set: {
            name: "Wheat Swallow",
            description: "Soft wheat flour swallow.",
          },
        },
      );
    }
  }
  const menuCount = await Dish.countDocuments();
  if (!menuCount) {
    await ensureDishSeeds();
    console.log("Menu automatically seeded");
  }
  for (const dish of dishesSeed.filter(({ name }) =>
    [
      "Nsala Soup",
      "Jollof Spaghetti",
      "Chicken Shawarma",
      "Eba",
      "Fufu",
      "Fresh Orange Juice",
      "Pineapple Juice",
      "Watermelon Juice",
      "Ginger-Pineapple Drink",
      "Malt Drink",
      "Coconut Water",
      "Lemonade",
      "White Rice & Tomato Stew",
      "Beans Porridge",
      "Chicken Noodles",
      "Doughnut",
      "Coconut Candy",
      "Bottled Water",
      "Yogurt",
    ].includes(name),
  )) {
    await upsertDish(dish);
  }
  for (const dish of dishesSeed) {
    if (dish.image) {
      await Dish.updateOne(
        { name: dish.name },
        { $set: { image: dish.image } },
      );
    }
  }
}

if (process.argv.includes("--seed")) {
  if (!databaseConnected) {
    console.error("Cannot seed because MongoDB is unavailable");
    process.exit(1);
  }
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword || adminPassword.length < 12) {
    console.error("Set ADMIN_PASSWORD to at least 12 characters before seeding");
    process.exit(1);
  }
  await Dish.deleteMany({});
  await Dish.insertMany(dishesSeed);
  await User.deleteOne({ email: "admin@winnieskitchen.com" });
  await User.create({
    name: "Winnie",
    email: "admin@winnieskitchen.com",
    password: await bcrypt.hash(adminPassword, 10),
    role: "admin",
  });
  console.log("Seeded menu and admin account");
  process.exit(0);
}
if (!process.env.VERCEL)
  app.listen(process.env.PORT || 5000, () => console.log("API running"));

export default app;
