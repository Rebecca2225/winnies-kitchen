import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { api, naira, CITIES, WHATSAPP } from "./api.js";
import { useApp } from "./store.jsx";

const SPICE = ["No heat", "Mild", "Medium", "Hot"];
const PAY_BANK_TRANSFER = "Pay by Bank Transfer";
const transferAccount = {
  bank: import.meta.env.VITE_TRANSFER_BANK || "",
  accountName: import.meta.env.VITE_TRANSFER_ACCOUNT_NAME || "",
  accountNumber: import.meta.env.VITE_TRANSFER_ACCOUNT_NUMBER || "",
};
const bankTransferAvailable = Object.values(transferAccount).every(Boolean);
const deliverySchedule = (customer) => {
  if (!customer?.deliveryDate || !customer?.deliveryTime) return null;
  const date = new Date(`${customer.deliveryDate}T00:00:00`);
  const time = new Date(
    `1970-01-01T${customer.deliveryTime}`,
  ).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  return `Delivery scheduled for ${date.toLocaleDateString()} at ${time}`;
};
function PaymentInstructions({ openByDefault = false }) {
  return (
    <details
      className="card payment-instructions"
      open={openByDefault || undefined}
    >
      <summary>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m3 10 9-6 9 6" />
          <path d="M5 10v9M9 10v9M15 10v9M19 10v9M3 21h18M2 10h20" />
        </svg>
        Pay by bank transfer
      </summary>
      <div>
        <p className="muted">Use these account details to pay for your order.</p>
        <div className="line">
          <span>Bank</span>
          <b>{transferAccount.bank}</b>
        </div>
        <div className="line">
          <span>Account name</span>
          <b>{transferAccount.accountName}</b>
        </div>
        <div className="line">
          <span>Account number</span>
          <b>{transferAccount.accountNumber}</b>
        </div>
      </div>
    </details>
  );
}
const STEPS = [
  "Received",
  "Preparing",
  "Ready",
  "Out for Delivery",
  "Delivered",
];
const VERIFIED_PINTEREST_IMAGES = {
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
  "Nsala Soup":
    "https://i.pinimg.com/474x/ec/3e/f4/ec3ef4535b6f3e83743e3a74268d99b6.jpg",
  "Jollof Spaghetti":
    "https://i.pinimg.com/474x/ed/3c/64/ed3c6454f367a1fd9c43c9b294528d55.jpg",
  "Chicken Shawarma":
    "https://i.pinimg.com/474x/25/31/6c/25316c28dfbecacdd56436e0fee7f23f.jpg",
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
  "Bottled Water":
    "https://i.pinimg.com/474x/9b/67/be/9b67beb2cf7d3d090753f5666ed6de38.jpg",
  Yogurt:
    "https://i.pinimg.com/474x/e1/aa/3c/e1aa3c3d4d393456746fbc93c85c1e02.jpg",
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
const FALLBACK_DISHES = [
  [
    "Egusi Soup",
    "Soups & Swallows",
    3500,
    "Melon-seed soup with spinach, assorted meat and stockfish.",
    2,
    "https://i.pinimg.com/474x/cc/cd/54/cccd5478be8e778fb553e657c53291e9.jpg",
  ],
  [
    "Banga Soup",
    "Soups & Swallows",
    4000,
    "Palm-nut soup, Delta style, with catfish and starch.",
    2,
    "https://i.pinimg.com/474x/99/68/14/99681487a103be8aad6317b8ad3c1b36.jpg",
  ],
  [
    "Ogbono Soup",
    "Soups & Swallows",
    3500,
    "Draw soup with ugu, crayfish and beef.",
    1,
    "https://upload.wikimedia.org/wikipedia/commons/8/8f/Ogbono_soup_with_assorted_meats.jpg",
  ],
  [
    "Efo Riro",
    "Soups & Swallows",
    3500,
    "Rich spinach stew with locust beans and goat meat.",
    2,
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f5/Efo_Riro_with_fried_mackerel_fishes_and_roasted_cowskin.jpg/960px-Efo_Riro_with_fried_mackerel_fishes_and_roasted_cowskin.jpg",
  ],
  [
    "Wheat Swallow",
    "Soups & Swallows",
    1500,
    "Soft wheat flour swallow.",
    0,
    "https://i.pinimg.com/474x/e8/bf/af/e8bfaf25729bfb852affa98d7cd7cbeb.jpg",
  ],
  [
    "Party Jollof Rice",
    "Rice & Mains",
    2500,
    "Smoky party jollof with fried plantain.",
    2,
    "https://i.pinimg.com/474x/6b/eb/b3/6bebb3577071b8ae288037e688ab6eed.jpg",
  ],
  [
    "Fried Rice",
    "Rice & Mains",
    2800,
    "Mixed vegetable fried rice with chicken.",
    1,
    "https://i.pinimg.com/474x/7f/e5/cf/7fe5cf69815d91e51281f2332df1ce51.jpg",
  ],
  [
    "Ofada Rice & Ayamase",
    "Rice & Mains",
    3800,
    "Local ofada rice with green pepper sauce.",
    3,
    "https://upload.wikimedia.org/wikipedia/commons/7/7c/Ofada_rise_with_fried_plantain_and_beaf.jpg",
  ],
  [
    "Moi Moi",
    "Rice & Mains",
    1200,
    "Steamed bean pudding with egg and fish.",
    1,
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/26/Moin-Moin-good.jpg/960px-Moin-Moin-good.jpg",
  ],
  [
    "Yam Porridge",
    "Rice & Mains",
    2500,
    "Yam cooked in spicy palm-oil sauce.",
    2,
    "https://commons.wikimedia.org/wiki/Special:Redirect/file/Yam_porridge_or_%C3%80s%C3%A1r%C3%B3.jpg?width=800",
  ],
  [
    "Catfish Pepper Soup",
    "Grills & Pepper Soup",
    4500,
    "Peppery broth with fresh catfish.",
    3,
    "https://commons.wikimedia.org/wiki/Special:Redirect/file/Cat_fish_pepper_soup_with_5Alive_drink.jpg?width=800",
  ],
  [
    "Goat Meat Pepper Soup",
    "Grills & Pepper Soup",
    4000,
    "Hot, aromatic goat meat pepper soup.",
    3,
    "https://commons.wikimedia.org/wiki/Special:Redirect/file/Spicy_Goat_meat_pepper_soup.jpg?width=800",
  ],
  [
    "Suya",
    "Grills & Pepper Soup",
    2500,
    "Spiced grilled beef with yaji, onions and tomato.",
    3,
    "https://i.pinimg.com/474x/82/19/c8/8219c86152b792070fd13e7b5201f89c.jpg",
  ],
  [
    "Asun",
    "Grills & Pepper Soup",
    3000,
    "Peppered smoked goat meat.",
    3,
    "https://upload.wikimedia.org/wikipedia/commons/4/43/Asun.jpg",
  ],
  [
    "Meat Pie",
    "Snacks",
    800,
    "Flaky pastry with minced beef filling.",
    0,
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b0/MeatPie.JPG/960px-MeatPie.JPG",
  ],
  [
    "Puff Puff (10 pcs)",
    "Snacks",
    1000,
    "Soft, golden fried dough balls.",
    0,
    "https://upload.wikimedia.org/wikipedia/commons/a/a3/Nigerian-puff-puff-recipe_cropped.jpg",
  ],
  [
    "Chin Chin",
    "Snacks",
    1000,
    "Crunchy sweet fried pastry bites.",
    0,
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c4/LoveChinChin.jpg/960px-LoveChinChin.jpg",
  ],
  [
    "Sausage Roll",
    "Snacks",
    700,
    "Sausage baked in buttery pastry.",
    0,
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4e/Sausage_roll_-_One_Market%2C_One_Garden_Brighton_%28cropped%29.jpg/960px-Sausage_roll_-_One_Market%2C_One_Garden_Brighton_%28cropped%29.jpg",
  ],
  [
    "Akara (5 pcs)",
    "Snacks",
    800,
    "Crispy bean fritters.",
    1,
    "https://upload.wikimedia.org/wikipedia/commons/b/bb/Beans_Ball-Akara.jpg",
  ],
  [
    "Zobo",
    "Drinks",
    800,
    "Chilled hibiscus drink with ginger and pineapple.",
    0,
    "https://commons.wikimedia.org/wiki/Special:Redirect/file/Zahracak_Zobo_drink_one_litre_bottle.jpg?width=800",
  ],
  [
    "Chapman",
    "Drinks",
    1500,
    "Fruity Nigerian cocktail, non-alcoholic.",
    0,
    "https://upload.wikimedia.org/wikipedia/commons/6/6b/Chapman_in_a_punch_bowl.jpg",
  ],
  [
    "Kunu",
    "Drinks",
    700,
    "Cold millet drink with ginger.",
    0,
    "https://i.pinimg.com/474x/1e/19/87/1e1987f4978cc9d9c381d242678ef247.jpg",
  ],
  [
    "Edikang Ikong Soup",
    "Soups & Swallows",
    4000,
    "Vegetable soup with ugu, waterleaf, periwinkle and assorted meat.",
    2,
    "https://i.pinimg.com/474x/8d/29/4e/8d294e9bc8c8e1d82a0a31064e0e0cc7.jpg",
  ],
  [
    "Afang Soup",
    "Soups & Swallows",
    4000,
    "Afang leaves and waterleaf cooked with crayfish and smoked fish.",
    2,
    "https://i.pinimg.com/474x/33/d7/ea/33d7eaa1b0e3ec3f3d2b27a19e6b39f1.jpg",
  ],
  [
    "Oha Soup",
    "Soups & Swallows",
    3800,
    "Oha leaves in cocoyam-thickened soup with beef and stockfish.",
    2,
    "https://i.pinimg.com/474x/7e/6f/5e/7e6f5e77d2cde9f738ef82df8c2df2cd.jpg",
  ],
  [
    "Amala & Ewedu",
    "Soups & Swallows",
    2800,
    "Amala with ewedu, gbegiri and stew.",
    2,
    "https://i.pinimg.com/474x/8c/eb/9d/8ceb9d63d0739b37a0d0fd5bd4f0f922.jpg",
  ],
  [
    "Coconut Rice",
    "Rice & Mains",
    3000,
    "Rice cooked in coconut milk with prawns.",
    1,
    "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=900&q=88",
  ],
  [
    "Ewa Agoyin & Bread",
    "Rice & Mains",
    2000,
    "Mashed beans with spicy agoyin sauce and soft bread.",
    3,
    "https://i.pinimg.com/474x/eb/2c/0e/eb2c0e2fb0da3ee5abf5e0c2b2db5d8c.jpg",
  ],
  [
    "Abacha (African Salad)",
    "Rice & Mains",
    3000,
    "Shredded cassava with palm-oil sauce, ugba and fish.",
    2,
    "https://i.pinimg.com/474x/60/c8/9e/60c89ecdf0cde0ad4e2e06f13fd42fb7.jpg",
  ],
  [
    "Nkwobi",
    "Grills & Pepper Soup",
    4500,
    "Spiced cow foot in thick palm-oil sauce.",
    3,
    "https://i.pinimg.com/474x/f1/3a/a9/f13aa9be8bb4bbef5fb7aa92a5efb3fc.jpg",
  ],
  [
    "Grilled Fish",
    "Grills & Pepper Soup",
    5000,
    "Whole fish grilled with pepper and spices.",
    3,
    "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=900&q=88",
  ],
  [
    "Peppered Chicken",
    "Grills & Pepper Soup",
    3500,
    "Fried chicken tossed in hot pepper sauce.",
    3,
    "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=900&q=88",
  ],
  [
    "Spring Rolls (5 pcs)",
    "Snacks",
    1500,
    "Crispy rolls with vegetable and chicken filling.",
    0,
    "https://images.unsplash.com/photo-1548507200-9d2c9d64b0bd?auto=format&fit=crop&w=900&q=88",
  ],
  [
    "Samosa (5 pcs)",
    "Snacks",
    1500,
    "Golden pastry parcels with spiced meat filling.",
    1,
    "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=88",
  ],
  [
    "Scotch Egg",
    "Snacks",
    900,
    "Boiled egg wrapped in seasoned meat and fried crisp.",
    0,
    "https://images.unsplash.com/photo-1608039755401-742074f0548d?auto=format&fit=crop&w=900&q=88",
  ],
  [
    "Gala & Pepsi",
    "Snacks",
    1200,
    "The classic sausage roll and cold drink combo.",
    0,
    "https://i.pinimg.com/474x/3e/50/1d/3e501d2dcb0ccf2f9a80f674a6cfd62c.jpg",
  ],
  [
    "Plantain Chips",
    "Snacks",
    700,
    "Crunchy lightly salted plantain slices.",
    0,
    "https://images.unsplash.com/photo-1528823872057-9c018a7a7553?auto=format&fit=crop&w=900&q=88",
  ],
  [
    "Tigernut Drink (Kunnu Aya)",
    "Drinks",
    1000,
    "Creamy chilled tigernut drink with dates.",
    0,
    "https://i.pinimg.com/474x/90/8e/51/908e51abf2db0df4f6ef9e43d0eb64f8.jpg",
  ],
  [
    "Fresh Fruit Smoothie",
    "Drinks",
    1800,
    "Blended fruit, served cold.",
    0,
    "https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=900&q=88",
  ],
  [
    "Nsala Soup",
    "Soups & Swallows",
    4000,
    "Light white soup with catfish and traditional spices.",
    2,
    "https://i.pinimg.com/474x/ec/3e/f4/ec3ef4535b6f3e83743e3a74268d99b6.jpg",
  ],
  [
    "Jollof Spaghetti",
    "Rice & Mains",
    2800,
    "Tomato-spiced spaghetti served with grilled beef.",
    2,
    "https://i.pinimg.com/474x/ed/3c/64/ed3c6454f367a1fd9c43c9b294528d55.jpg",
  ],
  [
    "Chicken Shawarma",
    "Grills & Pepper Soup",
    3500,
    "Grilled chicken wrapped with fresh vegetables and sauce.",
    1,
    "https://i.pinimg.com/474x/25/31/6c/25316c28dfbecacdd56436e0fee7f23f.jpg",
  ],
  [
    "Eba",
    "Soups & Swallows",
    900,
    1200,
    1200,
    "Freshly squeezed orange juice, served chilled.",
    0,
    "https://i.pinimg.com/474x/b9/92/35/b99235495393ef54a4a33e8e1dbc1f4c.jpg",
  ],
  [
    "Pineapple Juice",
    "Drinks",
    1200,
    "Chilled juice made from ripe pineapple.",
    0,
    "https://i.pinimg.com/474x/35/39/31/353931ef87cff0959631cecc83ba750e.jpg",
  ],
  [
    "Watermelon Juice",
    "Drinks",
    1200,
    "Refreshing watermelon juice served cold.",
    0,
    "https://i.pinimg.com/474x/b7/a3/c1/b7a3c1451b0f7c85896fd2b24000d74f.jpg",
  ],
  [
    "Ginger-Pineapple Drink",
    "Drinks",
    1400,
    "Chilled pineapple drink with a fresh ginger kick.",
    0,
    "https://i.pinimg.com/474x/ff/10/d7/ff10d7768a67fce8bb604040daf241b9.jpg",
  ],
  [
    "Malt Drink",
    "Drinks",
    900,
    "Classic chilled non-alcoholic malt drink.",
    0,
    "https://i.pinimg.com/474x/35/55/ae/3555aebe4ae6cf0b02d88baa0c47b5eb.jpg",
  ],
  [
    "Coconut Water",
    "Drinks",
    1000,
    "Fresh chilled coconut water.",
    0,
    "https://i.pinimg.com/474x/f3/7f/46/f37f46b0512d875ed0190328023ed9eb.jpg",
  ],
  [
    "Lemonade",
    "Drinks",
    1000,
    "Cold lemon drink with a bright citrus taste.",
    0,
    "https://i.pinimg.com/474x/43/a9/d5/43a9d5a9af369981e745e01fbb8eb4f2.jpg",
  ],
  [
    "White Rice & Tomato Stew",
    "Rice & Mains",
    2800,
    "Steamed white rice served with rich tomato stew.",
    1,
    "https://i.pinimg.com/474x/30/6c/30/306c30f651609145559ef707ce3ed1db.jpg",
  ],
  [
    "Beans Porridge",
    "Rice & Mains",
    2500,
    "Tender beans simmered with palm oil and peppers.",
    2,
    "https://i.pinimg.com/474x/cd/42/47/cd42472d39b497aa73d203b21edfa82e.jpg",
  ],
  [
    "Chicken Noodles",
    "Rice & Mains",
    2800,
    "Seasoned noodles with chicken and vegetables.",
    1,
    "https://i.pinimg.com/474x/67/8e/81/678e8143a0da8f28d73c2f891efe5d37.jpg",
  ],
  [
    "Doughnut",
    "Snacks",
    700,
    "Soft, golden doughnut with a light sugar finish.",
    0,
    "https://i.pinimg.com/474x/86/db/a3/86dba30ec426eeb8fbfecd15fdb0bd82.jpg",
  ],
  [
    "Coconut Candy",
    "Snacks",
    700,
    "Sweet toasted coconut bites.",
    0,
    "https://i.pinimg.com/474x/e1/54/6d/e1546d27ef92473ab420755fc10efaca.jpg",
  ],
  [
    "Bottled Water",
    "Drinks",
    500,
    "Chilled bottled water.",
    0,
    "https://i.pinimg.com/474x/9b/67/be/9b67beb2cf7d3d090753f5666ed6de38.jpg",
  ],
  [
    "Yogurt",
    "Drinks",
    1200,
    "Chilled creamy yogurt drink.",
    0,
    "https://i.pinimg.com/474x/e1/aa/3c/e1aa3c3d4d393456746fbc93c85c1e02.jpg",
  ],
].map(([name, category, price, description, spice, image], index) => ({
  _id: `menu-${index + 1}`,
  name,
  category,
  price,
  description,
  spice,
  image: VERIFIED_PINTEREST_IMAGES[name] || image,
  available: true,
}));
const ATTRACTIVE_IMAGES = {
  "Egusi Soup":
    "https://i.pinimg.com/474x/f3/3f/ff/f33fffa21fbec96e468fb8df760bf2cf.jpg",
  "Banga Soup":
    "https://i.pinimg.com/474x/b4/41/b7/b441b74f7335e11520beec74f3b7aacd.jpg",
  "Ogbono Soup":
    "https://i.pinimg.com/474x/72/c3/36/72c33608774c8891538e0071a44324cb.jpg",
  "Efo Riro":
    "https://i.pinimg.com/474x/26/31/58/26315897d70247572e800a49ab383bca.jpg",
  "Wheat Swallow":
    "https://i.pinimg.com/474x/e8/bf/af/e8bfaf25729bfb852affa98d7cd7cbeb.jpg",
  "Party Jollof Rice":
    "https://i.pinimg.com/474x/ed/cb/32/edcb32458dbb2fa522cd4276bd264f20.jpg",
  "Fried Rice":
    "https://i.pinimg.com/474x/4c/c7/9f/4cc79f76b53e00505c9facf01811f952.jpg",
  "Ofada Rice & Ayamase":
    "https://i.pinimg.com/474x/bc/04/44/bc04440a4c209aeeba7d9727d4880645.jpg",
  "Moi Moi":
    "https://i.pinimg.com/474x/2c/58/bb/2c58bb062fceaa8500274319bbc67a53.jpg",
  "Yam Porridge":
    "https://i.pinimg.com/474x/7f/2b/5d/7f2b5d7b177744f0a682e86ab00dbc.jpg",
  "Catfish Pepper Soup":
    "https://i.pinimg.com/474x/a2/60/cf/a260cfaee1aed6aae3544cb8ff96e2df.jpg",
  "Goat Meat Pepper Soup":
    "https://i.pinimg.com/474x/25/fb/23/25fb2346069b1aa91c6129d54916664e.jpg",
  Suya: "https://i.pinimg.com/474x/78/b5/de/78b5de343ea98dbe6df3cbf0620f1f39.jpg",
  Asun: "https://i.pinimg.com/474x/e0/33/fc/e033fc0268f3173e939d4e87b4400ad7.jpg",
  "Meat Pie":
    "https://i.pinimg.com/474x/01/0f/d3/010fd3463c1d5a49139c8e697043e3fb.jpg",
  "Puff Puff (10 pcs)":
    "https://i.pinimg.com/474x/42/51/36/4251363961c97d8909f06cc7e54b00b8.jpg",
  "Chin Chin":
    "https://i.pinimg.com/474x/48/13/f0/4813f03147d7a1b0ce10d4e85709bc6b.jpg",
  "Sausage Roll":
    "https://i.pinimg.com/474x/06/41/e8/0641e8952f9c827dc06b02c9da1b0bc0.jpg",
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
};
const FALLBACK_DISHES_LEGACY = [
  [
    "Egusi Soup",
    "Soups & Swallows",
    3500,
    "Melon-seed soup with spinach, assorted meat and stockfish.",
    2,
    "https://i.pinimg.com/474x/cc/cd/54/cccd5478be8e778fb553e657c53291e9.jpg",
  ],
  [
    "Banga Soup",
    "Soups & Swallows",
    4000,
    "Palm-nut soup, Delta style, with catfish and starch.",
    2,
    "https://i.pinimg.com/474x/99/68/14/99681487a103be8aad6317b8ad3c1b36.jpg",
  ],
  [
    "Ogbono Soup",
    "Soups & Swallows",
    3500,
    "Draw soup with ugu, crayfish and beef.",
    1,
    "https://upload.wikimedia.org/wikipedia/commons/8/8f/Ogbono_soup_with_assorted_meats.jpg",
  ],
  [
    "Efo Riro",
    "Soups & Swallows",
    3500,
    "Rich spinach stew with locust beans and goat meat.",
    2,
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f5/Efo_Riro_with_fried_mackerel_fishes_and_roasted_cowskin.jpg/960px-Efo_Riro_with_fried_mackerel_fishes_and_roasted_cowskin.jpg",
  ],
  [
    "Wheat Swallow",
    "Soups & Swallows",
    1500,
    "Soft wheat flour swallow.",
    0,
    "https://i.pinimg.com/474x/e8/bf/af/e8bfaf25729bfb852affa98d7cd7cbeb.jpg",
  ],
  [
    "Party Jollof Rice",
    "Rice & Mains",
    2500,
    "Smoky party jollof with fried plantain.",
    2,
    "https://i.pinimg.com/474x/6b/eb/b3/6bebb3577071b8ae288037e688ab6eed.jpg",
  ],
  [
    "Fried Rice",
    "Rice & Mains",
    2800,
    "Mixed vegetable fried rice with chicken.",
    1,
    "https://i.pinimg.com/474x/7f/e5/cf/7fe5cf69815d91e51281f2332df1ce51.jpg",
  ],
  [
    "Ofada Rice & Ayamase",
    "Rice & Mains",
    3800,
    "Local ofada rice with green pepper sauce.",
    3,
    "https://upload.wikimedia.org/wikipedia/commons/7/7c/Ofada_rise_with_fried_plantain_and_beaf.jpg",
  ],
  [
    "Moi Moi",
    "Rice & Mains",
    1200,
    "Steamed bean pudding with egg and fish.",
    1,
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/26/Moin-Moin-good.jpg/960px-Moin-Moin-good.jpg",
  ],
  [
    "Yam Porridge",
    "Rice & Mains",
    2500,
    "Yam cooked in spicy palm-oil sauce.",
    2,
    "https://commons.wikimedia.org/wiki/Special:Redirect/file/Yam_porridge_or_%C3%80s%C3%A1r%C3%B3.jpg?width=800",
  ],
  [
    "Catfish Pepper Soup",
    "Grills & Pepper Soup",
    4500,
    "Peppery broth with fresh catfish.",
    3,
    "https://commons.wikimedia.org/wiki/Special:Redirect/file/Cat_fish_pepper_soup_with_5Alive_drink.jpg?width=800",
  ],
  [
    "Goat Meat Pepper Soup",
    "Grills & Pepper Soup",
    4000,
    "Hot, aromatic goat meat pepper soup.",
    3,
    "https://commons.wikimedia.org/wiki/Special:Redirect/file/Spicy_Goat_meat_pepper_soup.jpg?width=800",
  ],
  [
    "Suya",
    "Grills & Pepper Soup",
    2500,
    "Spiced grilled beef with yaji, onions and tomato.",
    3,
    "https://i.pinimg.com/474x/82/19/c8/8219c86152b792070fd13e7b5201f89c.jpg",
  ],
  [
    "Asun",
    "Grills & Pepper Soup",
    3000,
    "Peppered smoked goat meat.",
    3,
    "https://upload.wikimedia.org/wikipedia/commons/4/43/Asun.jpg",
  ],
  [
    "Meat Pie",
    "Snacks",
    800,
    "Flaky pastry with minced beef filling.",
    0,
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b0/MeatPie.JPG/960px-MeatPie.JPG",
  ],
  [
    "Puff Puff (10 pcs)",
    "Snacks",
    1000,
    "Soft, golden fried dough balls.",
    0,
    "https://upload.wikimedia.org/wikipedia/commons/a/a3/Nigerian-puff-puff-recipe_cropped.jpg",
  ],
  [
    "Chin Chin",
    "Snacks",
    1000,
    "Crunchy sweet fried pastry bites.",
    0,
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c4/LoveChinChin.jpg/960px-LoveChinChin.jpg",
  ],
  [
    "Sausage Roll",
    "Snacks",
    700,
    "Sausage baked in buttery pastry.",
    0,
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4e/Sausage_roll_-_One_Market%2C_One_Garden_Brighton_%28cropped%29.jpg/960px-Sausage_roll_-_One_Market%2C_One_Garden_Brighton_%28cropped%29.jpg",
  ],
  [
    "Akara (5 pcs)",
    "Snacks",
    800,
    "Crispy bean fritters.",
    1,
    "https://upload.wikimedia.org/wikipedia/commons/b/bb/Beans_Ball-Akara.jpg",
  ],
  [
    "Zobo",
    "Drinks",
    800,
    "Chilled hibiscus drink with ginger and pineapple.",
    0,
    "https://commons.wikimedia.org/wiki/Special:Redirect/file/Zahracak_Zobo_drink_one_litre_bottle.jpg?width=800",
  ],
  [
    "Chapman",
    "Drinks",
    1500,
    "Fruity Nigerian cocktail, non-alcoholic.",
    0,
    "https://upload.wikimedia.org/wikipedia/commons/6/6b/Chapman_in_a_punch_bowl.jpg",
  ],
  [
    "Kunu",
    "Drinks",
    700,
    "Cold millet drink with ginger.",
    0,
    "https://i.pinimg.com/474x/1e/19/87/1e1987f4978cc9d9c381d242678ef247.jpg",
  ],
  [
    "Edikang Ikong Soup",
    "Soups & Swallows",
    4000,
    "Vegetable soup with ugu, waterleaf, periwinkle and assorted meat.",
    2,
    "https://i.pinimg.com/474x/8d/29/4e/8d294e9bc8c8e1d82a0a31064e0e0cc7.jpg",
  ],
  [
    "Afang Soup",
    "Soups & Swallows",
    4000,
    "Afang leaves and waterleaf cooked with crayfish and smoked fish.",
    2,
    "https://i.pinimg.com/474x/33/d7/ea/33d7eaa1b0e3ec3f3d2b27a19e6b39f1.jpg",
  ],
  [
    "Oha Soup",
    "Soups & Swallows",
    3800,
    "Oha leaves in cocoyam-thickened soup with beef and stockfish.",
    2,
    "https://i.pinimg.com/474x/7e/6f/5e/7e6f5e77d2cde9f738ef82df8c2df2cd.jpg",
  ],
  [
    "Amala & Ewedu",
    "Soups & Swallows",
    2800,
    "Amala with ewedu, gbegiri and stew.",
    2,
    "https://i.pinimg.com/474x/8c/eb/9d/8ceb9d63d0739b37a0d0fd5bd4f0f922.jpg",
  ],
  [
    "Coconut Rice",
    "Rice & Mains",
    3000,
    "Rice cooked in coconut milk with prawns.",
    1,
    "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=900&q=88",
  ],
  [
    "Ewa Agoyin & Bread",
    "Rice & Mains",
    2000,
    "Mashed beans with spicy agoyin sauce and soft bread.",
    3,
    "https://i.pinimg.com/474x/eb/2c/0e/eb2c0e2fb0da3ee5abf5e0c2b2db5d8c.jpg",
  ],
  [
    "Abacha (African Salad)",
    "Rice & Mains",
    3000,
    "Shredded cassava with palm-oil sauce, ugba and fish.",
    2,
    "https://i.pinimg.com/474x/60/c8/9e/60c89ecdf0cde0ad4e2e06f13fd42fb7.jpg",
  ],
  [
    "Nkwobi",
    "Grills & Pepper Soup",
    4500,
    "Spiced cow foot in thick palm-oil sauce.",
    3,
    "https://i.pinimg.com/474x/f1/3a/a9/f13aa9be8bb4bbef5fb7aa92a5efb3fc.jpg",
  ],
  [
    "Grilled Fish",
    "Grills & Pepper Soup",
    5000,
    "Whole fish grilled with pepper and spices.",
    3,
    "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=900&q=88",
  ],
  [
    "Peppered Chicken",
    "Grills & Pepper Soup",
    3500,
    "Fried chicken tossed in hot pepper sauce.",
    3,
    "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=900&q=88",
  ],
  [
    "Spring Rolls (5 pcs)",
    "Snacks",
    1500,
    "Crispy rolls with vegetable and chicken filling.",
    0,
    "https://images.unsplash.com/photo-1548507200-9d2c9d64b0bd?auto=format&fit=crop&w=900&q=88",
  ],
  [
    "Samosa (5 pcs)",
    "Snacks",
    1500,
    "Golden pastry parcels with spiced meat filling.",
    1,
    "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=88",
  ],
  [
    "Scotch Egg",
    "Snacks",
    900,
    "Boiled egg wrapped in seasoned meat and fried crisp.",
    0,
    "https://images.unsplash.com/photo-1608039755401-742074f0548d?auto=format&fit=crop&w=900&q=88",
  ],
  [
    "Gala & Pepsi",
    "Snacks",
    1200,
    "The classic sausage roll and cold drink combo.",
    0,
    "https://i.pinimg.com/474x/3e/50/1d/3e501d2dcb0ccf2f9a80f674a6cfd62c.jpg",
  ],
  [
    "Plantain Chips",
    "Snacks",
    700,
    "Crunchy lightly salted plantain slices.",
    0,
    "https://images.unsplash.com/photo-1528823872057-9c018a7a7553?auto=format&fit=crop&w=900&q=88",
  ],
  [
    "Tigernut Drink (Kunnu Aya)",
    "Drinks",
    1000,
    "Creamy chilled tigernut drink with dates.",
    0,
    "https://i.pinimg.com/474x/90/8e/51/908e51abf2db0df4f6ef9e43d0eb64f8.jpg",
  ],
  [
    "Fresh Fruit Smoothie",
    "Drinks",
    1800,
    "Blended fruit, served cold.",
    0,
    "https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=900&q=88",
  ],
].map(([name, category, price, description, spice, image], index) => ({
  _id: `menu-${index + 1}`,
  name,
  category,
  price,
  description,
  spice,
  image: VERIFIED_PINTEREST_IMAGES[name] || image,
  available: true,
}));
const ATTRACTIVE_IMAGES_LEGACY = {
  "Egusi Soup":
    "https://i.pinimg.com/474x/f3/3f/ff/f33fffa21fbec96e468fb8df760bf2cf.jpg",
  "Banga Soup":
    "https://i.pinimg.com/474x/b4/41/b7/b441b74f7335e11520beec74f3b7aacd.jpg",
  "Ogbono Soup":
    "https://i.pinimg.com/474x/72/c3/36/72c33608774c8891538e0071a44324cb.jpg",
  "Efo Riro":
    "https://i.pinimg.com/474x/26/31/58/26315897d70247572e800a49ab383bca.jpg",
  "Wheat Swallow":
    "https://i.pinimg.com/474x/e8/bf/af/e8bfaf25729bfb852affa98d7cd7cbeb.jpg",
  "Party Jollof Rice":
    "https://i.pinimg.com/474x/ed/cb/32/edcb32458dbb2fa522cd4276bd264f20.jpg",
  "Fried Rice":
    "https://i.pinimg.com/474x/4c/c7/9f/4cc79f76b53e00505c9facf01811f952.jpg",
  "Ofada Rice & Ayamase":
    "https://i.pinimg.com/474x/bc/04/44/bc04440a4c209aeeba7d9727d4880645.jpg",
  "Moi Moi":
    "https://i.pinimg.com/474x/2c/58/bb/2c58bb062fceaa8500274319bbc67a53.jpg",
  "Yam Porridge":
    "https://i.pinimg.com/474x/7f/2b/5d/7f2b5d7b177744f0a682e86ab00dbc.jpg",
  "Catfish Pepper Soup":
    "https://i.pinimg.com/474x/a2/60/cf/a260cfaee1aed6aae3544cb8ff96e2df.jpg",
  "Goat Meat Pepper Soup":
    "https://i.pinimg.com/474x/25/fb/23/25fb2346069b1aa91c6129d54916664e.jpg",
  Suya: "https://i.pinimg.com/474x/78/b5/de/78b5de343ea98dbe6df3cbf0620f1f39.jpg",
  Asun: "https://i.pinimg.com/474x/e0/33/fc/e033fc0268f3173e939d4e87b4400ad7.jpg",
  "Meat Pie":
    "https://i.pinimg.com/474x/01/0f/d3/010fd3463c1d5a49139c8e697043e3fb.jpg",
  "Puff Puff (10 pcs)":
    "https://i.pinimg.com/474x/42/51/36/4251363961c97d8909f06cc7e54b00b8.jpg",
  "Chin Chin":
    "https://i.pinimg.com/474x/48/13/f0/4813f03147d7a1b0ce10d4e85709bc6b.jpg",
  "Sausage Roll":
    "https://i.pinimg.com/474x/06/41/e8/0641e8952f9c827dc06b02c9da1b0bc0.jpg",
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
};
const useDishes = () => {
  const [d, setD] = useState(FALLBACK_DISHES);
  useEffect(() => {
    api("/dishes")
      .then((items) => setD(items?.length ? items : FALLBACK_DISHES))
      .catch(() => setD(FALLBACK_DISHES));
  }, []);
  return d;
};
const Notice = ({ n }) =>
  n ? (
    <p className={"notice " + n.type} role="status">
      {n.text}
    </p>
  ) : null;
const Stars = ({ n }) => (
  <span aria-label={`${n} out of 5`}>
    {"★".repeat(n)}
    {"☆".repeat(5 - n)}
  </span>
);

function DishCard({ d }) {
  const { add, cart } = useApp();
  const added = cart.some((item) => item._id === d._id);
  const fallback = `/dish-placeholder.svg#${encodeURIComponent(d.category)}`;
  return (
    <article className="dish">
      <div className="dish-photo">
        {d.image ? (
          <img
            className="dish-image"
            src={d.image}
            alt={`Photograph of ${d.name}`}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = fallback;
            }}
          />
        ) : (
          <img
            className="dish-image"
            src={fallback}
            alt="Winnie's Kitchen dish"
            loading="lazy"
          />
        )}
        <span className="dish-category">{d.category}</span>
      </div>
      <h3>{d.name}</h3>
      <p>{d.description}</p>
      <div className="row">
        <strong>{naira(d.price)}</strong>
        <span className="muted">{SPICE[d.spice]}</span>
      </div>
      <button
        className={`btn${added ? " added" : ""}`}
        disabled={!d.available || added}
        onClick={() => add(d)}
      >
        {!d.available ? "Sold out" : added ? "Added" : "Add to cart"}
      </button>
    </article>
  );
}

export function Home() {
  const dishes = useDishes();
  const [reviews, setReviews] = useState([]);
  useEffect(() => {
    api("/reviews")
      .then(setReviews)
      .catch(() => {});
  }, []);
  const featured = (dishes || []).filter((d) =>
    [
      "Egusi Soup",
      "Party Jollof Rice",
      "Suya",
      "Puff Puff (10 pcs)",
      "Banga Soup",
      "Meat Pie",
    ].includes(d.name),
  );
  return (
    <>
      <section className="hero">
        <div>
          <h1>Food that tastes like home, at your door in four cities.</h1>
          <p>
            Egusi, banga, jollof, suya and every snack in between, cooked fresh
            by Winnie's kitchen and delivered across Warri, Lagos, Port Harcourt
            and Abuja.
          </p>
          <Link className="btn big" to="/menu">
            Order now
          </Link>
        </div>
        <aside className="board" aria-label="Today's favourites">
          <h2>Today's favourites</h2>
          {featured.map((d) => (
            <div className="board-row" key={d._id}>
              <span>{d.name}</span>
              <i />
              <b>{naira(d.price)}</b>
            </div>
          ))}
          {!featured.length && <p className="muted">Menu loading…</p>}
          <div className="board-foot">
            {Object.entries(CITIES).map(([c, f]) => (
              <span key={c}>
                {c} · delivery {naira(f)}
              </span>
            ))}
          </div>
        </aside>
      </section>
      <section className="page">
        <h2>How ordering works</h2>
        <ol className="how">
          <li>
            <b>Pick your meal.</b> Browse soups, rice, grills, snacks and
            drinks.
          </li>
          <li>
            <b>Share your location.</b> Add your address or tap "Use my
            location".
          </li>
          <li>
            <b>Track it.</b> Watch your order status and message us to ask when
            it will be ready.
          </li>
        </ol>
      </section>
      {reviews.length > 0 && (
        <section className="page">
          <h2>What customers say</h2>
          <div className="grid">
            {reviews.map((r) => (
              <blockquote className="review" key={r._id}>
                <Stars n={r.rating} />
                <p>{r.comment}</p>
                <footer>{r.name}</footer>
              </blockquote>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

export function Menu() {
  const dishes = useDishes();
  const [cat, setCat] = useState("All");
  const [q, setQ] = useState("");
  if (!dishes)
    return (
      <section className="page">
        <p>Loading the menu…</p>
      </section>
    );
  const cats = ["All", ...new Set(dishes.map((d) => d.category))];
  const list = dishes.filter(
    (d) =>
      (cat === "All" || d.category === cat) &&
      d.name.toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <section className="page">
      <div className="menu-heading">
        <h1>Our Menu</h1>
        <p>{dishes.length} freshly prepared favourites</p>
      </div>
      <div className="filters">
        <input
          type="search"
          placeholder="Search dishes"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search dishes"
        />
        {cats.map((c) => (
          <button
            key={c}
            className={"chip" + (c === cat ? " on" : "")}
            onClick={() => setCat(c)}
          >
            {c}
          </button>
        ))}
      </div>
      {list.length ? (
        <div className="grid">
          {list.map((d) => (
            <DishCard key={d._id} d={d} />
          ))}
        </div>
      ) : (
        <p>No dishes match "{q}". Try another word or category.</p>
      )}
    </section>
  );
}

export function OrderReview() {
  const { cart, setQty } = useApp();
  const dishes = useDishes();
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  return (
    <section className="page narrow order-review">
      <div className="menu-heading">
        <h1>Your order</h1>
        <p>Review your selections before delivery</p>
      </div>
      {!cart.length ? (
        <div className="card order-empty">
          <p>Your cart is empty.</p>
          <Link className="btn" to="/menu">
            Browse the menu
          </Link>
        </div>
      ) : (
        <>
          <div className="card order-items">
            {cart.map((item) => {
              const dish = dishes?.find((entry) => entry._id === item._id);
              const image = item.image || dish?.image;
              const fallback = `/dish-placeholder.svg#${encodeURIComponent(item.category || dish?.category || "Menu")}`;
              return (
                <article className="order-item" key={item._id}>
                  <img
                    className="order-item-image"
                    src={image || fallback}
                    alt={image ? item.name : "Winnie's Kitchen dish"}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = fallback;
                    }}
                  />
                  <div className="order-item-name">
                    <h2>{item.name}</h2>
                    <span className="muted">{naira(item.price)} each</span>
                  </div>
                  <div className="order-item-actions">
                    <div className="qty" aria-label={`${item.name} quantity`}>
                      <button
                        type="button"
                        aria-label={`Decrease ${item.name}`}
                        onClick={() => setQty(item._id, item.qty - 1)}
                      >
                        −
                      </button>
                      <span>{item.qty}</span>
                      <button
                        type="button"
                        aria-label={`Increase ${item.name}`}
                        onClick={() => setQty(item._id, item.qty + 1)}
                      >
                        +
                      </button>
                    </div>
                    <strong className="order-item-total">
                      {naira(item.price * item.qty)}
                    </strong>
                    <button
                      type="button"
                      className="remove-order-item"
                      aria-label={`Remove ${item.name} from your order`}
                      onClick={() => setQty(item._id, 0)}
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M3 6h18" />
                        <path d="M8 6V4h8v2" />
                        <path d="m19 6-1 14H6L5 6" />
                        <path d="M10 11v5M14 11v5" />
                      </svg>
                    </button>
                  </div>
                </article>
              );
            })}
            <div className="line total order-subtotal">
              <span>Subtotal</span>
              <strong>{naira(subtotal)}</strong>
            </div>
          </div>
          <div className="order-actions">
            <Link className="btn ghost" to="/menu">
              Continue shopping
            </Link>
            <Link className="btn" to="/checkout">
              Continue to delivery
            </Link>
          </div>
        </>
      )}
    </section>
  );
}

export function Checkout() {
  const { cart, clear, user } = useApp();
  const nav = useNavigate();
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const [f, setF] = useState({
    name: user?.name || "",
    phone: "",
    email: user?.email || "",
    address: "",
    city: "",
    landmark: "",
    deliveryDate: "",
    deliveryTime: "",
    note: "",
    lat: null,
    lng: null,
    paymentMethod: "Pay on Delivery",
  });
  const [n, setN] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const locate = () => {
    if (!navigator.geolocation)
      return setN({
        type: "err",
        text: "Your browser cannot share location. Type your address instead.",
      });
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setF((x) => ({
          ...x,
          lat: p.coords.latitude,
          lng: p.coords.longitude,
        }));
        setN({ type: "ok", text: "Location saved with your order." });
      },
      () =>
        setN({
          type: "err",
          text: "Location was blocked. Allow it in your browser or type your address.",
        }),
    );
  };
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setN(null);
    try {
      const o = await api("/orders", {
        method: "POST",
        body: {
          items: cart.map((i) => ({ dish: i._id, qty: i.qty })),
          note: f.note,
          paymentMethod: f.paymentMethod,
          customer: {
            name: f.name,
            phone: f.phone,
            email: f.email,
            address: f.address,
            city: f.city,
            landmark: f.landmark,
            deliveryDate: f.deliveryDate,
            deliveryTime: f.deliveryTime,
            lat: f.lat,
            lng: f.lng,
          },
        },
      });
      if (f.paymentMethod !== PAY_BANK_TRANSFER) clear();
      nav("/track/" + o._id);
    } catch (err) {
      setN({ type: "err", text: err.message });
    } finally {
      setBusy(false);
    }
  };
  if (!cart.length)
    return (
      <section className="page">
        <h1>Your cart is empty</h1>
        <Link className="btn" to="/menu">
          Choose something to eat
        </Link>
      </section>
    );
  return (
    <section className="page narrow checkout-page">
      <form onSubmit={submit} className="card">
        <h1>Delivery details</h1>
        <label>
          Full name
          <input required value={f.name} onChange={set("name")} />
        </label>
        <label>
          Phone number
          <input required type="tel" value={f.phone} onChange={set("phone")} />
        </label>
        <label>
          Email
          <input
            type="email"
            value={f.email}
            onChange={set("email")}
          />
        </label>
        <label>
          City
          <select required value={f.city} onChange={set("city")}>
            <option value="">Choose your city</option>
            {Object.keys(CITIES).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Delivery date
          <input
            type="date"
            required
            min={today}
            value={f.deliveryDate}
            onChange={set("deliveryDate")}
          />
        </label>
        <label>
          Delivery time
          <input
            type="time"
            required
            min={f.deliveryDate === today ? currentTime : undefined}
            value={f.deliveryTime}
            onChange={set("deliveryTime")}
          />
        </label>
        <label>
          Delivery address
          <input required value={f.address} onChange={set("address")} />
        </label>
        <label>
          Nearest landmark
          <input value={f.landmark} onChange={set("landmark")} />
        </label>
        <button type="button" className="btn ghost" onClick={locate}>
          {f.lat ? "Location saved" : "Use my location"}
        </button>
        <label>
          Note to the kitchen
          <textarea
            rows="2"
            placeholder="Less pepper, no onions…"
            value={f.note}
            onChange={set("note")}
          />
        </label>
        <label>
          Payment
          <select
            value={f.paymentMethod}
            onChange={set("paymentMethod")}
          >
            <option value="Pay on Delivery">Pay on Delivery</option>
            {bankTransferAvailable && (
              <option value={PAY_BANK_TRANSFER}>{PAY_BANK_TRANSFER}</option>
            )}
          </select>
        </label>
        {f.paymentMethod === PAY_BANK_TRANSFER && (
          <PaymentInstructions openByDefault />
        )}
        <Notice n={n} />
        <button className="btn big" disabled={busy}>
          {busy ? "Placing order…" : "Place order"}
        </button>
      </form>
    </section>
  );
}

export function Track() {
  const { id } = useParams();
  const nav = useNavigate();
  const { clear } = useApp();
  const [o, setO] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(null);
  useEffect(() => {
    const get = () =>
      api("/orders/" + id)
        .then(setO)
        .catch(() => {});
    get();
    const t = setInterval(get, 15000);
    return () => clearInterval(t);
  }, [id]);
  useEffect(() => {
    if (
      o?.paymentMethod !== PAY_BANK_TRANSFER ||
      !o.createdAt
    )
      return;
    const expiresAt = new Date(o.createdAt).getTime() + 10 * 60 * 1000;
    const updateCountdown = () => {
      const remaining = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining === 0) nav("/checkout", { replace: true });
    };
    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  }, [o?.createdAt, o?.paymentMethod, nav]);
  if (!o)
    return (
      <section className="page">
        <p>Loading your order…</p>
      </section>
    );
  const step = STEPS.indexOf(o.status);
  const scheduledDelivery = deliverySchedule(o.customer);
  const msg = encodeURIComponent(
    `Hello Winnie's Kitchen, when will my order ${o._id.slice(-6)} be ready?`,
  );
  const receiptMsg = encodeURIComponent(
    `Hello Winnie's Kitchen, I have paid for order ${o._id.slice(-6).toUpperCase()} (${naira(o.total)}) by bank transfer. I have attached my payment receipt. Please confirm the payment.`,
  );
  const paymentCountdown =
    secondsLeft === null
      ? null
      : `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(secondsLeft % 60).padStart(2, "0")}`;
  return (
    <section className="page narrow">
      <h1>Order #{o._id.slice(-6).toUpperCase()}</h1>
      <p>
        Thank you, {o.customer.name}. Estimated preparation time:{" "}
        <b>{o.prepMinutes} minutes</b>.
      </p>
      <ol className="steps">
        {STEPS.map((s, i) => (
          <li key={s} className={i <= step ? "done" : ""}>
            {s}
          </li>
        ))}
      </ol>
      <div className="card">
        {o.items.map((i) => (
          <div className="line" key={i.dish}>
            <span>
              {i.qty} × {i.name}
            </span>
            <b>{naira(i.price * i.qty)}</b>
          </div>
        ))}
        <div className="line total">
          <span>Total ({o.paymentMethod})</span>
          <b>{naira(o.total)}</b>
        </div>
        <p className="muted">
          Delivering to {o.customer.address}, {o.customer.city}
        </p>
        {scheduledDelivery && <p className="muted">{scheduledDelivery}</p>}
      </div>
      {o.paymentMethod === PAY_BANK_TRANSFER && bankTransferAvailable && (
        <>
          {paymentCountdown !== null && (
            <p className="notice">
              Complete your bank transfer within{" "}
              <strong>{paymentCountdown}</strong>.
            </p>
          )}
          <PaymentInstructions openByDefault />
          <p>
            After transferring, confirm your payment and send your receipt to
            us on WhatsApp.
          </p>
          <a
            className="btn"
            href={`https://wa.me/${WHATSAPP}?text=${receiptMsg}`}
            onClick={clear}
          >
            I have made payment — send receipt on WhatsApp
          </a>
        </>
      )}
      <p>Want to know when your food will be ready?</p>
      <div className="row">
        <a className="btn" href={`https://wa.me/${WHATSAPP}?text=${msg}`}>
          Message us on WhatsApp
        </a>
        <a className="btn ghost" href={`tel:+${WHATSAPP}`}>
          Call the kitchen
        </a>
        <Link className="btn ghost" to="/contact">
          Send a message
        </Link>
      </div>
    </section>
  );
}

export function MyOrders() {
  const [list, setList] = useState(null);
  useEffect(() => {
    api("/orders/mine")
      .then(setList)
      .catch(() => setList([]));
  }, []);
  if (!list)
    return (
      <section className="page">
        <p>Loading…</p>
      </section>
    );
  return (
    <section className="page narrow">
      <h1>My orders</h1>
      {list.length ? (
        list.map((o) => (
          <Link className="card block" key={o._id} to={"/track/" + o._id}>
            <b>#{o._id.slice(-6).toUpperCase()}</b> · {o.status} ·{" "}
            {naira(o.total)} · {new Date(o.createdAt).toLocaleDateString()}
          </Link>
        ))
      ) : (
        <p>
          No orders yet. <Link to="/menu">Start with the menu.</Link>
        </p>
      )}
    </section>
  );
}

export function Contact() {
  const [m, setM] = useState({
    name: "",
    email: "",
    phone: "",
    orderId: "",
    type: "Inquiry",
    message: "",
  });
  const [r, setR] = useState({ name: "", rating: 5, comment: "" });
  const [n, setN] = useState(null);
  const [n2, setN2] = useState(null);
  const send = async (e) => {
    e.preventDefault();
    try {
      await api("/messages", { method: "POST", body: m });
      setN({
        type: "ok",
        text: "Message sent. We will reply as soon as we can.",
      });
      setM({ ...m, message: "" });
    } catch (x) {
      setN({ type: "err", text: x.message });
    }
  };
  const review = async (e) => {
    e.preventDefault();
    try {
      await api("/reviews", {
        method: "POST",
        body: { ...r, rating: Number(r.rating) },
      });
      setN2({ type: "ok", text: "Thank you for your review." });
      setR({ name: "", rating: 5, comment: "" });
    } catch (x) {
      setN2({ type: "err", text: x.message });
    }
  };
  return (
    <section className="page two">
      <form className="card" onSubmit={send}>
        <h1>Contact us</h1>
        <label>
          Reason
          <select
            value={m.type}
            onChange={(e) => setM({ ...m, type: e.target.value })}
          >
            <option>Inquiry</option>
            <option>Complaint</option>
            <option>Feedback</option>
          </select>
        </label>
        <label>
          Name
          <input
            required
            value={m.name}
            onChange={(e) => setM({ ...m, name: e.target.value })}
          />
        </label>
        <label>
          Email
          <input
            type="email"
            value={m.email}
            onChange={(e) => setM({ ...m, email: e.target.value })}
          />
        </label>
        <label>
          Phone
          <input
            type="tel"
            value={m.phone}
            onChange={(e) => setM({ ...m, phone: e.target.value })}
          />
        </label>
        <label>
          Order number (optional)
          <input
            value={m.orderId}
            onChange={(e) => setM({ ...m, orderId: e.target.value })}
          />
        </label>
        <label>
          Message
          <textarea
            required
            rows="4"
            value={m.message}
            onChange={(e) => setM({ ...m, message: e.target.value })}
          />
        </label>
        <Notice n={n} />
        <button className="btn">Send message</button>
      </form>
      <form className="card" onSubmit={review}>
        <h2>Leave a review</h2>
        <label>
          Name
          <input
            required
            value={r.name}
            onChange={(e) => setR({ ...r, name: e.target.value })}
          />
        </label>
        <label>
          Rating
          <select
            value={r.rating}
            onChange={(e) => setR({ ...r, rating: e.target.value })}
          >
            {[5, 4, 3, 2, 1].map((x) => (
              <option key={x} value={x}>
                {x} stars
              </option>
            ))}
          </select>
        </label>
        <label>
          Your experience
          <textarea
            required
            rows="4"
            value={r.comment}
            onChange={(e) => setR({ ...r, comment: e.target.value })}
          />
        </label>
        <Notice n={n2} />
        <button className="btn">Post review</button>
      </form>
    </section>
  );
}

export function Auth() {
  const { login } = useApp();
  const nav = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState("login");
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [n, setN] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    try {
      login(
        await api("/auth/" + (mode === "login" ? "login" : "register"), {
          method: "POST",
          body: f,
        }),
      );
      nav(location.state?.from || "/menu", { replace: true });
    } catch (x) {
      setN({ type: "err", text: x.message });
    }
  };
  return (
    <section className="page narrow">
      <form className="card" onSubmit={submit}>
        <h1>{mode === "login" ? "Welcome back" : "Create your account"}</h1>
        {mode === "register" && (
          <label>
            Name
            <input
              required
              value={f.name}
              onChange={(e) => setF({ ...f, name: e.target.value })}
            />
          </label>
        )}
        <label>
          Email
          <input
            required
            type="email"
            value={f.email}
            onChange={(e) => setF({ ...f, email: e.target.value })}
          />
        </label>
        <label>
          Password
          <div className="password-field">
            <input
              required
              type={showPassword ? "text" : "password"}
              minLength="6"
              value={f.password}
              onChange={(e) => setF({ ...f, password: e.target.value })}
            />
            <button
              type="button"
              className="password-toggle"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((visible) => !visible)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" fill="none" stroke="currentColor" strokeWidth="1.8" />
                <circle cx="12" cy="12" r="2.8" fill="none" stroke="currentColor" strokeWidth="1.8" />
                {showPassword ? null : <path d="M4 20 20 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
              </svg>
            </button>
          </div>
        </label>
        <Notice n={n} />
        <button className="btn big">
          {mode === "login" ? "Log in" : "Create account"}
        </button>
        <p className="muted">
          {mode === "login"
            ? "Don't have an account?"
            : "Already have an account?"}
          <button
            type="button"
            className="link"
            onClick={() => setMode(mode === "login" ? "register" : "login")}
          >
            {mode === "login" ? "Sign up" : "Log in"} here
          </button>
        </p>
      </form>
    </section>
  );
}

export function Admin() {
  const { user } = useApp();
  const [orders, setOrders] = useState([]);
  const [msgs, setMsgs] = useState([]);
  const load = () => {
    api("/admin/orders")
      .then(setOrders)
      .catch(() => {});
    api("/messages")
      .then(setMsgs)
      .catch(() => {});
  };
  useEffect(() => {
    if (user?.role === "admin") load();
  }, [user]);
  if (user?.role !== "admin") {
    return (
      <section className="page narrow">
        <h1>Admins only</h1>
        <Link className="btn" to="/login">
          Log in
        </Link>
      </section>
    );
  }
  const patch = (id, body) =>
    api("/orders/" + id, { method: "PATCH", body }).then(load);
  return (
    <section className="page">
      <h1>Orders</h1>
      {orders.map((o) => (
        <div className="card admin-row" key={o._id}>
          <div>
            <b>#{o._id.slice(-6).toUpperCase()}</b> · {naira(o.total)}
            <br />
            {o.customer.name}, {o.customer.phone}
            <br />
            {o.customer.address}, {o.customer.city}
            {deliverySchedule(o.customer) && (
              <>
                <br />
                {deliverySchedule(o.customer)}
              </>
            )}
            {o.customer.lat && (
              <>
                {" "}
                ·{" "}
                <a
                  href={`https://www.google.com/maps?q=${o.customer.lat},${o.customer.lng}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Map
                </a>
              </>
            )}
            <br />
            <span className="muted">
              {o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}
            </span>
          </div>
          <div className="row">
            <select
              value={o.status}
              onChange={(e) => patch(o._id, { status: e.target.value })}
              aria-label="Order status"
            >
              {STEPS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <input
              type="number"
              min="5"
              defaultValue={o.prepMinutes}
              onBlur={(e) =>
                patch(o._id, { prepMinutes: Number(e.target.value) })
              }
              aria-label="Prep minutes"
              style={{ width: 80 }}
            />
          </div>
        </div>
      ))}
      <h1>Messages and complaints</h1>
      {msgs.map((m) => (
        <div className="card" key={m._id}>
          <b>{m.type}</b> from {m.name} ({m.email || m.phone || "no contact"})
          {m.orderId && ` · order ${m.orderId}`}
          <p>{m.message}</p>
        </div>
      ))}
    </section>
  );
}
