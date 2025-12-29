import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(request: Request) {
  try {
    console.log('🔍 GET /api/users/search called');
    
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get search query from URL
    const { searchParams } = new URL(request.url);
    const searchQuery = searchParams.get('q');
    
    console.log('📊 Search query:', searchQuery);
    console.log('📊 Current user ID:', session.user.id);

    if (!searchQuery || searchQuery.trim().length < 2) {
      return NextResponse.json({ 
        success: true,
        users: [],
        message: 'Search query must be at least 2 characters'
      });
    }

    // Search for users (excluding current user and existing friends)
    const searchTerm = `%${searchQuery}%`;
    
    const result = await query(
      `SELECT 
        u.id,
        u.username,
        u.full_name,
        u.email,
        u.created_at,
        -- Check if already friends
        EXISTS (
          SELECT 1 FROM friendships f 
          WHERE (f.user1_id = $1 AND f.user2_id = u.id) 
             OR (f.user2_id = $1 AND f.user1_id = u.id)
          AND f.status = 'accepted'
        ) as is_friend,
        -- Check if pending request sent
        EXISTS (
          SELECT 1 FROM friend_requests fr 
          WHERE fr.sender_id = $1 AND fr.receiver_id = u.id 
          AND fr.status = 'pending'
        ) as request_sent,
        -- Check if pending request received
        EXISTS (
          SELECT 1 FROM friend_requests fr 
          WHERE fr.receiver_id = $1 AND fr.sender_id = u.id 
          AND fr.status = 'pending'
        ) as request_received
       FROM users u
       WHERE u.id != $1
         AND (u.username ILIKE $2 
              OR u.full_name ILIKE $2 
              OR u.email ILIKE $2)
       ORDER BY 
         CASE 
           WHEN u.username ILIKE $2 THEN 1
           WHEN u.full_name ILIKE $2 THEN 2
           ELSE 3
         END,
         u.username
       LIMIT 20`,
      [session.user.id, searchTerm]
    );

    console.log('📊 Found users:', result.rows.length);

    return NextResponse.json({
      success: true,
      users: result.rows.map(user => ({
        id: user.id,
        username: user.username,
        full_name: user.full_name,
        email: user.email,
        created_at: user.created_at,
        is_friend: user.is_friend,
        request_sent: user.request_sent,
        request_received: user.request_received,
        status: user.is_friend ? 'friend' : 
                user.request_sent ? 'request_sent' :
                user.request_received ? 'request_received' : 'none'
      }))
    });

  } catch (error: any) {
    console.error('❌ Error in user search:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to search users',
      users: []
    }, { status: 500 });
  }
}