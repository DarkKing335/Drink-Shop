import React from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

const AdminSidebar = () => {
  const { user } = useAuth();

  const menuItems = [
    {
      path: "/admin",
      label: "Tổng quan",
      icon: "dashboard",
      roles: ["Admin", "Manager", "Staff"], // All admin roles
    },
    {
      path: "/admin/orders",
      label: "Đơn hàng",
      icon: "shopping_bag",
      roles: ["Admin", "Manager", "Staff"], // All admin roles
    },
    {
      path: "/admin/products",
      label: "Sản phẩm",
      icon: "inventory_2",
      roles: ["Admin", "Manager", "Staff"], // All admin roles - full access
    },
    {
      path: "/admin/customers",
      label: "Khách hàng",
      icon: "group",
      roles: ["Admin", "Manager"], // Admin + Manager only
    },
    {
      path: "/admin/discounts",
      label: "Mã giảm giá",
      icon: "local_offer",
      roles: ["Admin", "Manager"], // Admin + Manager only
    },
    {
      path: "/admin/statistics",
      label: "Thống kê",
      icon: "bar_chart",
      roles: ["Admin", "Manager"], // Admin + Manager only
    },
    {
      path: "/admin/accounts",
      label: "Tài khoản Admin",
      icon: "manage_accounts",
      roles: ["Admin"], // Admin only
    },
    {
      path: "/admin/settings",
      label: "Cài đặt",
      icon: "settings",
      roles: ["Admin"], // Admin only
    },
  ];

  // Filter menu items based on user role
  const visibleMenuItems = menuItems.filter(item => 
    item.roles.includes(user?.role)
  );

  return (
    <aside className="w-64 bg-white border-r border-gray-200 min-h-screen flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <div className="text-primary">
            <span className="material-symbols-outlined !text-3xl">
              local_bar
            </span>
          </div>
          <h1 className="text-xl font-bold text-[#0e1b13]">Drinkify</h1>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 p-4">
        <ul className="space-y-1">
          {visibleMenuItems.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                end={item.path === "/admin"}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                  }`
                }
              >
                <span className="material-symbols-outlined !text-xl">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
};

export default AdminSidebar;
