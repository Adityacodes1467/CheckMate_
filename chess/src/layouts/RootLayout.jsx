import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import ScrollToTop from "../components/ScrollToTop";
import { LoadingState } from "../components/FetchStates";

// The layout shared by every page: Navbar and Footer stay on screen,
// and <Outlet /> is replaced by the page that matches the URL (see App.jsx).
function RootLayout() {
    return (
        <div className="site">
            <ScrollToTop />

            <Navbar />

            <main className="site-main">
                {/* Pages are lazy-loaded: this fallback shows while a page's code downloads */}
                <Suspense fallback={<LoadingState label="Loading page…" />}>
                    <Outlet />
                </Suspense>
            </main>

            <Footer />
        </div>
    );
}

export default RootLayout;
