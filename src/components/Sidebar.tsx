import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { LayoutDashboard, Users, ShoppingCart, Tag, Receipt, WalletCards, FileBarChart, LogOut, Menu, X } from "lucide-react";
import { cn } from "../lib/utils";

export default function Sidebar({ role }: { role: string | null }) {
  const { logout } = useAuth();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  const links = [
    { name: "Dashboard", path: "/", icon: LayoutDashboard, roles: ["admin"] },
    { name: "Customers", path: "/customers", icon: Users, roles: ["admin", "staff"] },
    { name: "Orders", path: "/orders", icon: ShoppingCart, roles: ["admin", "staff"] },
    { name: "Ready Sales", path: "/ready-sales", icon: Tag, roles: ["admin", "staff"] },
    { name: "Purchase", path: "/purchases", icon: WalletCards, roles: ["admin"] },
    { name: "Expenses", path: "/expenses", icon: Receipt, roles: ["admin"] },
    { name: "Reports", path: "/reports", icon: FileBarChart, roles: ["admin"] },
    { name: "Users", path: "/users", icon: Users, roles: ["admin"] },
  ];

  const filteredLinks = links.filter(link => !role || link.roles.includes(role));

  const toggleSidebar = () => setIsOpen(!isOpen);

  return (
    <>
      <button 
        onClick={toggleSidebar}
        className="md:hidden fixed top-4 left-4 z-50 p-2 bg-[#3D2B1F] text-white rounded-md shadow-md"
      >
        {isOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {isOpen && (
        <div 
          className="md:hidden fixed inset-0 bg-black/50 z-40" 
          onClick={toggleSidebar}
        />
      )}

      <div className={cn(
        "fixed md:static inset-y-0 left-0 z-40 w-64 bg-[#3D2B1F] flex flex-col transition-transform duration-300 md:translate-x-0 h-full flex-shrink-0",
        isOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-6 flex items-center space-x-3">
          <div className="w-8 h-8 rounded bg-orange-200 flex items-center justify-center">
            <span className="text-orange-900 font-bold text-lg">M</span>
          </div>
          <h1 className="text-white font-bold text-lg tracking-tight">Mashoor <span className="text-orange-200 font-normal capitalize">{role || ''}</span></h1>
        </div>
        
        <nav className="flex-1 px-4 py-2 space-y-1 overflow-y-auto">
          {filteredLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              onClick={() => setIsOpen(false)}
              className={cn(
                "flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-all duration-200",
                location.pathname === link.path 
                  ? "bg-[#5A4031] text-white border-r-4 border-[#B56B45]" 
                  : "text-gray-300 hover:bg-[#5A4031] border-r-4 border-transparent"
              )}
            >
              <link.icon className={cn("mr-3 h-5 w-5", location.pathname === link.path ? "text-white" : "text-gray-400")} />
              {link.name}
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-stone-700">
          <div className="flex items-center space-x-3 px-4 py-2 mb-2">
            <div className="w-8 h-8 rounded-full bg-stone-500 flex items-center justify-center text-xs text-white uppercase">{role?.slice(0, 2) || 'U'}</div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">User</p>
              <p className="text-xs text-stone-400 truncate capitalize">{role} Account</p>
            </div>
          </div>
          <button
            onClick={() => {
              logout();
            }}
            className="flex items-center w-full px-4 py-2 text-sm font-medium text-stone-400 hover:text-white transition-colors"
          >
            <LogOut className="mr-3 h-5 w-5 text-stone-400 hover:text-white" />
            Logout
          </button>
        </div>
      </div>
    </>
  );
}
