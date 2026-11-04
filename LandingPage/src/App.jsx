import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import Home from "./pages/Home.jsx";
import Features from "./pages/Features.jsx";
import Industries from "./pages/Industries.jsx";
import Pricing from "./pages/Pricing.jsx";
import About from "./pages/About.jsx";
import Contact from "./pages/Contact.jsx";
import Register from "./pages/Register.jsx";
import NotFound from "./pages/NotFound.jsx";
import ComingSoonPamphlet from "./marketing/ComingSoonPamphlet.jsx";
import MarketingPamphlet from "./marketing/Pamphlet.jsx";

// Har page ka route yahan hai. Naya page = naya <Route> line.
export default function App() {
  return (
    <Routes>
      {/* Standalone Marketing Pamphlets for Print & PDF Save */}
      <Route path="/marketing" element={<ComingSoonPamphlet />} />
      <Route path="/pamphlet" element={<ComingSoonPamphlet />} />
      <Route path="/coming-soon" element={<ComingSoonPamphlet />} />
      <Route path="/marketing/coming-soon" element={<ComingSoonPamphlet />} />
      <Route path="/marketing/full" element={<MarketingPamphlet />} />
      <Route path="/pamphlet/full" element={<MarketingPamphlet />} />

      {/* Main Website Layout Pages */}
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/features" element={<Features />} />
        <Route path="/industries" element={<Industries />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
