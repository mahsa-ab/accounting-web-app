'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  FiHome, 
  FiUsers, 
  FiBell, 
  FiLogOut,
  FiUser 
} from 'react-icons/fi';
import { signOut } from 'next-auth/react';

const menuItems = [
  { name: 'Dashboard', href: '/dashboard', icon: FiHome },
  { name: 'Friends', href: '/friends', icon: FiUsers },
  { name: 'My Requests', href: '/requests', icon: FiBell },
];

export default function Sidebar() {
  const pathname = usePathname();

  const handleSignOut = async () => {
    await signOut({ callbackUrl: '/' });
  };

  return (
    <div className="w-64 bg-gradient-to-b from-blue-600 to-blue-800 text-white h-screen fixed left-0 top-0 p-6">
      <div className="mb-10">
        <h1 className="text-2xl font-bold">💰 FriendAccounts</h1>
        <p className="text-blue-200 text-sm mt-2">Track debts between friends</p>
      </div>

      <nav className="space-y-2">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || 
                         (item.href === '/dashboard' && pathname === '/');
          
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all ${
                isActive 
                  ? 'bg-white text-blue-600 shadow-lg' 
                  : 'hover:bg-blue-500 hover:bg-opacity-50'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="font-medium">{item.name}</span>
            </Link>
          );
        })}
      </nav>

      <div className="absolute bottom-6 left-6 right-6">
        <button
          onClick={handleSignOut}
          className="flex items-center space-x-3 w-full px-4 py-3 rounded-lg bg-red-500 hover:bg-red-600 transition-colors"
        >
          <FiLogOut className="w-5 h-5" />
          <span className="font-medium">Sign Out</span>
        </button>
      </div>
    </div>
  );
}