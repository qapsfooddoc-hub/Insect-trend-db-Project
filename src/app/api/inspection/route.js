import { NextResponse } from 'next/server';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

// Helper to normalize Buddhist Era (BE) dates to Christian Era (CE)
const normalizeDate = (dStr) => {
  if (!dStr || typeof dStr !== 'string') return dStr;
  const parts = dStr.split('-');
  if (parts.length === 3) {
    let year = parseInt(parts[0], 10);
    if (year > 2400) {
      year -= 543;
      return `${year}-${parts[1]}-${parts[2]}`;
    }
  }
  return dStr;
};

// Generate rich mock data for presentation if DB is not set up yet
function generateMockData() {
  const data = [];
  const areas = [
    'โรงฆ่า: (07) ลานโหลดสินค้าหน้าร้าน',
    'ตัดแต่ง: (03) ห้องตัดแต่ง บริเวณทางหนีไฟ',
    'โหลด เฟส 5: (01) ลานโหลดของตัดแต่งและ Makro',
    'หมูบด: (17) ห้องหมูบด บริเวณทางเข้า-ออก ติดตู้ F5',
    'Slice ผลิต: (22) ห้อง Slice เครื่องใน ทางเข้า-ออก ฝั่ง Chill 3'
  ];
  
  const insects = ['Flies (แมลงวัน)', 'Mosquitoes (ยุง)', 'Ants (มด)', 'Others (แมลงอื่นๆ)'];
  const today = new Date();
  
  for (let m = 5; m >= 0; m--) {
    const date = new Date(today.getFullYear(), today.getMonth() - m, 15);
    const dateString = date.toISOString().split('T')[0];
    
    areas.forEach((area) => {
      insects.forEach((insect) => {
        let base = 0;
        if (insect.includes('Flies')) base = 4;
        else if (insect.includes('Mosquitoes')) base = 6;
        else if (insect.includes('Ants')) base = 8;
        else base = 2;
        
        const randomFactor = Math.floor(Math.random() * 6) - 2;
        const count = Math.max(0, base + randomFactor);
        
        data.push({
          id: `${m}-${area.substring(0, 10)}-${insect.substring(0, 3)}`,
          inspected_at: dateString,
          area,
          insect_type: insect,
          count,
          details: insect.includes('Others') ? [
            { name: 'ผีเสื้อ', count: Math.max(1, Math.floor(count / 2)) },
            { name: 'แมลงสาบ', count: Math.max(0, Math.ceil(count / 2)) }
          ] : null,
          created_at: new Date().toISOString()
        });
      });
    });
  }
  return data;
}

// In-memory global store for Demo Mode persistence
if (!global.mockInspections) {
  global.mockInspections = generateMockData();
}

export async function GET() {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ data: global.mockInspections, isDemo: true });
    }

    // Count total records first to construct parallel queries
    const { count, error: countError } = await supabase
      .from('insect_inspections')
      .select('*', { count: 'exact', head: true });

    if (countError) {
      throw countError;
    }

    let allData = [];
    if (count > 0) {
      const pageSize = 1000;
      const pagePromises = [];
      for (let start = 0; start < count; start += pageSize) {
        pagePromises.push(
          supabase
            .from('insect_inspections')
            .select('inspected_at, area, insect_type, count, details')
            .order('inspected_at', { ascending: true })
            .range(start, start + pageSize - 1)
        );
      }

      const results = await Promise.all(pagePromises);
      for (const res of results) {
        if (res.error) throw res.error;
        if (res.data) {
          allData = allData.concat(res.data);
        }
      }
    }

    const data = allData;

    // Normalize dates of returned records just in case
    const normalizedData = (data || []).map(r => ({
      ...r,
      inspected_at: normalizeDate(r.inspected_at)
    }));

    return NextResponse.json(
      { data: normalizedData, isDemo: false },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0',
        },
      }
    );
  } catch (error) {
    console.error('API Error in fetching data:', error);
    // If Supabase fails, fall back to global mock inspections
    return NextResponse.json({ data: global.mockInspections, isDemo: true, error: error.message });
  }
}

const INSECT_TYPES = ['flies', 'mosquitoes', 'ants', 'others'];
const INSECT_DISPLAY_NAMES = {
  flies: 'Flies (แมลงวัน)',
  mosquitoes: 'Mosquitoes (ยุง)',
  ants: 'Ants (มด)',
  others: 'Others (แมลงอื่นๆ)'
};

function buildInspectionRecords(normalizedWeekDate, rows) {
  const records = [];
  for (const row of rows) {
    const areaName = row.area?.trim();
    if (!areaName) continue;

    for (const type of INSECT_TYPES) {
      const countValue = parseInt(row[type], 10);
      const count = isNaN(countValue) ? 0 : Math.max(0, countValue);
      records.push({
        inspected_at: normalizedWeekDate,
        area: areaName,
        insect_type: INSECT_DISPLAY_NAMES[type] || type,
        count,
        details: type === 'others' ? (row.othersDetails || []) : null
      });
    }
  }
  return records;
}

async function upsertInspectionRecords(normalizedWeekDate, records) {
  if (!isSupabaseConfigured()) {
    for (const rec of records) {
      const existingIdx = global.mockInspections.findIndex(r =>
        r.inspected_at === rec.inspected_at &&
        r.area === rec.area &&
        r.insect_type === rec.insect_type
      );
      if (existingIdx !== -1) {
        global.mockInspections[existingIdx].count = rec.count;
        global.mockInspections[existingIdx].details = rec.details;
      } else {
        global.mockInspections.push({
          id: `mock-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          ...rec,
          created_at: new Date().toISOString()
        });
      }
    }
    return { isDemo: true };
  }

  const uniqueAreas = [...new Set(records.map(r => r.area))];
  const { data: existingRows, error: fetchError } = await supabase
    .from('insect_inspections')
    .select('id, area, insect_type')
    .eq('inspected_at', normalizedWeekDate)
    .in('area', uniqueAreas);

  if (fetchError) throw fetchError;

  const existingByKey = new Map();
  for (const row of existingRows || []) {
    const key = `${row.area}::${row.insect_type}`;
    if (!existingByKey.has(key)) existingByKey.set(key, []);
    existingByKey.get(key).push(row.id);
  }

  const toInsert = [];
  const extraIdsToDelete = [];
  const updatePromises = [];

  for (const rec of records) {
    const key = `${rec.area}::${rec.insect_type}`;
    const matchingIds = existingByKey.get(key) || [];
    if (matchingIds.length > 0) {
      matchingIds.sort((a, b) => b - a);
      const [keepId, ...dupIds] = matchingIds;
      if (dupIds.length > 0) extraIdsToDelete.push(...dupIds);
      updatePromises.push(
        supabase
          .from('insect_inspections')
          .update({ count: rec.count, details: rec.details })
          .eq('id', keepId)
      );
    } else {
      toInsert.push(rec);
    }
  }

  if (updatePromises.length > 0) {
    const updateResults = await Promise.all(updatePromises);
    for (const res of updateResults) {
      if (res.error) throw res.error;
    }
  }

  if (extraIdsToDelete.length > 0) {
    const { error: delError } = await supabase
      .from('insect_inspections')
      .delete()
      .in('id', extraIdsToDelete);
    if (delError) throw delError;
  }

  if (toInsert.length > 0) {
    const { error: insertError } = await supabase
      .from('insect_inspections')
      .insert(toInsert);
    if (insertError) throw insertError;
  }

  return { isDemo: false };
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { action, weekDate, rows, department } = body;

    const normalizedWeekDate = normalizeDate(weekDate);

    // 1. DELETE ACTION
    if (action === 'delete') {
      if (!normalizedWeekDate || !department) {
        return NextResponse.json(
          { error: 'Missing required fields for deletion (weekDate, department).' },
          { status: 400 }
        );
      }

      if (!isSupabaseConfigured()) {
        // Delete from in-memory global store
        if (department === 'ALL') {
          global.mockInspections = global.mockInspections.filter(r => 
            r.inspected_at !== normalizedWeekDate
          );
        } else {
          global.mockInspections = global.mockInspections.filter(r => 
            !(r.inspected_at === normalizedWeekDate && r.area.startsWith(`${department}: `))
          );
        }
        return NextResponse.json({
          success: true,
          message: 'Demo Mode: Inspection records deleted successfully in-memory.',
          isDemo: true
        });
      }

      let deleteQuery = supabase
        .from('insect_inspections')
        .delete()
        .eq('inspected_at', normalizedWeekDate);

      if (department !== 'ALL') {
        deleteQuery = deleteQuery.like('area', `${department}: %`);
      }

      const { error } = await deleteQuery;

      if (error) {
        throw error;
      }

      return NextResponse.json({
        success: true,
        message: 'Successfully deleted inspection records.',
        isDemo: false
      });
    }

    // 2. UPDATE ACTION
    if (action === 'update') {
      if (!normalizedWeekDate || !rows || !Array.isArray(rows)) {
        return NextResponse.json(
          { error: 'Missing required fields for update (weekDate, rows).' },
          { status: 400 }
        );
      }

      const records = buildInspectionRecords(normalizedWeekDate, rows);
      const { isDemo } = await upsertInspectionRecords(normalizedWeekDate, records);

      return NextResponse.json({
        success: true,
        message: isDemo
          ? 'Demo Mode: Inspection records updated successfully in-memory.'
          : 'Successfully updated inspection records.',
        isDemo
      });
    }

    // 3. DEFAULT: CREATE ACTION (upserts by date + area + insect_type to prevent duplicates)
    if (!weekDate || !rows || !Array.isArray(rows)) {
      return NextResponse.json(
        { error: 'Invalid input. Please provide weekDate and rows array.' },
        { status: 400 }
      );
    }

    const records = buildInspectionRecords(normalizedWeekDate, rows);

    if (records.length === 0) {
      return NextResponse.json(
        { error: 'No valid insect records found in payload.' },
        { status: 400 }
      );
    }

    const { isDemo } = await upsertInspectionRecords(normalizedWeekDate, records);

    return NextResponse.json({
      success: true,
      message: isDemo
        ? 'Demo Mode: Data parsed and processed successfully (Simulated Upsert).'
        : 'Successfully saved weekly inspection records.',
      insertedCount: records.length,
      isDemo,
      ...(isDemo ? { data: records } : {})
    });

  } catch (error) {
    console.error('API Error in inspection route:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
