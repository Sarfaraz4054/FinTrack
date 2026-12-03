import {
  Briefcase, Building2, Car, Coins, Film, GraduationCap, HeartPulse, Home, Laptop,
  MoreHorizontal, Plane, Receipt, ShoppingBag, Tag, TrendingUp, Utensils,
} from "lucide-react";

// The backend stores icon NAMES as text; this maps a name to a React icon.
const ICONS = {
  briefcase: Briefcase,
  laptop: Laptop,
  building: Building2,
  "trending-up": TrendingUp,
  coins: Coins,
  utensils: Utensils,
  car: Car,
  "shopping-bag": ShoppingBag,
  receipt: Receipt,
  film: Film,
  "heart-pulse": HeartPulse,
  "graduation-cap": GraduationCap,
  home: Home,
  plane: Plane,
  "more-horizontal": MoreHorizontal,
  tag: Tag,
};

export const getIcon = (name) => ICONS[name] || Tag;
