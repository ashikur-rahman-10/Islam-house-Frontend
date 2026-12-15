import { FaBookOpen, FaLaptop, FaMoneyBillWave, FaPills, FaShieldAlt, FaShoppingBag, FaStar, FaTag, FaTruck, FaUndo } from "react-icons/fa";

// picture used for products without a photo, category tiles and the banner, chosen by the shop type
export const presetIcon = (preset) => ({ books: FaBookOpen, pharmacy: FaPills, computer: FaLaptop }[preset] || FaShoppingBag);

export const featureIcon = (name) => ({ cod: FaMoneyBillWave, shield: FaShieldAlt, truck: FaTruck, return: FaUndo, tag: FaTag, star: FaStar }[name] || FaStar);
