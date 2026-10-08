import { Outlet } from "react-router-dom";

function Layout() {
  return (
    <div>
      <h1>Layout page</h1>
      <div className="">
        <Outlet />
      </div>
    </div>
  );
}

export default Layout;
