'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Layout from '@/components/layout/Layout';
import { 
  FiDollarSign, 
  FiCreditCard, 
  FiTrendingUp, 
  FiTrendingDown,
  FiCalendar,
  FiUser,
  FiRefreshCw,
  FiAlertCircle
} from 'react-icons/fi';

interface Debt {
  id: string;
  amount: number | string; // Allow both string and number from API
  description: string;
  reason: string;
  is_paid: boolean;
  created_at: string;
  lender_name: string;
  borrower_name: string;
  lender_id: string;
  borrower_id: string;
}

interface Summary {
  totalOwed: number;
  totalOwing: number;
  netBalance: number;
}

// Helper function to safely convert amount to number
const getAmountAsNumber = (amount: number | string): number => {
  if (typeof amount === 'number') return amount;
  if (typeof amount === 'string') {
    const parsed = parseFloat(amount);
    return isNaN(parsed) ? 0 : parsed;
  }
  return 0;
};

// Helper function to format currency
const formatCurrency = (amount: number | string): string => {
  const num = getAmountAsNumber(amount);
  return `$${num.toFixed(2)}`;
};

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [debts, setDebts] = useState<Debt[]>([]);
  const [summary, setSummary] = useState<Summary>({ 
    totalOwed: 0, 
    totalOwing: 0, 
    netBalance: 0 
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin');
    } else if (status === 'authenticated') {
      fetchDashboardData();
    }
  }, [status, router]);

  const fetchDashboardData = async (showLoading = true) => {
    try {
      if (showLoading) {
        setIsLoading(true);
      } else {
        setRefreshing(true);
      }
      setError('');

      const response = await fetch('/api/debts', {
        credentials: 'include', // Ensure cookies are sent
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Please sign in again');
        }
        throw new Error(`Failed to load data: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.success) {
        // Ensure amounts are numbers
        const processedDebts = (data.debts?.slice(0, 5) || []).map((debt: Debt) => ({
          ...debt,
          amount: getAmountAsNumber(debt.amount),
        }));
        
        setDebts(processedDebts);
        setSummary(data.summary || { totalOwed: 0, totalOwing: 0, netBalance: 0 });
      } else {
        throw new Error(data.error || 'Failed to load dashboard data');
      }
    } catch (error: any) {
      console.error('Error fetching dashboard data:', error);
      setError(error.message || 'Failed to load dashboard data');
      
      // Set empty data on error
      setDebts([]);
      setSummary({ totalOwed: 0, totalOwing: 0, netBalance: 0 });
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    fetchDashboardData(false);
  };

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch (error) {
      return 'Invalid date';
    }
  };

  const getDebtStatusColor = (isPaid: boolean) => {
    return isPaid ? 'text-green-800 bg-green-100' : 'text-yellow-800 bg-yellow-100';
  };

  const getDebtStatusText = (isPaid: boolean) => {
    return isPaid ? 'Paid' : 'Pending';
  };

  if (status === 'loading' || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <div className="text-xl text-gray-600">Loading your dashboard...</div>
        </div>
      </div>
    );
  }

  if (status === 'unauthenticated') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <FiAlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <div className="text-xl text-gray-600">Please sign in to view your dashboard</div>
          <button
            onClick={() => router.push('/auth/signin')}
            className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Go to Sign In
          </button>
        </div>
      </div>
    );
  }

  const userName = session?.user?.full_name  || session?.user?.name || 'User';
  const userEmail = session?.user?.email || 'No email';
  const userId = session?.user?.id || '';

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-800">
                Welcome back, {userName}!
              </h1>
              <p className="text-gray-600 mt-2">
                Email: {userEmail} {session?.user?.username && `| Username: @${session.user.username}`}
              </p>
            </div>
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="flex items-center justify-center space-x-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-medium hover:from-blue-700 hover:to-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed self-start sm:self-center"
            >
              <FiRefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center text-red-700">
              <FiAlertCircle className="w-5 h-5 mr-2 flex-shrink-0" />
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 shadow-md hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-800 font-semibold">People Owe You</p>
                <h3 className="text-3xl font-bold text-green-900 mt-2">
                  {formatCurrency(summary.totalOwed)}
                </h3>
                <p className="text-green-700 text-sm mt-2">
                  Total amount others owe you
                </p>
              </div>
              <div className="p-3 bg-green-200 rounded-full">
                <FiTrendingUp className="w-8 h-8 text-green-700" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-xl p-6 shadow-md hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-red-800 font-semibold">You Owe</p>
                <h3 className="text-3xl font-bold text-red-900 mt-2">
                  {formatCurrency(summary.totalOwing)}
                </h3>
                <p className="text-red-700 text-sm mt-2">
                  Total amount you owe others
                </p>
              </div>
              <div className="p-3 bg-red-200 rounded-full">
                <FiTrendingDown className="w-8 h-8 text-red-700" />
              </div>
            </div>
          </div>

          <div className={`bg-gradient-to-br rounded-xl p-6 shadow-md hover:shadow-lg transition-shadow ${
            summary.netBalance >= 0 
              ? 'from-blue-50 to-blue-100' 
              : 'from-orange-50 to-orange-100'
          }`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={summary.netBalance >= 0 ? 'text-blue-800 font-semibold' : 'text-orange-800 font-semibold'}>
                  Net Balance
                </p>
                <h3 className={`text-3xl font-bold mt-2 ${
                  summary.netBalance >= 0 ? 'text-blue-900' : 'text-orange-900'
                }`}>
                  {formatCurrency(Math.abs(summary.netBalance))}
                </h3>
                <p className={`text-sm mt-2 ${summary.netBalance >= 0 ? 'text-blue-700' : 'text-orange-700'}`}>
                  {summary.netBalance >= 0 ? 'You are owed overall' : 'You owe overall'}
                </p>
              </div>
              <div className={`p-3 rounded-full ${
                summary.netBalance >= 0 ? 'bg-blue-200' : 'bg-orange-200'
              }`}>
                <FiDollarSign className={`w-8 h-8 ${
                  summary.netBalance >= 0 ? 'text-blue-700' : 'text-orange-700'
                }`} />
              </div>
            </div>
          </div>
        </div>

        {/* Recent Debts */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
            <div>
              <h2 className="text-xl font-bold text-gray-800">Recent Transactions</h2>
              <p className="text-gray-600 text-sm mt-1">
                Showing {debts.length} most recent transactions
              </p>
            </div>
            <button 
              onClick={() => router.push('/friends')}
              className="flex items-center space-x-2 text-blue-600 hover:text-blue-700 font-medium self-start sm:self-center"
            >
              <span>View All Friends</span>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          {debts.length === 0 ? (
            <div className="text-center py-12">
              <FiCreditCard className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No transactions yet</h3>
              <p className="text-gray-600 mb-6 max-w-md mx-auto">
                Start tracking expenses with your friends. Add a friend and create your first transaction.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button 
                  onClick={() => router.push('/friends')}
                  className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-medium hover:from-blue-700 hover:to-indigo-700 transition-all"
                >
                  Go to Friends
                </button>
                <button 
                  onClick={() => router.push('/requests')}
                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
                >
                  Find Friends
                </button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-full divide-y divide-gray-200">
                <thead>
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Description
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      With
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {debts.map((debt) => {
                    const amount = getAmountAsNumber(debt.amount);
                    const isLender = debt.lender_id === userId;
                    const otherPerson = isLender ? debt.borrower_name : debt.lender_name;
                    
                    return (
                      <tr 
                        key={debt.id} 
                        className="hover:bg-gray-50 transition-colors cursor-pointer"
                        onClick={() => router.push(`/friends/${isLender ? debt.borrower_id : debt.lender_id}`)}
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="font-medium text-gray-900">{debt.description}</div>
                            <div className="text-sm text-gray-500">{debt.reason}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className={`font-bold ${isLender ? 'text-green-600' : 'text-red-600'}`}>
                            {isLender ? '+' : '-'}{formatCurrency(amount)}
                          </div>
                          <div className="text-xs text-gray-500 mt-1">
                            {isLender ? 'They owe you' : 'You owe them'}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="flex-shrink-0 h-8 w-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center mr-3">
                              <span className="text-white font-medium text-sm">
                                {otherPerson?.charAt(0) || 'F'}
                              </span>
                            </div>
                            <div className="text-sm font-medium text-gray-900">
                              {otherPerson}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center text-sm text-gray-900">
                            <FiCalendar className="w-4 h-4 text-gray-400 mr-2" />
                            {formatDate(debt.created_at)}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getDebtStatusColor(debt.is_paid)}`}>
                            {debt.is_paid && (
                              <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                            )}
                            {getDebtStatusText(debt.is_paid)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              
              {debts.length > 0 && (
                <div className="mt-6 pt-6 border-t border-gray-200 flex justify-between items-center">
                  <p className="text-sm text-gray-600">
                    Click on any transaction to view details with that friend
                  </p>
                  <button 
                    onClick={() => router.push('/friends')}
                    className="text-blue-600 hover:text-blue-700 font-medium text-sm"
                  >
                    View all transactions →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Quick Stats Footer */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg mr-3">
                <FiUser className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Active Friends</p>
                <p className="text-lg font-semibold text-gray-900">--</p>
              </div>
            </div>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg mr-3">
                <FiCreditCard className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Pending Transactions</p>
                <p className="text-lg font-semibold text-gray-900">
                  {debts.filter(d => !d.is_paid).length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg mr-3">
                <FiDollarSign className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Activity</p>
                <p className="text-lg font-semibold text-gray-900">
                  {formatCurrency(debts.reduce((sum, debt) => sum + getAmountAsNumber(debt.amount), 0))}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}