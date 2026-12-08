import { Outlet } from "react-router-dom";
import Navbar from "../components/layout/Navbar";

function Layout() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar app />
      <div id="main-content" tabIndex="-1" className="mx-auto w-full max-w-6xl min-w-0 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
        <Outlet />
      </div>
    </div>
  );
}

export default Layout;
