// Layout.tsx
import { ReactNode } from 'react';
import Sidebar from './Sidebar';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      {/* ml-0 on mobile, ml-64 on desktop. 
          pb-20 on mobile to avoid content being covered by bottom nav 
      */}
      <main className="flex-1 p-4 md:p-8 md:ml-64 bg-gray-50 pb-20 md:pb-8">
        {children}
      </main>
    </div>
  );
}