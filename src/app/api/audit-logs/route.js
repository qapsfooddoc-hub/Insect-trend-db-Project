import { NextResponse } from 'next/server';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

if (!global.mockAuditLogs) {
  global.mockAuditLogs = [];
}

// GET: Retrieve audit logs (latest first, up to 200)
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');

    if (!isSupabaseConfigured()) {
      const filtered = category && category !== 'all'
        ? global.mockAuditLogs.filter(l => l.category === category)
        : global.mockAuditLogs;
      return NextResponse.json({ data: filtered.slice(0, 200), isDemo: true });
    }

    let query = supabase
      .from('pest_audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);

    if (category && category !== 'all') {
      query = query.eq('category', category);
    }

    const { data, error } = await query;

    if (error) {
      return NextResponse.json({
        data: [],
        isDemo: true,
        tablePending: true,
        message: `Table pest_audit_logs not ready: ${error.message}`
      });
    }

    return NextResponse.json(
      { data: data || [], isDemo: false },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0',
        },
      }
    );
  } catch (err) {
    console.error('API Error in GET /api/audit-logs:', err);
    return NextResponse.json({ data: [], error: err.message, isDemo: true });
  }
}

// POST: Append a new audit log entry
export async function POST(request) {
  try {
    const body = await request.json();
    const entry = {
      actor_name: String(body.actor_name || 'ไม่ระบุ'),
      actor_username: String(body.actor_username || ''),
      actor_role: String(body.actor_role || 'Operator'),
      category: String(body.category || 'light_traps'),
      action: String(body.action || 'UPDATE'),
      target_period: String(body.target_period || ''),
      target_scope: String(body.target_scope || ''),
      reason: String(body.reason || ''),
      summary: String(body.summary || ''),
      changes: Array.isArray(body.changes) ? body.changes : [],
    };

    if (!isSupabaseConfigured()) {
      const mockRecord = {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        ...entry,
        created_at: new Date().toISOString()
      };
      global.mockAuditLogs.unshift(mockRecord);
      global.mockAuditLogs = global.mockAuditLogs.slice(0, 200);
      return NextResponse.json({ success: true, data: mockRecord, isDemo: true });
    }

    const { data, error } = await supabase
      .from('pest_audit_logs')
      .insert(entry)
      .select()
      .single();

    if (error) {
      return NextResponse.json({
        success: false,
        tablePending: true,
        error: error.message
      }, { status: 200 });
    }

    return NextResponse.json({ success: true, data, isDemo: false });
  } catch (err) {
    console.error('API Error in POST /api/audit-logs:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
