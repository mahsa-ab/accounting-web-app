// Sidebar.tsx
'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FiHome, FiUsers, FiBell, FiLogOut } from 'react-icons/fi';
import { signOut } from 'next-auth/react';

const menuItems = [
  { name: 'Dashboard', href: '/dashboard', icon: FiHome },
  { name: 'Friends', href: '/friends', icon: FiUsers },
  { name: 'My Requests', href: '/requests', icon: FiBell },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <>
      {/* Desktop Sidebar - Hidden on mobile, visible on md+ */}
      <aside className="hidden md:flex flex-col w-64 bg-gradient-to-b from-blue-600 to-blue-800 text-white h-screen fixed left-0 top-0 p-6">
        <div className="mb-10">
          <h1 className="text-2xl font-bold">💰 FriendAccounts</h1>
          <p className="text-blue-200 text-sm mt-2">Track debts between friends</p>
        </div>
        
        <nav className="space-y-2 flex-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link key={item.name} href={item.href} className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all ${isActive ? 'bg-white text-blue-600 shadow-lg' : 'hover:bg-blue-500 hover:bg-opacity-50'}`}>
                <Icon className="w-5 h-5" />
                <span className="font-medium">{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <button onClick={() => signOut({ callbackUrl: '/' })} className="flex items-center space-x-3 w-full px-4 py-3 rounded-lg bg-red-500 hover:bg-red-600 mt-auto">
          <FiLogOut className="w-5 h-5" />
          <span className="font-medium">Sign Out</span>
        </button>
      </aside>

      {/* Mobile Bottom Navigation - Visible only on mobile */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-6 py-3 flex justify-around items-center z-50">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link key={item.name} href={item.href} className={`flex flex-col items-center ${isActive ? 'text-blue-600' : 'text-gray-500'}`}>
              <Icon className="w-6 h-6" />
              <span className="text-[10px] mt-1">{item.name}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}