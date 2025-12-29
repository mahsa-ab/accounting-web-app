import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(request: Request) {
  try {
    console.log('API: GET /api/debts called');
    
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const friendId = searchParams.get('friendId');

    let queryStr = '';
    let params: any[] = [session.user.id];

    if (friendId) {
      queryStr = `
        SELECT d.*, 
               lender.username as lender_name,
               borrower.username as borrower_name
        FROM debts d
        JOIN users lender ON d.lender_id = lender.id
        JOIN users borrower ON d.borrower_id = borrower.id
        WHERE (d.lender_id = $1 AND d.borrower_id = $2)
           OR (d.lender_id = $2 AND d.borrower_id = $1)
        ORDER BY d.created_at DESC
      `;
      params = [session.user.id, friendId];
    } else {
      queryStr = `
        SELECT d.*, 
               lender.username as lender_name,
               borrower.username as borrower_name
        FROM debts d
        JOIN users lender ON d.lender_id = lender.id
        JOIN users borrower ON d.borrower_id = borrower.id
        WHERE d.lender_id = $1 OR d.borrower_id = $1
        ORDER BY d.created_at DESC
      `;
    }

    console.log('Executing query:', queryStr, 'with params:', params);
    const result = await query(queryStr, params);
    
    // Calculate totals
    let totalOwed = 0;
    let totalOwing = 0;

    result.rows.forEach((debt: any) => {
      if (debt.lender_id === session.user.id && !debt.is_paid) {
        totalOwed += parseFloat(debt.amount);
      } else if (debt.borrower_id === session.user.id && !debt.is_paid) {
        totalOwing += parseFloat(debt.amount);
      }
    });

    return NextResponse.json({
      success: true,
      debts: result.rows,
      summary: {
        totalOwed,
        totalOwing,
        netBalance: totalOwed - totalOwing
      }
    });

  } catch (error: any) {
    console.error('Error in GET /api/debts:', error);
    
    // Return empty data instead of error for now
    return NextResponse.json({
      success: true,
      debts: [],
      summary: {
        totalOwed: 0,
        totalOwing: 0,
        netBalance: 0
      }
    });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { friendId, amount, description, reason, isLender } = await request.json();

    await query(`
      INSERT INTO debts (lender_id, borrower_id, amount, description, reason) 
      VALUES ($1, $2, $3, $4, $5)
    `, [
      isLender ? session.user.id : friendId,
      isLender ? friendId : session.user.id,
      amount,
      description,
      reason
    ]);

    return NextResponse.json({ 
      success: true,
      message: 'Debt created successfully' 
    });

  } catch (error: any) {
    console.error('Error in POST /api/debts:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to create debt' 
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

    const { debtId, markAll, friendId } = await request.json();

    if (markAll && friendId) {
      await query(`
        UPDATE debts 
        SET is_paid = true, paid_at = CURRENT_TIMESTAMP
        WHERE ((lender_id = $1 AND borrower_id = $2)
           OR (lender_id = $2 AND borrower_id = $1))
          AND is_paid = false
      `, [session.user.id, friendId]);
    } else if (debtId) {
      await query(`
        UPDATE debts 
        SET is_paid = true, paid_at = CURRENT_TIMESTAMP
        WHERE id = $1
      `, [debtId]);
    }

    return NextResponse.json({ 
      success: true,
      message: 'Debt(s) marked as paid' 
    });

  } catch (error: any) {
    console.error('Error in PATCH /api/debts:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to update debt' 
      },
      { status: 500 }
    );
  }
}