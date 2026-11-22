import { Outlet } from "react-router-dom";
import Navbar from "../components/layout/Navbar";

function Layout() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar app />
      <div className="mx-auto max-w-6xl px-6 py-10 md:px-10">
        <Outlet />
      </div>
    </div>
  );
}

export default Layout;
