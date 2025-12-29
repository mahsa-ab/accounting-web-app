'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import Layout from '@/components/layout/Layout';
import { 
  FiDollarSign, 
  FiCalendar, 
  FiCheckCircle, 
  FiPlus,
  FiChevronLeft
} from 'react-icons/fi';
import Link from 'next/link';

interface Debt {
  id: string;
  amount: number;
  description: string;
  reason: string;
  is_paid: boolean;
  created_at: string;
  lender_name: string;
  borrower_name: string;
  lender_id: string;
  borrower_id: string;
}

interface FriendInfo {
  id: string;
  username: string;
  full_name: string;
}

interface Summary {
  totalOwed: number;
  totalOwing: number;
  netBalance: number;
}

export default function FriendDetailPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const params = useParams();
  const friendId = params.friendId as string;
  
  const [debts, setDebts] = useState<Debt[]>([]);
  const [friendInfo, setFriendInfo] = useState<FriendInfo | null>(null);
  const [summary, setSummary] = useState<Summary>({ 
    totalOwed: 0, 
    totalOwing: 0, 
    netBalance: 0 
  });
  const [isLoading, setIsLoading] = useState(true);
  const [showAddDebt, setShowAddDebt] = useState(false);
  const [newDebt, setNewDebt] = useState({
    amount: '',
    description: '',
    reason: '',
    isLender: true
  });

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin');
    } else if (status === 'authenticated') {
      fetchFriendData();
    }
  }, [status, router, friendId]);

  const fetchFriendData = async () => {
    try {
      // Fetch debts with this friend
      const debtsResponse = await fetch(`/api/debts?friendId=${friendId}`);
      const debtsData = await debtsResponse.json();
      
      if (debtsResponse.ok) {
        setDebts(debtsData.debts);
        setSummary(debtsData.summary);
      }

      // Fetch friend info (in a real app, you'd have an API for this)
      // For now, we'll extract from debts
      if (debtsData.debts.length > 0) {
        const debt = debtsData.debts[0];
        const friend = debt.lender_id === friendId ? 
          { 
            id: debt.lender_id, 
            username: debt.lender_name,
            full_name: debt.lender_name // Add this
          } : 
          { 
            id: debt.borrower_id, 
            username: debt.borrower_name,
            full_name: debt.borrower_name // Add this
          };
        setFriendInfo(friend);
      }
    } catch (error) {
      console.error('Error fetching friend data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMarkAsPaid = async (debtId: string) => {
    try {
      await fetch('/api/debts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ debtId })
      });
      fetchFriendData(); // Refresh data
    } catch (error) {
      console.error('Error marking debt as paid:', error);
    }
  };

  const handlePayAll = async () => {
    try {
      await fetch('/api/debts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAll: true, friendId })
      });
      fetchFriendData(); // Refresh data
    } catch (error) {
      console.error('Error paying all debts:', error);
    }
  };

  const handleAddDebt = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch('/api/debts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          friendId,
          amount: parseFloat(newDebt.amount),
          description: newDebt.description,
          reason: newDebt.reason,
          isLender: newDebt.isLender
        })
      });
      
      setNewDebt({ amount: '', description: '', reason: '', isLender: true });
      setShowAddDebt(false);
      fetchFriendData(); // Refresh data
    } catch (error) {
      console.error('Error adding debt:', error);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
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
          <Link 
            href="/friends" 
            className="inline-flex items-center text-blue-600 hover:text-blue-700 mb-4"
          >
            <FiChevronLeft className="w-5 h-5 mr-1" />
            Back to Friends
          </Link>
          
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-800">
                Account with {friendInfo?.username || 'Friend'}
              </h1>
              <p className="text-gray-600 mt-2">Track all debts and settlements</p>
            </div>
            <button
              onClick={() => setShowAddDebt(true)}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all flex items-center space-x-2"
            >
              <FiPlus className="w-5 h-5" />
              <span>Add Debt</span>
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-800 font-semibold">They Owe You</p>
                <h3 className="text-3xl font-bold text-green-900 mt-2">
                  ${summary.totalOwed.toFixed(2)}
                </h3>
              </div>
              <FiDollarSign className="w-10 h-10 text-green-600" />
            </div>
          </div>

          <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-xl p-6 shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-red-800 font-semibold">You Owe Them</p>
                <h3 className="text-3xl font-bold text-red-900 mt-2">
                  ${summary.totalOwing.toFixed(2)}
                </h3>
              </div>
              <FiDollarSign className="w-10 h-10 text-red-600" />
            </div>
          </div>

          <div className={`bg-gradient-to-br rounded-xl p-6 shadow-md ${
            summary.netBalance >= 0 
              ? 'from-blue-50 to-blue-100' 
              : 'from-orange-50 to-orange-100'
          }`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={summary.netBalance >= 0 ? 'text-blue-800' : 'text-orange-800'}>
                  Net Balance
                </p>
                <h3 className={`text-3xl font-bold mt-2 ${
                  summary.netBalance >= 0 ? 'text-blue-900' : 'text-orange-900'
                }`}>
                  ${Math.abs(summary.netBalance).toFixed(2)}
                </h3>
                <p className="text-sm mt-2">
                  {summary.netBalance >= 0 
                    ? `${friendInfo?.username} owes you` 
                    : `You owe ${friendInfo?.username}`}
                </p>
              </div>
              {summary.netBalance !== 0 && (
                <button
                  onClick={handlePayAll}
                  className="bg-white text-blue-600 px-4 py-2 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
                >
                  Settle All
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Add Debt Modal */}
        {showAddDebt && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl p-6 w-full max-w-md">
              <h3 className="text-xl font-bold text-gray-800 mb-4">Add New Debt</h3>
              <form onSubmit={handleAddDebt} className="space-y-4">
                <div>
                  <label className="block text-gray-700 mb-2">Amount ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newDebt.amount}
                    onChange={(e) => setNewDebt({...newDebt, amount: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                    placeholder="0.00"
                    required
                  />
                </div>
                <div>
                  <label className="block text-gray-700 mb-2">Description</label>
                  <input
                    type="text"
                    value={newDebt.description}
                    onChange={(e) => setNewDebt({...newDebt, description: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                    placeholder="e.g., Dinner at restaurant"
                    required
                  />
                </div>
                <div>
                  <label className="block text-gray-700 mb-2">Reason/Category</label>
                  <input
                    type="text"
                    value={newDebt.reason}
                    onChange={(e) => setNewDebt({...newDebt, reason: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                    placeholder="e.g., Food, Entertainment"
                    required
                  />
                </div>
                <div>
                  <label className="block text-gray-700 mb-2">Who owes who?</label>
                  <div className="flex space-x-4">
                    <label className="flex items-center">
                      <input
                        type="radio"
                        checked={newDebt.isLender}
                        onChange={() => setNewDebt({...newDebt, isLender: true})}
                        className="mr-2"
                      />
                      <span>They owe me</span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        checked={!newDebt.isLender}
                        onChange={() => setNewDebt({...newDebt, isLender: false})}
                        className="mr-2"
                      />
                      <span>I owe them</span>
                    </label>
                  </div>
                </div>
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowAddDebt(false)}
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-2 rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all"
                  >
                    Add Debt
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Debts List */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-6">Transaction History</h2>
          
          {debts.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <FiDollarSign className="w-12 h-12 mx-auto mb-4 text-gray-400" />
              <p>No transactions yet. Add your first debt!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {debts.map((debt) => (
                <div key={debt.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-semibold text-gray-800">{debt.description}</h4>
                      <p className="text-gray-500 text-sm mt-1">{debt.reason}</p>
                      <div className="flex items-center text-sm text-gray-500 mt-2">
                        <FiCalendar className="w-4 h-4 mr-1" />
                        {formatDate(debt.created_at)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`text-lg font-bold ${
                        debt.lender_id === session?.user?.id 
                          ? 'text-green-600' 
                          : 'text-red-600'
                      }`}>
                        {debt.lender_id === session?.user?.id ? '+' : '-'}${debt.amount}
                      </div>
                      <div className="text-sm text-gray-500 mt-1">
                        {debt.lender_id === session?.user?.id 
                          ? `${friendInfo?.username} owes you` 
                          : `You owe ${friendInfo?.username}`}
                      </div>
                      <div className="mt-3">
                        {debt.is_paid ? (
                          <span className="inline-flex items-center text-green-600 bg-green-100 px-3 py-1 rounded-full text-sm">
                            <FiCheckCircle className="w-4 h-4 mr-1" />
                            Paid
                          </span>
                        ) : (
                          <button
                            onClick={() => handleMarkAsPaid(debt.id)}
                            className="text-blue-600 hover:text-blue-700 font-medium text-sm"
                          >
                            Mark as Paid
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}