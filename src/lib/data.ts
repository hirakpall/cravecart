// ─── Types ───────────────────────────────────────────────────────────────────

export interface Category {
  id: string;
  name: string;
  emoji: string;
  imageUrl: string;
  color: string;
}

export interface Restaurant {
  id: string;
  name: string;
  cuisine: string;
  rating: number;
  reviewCount: number;
  deliveryTime: string;
  deliveryFee: number;
  priceIndicator: string;
  imageUrl: string;
  tags: string[];
  offer?: string;
  isNew?: boolean;
  isTrending?: boolean;
  category: string;
}

export interface Dish {
  id: string;
  name: string;
  description: string;
  price: number;
  rating: number;
  reviewCount: number;
  imageUrl: string;
  category: string;
  restaurantName: string;
  isVeg: boolean;
  isBestseller?: boolean;
  isSpicy?: boolean;
}

// ─── Categories ──────────────────────────────────────────────────────────────

export const categories: Category[] = [
  {
    id: "pizza",
    name: "Pizza",
    emoji: "🍕",
    imageUrl: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=200&h=200&fit=crop&auto=format",
    color: "#FF6B35",
  },
  {
    id: "burgers",
    name: "Burgers",
    emoji: "🍔",
    imageUrl: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=200&h=200&fit=crop&auto=format",
    color: "#FF9F1C",
  },
  {
    id: "indian",
    name: "Indian",
    emoji: "🍛",
    imageUrl: "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=200&h=200&fit=crop&auto=format",
    color: "#F4A261",
  },
  {
    id: "chinese",
    name: "Chinese",
    emoji: "🥡",
    imageUrl: "https://images.unsplash.com/photo-1563245372-f21724e3856d?w=200&h=200&fit=crop&auto=format",
    color: "#E76F51",
  },
  {
    id: "desserts",
    name: "Desserts",
    emoji: "🍰",
    imageUrl: "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=200&h=200&fit=crop&auto=format",
    color: "#E9C46A",
  },
  {
    id: "healthy",
    name: "Healthy",
    emoji: "🥗",
    imageUrl: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=200&h=200&fit=crop&auto=format",
    color: "#2A9D8F",
  },
  {
    id: "biryani",
    name: "Biryani",
    emoji: "🍚",
    imageUrl: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=200&h=200&fit=crop&auto=format",
    color: "#264653",
  },
  {
    id: "beverages",
    name: "Beverages",
    emoji: "🥤",
    imageUrl: "https://images.unsplash.com/photo-1544145945-f90425340c7e?w=200&h=200&fit=crop&auto=format",
    color: "#9B72CF",
  },
];

// ─── Restaurants ─────────────────────────────────────────────────────────────

export const restaurants: Restaurant[] = [
  {
    id: "r1",
    name: "The Spice Route",
    cuisine: "North Indian, Mughlai",
    rating: 4.6,
    reviewCount: 2341,
    deliveryTime: "25-35 min",
    deliveryFee: 0,
    priceIndicator: "₹₹",
    imageUrl: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&h=400&fit=crop&auto=format",
    tags: ["Indian", "Biryani"],
    offer: "50% off up to ₹100",
    isTrending: true,
    category: "indian",
  },
  {
    id: "r2",
    name: "Burger Barn",
    cuisine: "American, Burgers",
    rating: 4.4,
    reviewCount: 1876,
    deliveryTime: "20-30 min",
    deliveryFee: 29,
    priceIndicator: "₹",
    imageUrl: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&h=400&fit=crop&auto=format",
    tags: ["Burgers", "Fast Food"],
    offer: "Free delivery on first order",
    isNew: true,
    category: "burgers",
  },
  {
    id: "r3",
    name: "Dragon Palace",
    cuisine: "Chinese, Thai, Asian",
    rating: 4.3,
    reviewCount: 987,
    deliveryTime: "30-40 min",
    deliveryFee: 49,
    priceIndicator: "₹₹",
    imageUrl: "https://images.unsplash.com/photo-1552566626-52f8b828add9?w=600&h=400&fit=crop&auto=format",
    tags: ["Chinese"],
    category: "chinese",
  },
  {
    id: "r4",
    name: "Pizza Paradiso",
    cuisine: "Italian, Pizza",
    rating: 4.7,
    reviewCount: 3210,
    deliveryTime: "25-35 min",
    deliveryFee: 0,
    priceIndicator: "₹₹",
    imageUrl: "https://images.unsplash.com/photo-1579751626657-72bc17010498?w=600&h=400&fit=crop&auto=format",
    tags: ["Pizza", "Italian"],
    offer: "FLAT ₹75 off on orders above ₹299",
    isTrending: true,
    category: "pizza",
  },
  {
    id: "r5",
    name: "Green Bowl",
    cuisine: "Salads, Healthy, Vegan",
    rating: 4.5,
    reviewCount: 654,
    deliveryTime: "15-25 min",
    deliveryFee: 39,
    priceIndicator: "₹₹",
    imageUrl: "https://images.unsplash.com/photo-1540914124281-342587941389?w=600&h=400&fit=crop&auto=format",
    tags: ["Healthy"],
    isNew: true,
    category: "healthy",
  },
  {
    id: "r6",
    name: "Sweet Surrender",
    cuisine: "Desserts, Ice Cream, Cakes",
    rating: 4.8,
    reviewCount: 1543,
    deliveryTime: "20-30 min",
    deliveryFee: 0,
    priceIndicator: "₹₹",
    imageUrl: "https://images.unsplash.com/photo-1464349153735-7db50ed83c84?w=600&h=400&fit=crop&auto=format",
    tags: ["Desserts"],
    offer: "Buy 2 Get 1 Free on cakes",
    category: "desserts",
  },
];

// ─── Popular Dishes ───────────────────────────────────────────────────────────

export const popularDishes: Dish[] = [
  {
    id: "d1",
    name: "Butter Chicken",
    description: "Tender chicken in a rich, creamy tomato-cashew sauce, slow-cooked to perfection",
    price: 349,
    rating: 4.8,
    reviewCount: 1203,
    imageUrl: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400&h=400&fit=crop&auto=format",
    category: "indian",
    restaurantName: "The Spice Route",
    isVeg: false,
    isBestseller: true,
  },
  {
    id: "d2",
    name: "Margherita Pizza",
    description: "Classic Neapolitan pizza with San Marzano tomatoes, fresh mozzarella and basil",
    price: 299,
    rating: 4.6,
    reviewCount: 876,
    imageUrl: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=400&h=400&fit=crop&auto=format",
    category: "pizza",
    restaurantName: "Pizza Paradiso",
    isVeg: true,
    isBestseller: true,
  },
  {
    id: "d3",
    name: "Smash Burger",
    description: "Double smashed beef patty, American cheese, pickles, special sauce on brioche bun",
    price: 249,
    rating: 4.5,
    reviewCount: 643,
    imageUrl: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&h=400&fit=crop&auto=format",
    category: "burgers",
    restaurantName: "Burger Barn",
    isVeg: false,
    isSpicy: false,
  },
  {
    id: "d4",
    name: "Chicken Biryani",
    description: "Aromatic long-grain basmati rice layered with spiced chicken, caramelised onions and saffron",
    price: 299,
    rating: 4.9,
    reviewCount: 2104,
    imageUrl: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400&h=400&fit=crop&auto=format",
    category: "biryani",
    restaurantName: "The Spice Route",
    isVeg: false,
    isBestseller: true,
    isSpicy: true,
  },
  {
    id: "d5",
    name: "Kung Pao Chicken",
    description: "Stir-fried chicken with peanuts, dried chillies, and Sichuan pepper in a savoury sauce",
    price: 319,
    rating: 4.4,
    reviewCount: 512,
    imageUrl: "https://images.unsplash.com/photo-1525755662778-989d0524087e?w=400&h=400&fit=crop&auto=format",
    category: "chinese",
    restaurantName: "Dragon Palace",
    isVeg: false,
    isSpicy: true,
  },
  {
    id: "d6",
    name: "Belgian Waffle",
    description: "Crispy golden waffle with fresh strawberries, whipped cream and chocolate drizzle",
    price: 199,
    rating: 4.7,
    reviewCount: 789,
    imageUrl: "https://images.unsplash.com/photo-1562376552-0d160a2f238d?w=400&h=400&fit=crop&auto=format",
    category: "desserts",
    restaurantName: "Sweet Surrender",
    isVeg: true,
    isBestseller: true,
  },
  {
    id: "d7",
    name: "Acai Power Bowl",
    description: "Blended acai with banana, topped with granola, fresh berries and honey drizzle",
    price: 279,
    rating: 4.5,
    reviewCount: 334,
    imageUrl: "https://images.unsplash.com/photo-1546039907-7fa05f864c02?w=400&h=400&fit=crop&auto=format",
    category: "healthy",
    restaurantName: "Green Bowl",
    isVeg: true,
  },
  {
    id: "d8",
    name: "Cold Brew Latte",
    description: "Smooth slow-steeped cold brew topped with oat milk and a hint of vanilla",
    price: 149,
    rating: 4.6,
    reviewCount: 921,
    imageUrl: "https://images.unsplash.com/photo-1517959105821-eaf2591984ca?w=400&h=400&fit=crop&auto=format",
    category: "beverages",
    restaurantName: "Green Bowl",
    isVeg: true,
  },
];
