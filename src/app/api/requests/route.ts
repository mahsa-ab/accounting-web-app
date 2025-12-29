import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get sent requests
    const sentResult = await query(`
      SELECT fr.*, u.username as receiver_name, u.full_name
      FROM friend_requests fr
      JOIN users u ON fr.receiver_id = u.id
      WHERE fr.sender_id = $1 AND fr.status = 'pending'
      ORDER BY fr.created_at DESC
    `, [session.user.id]);

    // Get received requests
    const receivedResult = await query(`
      SELECT fr.*, u.username as sender_name, u.full_name
      FROM friend_requests fr
      JOIN users u ON fr.sender_id = u.id
      WHERE fr.receiver_id = $1 AND fr.status = 'pending'
      ORDER BY fr.created_at DESC
    `, [session.user.id]);

    return NextResponse.json({
      success: true,
      sent: sentResult.rows,
      received: receivedResult.rows
    });

  } catch (error: any) {
    console.error('Error in GET /api/requests:', error);
    return NextResponse.json(
      { 
        success: true,
        sent: [],
        received: []
      }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { receiverUsername } = await request.json();

    // Get receiver user
    const receiverResult = await query(
      'SELECT id FROM users WHERE username = $1',
      [receiverUsername]
    );

    if (receiverResult.rows.length === 0) {
      return NextResponse.json(
        { 
          success: false,
          error: 'User not found' 
        },
        { status: 404 }
      );
    }

    const receiverId = receiverResult.rows[0].id;

    // Check if request already exists
    const existing = await query(`
      SELECT * FROM friend_requests 
      WHERE sender_id = $1 AND receiver_id = $2
    `, [session.user.id, receiverId]);

    if (existing.rows.length > 0) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Request already sent' 
        },
        { status: 400 }
      );
    }

    // Create friend request
    await query(`
      INSERT INTO friend_requests (sender_id, receiver_id) 
      VALUES ($1, $2)
    `, [session.user.id, receiverId]);

    return NextResponse.json({ 
      success: true,
      message: 'Friend request sent' 
    });

  } catch (error: any) {
    console.error('Error in POST /api/requests:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to send request' 
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { requestId, status } = await request.json();

    // Update request status
    await query(`
      UPDATE friend_requests 
      SET status = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2 AND receiver_id = $3
    `, [status, requestId, session.user.id]);

    // If accepted, create friendship
    if (status === 'accepted') {
      const requestResult = await query(
        'SELECT sender_id FROM friend_requests WHERE id = $1',
        [requestId]
      );

      if (requestResult.rows.length > 0) {
        const senderId = requestResult.rows[0].sender_id;
        
        await query(`
          INSERT INTO friendships (user1_id, user2_id, status) 
          VALUES ($1, $2, 'accepted')
        `, [session.user.id, senderId]);
      }
    }

    return NextResponse.json({ 
      success: true,
      message: `Request ${status}` 
    });

  } catch (error: any) {
    console.error('Error in PATCH /api/requests:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to update request' 
      },
      { status: 500 }
    );
  }
}