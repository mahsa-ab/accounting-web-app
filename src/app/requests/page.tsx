'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/layout/Layout';
import { FiSearch, FiUserPlus, FiCheck, FiX, FiClock } from 'react-icons/fi';

interface FriendRequest {
  id: string;
  sender_id: string;
  receiver_id: string;
  status: string;
  created_at: string;
  sender_name?: string;
  receiver_name?: string;
  full_name?: string;
}

export default function RequestsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [searchUsername, setSearchUsername] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [sentRequests, setSentRequests] = useState<FriendRequest[]>([]);
  const [receivedRequests, setReceivedRequests] = useState<FriendRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin');
    } else if (status === 'authenticated') {
      fetchRequests();
    }
  }, [status, router]);

  const fetchRequests = async () => {
    try {
      const response = await fetch('/api/requests');
      const data = await response.json();
      
      if (response.ok) {
        setSentRequests(data.sent);
        setReceivedRequests(data.received);
      }
    } catch (error) {
      console.error('Error fetching requests:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchUsername.trim()) return;

    try {
      // In a real app, you'd have an API endpoint for searching users
      // For now, we'll simulate with a placeholder
      const response = await fetch(`/api/users/search?q=${searchUsername}`);
      const data = await response.json();
      
      if (response.ok) {
        setSearchResults(data.users);
      }
    } catch (error) {
      console.error('Error searching users:', error);
    }
  };

  const handleSendRequest = async (receiverUsername: string) => {
    try {
      const response = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ receiverUsername })
      });

      if (response.ok) {
        setSearchUsername('');
        setSearchResults([]);
        fetchRequests(); // Refresh requests
      }
    } catch (error) {
      console.error('Error sending request:', error);
    }
  };

  const handleRespondToRequest = async (requestId: string, status: 'accepted' | 'rejected') => {
    try {
      await fetch('/api/requests', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId, status })
      });
      fetchRequests(); // Refresh requests
    } catch (error) {
      console.error('Error responding to request:', error);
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
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800">Friend Requests</h1>
          <p className="text-gray-600 mt-2">Manage your friend requests</p>
        </div>

        {/* Search Section */}
        <div className="bg-white rounded-xl shadow-md p-6 mb-8">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Find Friends</h2>
          <form onSubmit={handleSearch} className="flex space-x-3">
            <div className="flex-1 relative">
              <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchUsername}
                onChange={(e) => setSearchUsername(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                placeholder="Enter username to search"
              />
            </div>
            <button
              type="submit"
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all"
            >
              Search
            </button>
          </form>

          {searchResults.length > 0 && (
            <div className="mt-6 space-y-3">
              <h3 className="font-semibold text-gray-800">Search Results</h3>
              {searchResults.map((user) => (
                <div key={user.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                  <div>
                    <h4 className="font-medium text-gray-800">{user.full_name}</h4>
                    <p className="text-gray-500 text-sm">@{user.username}</p>
                  </div>
                  <button
                    onClick={() => handleSendRequest(user.username)}
                    className="flex items-center space-x-2 text-blue-600 hover:text-blue-700 font-medium"
                  >
                    <FiUserPlus className="w-5 h-5" />
                    <span>Send Request</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Received Requests */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">Received Requests</h2>
            
            {receivedRequests.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <FiUserPlus className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                <p>No pending requests</p>
              </div>
            ) : (
              <div className="space-y-4">
                {receivedRequests.map((request) => (
                  <div key={request.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h4 className="font-semibold text-gray-800">{request.full_name}</h4>
                        <p className="text-gray-500 text-sm">@{request.sender_name}</p>
                      </div>
                      <span className="flex items-center text-yellow-600 bg-yellow-100 px-3 py-1 rounded-full text-sm">
                        <FiClock className="w-4 h-4 mr-1" />
                        Pending
                      </span>
                    </div>
                    <div className="flex space-x-3">
                      <button
                        onClick={() => handleRespondToRequest(request.id, 'accepted')}
                        className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 text-white py-2 rounded-lg font-semibold hover:from-green-700 hover:to-emerald-700 transition-all flex items-center justify-center space-x-2"
                      >
                        <FiCheck className="w-5 h-5" />
                        <span>Accept</span>
                      </button>
                      <button
                        onClick={() => handleRespondToRequest(request.id, 'rejected')}
                        className="flex-1 bg-gradient-to-r from-red-600 to-pink-600 text-white py-2 rounded-lg font-semibold hover:from-red-700 hover:to-pink-700 transition-all flex items-center justify-center space-x-2"
                      >
                        <FiX className="w-5 h-5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sent Requests */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4">Sent Requests</h2>
            
            {sentRequests.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <FiClock className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                <p>No sent requests</p>
              </div>
            ) : (
              <div className="space-y-4">
                {sentRequests.map((request) => (
                  <div key={request.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h4 className="font-semibold text-gray-800">{request.full_name}</h4>
                        <p className="text-gray-500 text-sm">@{request.receiver_name}</p>
                      </div>
                      <span className="flex items-center text-blue-600 bg-blue-100 px-3 py-1 rounded-full text-sm">
                        <FiClock className="w-4 h-4 mr-1" />
                        Waiting
                      </span>
                    </div>
                    <p className="text-gray-500 text-sm">
                      Sent on {new Date(request.created_at).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}