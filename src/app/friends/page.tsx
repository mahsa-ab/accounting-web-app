'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Layout from '@/components/layout/Layout';
import { FiUser, FiPlus, FiChevronRight } from 'react-icons/fi';

interface Friend {
  id: string;
  username: string;
  full_name: string;
  email: string;
  created_at: string;
}

export default function FriendsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [friends, setFriends] = useState<Friend[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin');
    } else if (status === 'authenticated') {
      fetchFriends();
    }
  }, [status, router]);

  const fetchFriends = async () => {
    try {
      const response = await fetch('/api/friends');
      const data = await response.json();
      
      if (response.ok) {
        setFriends(data.friends);
      }
    } catch (error) {
      console.error('Error fetching friends:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (status === 'loading' || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">My Friends</h1>
            <p className="text-gray-600 mt-2">Manage your friends and debts</p>
          </div>
          <Link
            href="/requests"
            className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all flex items-center space-x-2"
          >
            <FiPlus className="w-5 h-5" />
            <span>Add Friend</span>
          </Link>
        </div>

        {friends.length === 0 ? (
          <div className="bg-white rounded-xl shadow-md p-8 text-center">
            <FiUser className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-800 mb-2">No friends yet</h3>
            <p className="text-gray-600 mb-6">Add friends to start tracking debts</p>
            <Link
              href="/requests"
              className="inline-block bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all"
            >
              Find Friends
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {friends.map((friend) => (
              <div key={friend.id} className="bg-white rounded-xl shadow-md p-6 hover:shadow-lg transition-shadow">
                <div className="flex items-center space-x-4 mb-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center">
                    <span className="text-white font-bold text-lg">
                      {friend.full_name?.charAt(0) || friend.username?.charAt(0)}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800">{friend.full_name}</h3>
                    <p className="text-gray-500 text-sm">@{friend.username}</p>
                  </div>
                </div>
                <p className="text-gray-600 text-sm mb-6">{friend.email}</p>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">
                    Friends since {new Date(friend.created_at).toLocaleDateString()}
                  </span>
                  <Link
                    href={`/friends/${friend.id}`}
                    className="flex items-center space-x-1 text-blue-600 hover:text-blue-700 font-medium"
                  >
                    <span>View Account</span>
                    <FiChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}