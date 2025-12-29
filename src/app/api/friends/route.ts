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

    const result = await query(`
      SELECT u.id, u.username, u.full_name, u.email, f.created_at
      FROM friendships f
      JOIN users u ON (
        (f.user1_id = u.id AND f.user2_id = $1) OR 
        (f.user2_id = u.id AND f.user1_id = $1)
      )
      WHERE (f.user1_id = $1 OR f.user2_id = $1) 
        AND f.status = 'accepted'
        AND u.id != $1
      ORDER BY u.full_name
    `, [session.user.id]);

    return NextResponse.json({ 
      success: true,
      friends: result.rows 
    });

  } catch (error: any) {
    console.error('Error in GET /api/friends:', error);
    return NextResponse.json(
      { 
        success: true,
        friends: [] 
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

    const { friendId } = await request.json();

    // Check if friendship already exists
    const existing = await query(`
      SELECT * FROM friendships 
      WHERE (user1_id = $1 AND user2_id = $2) 
         OR (user1_id = $2 AND user2_id = $1)
    `, [session.user.id, friendId]);

    if (existing.rows.length > 0) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Friendship already exists' 
        },
        { status: 400 }
      );
    }

    // Create friendship
    await query(`
      INSERT INTO friendships (user1_id, user2_id, status) 
      VALUES ($1, $2, 'accepted')
    `, [session.user.id, friendId]);

    return NextResponse.json({ 
      success: true,
      message: 'Friend added successfully' 
    });

  } catch (error: any) {
    console.error('Error in POST /api/friends:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to add friend' 
      },
      { status: 500 }
    );
  }
}