import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { lazy, Suspense } from "react";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import SeoManager from "./components/SeoManager";
import { ThemeProvider } from "./contexts/ThemeContext";
import Bathrooms from "./pages/Bathrooms";
import Home from "./pages/Home";
import Kitchens from "./pages/Kitchens";
import Success from "./pages/Success";

const Gallery = lazy(() => import("./pages/Gallery"));
const Financing = lazy(() => import("./pages/Financing"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const Sunrooms = lazy(() => import("./pages/Sunrooms"));
const RoomAdditions = lazy(() => import("./pages/RoomAdditions"));
const Flooring = lazy(() => import("./pages/Flooring"));
function Router() {
  // make sure to consider if you need authentication for certain routes
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center bg-[#f8f5ef] p-6 text-[#1c1c19]" role="status"><span className="font-display text-3xl">Loading Regal Remodelers…</span></div>}>
      <Switch>
        <Route path={"/"} component={Home} />
        <Route path={"/kitchens"} component={Kitchens} />
        <Route path={"/bathrooms"} component={Bathrooms} />
        <Route path={"/sunrooms"} component={Sunrooms} />
        <Route path={"/room-additions"} component={RoomAdditions} />
        <Route path={"/flooring"} component={Flooring} />
        <Route path={"/gallery"} component={Gallery} />
        <Route path={"/financing"} component={Financing} />
        <Route path={"/privacy-policy"} component={PrivacyPolicy} />
        <Route path={"/success"} component={Success} />
        <Route path={"/404"} component={NotFound} />
        {/* Final fallback route */}
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

// NOTE: About Theme
// - First choose a default theme according to your design style (dark or light bg), than change color palette in index.css
//   to keep consistent foreground/background color across components
// - If you want to make theme switchable, pass `switchable` ThemeProvider and use `useTheme` hook

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="light"
        // switchable
      >
        <TooltipProvider>
          <Toaster />
          <SeoManager />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
