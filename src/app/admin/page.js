'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { 
  Users, Pencil, Trash2, RefreshCw, Plus, Sparkles, 
  Calendar, Save, Trash, AlertCircle, PlusCircle, Check,
  Download, Copy, ShieldAlert, Award, MapPin, HardDrive
} from 'lucide-react';
import { 
  ResponsiveContainer, BarChart, Bar, CartesianGrid, 
  XAxis, YAxis, Tooltip, Legend, LabelList 
} from 'recharts';
import PointsManagementTab from '@/components/admin/PointsManagementTab';
import BackupModal from '@/components/BackupModal';
import { 
  deriveDeptTrapsMapping, 
  deriveDepartmentsList,
  deriveCockroachPoints,
  deriveCockroachZones,
  deriveRodentStations,
  deriveLizardStations,
  addPoint,
  updatePoint,
  deletePoint,
  getStoredPoints
} from '@/lib/data/pointsManager';

const DEPTS_LIST = [
  'หน้าร้านใหม่', 'โรงฆ่า', 'ตัดแต่ง', 'โหลด เฟส 5', 'เฟส 6', 
  'คลัง3', 'หมูบด', 'Slice ผลิต', 'อนามัย', 'ล้างตะกร้า'
];

const DEPT_TRAPS_MAPPING = {
  'หน้าร้านใหม่': ['(07) ลานโหลดสินค้าหน้าร้าน'],
  'โรงฆ่า': [
    '(08) ทางลำเลียงสินค้า โรงฆ่า-หน้าร้าน',
    '(09) ทางเข้าผ่าซาก/เครื่องในแดง/เครื่องในขาว',
    '(10) ลานโหลดสินค้าห้องเลือด',
    '(11) ห้องเลือด',
    '(12) ห้องช็อต/แทงคอ/ลวกซาก',
    '(30) ห้องแพ็คเครื่องใน/ล้างเครื่องใน'
  ],
  'ตัดแต่ง': [
    '(03) ห้องตัดแต่ง บริเวณทางหนีไฟ',
    '(04) ห้องตัดแต่ง บริเวณห้องควบคุมระบบแช่เย็น',
    '(05) ห้องตัดแต่ง บริเวณเลนมันและหนัง',
    '(31) ห้องล้างมัน/คัดแยกเศษ'
  ],
  'โหลด เฟส 5': [
    '(01) ลานโหลดของตัดแต่งและ Makro',
    '(02) ทางขนย้ายสินค้าเข้า - ออกตัดแต่ง',
    '(06) ลานโหลดของตัดแต่งและ Makro'
  ],
  'เฟส 6': [
    '(13) ห้อง Pack A บริเวณหน้าประตูทางเชื่อมอาคาร',
    '(14) ห้อง Pack A บริเวณหน้าห้องเก็บบรรจุภัณฑ์',
    '(15) ห้อง Pack C'
  ],
  'คลัง3': ['(16) ห้อง Pack สินค้า Frozen คลัง3'],
  'หมูบด': [
    '(17) ห้องหมูบด บริเวณทางเข้า-ออก ติดตู้ F5',
    '(18) ห้องหมูบด บริเวณเครื่องบดหมู ติดตู้ F1',
    '(19) ห้องหมูบด บริเวณผนังติดห้องเครื่อง',
    '(20) ห้องหมูบด ทางเข้า-ออกไลน์ผลิตติดออฟฟิศ',
    '(21) ห้องหมูบด ทางเข้า-ออกไลน์ผลิต ฝั่งตู้ S,T'
  ],
  'Slice ผลิต': [
    '(22) ห้อง Slice เครื่องใน ทางเข้า-ออก ฝั่ง Chill 3',
    '(23) ห้อง Slice เครื่องใน ทางเข้า-ออกไลน์ผลิต',
    '(26) Slice ชั้น 3 ทางเข้า-ออกไลน์ผลิต',
    '(27) Slice ชั้น 3 พื้นที่การผลิต',
    '(28) ทางเดินไปห้องยุง Slice ชั้น 3',
    '(29) ห้อง Slice เฟส 4.1'
  ],
  'อนามัย': [
    '(24) ห้องซักผ้า คลัง 4',
    '(25) ทางเข้า Slice ถาด',
    '(33) บันไดทางขึ้นชั้น 2'
  ],
  'ล้างตะกร้า': ['(32) ทางลำเลียงตะกร้าเข้าไลน์ผลิต']
};

const INSECT_CHART_COLORS = {
  flies: '#0f5b84',      // Deep Teal/Blue
  mosquitoes: '#e452cd', // Bright Orchid Pink
  ants: '#fcc214',       // Golden Yellow
  others: '#78c843'      // Pastel Green
};

const mapZeroToTinyDecimal = (data) => {
  if (!data) return [];
  return data.map(item => ({
    ...item,
    flies: item.flies === 0 ? 0.0001 : item.flies,
    mosquitoes: item.mosquitoes === 0 ? 0.0001 : item.mosquitoes,
    ants: item.ants === 0 ? 0.0001 : item.ants,
    others: item.others === 0 ? 0.0001 : item.others,
  }));
};

function CustomTick({ x, y, payload }) {
  const value = payload?.value || '';
  let line1 = value;
  let line2 = '';
  
  if (value.length > 12) {
    let splitIdx = -1;
    const sepRegex = /[\s\/\-]/g;
    let match;
    const candidates = [];
    while ((match = sepRegex.exec(value)) !== null) {
      candidates.push(match.index);
    }
    
    if (candidates.length > 0) {
      candidates.sort((a, b) => Math.abs(a - 12) - Math.abs(b - 12));
      splitIdx = candidates[0];
    } else {
      splitIdx = Math.ceil(value.length / 2);
    }
    
    line1 = value.slice(0, splitIdx + 1).trim();
    line2 = value.slice(splitIdx + 1).trim();
  }
  
  return (
    <g transform={`translate(${x},${y + 12})`}>
      <text
        x={0}
        y={0}
        dy={10}
        textAnchor="middle"
        className="fill-slate-500 dark:fill-slate-400 font-extrabold text-[9px]"
        style={{ fontFamily: 'Niramit, sans-serif' }}
      >
        <tspan x={0} dy="0">{line1}</tspan>
        {line2 && <tspan x={0} dy="12">{line2}</tspan>}
      </text>
    </g>
  );
}

function RenderCustomLegend(props) {
  const { payload, hideTitle } = props;
  if (!payload) return null;
  
  const orderMap = {
    'flies': 0, 'แมลงวัน': 0,
    'mosquitoes': 1, 'ยุง': 1,
    'ants': 2, 'มด': 2,
    'others': 3, 'แมลงอื่นๆ': 3, 'อื่นๆ': 3
  };

  const getRank = (item) => {
    if (item.dataKey && orderMap[item.dataKey] !== undefined) return orderMap[item.dataKey];
    if (item.value && orderMap[item.value] !== undefined) return orderMap[item.value];
    if (item.payload && item.payload.dataKey && orderMap[item.payload.dataKey] !== undefined) return orderMap[item.payload.dataKey];
    return 99;
  };

  const orderedItems = [...payload].sort((a, b) => getRank(a) - getRank(b));
  
  return (
    <div 
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: '8px',
        gap: '8px',
        width: '100%'
      }}
    >
      {!hideTitle && (
        <div 
          className="text-slate-500 dark:text-slate-400 font-extrabold"
          style={{
            fontSize: '11px',
            fontFamily: 'Niramit, sans-serif',
            lineHeight: '1.2'
          }}
        >
          หมายเลขเครื่องดักแมลง
        </div>
      )}
      
      <div 
        className="text-slate-500 dark:text-slate-400 font-extrabold"
        style={{
          display: 'flex',
          flexDirection: 'row',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '24px',
          fontSize: '11.5px',
          fontFamily: 'Niramit, sans-serif'
        }}
      >
        {orderedItems.map((entry, index) => (
          <div 
            key={`item-${index}`} 
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '6px' 
            }}
          >
            <span 
              className="rounded-full inline-block shrink-0 shadow-sm" 
              style={{ 
                width: '10px', 
                height: '10px', 
                backgroundColor: entry.color 
              }} 
            />
            <span>{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function CustomTooltip({ active, payload }) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900 text-white p-3 rounded-2xl shadow-lg border border-slate-800 text-[10px] font-bold">
        {payload.map((p, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.color }} />
            <span>{p.name}: {p.value === 0.0001 ? 0 : Math.round(p.value)} ตัว</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
}

const renderCustomLabelWithThreshold = (threshold) => (props) => {
  const { x, y, width, value } = props;
  if (value === undefined) return null;
  const roundedValue = value === 0.0001 ? 0 : Math.round(value);
  const isOver = roundedValue > threshold;
  
  return (
    <g>
      <text
        x={x + width / 2}
        y={y - 6}
        fill="#334155"
        textAnchor="middle"
        fontSize={13.5}
        fontWeight="black"
        style={{ fontFamily: 'Niramit, sans-serif' }}
      >
        {roundedValue}
      </text>
      {isOver && (
        /* Center the F- badge directly above the number label and space it out appropriately */
        <g transform={`translate(${x + width / 2}, ${y - 27})`}>
          <circle cx={0} cy={0} r={8} fill="#ef4444" />
          <circle cx={0} cy={0} r={6.8} fill="#ffffff" />
          <text
            x={0}
            y={2.5}
            fill="#ef4444"
            fontSize={8.5}
            fontWeight="black"
            textAnchor="middle"
            fontStyle="italic"
            style={{ fontFamily: 'Niramit, sans-serif' }}
          >
            F-
          </text>
        </g>
      )}
    </g>
  );
};


const getAvailableYearsForApproval = (allInspections, isDemoMode) => {
  if (isDemoMode || !allInspections || allInspections.length === 0) {
    return ['2026', '2025'];
  }
  const yearsSet = new Set();
  allInspections.forEach(item => {
    if (item.inspected_at) {
      const year = item.inspected_at.split('-')[0];
      if (year) yearsSet.add(year);
    }
  });
  const arr = Array.from(yearsSet).sort().reverse();
  return arr.length > 0 ? arr : ['2026'];
};

const getAvailableMonthsForApproval = (year, allInspections, isDemoMode) => {
  const allMonths = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ];
  const maxBaselineIdx = 11; // Allow all months up to December

  if (!allInspections || allInspections.length === 0) {
    return allMonths.slice(0, maxBaselineIdx + 1).reverse();
  }
  const monthsWithData = new Set();
  allInspections.forEach(item => {
    if (item.inspected_at) {
      const d = new Date(item.inspected_at);
      if (d.getFullYear() === parseInt(year, 10)) {
        monthsWithData.add(allMonths[d.getMonth()]);
      }
    }
  });
  const isYear2026 = parseInt(year, 10) === 2026 || parseInt(year, 10) === 2569;
  if (isYear2026) {
    allMonths.slice(0, 9).forEach(m => monthsWithData.add(m));
  }
  if (monthsWithData.size === 0) {
    return allMonths.slice(0, maxBaselineIdx + 1).reverse();
  }
  return allMonths.filter(m => monthsWithData.has(m)).reverse();
};

const getAvailableYearsForPresentation = (allInspections, isDemoMode) => {
  if (isDemoMode || !allInspections || allInspections.length === 0) {
    return ['2026', '2025'];
  }
  
  const yearsSet = new Set();
  allInspections.forEach(item => {
    if (item.inspected_at) {
      const year = item.inspected_at.split('-')[0];
      const months = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
      const hasApprovedMonth = months.some(m => {
        if (typeof window === 'undefined') return false;
        const status = localStorage.getItem(`monthStatus_${m}_${year}`) || 'Draft';
        return status === 'Approved' || status === 'Pending';
      });
      
      const isHistorical = parseInt(year, 10) < 2026;
      
      if (hasApprovedMonth || isHistorical) {
        yearsSet.add(year);
      }
    }
  });
  
  const arr = Array.from(yearsSet).sort().reverse();
  return arr.length > 0 ? arr : ['2026'];
};

const getAvailableMonthsForPresentation = (year, allInspections, isDemoMode) => {
  const allMonths = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  const maxBaselineIdx = 11; // Allow all months up to December

  if (!allInspections || allInspections.length === 0) {
    return allMonths.slice(0, maxBaselineIdx + 1).reverse();
  }
  
  const monthsWithData = new Set();
  allInspections.forEach(item => {
    if (item.inspected_at) {
      const d = new Date(item.inspected_at);
      if (d.getFullYear() === parseInt(year, 10)) {
        monthsWithData.add(allMonths[d.getMonth()]);
      }
    }
  });

  const isYear2026 = parseInt(year, 10) === 2026 || parseInt(year, 10) === 2569;
  if (isYear2026) {
    allMonths.slice(0, 9).forEach(m => monthsWithData.add(m));
  }

  if (monthsWithData.size === 0) {
    return allMonths.slice(0, maxBaselineIdx + 1).reverse();
  }

  return allMonths.filter(m => monthsWithData.has(m)).reverse();
};

const cleanTrapName = (fullName) => {
  if (!fullName) return { number: '-', area: '-' };
  let name = fullName.replace(/^[^:]+:\s*/, '');
  const match = name.match(/^\((\d+)\)\s*(.*)$/);
  if (match) {
    return {
      number: match[1],
      area: match[2].trim()
    };
  }
  return {
    number: '-',
    area: name
  };
};

const generatePresentationSummary = (chartData) => {
  const summaries = chartData
    .map(item => {
      const { name, flies, mosquitoes, ants, others } = item;
      const { number, area } = cleanTrapName(name);
      
      const exceededList = [];
      if (flies > 30) exceededList.push(`แมลงวัน ${flies} ตัว`);
      if (mosquitoes > 50) exceededList.push(`ยุง ${mosquitoes} ตัว`);
      if (ants > 10) exceededList.push(`มด ${ants} ตัว`);
      if (others > 100) exceededList.push(`แมลงอื่นๆ ${others} ตัว`);
      
      if (exceededList.length === 0) return null;
      
      let insectText = '';
      if (exceededList.length === 1) {
        insectText = exceededList[0];
      } else if (exceededList.length === 2) {
        insectText = `${exceededList[0]} และ ${exceededList[1]}`;
      } else {
        const initial = exceededList.slice(0, -1).join(', ');
        const last = exceededList[exceededList.length - 1];
        insectText = `${initial} และ ${last}`;
      }
      
      return `เครื่องดักแมลงหมายเลข ${number} (${area}) พบ ${insectText}`;
    })
    .filter(Boolean);
    
  if (summaries.length === 0) {
    return 'ไม่มีเครื่องดักแมลงที่ตรวจพบจำนวนแมลงเกินเกณฑ์ที่กำหนดในเดือนนี้';
  }
  
  return summaries.join('\n');
};

const getDeptDetailedDataForPresentation = (deptName, month, year, allInspections, isDemoMode) => {
  const dynamicMapping = typeof window !== 'undefined' ? deriveDeptTrapsMapping() : DEPT_TRAPS_MAPPING;
  const traps = dynamicMapping[deptName] || DEPT_TRAPS_MAPPING[deptName] || [];
  
  const hasDataForFilter = allInspections.some(item => {
    if (!item.inspected_at) return false;
    const date = new Date(item.inspected_at);
    const itemYear = String(date.getFullYear());
    const months = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
    const itemMonthName = months[date.getMonth()];
    return itemYear === year && itemMonthName === month;
  });

  if (isDemoMode || !hasDataForFilter || allInspections.length === 0) {
    // General mock data generator
    return traps.map((trap, idx) => {
      const label = trap;
      const seed = idx + deptName.length + month.length + parseInt(year, 10);
      const flies = Math.max(0, (seed % 5 === 0 ? 35 : 3) + (seed % 3) * 3);
      const mosquitoes = Math.max(0, (seed % 7 === 0 ? 60 : 4) + (seed % 4) * 4);
      const ants = Math.max(0, (seed % 6 === 0 ? 15 : 1) + (seed % 2) * 2);
      const others = Math.max(0, (seed % 8 === 0 ? 40 : 2) + (seed % 5) * 5);

      return {
        name: label,
        flies,
        mosquitoes,
        ants,
        others
      };
    });
  }

  // Real data aggregation from allInspections
  return traps.map(trap => {
    const label = trap;
    const totals = { flies: 0, mosquitoes: 0, ants: 0, others: 0 };
    const exactPrefix = `${deptName}: ${trap}`;
    
    allInspections.forEach(item => {
      if (!item.inspected_at) return;
      const date = new Date(item.inspected_at);
      const itemYear = String(date.getFullYear());
      const months = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
      const itemMonthName = months[date.getMonth()];
      const areaStr = item.area || '';
      const isTrapMatch = areaStr === exactPrefix || (!areaStr.includes(': ') && areaStr.includes(trap));
      
      if (itemYear === year && itemMonthName === month && isTrapMatch) {
        const type = item.insect_type;
        const count = Number(item.count) || 0;
        if (type.includes('Flies')) totals.flies += count;
        else if (type.includes('Mosquitoes')) totals.mosquitoes += count;
        else if (type.includes('Ants')) totals.ants += count;
        else totals.others += count;
      }
    });
    
    return {
      name: label,
      flies: totals.flies,
      mosquitoes: totals.mosquitoes,
      ants: totals.ants,
      others: totals.others
    };
  });
};

export default function AdminPage() {
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState('users'); // 'users', 'inspections', 'approvals', 'presentation', 'points'
  const [pointInitialCategory, setPointInitialCategory] = useState('light_traps');
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  


  // --- USER MANAGEMENT STATES ---
  const [users, setUsers] = useState([]);
  const [userId, setUserId] = useState('');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Operator');
  const [department, setDepartment] = useState('โรงฆ่า');
  const [customDept, setCustomDept] = useState('');
  const [showCustomDeptInput, setShowCustomDeptInput] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [isDemoMode, setIsDemoMode] = useState(false);

  // --- INSPECTION MANAGEMENT STATES ---
  const [allInspections, setAllInspections] = useState([]);
  const [selectedInspectionDept, setSelectedInspectionDept] = useState('โรงฆ่า');
  const [selectedInspectionDate, setSelectedInspectionDate] = useState('');
  const [inspectionRows, setInspectionRows] = useState([]);
  const [originalInspectionRows, setOriginalInspectionRows] = useState([]);
  const [lightTrapEditReason, setLightTrapEditReason] = useState('');

  // --- AUDIT LOG STATES ---
  const [auditLogs, setAuditLogs] = useState([]);
  const [showAuditLogs, setShowAuditLogs] = useState(false);
  const [auditLogCategoryFilter, setAuditLogCategoryFilter] = useState('all');
  const [auditLogActorFilter, setAuditLogActorFilter] = useState('all');
  const [auditLogSearch, setAuditLogSearch] = useState('');

  // --- MULTI-PEST INSPECTION EDITING STATES (TAB 2) ---
  const [inspectionPestCategory, setInspectionPestCategory] = useState('light_traps'); // 'light_traps', 'cockroaches', 'rodents', 'lizards'
  
  // Cockroach editing
  const [cockroachYear, setCockroachYear] = useState(() => String(new Date().getFullYear() + 543));
  const [cockroachMonth, setCockroachMonth] = useState(() => ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'][new Date().getMonth()]);
  const [cockroachZoneFilter, setCockroachZoneFilter] = useState('all');
  const [cockroachRows, setCockroachRows] = useState([]);
  const [cockroachEditReason, setCockroachEditReason] = useState('');

  // Rodent editing
  const [rodentYear, setRodentYear] = useState(() => String(new Date().getFullYear() + 543));
  const [rodentMonth, setRodentMonth] = useState(() => ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'][new Date().getMonth()]);
  const [rodentRows, setRodentRows] = useState([]);
  const [rodentEditReason, setRodentEditReason] = useState('');

  // Lizard editing
  const [lizardYear, setLizardYear] = useState(() => String(new Date().getFullYear() + 543));
  const [lizardMonth, setLizardMonth] = useState(() => ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'][new Date().getMonth()]);
  const [lizardRows, setLizardRows] = useState([]);
  const [lizardEditReason, setLizardEditReason] = useState('');

  // Point Quick Edit / Add Modal from Inspection screen
  const [inspectionPointModal, setInspectionPointModal] = useState(null);

  // --- MONTHLY APPROVAL STATES ---
  const [selectedApprovalYear, setSelectedApprovalYear] = useState('');
  const [selectedApprovalMonth, setSelectedApprovalMonth] = useState('');
  const [approvalStatus, setApprovalStatus] = useState('Draft');
  const [approvalCompleteness, setApprovalCompleteness] = useState({ submittedWeeks: [], requiredWeeks: 4, isComplete: false });
  const [adminMonthlyReports, setAdminMonthlyReports] = useState([]);
  
  // Others Breakdown Modal
  const [isOthersModalOpen, setIsOthersModalOpen] = useState(false);
  const [activeRowIndex, setActiveRowIndex] = useState(null);
  const [modalItems, setModalItems] = useState([]);

  // Common UI states
  const [adminMessage, setAdminMessage] = useState({ text: '', type: '' });
  const [zoomedLayoutImg, setZoomedLayoutImg] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  const html2canvasRef = useRef(null);

  useEffect(() => {
    setMounted(true);
    if (typeof window !== 'undefined') {
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && (k.startsWith('approval_') || k.startsWith('quarterly_approval_'))) {
            const val = localStorage.getItem(k);
            if (val) {
              const p = JSON.parse(val);
              let changed = false;
              if (p.deptApproverName && (p.deptApproverName.includes('(Admin Approval)') || p.deptApproverName.includes('Auto-Approved'))) {
                p.deptApproved = false;
                p.deptApproverName = '';
                p.deptApprovedAt = '';
                p.deptComment = '';
                changed = true;
              }
              if (p.qaApproverName && (p.qaApproverName.includes('(Admin Approval)') || p.qaApproverName.includes('Auto-Approved'))) {
                p.qaApproved = false;
                p.qaApproverName = '';
                p.qaApprovedAt = '';
                p.qaComment = '';
                changed = true;
              }
              if (p.approverName && (p.approverName.includes('(Admin Approval)') || p.approverName.includes('Auto-Approved'))) {
                p.approved = false;
                p.approverName = '';
                p.approvedAt = '';
                changed = true;
              }
              if (changed) {
                localStorage.setItem(k, JSON.stringify(p));
              }
            }
          }
        }
      } catch {}
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      if (tabParam && ['users', 'inspections', 'approvals', 'presentation', 'points'].includes(tabParam)) {
        setActiveTab(tabParam);
      }
      const catParam = params.get('category');
      if (catParam && ['light_traps', 'cockroaches', 'rodents', 'lizards'].includes(catParam)) {
        setPointInitialCategory(catParam);
      }
    }

    if (typeof window !== 'undefined') {
      import('html2canvas-pro').then((module) => {
        html2canvasRef.current = module.default;
      }).catch((err) => {
        console.error('Failed to load html2canvas-pro:', err);
      });
    }

    // Load monthly_reports from Supabase
    fetch('/api/monthly-reports', { cache: 'no-store' })
      .then(res => res.json())
      .then(res => {
        if (res.data) setAdminMonthlyReports(res.data);
      })
      .catch(() => {});
  }, []);

  // --- PRESENTATION REPORT STATES ---
  const [selectedPresYear, setSelectedPresYear] = useState(() => String(new Date().getFullYear()));
  const [selectedPresMonth, setSelectedPresMonth] = useState(() => ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'][new Date().getMonth()]);
  const [selectedPresDept, setSelectedPresDept] = useState('ตัดแต่ง');
  const [isExporting, setIsExporting] = useState(false);

  // Auto select latest approved/available month when tab or year changes
  useEffect(() => {
    if (activeTab === 'presentation') {
      const years = getAvailableYearsForPresentation(allInspections, isDemoMode);
      let yearToSet = selectedPresYear;
      if (years.length > 0 && !years.includes(selectedPresYear)) {
        yearToSet = years[0];
        setSelectedPresYear(yearToSet);
      }
      
      const months = getAvailableMonthsForPresentation(yearToSet, allInspections, isDemoMode);
      if (months.length > 0) {
        setSelectedPresMonth(months[0]);
      }
    }
  }, [activeTab, selectedPresYear, allInspections, isDemoMode]);

  // Auto select latest available year and month for Approvals tab
  useEffect(() => {
    if (activeTab === 'approvals' && allInspections && allInspections.length > 0) {
      const years = getAvailableYearsForApproval(allInspections, isDemoMode);
      const latestYear = years[0] || '2026';
      setSelectedApprovalYear(latestYear);
      
      const months = getAvailableMonthsForApproval(latestYear, allInspections, isDemoMode);
      if (months.length > 0) {
        setSelectedApprovalMonth(months[0]);
      }
    }
  }, [activeTab, allInspections, isDemoMode]);

  // Fetch Users
  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/users');
      const result = await res.json();
      setIsDemoMode(result.isDemo || false);
      if (result.isDemo) {
        const local = localStorage.getItem('users_profile_mock');
        if (local && JSON.parse(local).length >= 10) {
          setUsers(JSON.parse(local));
        } else {
          setUsers(result.data);
          localStorage.setItem('users_profile_mock', JSON.stringify(result.data));
        }
      } else {
        setUsers(result.data || []);
      }
    } catch (err) {
      console.error(err);
      const local = localStorage.getItem('users_profile_mock');
      if (local) setUsers(JSON.parse(local));
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch Inspections
  const fetchInspections = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/inspection', { cache: 'no-store' });
      const result = await res.json();
      if (res.ok && result.data) {
        setAllInspections(result.data);
        setSelectedInspectionDate(prev => {
          if (prev) return prev;
          const uniqueDates = [...new Set(result.data.map(i => i.inspected_at).filter(Boolean))].sort((a, b) => new Date(b) - new Date(a));
          return uniqueDates[0] || '';
        });
      }
    } catch (err) {
      console.error('Error fetching inspections:', err);
    } finally {
      setIsLoading(false);
    }
  };


  const handleDownloadChart = async (containerId, fileName) => {
    if (typeof window === 'undefined') return;
    const html2canvas = html2canvasRef.current;
    if (!html2canvas) {
      setAdminMessage({ text: 'ระบบกำลังโหลดไลบรารีสำหรับดาวน์โหลด กรุณาลองอีกครั้งใน 1-2 วินาที', type: 'error' });
      return;
    }

    const element = document.getElementById(containerId);
    if (!element) {
      setAdminMessage({ text: 'ไม่พบกล่องข้อมูลกราฟที่ต้องการดาวน์โหลด', type: 'error' });
      return;
    }

    setAdminMessage({ text: 'กำลังจัดเตรียมรูปภาพสำหรับดาวน์โหลด...', type: 'success' });
    setIsExporting(true);

    try {
      // Save original styles
      const originalWidth = element.style.width;
      const originalHeight = element.style.height;
      const originalMinWidth = element.style.minWidth;
      const originalMinHeight = element.style.minHeight;
      const originalAspectRatio = element.style.aspectRatio;

      // Find internal chart wrapper and save original height
      const chartWrapper = element.querySelector('.chart-wrapper');
      let originalChartHeight = '';
      if (chartWrapper) {
        originalChartHeight = chartWrapper.style.height;
      }

      // Temporarily set a perfect 16:9 widescreen desktop size for high-quality capture
      element.style.width = '1120px';
      element.style.minWidth = '1120px';
      element.style.height = '630px';
      element.style.minHeight = '630px';
      element.style.aspectRatio = '16/9';
      
      if (chartWrapper) {
        chartWrapper.style.height = '480px';
      }

      // Force a reflow/repaint so Recharts resizes to the new dimensions
      window.dispatchEvent(new Event('resize'));
      
      // Wait for fonts to be completely loaded in the DOM before screenshot
      if (document.fonts) {
        await document.fonts.ready;
      }
      
      // Wait a bit for Recharts to update its responsive container size and hide tooltip
      await new Promise(resolve => setTimeout(resolve, 700));

      const canvas = await html2canvas(element, {
        backgroundColor: '#ffffff',
        scale: 2,
        useCORS: true,
        logging: false
      });
      
      // Restore original styles
      element.style.width = originalWidth;
      element.style.minWidth = originalMinWidth;
      element.style.height = originalHeight;
      element.style.minHeight = originalMinHeight;
      element.style.aspectRatio = originalAspectRatio;
      
      if (chartWrapper) {
        chartWrapper.style.height = originalChartHeight;
      }
      
      setIsExporting(false);
      
      // Trigger another resize to restore screen presentation layout
      window.dispatchEvent(new Event('resize'));

      const imgData = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = imgData;
      link.download = `${fileName}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setAdminMessage({ text: 'ดาวน์โหลดรูปภาพกราฟสำเร็จแล้ว!', type: 'success' });
      setTimeout(() => setAdminMessage({ text: '', type: '' }), 3000);
    } catch (err) {
      console.error('Failed to export chart image:', err);
      setIsExporting(false);
      setAdminMessage({ text: 'เกิดข้อผิดพลาดในการบันทึกรูปภาพ: ' + err.message, type: 'error' });
      setTimeout(() => setAdminMessage({ text: '', type: '' }), 5000);
    }
  };

  const handleDownloadAllCharts = async () => {
    if (typeof window === 'undefined') return;
    const html2canvas = html2canvasRef.current;
    if (!html2canvas) {
      setAdminMessage({ text: 'ระบบกำลังโหลดไลบรารีสำหรับดาวน์โหลด กรุณาลองอีกครั้งใน 1-2 วินาที', type: 'error' });
      return;
    }

    const originalDept = selectedPresDept;
    setAdminMessage({ text: 'กำลังเริ่มต้นบันทึกรูปภาพกราฟของทุกแผนก...', type: 'success' });

    try {
      for (let i = 0; i < DEPTS_LIST.length; i++) {
        const dept = DEPTS_LIST[i];
        setSelectedPresDept(dept);

        // Wait for React re-render & Recharts layout computation
        await new Promise(resolve => setTimeout(resolve, 950));

        const containerId = `pres-chart-dept-${i}`;
        const fileName = `chart_${dept}_${selectedPresMonth}_${selectedPresYear}`;
        
        setAdminMessage({ 
          text: `กำลังบันทึกรูปภาพแผนกที่ ${i + 1}/${DEPTS_LIST.length}: แผนก ${dept}...`, 
          type: 'success' 
        });

        // Run the custom download capture logic synchronously inside loop
        const element = document.getElementById(containerId);
        if (element) {
          setIsExporting(true);
          const originalWidth = element.style.width;
          const originalHeight = element.style.height;
          const originalMinWidth = element.style.minWidth;
          const originalMinHeight = element.style.minHeight;
          const originalAspectRatio = element.style.aspectRatio;

          const chartWrapper = element.querySelector('.chart-wrapper');
          let originalChartHeight = '';
          if (chartWrapper) {
            originalChartHeight = chartWrapper.style.height;
          }

          element.style.width = '1120px';
          element.style.minWidth = '1120px';
          element.style.height = '630px';
          element.style.minHeight = '630px';
          element.style.aspectRatio = '16/9';
          
          if (chartWrapper) {
            chartWrapper.style.height = '480px';
          }

          window.dispatchEvent(new Event('resize'));
          
          if (document.fonts) {
            await document.fonts.ready;
          }
          await new Promise(resolve => setTimeout(resolve, 800));

          const canvas = await html2canvas(element, {
            backgroundColor: '#ffffff',
            scale: 2,
            useCORS: true,
            logging: false
          });
          
          element.style.width = originalWidth;
          element.style.minWidth = originalMinWidth;
          element.style.height = originalHeight;
          element.style.minHeight = originalMinHeight;
          element.style.aspectRatio = originalAspectRatio;
          
          if (chartWrapper) {
            chartWrapper.style.height = originalChartHeight;
          }
          
          setIsExporting(false);
          window.dispatchEvent(new Event('resize'));

          const imgData = canvas.toDataURL('image/png');
          const link = document.createElement('a');
          link.href = imgData;
          link.download = `${fileName}.png`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        }
      }

      setSelectedPresDept(originalDept);
      setAdminMessage({ text: 'บันทึกรูปภาพกราฟของทุกแผนกสำเร็จครบถ้วนแล้ว!', type: 'success' });
      setTimeout(() => setAdminMessage({ text: '', type: '' }), 4000);
    } catch (err) {
      console.error('Failed to export all charts:', err);
      setSelectedPresDept(originalDept);
      setIsExporting(false);
      setAdminMessage({ text: 'เกิดข้อผิดพลาดในการบันทึกรูปภาพรวม: ' + err.message, type: 'error' });
      setTimeout(() => setAdminMessage({ text: '', type: '' }), 5055);
    }
  };

  const appendMonthlyInspectionWorksheet = (wb, sheetName, monthName, monthIndex, yearNum, dynamicMapping) => {
    const monthlyInspections = allInspections.filter(ins => {
      if (!ins.inspected_at) return false;
      const parts = ins.inspected_at.split('-');
      if (parts.length < 3) return false;
      return parseInt(parts[0], 10) === yearNum && (parseInt(parts[1], 10) - 1) === monthIndex;
    });

    const dates = [...new Set(monthlyInspections.map(ins => ins.inspected_at))].sort();
    const displayWeeksCount = Math.max(4, dates.length);
    const totalCols = 2 + 4 * displayWeeksCount;

    const ws = wb.addWorksheet(sheetName, {
      views: [{ showGridLines: true }]
    });

    const borderThin = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
    };

    const borderSummary = {
      top: { style: 'thin', color: { argb: 'FF94A3B8' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'double', color: { argb: 'FF334155' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
    };

    const row1 = ws.getRow(1);
    row1.height = 24;
    row1.getCell(1).value = 'บริษัท พี.เอส.ฟู้ด โปรดักส์ จำกัด';
    row1.getCell(1).font = { name: 'Sarabun', size: 12, bold: true, color: { argb: 'FF1E293B' } };
    row1.getCell(1).alignment = { vertical: 'middle', horizontal: 'left' };

    row1.getCell(totalCols - 1).value = 'FM - QC - 08/03 Rev.07';
    row1.getCell(totalCols - 1).font = { name: 'Sarabun', size: 10, bold: true, color: { argb: 'FF64748B' } };
    row1.getCell(totalCols - 1).alignment = { vertical: 'middle', horizontal: 'right' };
    ws.mergeCells(1, totalCols - 1, 1, totalCols);

    const row2 = ws.getRow(2);
    row2.height = 28;
    row2.getCell(1).value = 'รายงานการตรวจนับจำนวนแมลง';
    row2.getCell(1).font = { name: 'Sarabun', size: 15, bold: true, color: { argb: 'FF0F172A' } };
    row2.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };
    ws.mergeCells(2, 1, 2, totalCols);

    const row3 = ws.getRow(3);
    row3.height = 20;
    row3.getCell(1).value = `ประจำเดือน ${monthName} พ.ศ. ${yearNum + 543}`;
    row3.getCell(1).font = { name: 'Sarabun', size: 11, bold: true, color: { argb: 'FF475569' } };
    row3.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };
    ws.mergeCells(3, 1, 3, totalCols);

    ws.getRow(4).height = 8;

    const rHeader1 = 5;
    const rHeader2 = 6;
    const rHeader3 = 7;

    ws.getRow(rHeader1).height = 24;
    ws.getRow(rHeader2).height = 22;
    ws.getRow(rHeader3).height = 22;

    const cellDept = ws.getCell(rHeader1, 1);
    cellDept.value = 'แผนก';
    cellDept.font = { name: 'Sarabun', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    cellDept.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    cellDept.alignment = { vertical: 'middle', horizontal: 'center' };
    ws.mergeCells(rHeader1, 1, rHeader3, 1);

    const cellTrap = ws.getCell(rHeader1, 2);
    cellTrap.value = 'NO. เครื่องดักแมลง';
    cellTrap.font = { name: 'Sarabun', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    cellTrap.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    cellTrap.alignment = { vertical: 'middle', horizontal: 'center' };
    ws.mergeCells(rHeader1, 2, rHeader3, 2);

    const insectHeaderStyles = [
      { name: 'แมลงวัน', bg: 'E0F2FE', fontColor: '0369A1' },
      { name: 'ยุง', bg: 'FCE7F3', fontColor: 'BE185D' },
      { name: 'มด', bg: 'FEF3C7', fontColor: 'B45309' },
      { name: 'อื่นๆ', bg: 'DCFCE7', fontColor: '15803D' }
    ];

    const weekHeaderColors = ['FF1E40AF', 'FF2563EB', 'FF1D4ED8', 'FF3B82F6', 'FF1E3A8A'];

    for (let w = 0; w < displayWeeksCount; w++) {
      const startCol = 3 + w * 4;
      const endCol = startCol + 3;
      const dateStr = dates[w] || `สัปดาห์ที่ ${w + 1}`;

      const h1 = ws.getCell(rHeader1, startCol);
      h1.value = `วันตรวจนับ: ${dateStr}`;
      h1.font = { name: 'Sarabun', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
      h1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: weekHeaderColors[w % weekHeaderColors.length] } };
      h1.alignment = { vertical: 'middle', horizontal: 'center' };
      ws.mergeCells(rHeader1, startCol, rHeader1, endCol);

      const h2 = ws.getCell(rHeader2, startCol);
      h2.value = 'จำนวนแมลงบนแผ่นกาว (ตัว)';
      h2.font = { name: 'Sarabun', size: 10, bold: true, color: { argb: 'FF1E293B' } };
      h2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
      h2.alignment = { vertical: 'middle', horizontal: 'center' };
      ws.mergeCells(rHeader2, startCol, rHeader2, endCol);

      for (let insIdx = 0; insIdx < 4; insIdx++) {
        const col = startCol + insIdx;
        const h3 = ws.getCell(rHeader3, col);
        const conf = insectHeaderStyles[insIdx];
        h3.value = conf.name;
        h3.font = { name: 'Sarabun', size: 10, bold: true, color: { argb: 'FF' + conf.fontColor } };
        h3.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + conf.bg } };
        h3.alignment = { vertical: 'middle', horizontal: 'center' };
        h3.border = borderThin;
      }
    }

    for (let r = rHeader1; r <= rHeader3; r++) {
      for (let c = 1; c <= totalCols; c++) {
        ws.getCell(r, c).border = borderThin;
      }
    }

    const DEPT_STYLE_THEMES = {
      'หน้าร้านใหม่': { headerBg: 'FEF08A', textCol: '854D0E', rowBg: 'FEFCE8' },
      'โรงฆ่า': { headerBg: 'FED7AA', textCol: '9A3412', rowBg: 'FFF7ED' },
      'ตัดแต่ง': { headerBg: 'BBF7D0', textCol: '166534', rowBg: 'F0FDF4' },
      'โหลด เฟส 5': { headerBg: 'FDE68A', textCol: '92400E', rowBg: 'FFFBEB' },
      'เฟส 6': { headerBg: 'FECDD3', textCol: '9F1239', rowBg: 'FFF1F2' },
      'คลัง3': { headerBg: 'BAE6FD', textCol: '075985', rowBg: 'F0F9FF' },
      'หมูบด': { headerBg: 'D9F99D', textCol: '3F6212', rowBg: 'F7FEE7' },
      'Slice ผลิต': { headerBg: 'E9D5FF', textCol: '6B21A8', rowBg: 'FAF5FF' },
      'อนามัย': { headerBg: 'FEF08A', textCol: '713F12', rowBg: 'FEFCE8' },
      'ล้างตะกร้า': { headerBg: 'E2E8F0', textCol: '334155', rowBg: 'F8FAFC' }
    };

    const baseDeptsOrder = [
      'หน้าร้านใหม่', 'โรงฆ่า', 'ตัดแต่ง', 'โหลด เฟส 5', 'เฟส 6',
      'คลัง3', 'หมูบด', 'Slice ผลิต', 'อนามัย', 'ล้างตะกร้า'
    ];
    const dynamicDepts = deriveDepartmentsList();
    const deptsOrder = [
      ...baseDeptsOrder,
      ...dynamicDepts.filter(d => !baseDeptsOrder.includes(d))
    ];

    const thresholds = [30, 50, 10, 100];
    let currentRow = 8;

    deptsOrder.forEach((dept) => {
      const traps = dynamicMapping[dept] || DEPT_TRAPS_MAPPING[dept] || [];
      if (traps.length === 0) return;

      const deptTheme = DEPT_STYLE_THEMES[dept] || { headerBg: 'F1F5F9', textCol: '1E293B', rowBg: 'FFFFFF' };
      const startRow = currentRow;

      traps.forEach((trap) => {
        const row = ws.getRow(currentRow);
        row.height = 21;

        row.getCell(1).value = dept;

        const cTrap = row.getCell(2);
        cTrap.value = trap;
        cTrap.font = { name: 'Sarabun', size: 10, color: { argb: 'FF334155' } };
        cTrap.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
        cTrap.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + deptTheme.rowBg } };
        cTrap.border = borderThin;

        for (let w = 0; w < displayWeeksCount; w++) {
          const dateStr = dates[w];
          const dbArea = `${dept}: ${trap}`;
          const matches = dateStr ? monthlyInspections.filter(ins => ins.area === dbArea && ins.inspected_at === dateStr) : [];

          let flies = 0, mosquitoes = 0, ants = 0, others = 0;
          matches.forEach(m => {
            const type = m.insect_type || '';
            if (type.includes('Flies') || type.includes('แมลงวัน')) flies += m.count || 0;
            else if (type.includes('Mosquitoes') || type.includes('ยุง')) mosquitoes += m.count || 0;
            else if (type.includes('Ants') || type.includes('มด')) ants += m.count || 0;
            else others += m.count || 0;
          });

          const counts = [flies, mosquitoes, ants, others];

          for (let insIdx = 0; insIdx < 4; insIdx++) {
            const col = 3 + w * 4 + insIdx;
            const cell = row.getCell(col);
            const val = counts[insIdx];

            cell.value = val;
            cell.alignment = { vertical: 'middle', horizontal: 'center' };
            cell.border = borderThin;

            const limit = thresholds[insIdx];
            if (val > limit) {
              cell.font = { name: 'Sarabun', size: 10, bold: true, color: { argb: 'FFDC2626' } };
              cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
            } else if (val === 0) {
              cell.font = { name: 'Sarabun', size: 10, color: { argb: 'FF94A3B8' } };
              cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + deptTheme.rowBg } };
            } else {
              cell.font = { name: 'Sarabun', size: 10, color: { argb: 'FF1E293B' } };
              cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + deptTheme.rowBg } };
            }
          }
        }

        currentRow++;
      });

      const endRow = currentRow - 1;

      if (endRow >= startRow) {
        ws.mergeCells(startRow, 1, endRow, 1);
        const mergedDeptCell = ws.getCell(startRow, 1);
        mergedDeptCell.value = dept;
        mergedDeptCell.font = { name: 'Sarabun', size: 10.5, bold: true, color: { argb: 'FF' + deptTheme.textCol } };
        mergedDeptCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + deptTheme.headerBg } };
        mergedDeptCell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };

        for (let r = startRow; r <= endRow; r++) {
          ws.getCell(r, 1).border = borderThin;
        }
      }
    });

    const rTotal = ws.getRow(currentRow);
    rTotal.height = 24;
    rTotal.getCell(1).value = 'รวมทั้งหมด';
    rTotal.getCell(1).font = { name: 'Sarabun', size: 11, bold: true, color: { argb: 'FF0F172A' } };
    rTotal.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    rTotal.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };
    ws.mergeCells(currentRow, 1, currentRow, 2);

    for (let c = 1; c <= 2; c++) {
      rTotal.getCell(c).border = borderSummary;
    }

    for (let col = 3; col <= totalCols; col++) {
      const cell = rTotal.getCell(col);
      const colLetter = ws.getColumn(col).letter;
      cell.value = { formula: `SUM(${colLetter}8:${colLetter}${currentRow - 1})` };
      cell.font = { name: 'Sarabun', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.border = borderSummary;
    }

    currentRow += 2;

    const rFoot = ws.getRow(currentRow);
    rFoot.height = 24;
    rFoot.getCell(1).value = 'ผู้ตรวจนับ: ...........................................................                  ผู้ตรวจสอบ/รับทราบ: ...........................................................';
    rFoot.getCell(1).font = { name: 'Sarabun', size: 10, italic: true, color: { argb: 'FF475569' } };
    rFoot.getCell(1).alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    ws.mergeCells(currentRow, 1, currentRow, totalCols);

    ws.getColumn(1).width = 16;
    ws.getColumn(2).width = 46;
    for (let c = 3; c <= totalCols; c++) {
      ws.getColumn(c).width = 10.5;
    }
  };

  const downloadExcelWorkbook = async (wb, fileName) => {
    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportExcel = async () => {
    if (typeof window === 'undefined') return;
    setAdminMessage({ text: 'กำลังจัดเตรียมไฟล์รายงาน Excel (พร้อมจัดแถบสีสวยงาม)...', type: 'success' });

    try {
      const ExcelJSModule = await import('exceljs');
      const ExcelJS = ExcelJSModule.default || ExcelJSModule;

      const yearNum = parseInt(selectedPresYear, 10);
      const monthNamesTh = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
      const monthIndex = monthNamesTh.indexOf(selectedPresMonth);
      const dynamicMapping = deriveDeptTrapsMapping();

      const wb = new ExcelJS.Workbook();
      appendMonthlyInspectionWorksheet(wb, 'รายงานตรวจนับแมลง', selectedPresMonth, monthIndex, yearNum, dynamicMapping);

      await downloadExcelWorkbook(wb, `รายงานตรวจนับแมลง_${selectedPresMonth}_${selectedPresYear}.xlsx`);

      setAdminMessage({ text: 'ดาวน์โหลดไฟล์รายงาน Excel สวยงามสำเร็จแล้ว!', type: 'success' });
      setTimeout(() => setAdminMessage({ text: '', type: '' }), 3000);
    } catch (err) {
      console.error('Failed to export Excel report:', err);
      setAdminMessage({ text: 'เกิดข้อผิดพลาดในการสร้าง Excel: ' + err.message, type: 'error' });
      setTimeout(() => setAdminMessage({ text: '', type: '' }), 5000);
    }
  };

  const handleExportYearlyExcel = async () => {
    if (typeof window === 'undefined') return;
    const yearNum = parseInt(selectedPresYear, 10);
    const yearBE = yearNum + 543;
    setAdminMessage({ text: `กำลังจัดเตรียมไฟล์รายงาน Excel ทั้งปี ${yearBE} (12 เดือน / 12 ชีท)...`, type: 'success' });

    try {
      const ExcelJSModule = await import('exceljs');
      const ExcelJS = ExcelJSModule.default || ExcelJSModule;

      const monthNamesTh = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
      const dynamicMapping = deriveDeptTrapsMapping();

      const wb = new ExcelJS.Workbook();
      monthNamesTh.forEach((monthName, monthIdx) => {
        appendMonthlyInspectionWorksheet(wb, monthName, monthName, monthIdx, yearNum, dynamicMapping);
      });

      await downloadExcelWorkbook(wb, `รายงานตรวจนับแมลง_ทั้งปี_${yearBE}.xlsx`);

      setAdminMessage({ text: `ดาวน์โหลดไฟล์รายงาน Excel ทั้งปี ${yearBE} (12 ชีท) สำเร็จแล้ว!`, type: 'success' });
      setTimeout(() => setAdminMessage({ text: '', type: '' }), 3000);
    } catch (err) {
      console.error('Failed to export yearly Excel report:', err);
      setAdminMessage({ text: 'เกิดข้อผิดพลาดในการสร้าง Excel ทั้งปี: ' + err.message, type: 'error' });
      setTimeout(() => setAdminMessage({ text: '', type: '' }), 5000);
    }
  };

  const handleDownloadJsonBackup = async () => {
    if (typeof window === 'undefined') return;
    setAdminMessage({ text: 'กำลังดาวน์โหลดข้อมูลสำรองฐานข้อมูล...', type: 'success' });

    try {
      const resUsers = await fetch('/api/users');
      const jsonUsers = await resUsers.json();
      const usersData = jsonUsers.data || [];

      const resInspections = await fetch('/api/inspection', { cache: 'no-store' });
      const jsonInspections = await resInspections.json();
      const inspectionsData = jsonInspections.data || [];

      const backupData = {
        backup_timestamp: new Date().toISOString(),
        version: '1.0.0',
        users_profile: usersData,
        insect_inspections: inspectionsData
      };

      const jsonStr = JSON.stringify(backupData, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      const nowStr = new Date().toISOString().slice(0, 10);
      const timeStr = new Date().toTimeString().slice(0, 5).replace(':', '');
      link.href = url;
      link.download = `insect_db_backup_${nowStr}_${timeStr}.json`;
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setAdminMessage({ text: 'ดาวน์โหลดข้อมูลสำรองฐานข้อมูลระบบสำเร็จแล้ว!', type: 'success' });
      setTimeout(() => setAdminMessage({ text: '', type: '' }), 3000);

    } catch (err) {
      console.error('Failed to backup database:', err);
      setAdminMessage({ text: 'เกิดข้อผิดพลาดในการสำรองฐานข้อมูล: ' + err.message, type: 'error' });
      setTimeout(() => setAdminMessage({ text: '', type: '' }), 5000);
    }
  };

  const handleCopySummary = (text) => {
    if (typeof window === 'undefined') return;
    navigator.clipboard.writeText(text);
    setAdminMessage({ text: 'คัดลอกข้อความสรุปวิเคราะห์ลงคลิปบอร์ดแล้ว!', type: 'success' });
    setTimeout(() => setAdminMessage({ text: '', type: '' }), 3000);
  };

  const syncCurrentUser = () => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('currentSimulatedUser');
      if (saved) {
        try {
          const parsedUser = JSON.parse(saved);
          setCurrentUser(parsedUser);
          if (parsedUser?.role?.toLowerCase() === 'operator') {
            setActiveTab('inspections');
          }
        } catch (e) {}
      } else {
        window.location.href = '/login';
      }
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const existingLink = document.getElementById('google-font-niramit-link');
      if (!existingLink) {
        const link = document.createElement('link');
        link.id = 'google-font-niramit-link';
        link.href = 'https://fonts.googleapis.com/css2?family=Niramit:wght@300;400;500;600;700&display=swap';
        link.rel = 'stylesheet';
        document.head.appendChild(link);
      }
    }
    setMounted(true);
    fetchUsers();
    fetchInspections();

    syncCurrentUser();
    window.addEventListener('currentSimulatedUserChanged', syncCurrentUser);
    return () => {
      window.removeEventListener('currentSimulatedUserChanged', syncCurrentUser);
    };
  }, []);

  // Fetch Audit Logs (API + localStorage fallback)
  const fetchAuditLogs = async () => {
    let localLogs = [];
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('pest_edit_audit_logs');
        if (raw) localLogs = JSON.parse(raw);
      } catch (e) {}
    }
    try {
      const res = await fetch('/api/audit-logs', { cache: 'no-store' });
      const result = await res.json();
      if (res.ok && Array.isArray(result.data) && !result.tablePending && result.data.length > 0) {
        setAuditLogs(result.data);
        return;
      }
    } catch (e) {}
    setAuditLogs(Array.isArray(localLogs) ? localLogs : []);
  };

  const recordAuditLog = async ({ category, action, target_period, target_scope, reason, summary, changes = [] }) => {
    const entry = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actor_name: currentUser?.full_name || currentUser?.name || currentUser?.username || 'ไม่ระบุ',
      actor_username: currentUser?.username || '',
      actor_role: currentUser?.role || 'Operator',
      category,
      action,
      target_period,
      target_scope,
      reason: reason || '',
      summary: summary || '',
      changes,
      created_at: new Date().toISOString()
    };

    setAuditLogs(prev => {
      const next = [entry, ...prev].slice(0, 200);
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('pest_edit_audit_logs', JSON.stringify(next));
        } catch (e) {}
      }
      return next;
    });

    try {
      await fetch('/api/audit-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry)
      });
    } catch (e) {
      console.warn('Could not persist audit log to server:', e);
    }
  };

  // Auto-refresh when tab changes
  useEffect(() => {
    if (activeTab === 'inspections' || activeTab === 'presentation' || activeTab === 'approvals') {
      fetchInspections();
      if (activeTab === 'inspections') fetchAuditLogs();
    } else {
      fetchUsers();
    }
  }, [activeTab]);

  // --- MONTHLY COMPLETENESS & APPROVAL LOGIC ---
  const getRequiredWeeksCount = (year, monthIdx, weeksMap, uniqueDates) => {
    if ((weeksMap && weeksMap[5]) || (uniqueDates && uniqueDates.size >= 5)) {
      return 5;
    }
    return 4;
  };

  const getWeekOfMonth = (dateString) => {
    const date = new Date(dateString);
    const day = date.getDate();
    if (day <= 7) return 1;
    if (day <= 14) return 2;
    if (day <= 21) return 3;
    if (day <= 28) return 4;
    return 5; // Day 29, 30, 31
  };

  const isAutoApprovedDate = (dateStr) => {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return false;
    return d < new Date('2026-10-01');
  };

  useEffect(() => {
    if (mounted && selectedApprovalYear && selectedApprovalMonth) {
      const year = parseInt(selectedApprovalYear, 10);
      const months = [
        'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
        'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
      ];
      const monthIdx = months.indexOf(selectedApprovalMonth);
      const statusKey = `monthStatus_${selectedApprovalMonth}_${year}`;
      let currentStatus = localStorage.getItem(statusKey);
      
      // Auto-approved if before June 1, 2026 (BE 2569 / 2026 AD)
      const isPastData = new Date(year, monthIdx, 15) < new Date('2026-10-01');
      if (isPastData) {
        currentStatus = 'Approved';
        localStorage.setItem(statusKey, 'Approved');
      } else if (!currentStatus) {
        // Check in adminMonthlyReports from Supabase
        const yStr = String(year);
        const mStr = String(monthIdx + 1).padStart(2, '0');
        const targetPrefix = `${yStr}-${mStr}`;
        const rep = (adminMonthlyReports || []).find(r => r.report_month && r.report_month.startsWith(targetPrefix));
        if (rep && ((rep.dept_head_signed && rep.qa_manager_signed) || (rep.department === 'ALL' && rep.qa_manager_signed) || rep.ai_analysis_text?.includes('Admin'))) {
          currentStatus = 'Approved';
          localStorage.setItem(statusKey, 'Approved');
        } else if (rep && (rep.dept_head_signed || rep.qa_manager_signed)) {
          currentStatus = 'Pending';
          localStorage.setItem(statusKey, 'Pending');
        } else {
          currentStatus = 'Draft';
        }
      }
      
      setApprovalStatus(currentStatus);
      
      const uniqueDates = new Set();
      allInspections.forEach(item => {
        const itemDate = new Date(item.inspected_at);
        if (itemDate.getFullYear() === year && itemDate.getMonth() === monthIdx) {
          uniqueDates.add(item.inspected_at);
        }
      });
      
      const weeksMap = { 1: false, 2: false, 3: false, 4: false, 5: false };
      uniqueDates.forEach(dStr => {
        const wNum = getWeekOfMonth(dStr);
        weeksMap[wNum] = true;
      });
      
      const required = getRequiredWeeksCount(year, monthIdx, weeksMap, uniqueDates);
      
      const submittedWeeksList = [];
      for (let w = 1; w <= required; w++) {
        if (weeksMap[w]) {
          submittedWeeksList.push(w);
        }
      }
      
      setApprovalCompleteness({
        submittedWeeks: submittedWeeksList,
        requiredWeeks: required,
        isComplete: submittedWeeksList.length >= required
      });
    }
  }, [selectedApprovalYear, selectedApprovalMonth, allInspections, mounted, adminMonthlyReports]);

  // Handle Admin approving month for the ENTIRE system
  const handleAdminApproveMonth = async () => {
    if (typeof window !== 'undefined') {
      const year = parseInt(selectedApprovalYear, 10);
      const statusKey = `monthStatus_${selectedApprovalMonth}_${year}`;
      
      // 1. Set status in localStorage
      localStorage.setItem(statusKey, 'Approved');
      setApprovalStatus('Approved');

      // 2. Clean up any lingering auto-stamps for this month
      const beYear = year + 543;
      DEPTS_LIST.forEach(dept => {
        const key = `approval_${dept}_${selectedApprovalMonth}_${beYear}`;
        const existing = localStorage.getItem(key);
        if (existing) {
          try {
            const data = JSON.parse(existing);
            if (data.deptApproverName && (data.deptApproverName.includes('(Admin Approval)') || data.deptApproverName.includes('Auto-Approved'))) {
              data.deptApproved = false;
              data.deptApprovedAt = '';
              data.deptApproverName = '';
              data.deptComment = '';
              localStorage.setItem(key, JSON.stringify(data));
            }
          } catch {}
        }
      });

      // 3. Sync to Supabase monthly_reports (shared across all browsers)
      const months = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
      const mIdx = months.indexOf(selectedApprovalMonth);
      if (mIdx !== -1) {
        const monthStr = String(mIdx + 1).padStart(2, '0');
        const reportMonth = `${year}-${monthStr}-01`;
        try {
          await fetch('/api/monthly-reports', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              report_month: reportMonth,
              department: 'ALL',
              dept_head_signed: false,
              qa_manager_signed: true,
              qa_manager_date: new Date().toISOString(),
              ai_analysis_text: 'อนุมัติทั้งระบบโดย Admin'
            })
          });
          // Update local state
          setAdminMonthlyReports(prev => [
            ...prev.filter(r => !(r.report_month && r.report_month.startsWith(`${year}-${monthStr}`))),
            { report_month: reportMonth, department: 'ALL', dept_head_signed: false, qa_manager_signed: true, ai_analysis_text: 'อนุมัติทั้งระบบโดย Admin' }
          ]);
        } catch (err) {
          console.error('Failed to sync to Supabase monthly_reports:', err);
        }
      }

      setAdminMessage({ 
        text: `อนุมัติรายงานประจำเดือน ${selectedApprovalMonth} ${year + 543} ทั้งระบบเรียบร้อยแล้ว! ทุกแผนกและผู้ใช้งานทุกคนจะมองเห็นข้อมูลที่อนุมัตินี้ทันที`, 
        type: 'success' 
      });
    }
  };

  // Handle Admin resetting month to Draft
  const handleAdminResetMonth = async () => {
    if (!confirm(`ยืนยันการยกเลิกการอนุมัติเดือน ${selectedApprovalMonth} ใช่หรือไม่? (สถานะจะกลับเป็น Draft)`)) return;
    if (typeof window !== 'undefined') {
      const year = parseInt(selectedApprovalYear, 10);
      const statusKey = `monthStatus_${selectedApprovalMonth}_${year}`;
      localStorage.setItem(statusKey, 'Draft');
      setApprovalStatus('Draft');

      // Sync to Supabase monthly_reports
      const months = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
      const mIdx = months.indexOf(selectedApprovalMonth);
      if (mIdx !== -1) {
        const monthStr = String(mIdx + 1).padStart(2, '0');
        const reportMonth = `${year}-${monthStr}-01`;
        try {
          await fetch('/api/monthly-reports', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              report_month: reportMonth,
              department: 'ALL',
              dept_head_signed: false,
              qa_manager_signed: false
            })
          });
          setAdminMonthlyReports(prev => prev.filter(r => !(r.report_month && r.report_month.startsWith(`${year}-${monthStr}`))));
        } catch (err) {
          console.error('Failed to sync to Supabase monthly_reports:', err);
        }
      }

      setAdminMessage({ 
        text: `ยกเลิกการอนุมัติเดือน ${selectedApprovalMonth} ${year + 543} แล้ว (เปลี่ยนสถานะกลับเป็น Draft)`, 
        type: 'info' 
      });
    }
  };

  const handleSendApprovalReport = () => {
    if (typeof window !== 'undefined') {
      const year = parseInt(selectedApprovalYear, 10);
      const statusKey = `monthStatus_${selectedApprovalMonth}_${year}`;
      
      localStorage.setItem(statusKey, 'Pending');
      setApprovalStatus('Pending');
      setAdminMessage({ text: `ส่งรายงานประจำเดือน ${selectedApprovalMonth} ${year + 543} ให้หัวหน้าอนุมัติเรียบร้อยแล้ว!`, type: 'success' });
      
      // Clear message after 4s
      setTimeout(() => {
        setAdminMessage({ text: '', type: '' });
      }, 4000);
    }
  };

  // Clear admin message after 4 seconds
  useEffect(() => {
    if (adminMessage.text) {
      const timer = setTimeout(() => {
        setAdminMessage({ text: '', type: '' });
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [adminMessage.text]);

  // Load inspection rows for selected department (or ALL departments) and date (Light Traps)
  const handleLoadInspectionData = () => {
    if (!selectedInspectionDept || !selectedInspectionDate) {
      setInspectionRows([]);
      return;
    }

    const dynamicMapping = deriveDeptTrapsMapping();
    const targetDate = selectedInspectionDate;
    const targetDepts = selectedInspectionDept === 'ALL'
      ? deriveDepartmentsList()
      : [selectedInspectionDept];

    const rows = [];
    targetDepts.forEach(dept => {
      const areas = dynamicMapping[dept] || DEPT_TRAPS_MAPPING[dept] || [];
      const matchingRecords = allInspections.filter(item => {
        if (item.inspected_at !== targetDate) return false;
        const parts = item.area.split(': ');
        return parts[0] === dept;
      });

      areas.forEach(areaName => {
        const areaFull = `${dept}: ${areaName}`;
        const recordsForArea = matchingRecords.filter(r => r.area === areaFull);

        const row = {
          department: dept,
          area: areaName,
          flies: '',
          mosquitoes: '',
          ants: '',
          others: '',
          othersDetails: []
        };

        recordsForArea.forEach(r => {
          const type = r.insect_type.toLowerCase();
          const count = r.count;
          if (type.includes('flies') || type.includes('แมลงวัน')) row.flies = count;
          else if (type.includes('mosquitoes') || type.includes('ยุง')) row.mosquitoes = count;
          else if (type.includes('ants') || type.includes('มด')) row.ants = count;
          else if (type.includes('others') || type.includes('แมลงอื่นๆ')) {
            row.others = count;
            let detailsList = [];
            if (r.details) {
              try {
                detailsList = typeof r.details === 'string' ? JSON.parse(r.details) : r.details;
              } catch (e) {
                console.error('Failed to parse details:', e);
              }
            }
            row.othersDetails = detailsList || [];
          }
        });

        rows.push(row);
      });
    });

    setInspectionRows(rows);
    setOriginalInspectionRows(rows.map(r => ({ ...r, othersDetails: [...(r.othersDetails || [])] })));
  };

  // Load Cockroach Inspection Data (localStorage + Supabase /api/pest-records)
  const loadCockroachInspectionData = async (month, year) => {
    const points = deriveCockroachPoints(null, true);
    const key = `cockroach_daily_${year}_${month}`;
    let savedRecords = {};
    let storedReason = '';
    if (typeof window !== 'undefined') {
      const raw = localStorage.getItem(key);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          savedRecords = parsed.records || {};
          storedReason = parsed.editReason || '';
        } catch (e) {}
      }
    }

    if (Object.keys(savedRecords).length === 0) {
      try {
        const res = await fetch(`/api/pest-records?type=cockroaches&year=${encodeURIComponent(year)}&month=${encodeURIComponent(month)}`, { cache: 'no-store' });
        const result = await res.json();
        const dbRow = res.ok && Array.isArray(result.data) ? result.data[0] : null;
        if (dbRow) {
          if (dbRow.daily_records && Object.keys(dbRow.daily_records).length > 0) {
            savedRecords = dbRow.daily_records;
          } else if (dbRow.point_totals) {
            points.forEach(pt => {
              const totalVal = dbRow.point_totals[pt.id] ?? dbRow.point_totals[pt.no] ?? dbRow.point_totals[String(pt.no).padStart(2, '0')];
              if (totalVal !== undefined) {
                savedRecords[pt.id] = { german: totalVal, american: 0, total: Number(totalVal) || 0, notes: '' };
              }
            });
          }
          if (!storedReason && dbRow.notes) storedReason = dbRow.notes;
        }
      } catch (e) {
        console.warn('Could not fetch cockroach records from API:', e);
      }
    }

    const rows = points.map(pt => {
      const rec = savedRecords[pt.id] || {};
      const german = rec.german !== undefined && rec.german !== null ? rec.german : '';
      const american = rec.american !== undefined && rec.american !== null ? rec.american : '';
      const total = (Number(german) || 0) + (Number(american) || 0);
      return {
        id: pt.id,
        no: pt.no,
        zone: pt.zone,
        name: pt.name,
        german,
        american,
        total,
        notes: rec.notes || ''
      };
    });
    setCockroachRows(rows);
    setCockroachEditReason(storedReason);
  };

  // Load Rodent Inspection Data (localStorage + Supabase /api/pest-records)
  const loadRodentInspectionData = async (month, year) => {
    const stations = deriveRodentStations(null, true);
    const key = `rodent_${year}_${month}`;
    let savedRecords = {};
    let storedReason = '';
    if (typeof window !== 'undefined') {
      const raw = localStorage.getItem(key);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          savedRecords = parsed.records || {};
          storedReason = parsed.editReason || '';
        } catch (e) {}
      }
    }

    if (Object.keys(savedRecords).length === 0) {
      try {
        const res = await fetch(`/api/pest-records?type=rodents&year=${encodeURIComponent(year)}&month=${encodeURIComponent(month)}`, { cache: 'no-store' });
        const result = await res.json();
        const dbRow = res.ok && Array.isArray(result.data) ? result.data[0] : null;
        if (dbRow) {
          if (dbRow.station_totals && Object.keys(dbRow.station_totals).length > 0) {
            savedRecords = dbRow.station_totals;
          }
          if (!storedReason && dbRow.notes) storedReason = dbRow.notes;
        }
      } catch (e) {
        console.warn('Could not fetch rodent records from API:', e);
      }
    }

    const rows = stations.map(st => {
      const rec = savedRecords[st.id] || {};
      const bait = rec.bait !== undefined && rec.bait !== null ? rec.bait : '';
      const cage = rec.cage !== undefined && rec.cage !== null ? rec.cage : '';
      const bucket = rec.bucket !== undefined && rec.bucket !== null ? rec.bucket : '';
      const rat = rec.rat !== undefined && rec.rat !== null ? rec.rat : '';
      const total = (Number(bait) || 0) + (Number(cage) || 0) + (Number(bucket) || 0) + (Number(rat) || 0);
      return {
        id: st.id,
        name: st.name,
        code: st.code,
        area: st.area,
        bait,
        cage,
        bucket,
        rat,
        total,
        notes: rec.notes || ''
      };
    });
    setRodentRows(rows);
    setRodentEditReason(storedReason);
  };

  // Load Lizard Inspection Data (localStorage + Supabase /api/pest-records)
  const loadLizardInspectionData = async (month, year) => {
    const stations = deriveLizardStations(null, true);
    const key = `lizard_daily_${year}_${month}`;
    let savedDaily = {};
    let savedTotals = {};
    let savedStationNotes = {};
    let storedReason = '';
    if (typeof window !== 'undefined') {
      const raw = localStorage.getItem(key);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          savedDaily = parsed.records || {};
          savedTotals = parsed.monthlyTotals || {};
          savedStationNotes = parsed.stationNotes || {};
          storedReason = parsed.editReason || '';
        } catch (e) {}
      }
    }

    if (Object.keys(savedTotals).length === 0 && Object.keys(savedDaily).length === 0) {
      try {
        const res = await fetch(`/api/pest-records?type=lizards&year=${encodeURIComponent(year)}&month=${encodeURIComponent(month)}`, { cache: 'no-store' });
        const result = await res.json();
        const dbRow = res.ok && Array.isArray(result.data) ? result.data[0] : null;
        if (dbRow) {
          savedDaily = dbRow.daily_records || {};
          stations.forEach((st, idx) => {
            const colKey = `station_${idx + 1}_total`;
            if (dbRow[colKey] !== undefined && dbRow[colKey] !== null) {
              savedTotals[st.id] = dbRow[colKey];
            }
          });
          if (!storedReason && dbRow.notes) storedReason = dbRow.notes;
        }
      } catch (e) {
        console.warn('Could not fetch lizard records from API:', e);
      }
    }

    const rows = stations.map(st => {
      let count = savedTotals[st.id] !== undefined && savedTotals[st.id] !== null ? savedTotals[st.id] : '';
      if (count === '') {
        let sum = 0;
        let hasData = false;
        Object.values(savedDaily).forEach(dayObj => {
          if (dayObj && dayObj[st.id] !== undefined && dayObj[st.id] !== '') {
            sum += Number(dayObj[st.id]) || 0;
            hasData = true;
          }
        });
        if (hasData) count = sum;
      }

      return {
        id: st.id,
        name: st.name,
        area: st.area,
        count,
        notes: savedStationNotes[st.id] || ''
      };
    });
    setLizardRows(rows);
    setLizardEditReason(storedReason);
  };

  useEffect(() => {
    handleLoadInspectionData();
  }, [selectedInspectionDept, selectedInspectionDate, allInspections]);

  // Trigger loads when month/year/tab changes
  useEffect(() => {
    if (inspectionPestCategory === 'cockroaches') {
      loadCockroachInspectionData(cockroachMonth, cockroachYear);
    } else if (inspectionPestCategory === 'rodents') {
      loadRodentInspectionData(rodentMonth, rodentYear);
    } else if (inspectionPestCategory === 'lizards') {
      loadLizardInspectionData(lizardMonth, lizardYear);
    }
  }, [inspectionPestCategory, cockroachMonth, cockroachYear, rodentMonth, rodentYear, lizardMonth, lizardYear]);

  // Sync when points are modified anywhere in the app
  useEffect(() => {
    const handlePointsSync = () => {
      if (inspectionPestCategory === 'light_traps') {
        handleLoadInspectionData();
      } else if (inspectionPestCategory === 'cockroaches') {
        loadCockroachInspectionData(cockroachMonth, cockroachYear);
      } else if (inspectionPestCategory === 'rodents') {
        loadRodentInspectionData(rodentMonth, rodentYear);
      } else if (inspectionPestCategory === 'lizards') {
        loadLizardInspectionData(lizardMonth, lizardYear);
      }
    };
    window.addEventListener('points-updated', handlePointsSync);
    return () => window.removeEventListener('points-updated', handlePointsSync);
  }, [inspectionPestCategory, selectedInspectionDept, selectedInspectionDate, cockroachMonth, cockroachYear, rodentMonth, rodentYear, lizardMonth, lizardYear]);

  // Cockroach Cell Change
  const handleCellChangeCockroach = (idx, field, val) => {
    const updated = [...cockroachRows];
    if (val === '') {
      updated[idx][field] = '';
    } else {
      const num = parseInt(val, 10);
      updated[idx][field] = isNaN(num) ? '' : Math.max(0, num);
    }
    const g = Number(updated[idx].german) || 0;
    const a = Number(updated[idx].american) || 0;
    updated[idx].total = g + a;
    setCockroachRows(updated);
  };

  // Save Cockroach Edits (localStorage + Supabase /api/pest-records)
  const handleSaveCockroachEdits = async () => {
    if (!cockroachEditReason.trim()) {
      setAdminMessage({ text: 'กรุณาระบุเหตุผลที่แก้ไขข้อมูลก่อนบันทึก', type: 'error' });
      return;
    }
    try {
      const key = `cockroach_daily_${cockroachYear}_${cockroachMonth}`;
      const recKey = `cockroach_records_${cockroachMonth}_${cockroachYear}`;
      const records = {};
      const pointTotals = {};
      let grandTotal = 0;
      cockroachRows.forEach(r => {
        const g = r.german === '' ? 0 : Number(r.german);
        const a = r.american === '' ? 0 : Number(r.american);
        const tot = g + a;
        grandTotal += tot;
        pointTotals[r.no || r.id] = tot;
        records[r.id] = {
          german: g,
          american: a,
          total: tot,
          notes: r.notes || ''
        };
      });
      const payload = {
        year: cockroachYear,
        month: cockroachMonth,
        records,
        editReason: cockroachEditReason.trim(),
        editedBy: currentUser?.name || currentUser?.username || 'admin',
        updatedAt: new Date().toISOString()
      };
      localStorage.setItem(key, JSON.stringify(payload));
      localStorage.setItem(recKey, JSON.stringify(payload));

      await fetch('/api/pest-records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'cockroaches',
          year: cockroachYear,
          month: cockroachMonth,
          grand_total: grandTotal,
          point_totals: pointTotals,
          daily_records: records,
          points_breakdown: cockroachRows.map(r => ({
            point_no: r.no,
            point_name: r.name,
            zone: r.zone,
            total: r.total
          })),
          reporter_name: payload.editedBy,
          notes: payload.editReason
        })
      });

      setAdminMessage({ text: `บันทึกข้อมูลผลตรวจนับบ้านแมลงสาบ (${cockroachMonth} ${cockroachYear}) เรียบร้อยแล้ว`, type: 'success' });
      await recordAuditLog({
        category: 'cockroaches',
        action: 'UPDATE',
        target_period: `${cockroachMonth} ${cockroachYear}`,
        target_scope: 'บ้านแมลงสาบ 23 จุด',
        reason: cockroachEditReason.trim(),
        summary: `บันทึก/แก้ไขบ้านแมลงสาบ (ยอดรวม ${grandTotal} ตัว)`,
        changes: cockroachRows
          .filter(r => (Number(r.german) || 0) + (Number(r.american) || 0) > 0)
          .slice(0, 20)
          .map(r => ({ area: r.name, insect_type: 'รวมแมลงสาบ', old_value: '-', new_value: r.total }))
      });
    } catch (err) {
      console.error(err);
      setAdminMessage({ text: 'เกิดข้อผิดพลาดในการบันทึกข้อมูล', type: 'error' });
    }
  };

  // Clear Cockroach Edits
  const handleClearCockroachEdits = () => {
    if (!confirm(`คุณต้องการล้างข้อมูลผลตรวจนับบ้านแมลงสาบเดือน ${cockroachMonth} ${cockroachYear} ทั้งหมดใช่หรือไม่?`)) return;
    const key = `cockroach_daily_${cockroachYear}_${cockroachMonth}`;
    const recKey = `cockroach_records_${cockroachMonth}_${cockroachYear}`;
    localStorage.removeItem(key);
    localStorage.removeItem(recKey);
    loadCockroachInspectionData(cockroachMonth, cockroachYear);
    setAdminMessage({ text: `ล้างข้อมูลบ้านแมลงสาบเดือน ${cockroachMonth} ${cockroachYear} เรียบร้อยแล้ว`, type: 'info' });
    recordAuditLog({
      category: 'cockroaches',
      action: 'CLEAR',
      target_period: `${cockroachMonth} ${cockroachYear}`,
      target_scope: 'บ้านแมลงสาบทั้งหมด',
      reason: cockroachEditReason.trim() || 'ล้างข้อมูลประจำเดือน',
      summary: `ล้างข้อมูลบ้านแมลงสาบเดือน ${cockroachMonth} ${cockroachYear}`
    });
  };

  // Rodent Cell Change
  const handleCellChangeRodent = (idx, field, val) => {
    const updated = [...rodentRows];
    if (val === '') {
      updated[idx][field] = '';
    } else {
      const num = parseInt(val, 10);
      updated[idx][field] = isNaN(num) ? '' : Math.max(0, num);
    }
    const b = Number(updated[idx].bait) || 0;
    const c = Number(updated[idx].cage) || 0;
    const bu = Number(updated[idx].bucket) || 0;
    const r = Number(updated[idx].rat) || 0;
    updated[idx].total = b + c + bu + r;
    setRodentRows(updated);
  };

  // Save Rodent Edits (localStorage + Supabase /api/pest-records)
  const handleSaveRodentEdits = async () => {
    if (!rodentEditReason.trim()) {
      setAdminMessage({ text: 'กรุณาระบุเหตุผลที่แก้ไขข้อมูลก่อนบันทึก', type: 'error' });
      return;
    }
    try {
      const key = `rodent_${rodentYear}_${rodentMonth}`;
      const recKey = `rodent_records_${rodentMonth}_${rodentYear}`;
      const records = {};
      let totalRatsFound = 0;
      let stationsWithActivity = 0;
      rodentRows.forEach(r => {
        const tot = Number(r.total) || 0;
        totalRatsFound += tot;
        if (tot > 0) stationsWithActivity += 1;
        records[r.id] = {
          bait: r.bait === '' ? 0 : Number(r.bait),
          cage: r.cage === '' ? 0 : Number(r.cage),
          bucket: r.bucket === '' ? 0 : Number(r.bucket),
          rat: r.rat === '' ? 0 : Number(r.rat),
          total: tot,
          notes: r.notes || ''
        };
      });
      const payload = {
        year: rodentYear,
        month: rodentMonth,
        records,
        editReason: rodentEditReason.trim(),
        editedBy: currentUser?.name || currentUser?.username || 'admin',
        updatedAt: new Date().toISOString()
      };
      localStorage.setItem(key, JSON.stringify(payload));
      localStorage.setItem(recKey, JSON.stringify(payload));

      await fetch('/api/pest-records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'rodents',
          year: rodentYear,
          month: rodentMonth,
          total_stations: rodentRows.length,
          total_rats_found: totalRatsFound,
          stations_with_activity: stationsWithActivity,
          station_totals: records,
          inspector_name: payload.editedBy,
          notes: payload.editReason
        })
      });

      setAdminMessage({ text: `บันทึกข้อมูลผลตรวจนับกับดักหนู (${rodentMonth} ${rodentYear}) เรียบร้อยแล้ว`, type: 'success' });
      await recordAuditLog({
        category: 'rodents',
        action: 'UPDATE',
        target_period: `${rodentMonth} ${rodentYear}`,
        target_scope: `กับดักหนู ${rodentRows.length} สถานี`,
        reason: rodentEditReason.trim(),
        summary: `บันทึก/แก้ไขกับดักหนู (พบหนูรวม ${totalRatsFound} ตัว)`,
        changes: rodentRows
          .filter(r => Number(r.total) > 0)
          .map(r => ({ area: r.name, insect_type: 'หนูรวม', old_value: '-', new_value: r.total }))
      });
    } catch (err) {
      console.error(err);
      setAdminMessage({ text: 'เกิดข้อผิดพลาดในการบันทึกข้อมูล', type: 'error' });
    }
  };

  // Clear Rodent Edits
  const handleClearRodentEdits = () => {
    if (!confirm(`คุณต้องการล้างข้อมูลผลตรวจนับกับดักหนูเดือน ${rodentMonth} ${rodentYear} ทั้งหมดใช่หรือไม่?`)) return;
    const key = `rodent_${rodentYear}_${rodentMonth}`;
    const recKey = `rodent_records_${rodentMonth}_${rodentYear}`;
    localStorage.removeItem(key);
    localStorage.removeItem(recKey);
    loadRodentInspectionData(rodentMonth, rodentYear);
    setAdminMessage({ text: `ล้างข้อมูลกับดักหนูเดือน ${rodentMonth} ${rodentYear} เรียบร้อยแล้ว`, type: 'info' });
    recordAuditLog({
      category: 'rodents',
      action: 'CLEAR',
      target_period: `${rodentMonth} ${rodentYear}`,
      target_scope: 'กับดักหนูทั้งหมด',
      reason: rodentEditReason.trim() || 'ล้างข้อมูลประจำเดือน',
      summary: `ล้างข้อมูลกับดักหนูเดือน ${rodentMonth} ${rodentYear}`
    });
  };

  // Lizard Cell Change
  const handleCellChangeLizard = (idx, field, val) => {
    const updated = [...lizardRows];
    if (field === 'count') {
      if (val === '') {
        updated[idx].count = '';
      } else {
        const num = parseInt(val, 10);
        updated[idx].count = isNaN(num) ? '' : Math.max(0, num);
      }
    } else {
      updated[idx][field] = val;
    }
    setLizardRows(updated);
  };

  // Save Lizard Edits (localStorage + Supabase /api/pest-records)
  const handleSaveLizardEdits = async () => {
    if (!lizardEditReason.trim()) {
      setAdminMessage({ text: 'กรุณาระบุเหตุผลที่แก้ไขข้อมูลก่อนบันทึก', type: 'error' });
      return;
    }
    try {
      const key = `lizard_daily_${lizardYear}_${lizardMonth}`;
      const recKey = `lizard_records_${lizardMonth}_${lizardYear}`;
      const monthlyTotals = {};
      const apiTotals = {};
      const stationNotes = {};
      lizardRows.forEach((r, idx) => {
        const val = r.count === '' ? 0 : Number(r.count);
        monthlyTotals[r.id] = val;
        apiTotals[idx + 1] = val;
        if (r.notes) stationNotes[r.id] = r.notes;
      });
      const existing = localStorage.getItem(key);
      let parsed = {};
      if (existing) {
        try { parsed = JSON.parse(existing); } catch (e) {}
      }
      const payload = {
        ...parsed,
        year: lizardYear,
        month: lizardMonth,
        monthlyTotals,
        stationNotes,
        records: parsed.records || {},
        editReason: lizardEditReason.trim(),
        editedBy: currentUser?.name || currentUser?.username || 'admin',
        updatedAt: new Date().toISOString()
      };
      localStorage.setItem(key, JSON.stringify(payload));
      localStorage.setItem(recKey, JSON.stringify(payload));

      await fetch('/api/pest-records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'lizards',
          year: lizardYear,
          month: lizardMonth,
          totals: apiTotals,
          daily_records: payload.records,
          reporter_name: payload.editedBy,
          notes: payload.editReason
        })
      });

      setAdminMessage({ text: `บันทึกข้อมูลผลตรวจนับกับดักจิ้งจก (${lizardMonth} ${lizardYear}) เรียบร้อยแล้ว`, type: 'success' });
      const lizardSum = lizardRows.reduce((s, r) => s + (Number(r.count) || 0), 0);
      await recordAuditLog({
        category: 'lizards',
        action: 'UPDATE',
        target_period: `${lizardMonth} ${lizardYear}`,
        target_scope: `กับดักจิ้งจก ${lizardRows.length} สถานี`,
        reason: lizardEditReason.trim(),
        summary: `บันทึก/แก้ไขกับดักจิ้งจก (รวม ${lizardSum} ตัว)`,
        changes: lizardRows
          .filter(r => Number(r.count) > 0)
          .map(r => ({ area: r.name, insect_type: 'จิ้งจก', old_value: '-', new_value: r.count }))
      });
    } catch (err) {
      console.error(err);
      setAdminMessage({ text: 'เกิดข้อผิดพลาดในการบันทึกข้อมูล', type: 'error' });
    }
  };

  // Clear Lizard Edits
  const handleClearLizardEdits = () => {
    if (!confirm(`คุณต้องการล้างข้อมูลผลตรวจนับกับดักจิ้งจกเดือน ${lizardMonth} ${lizardYear} ทั้งหมดใช่หรือไม่?`)) return;
    const key = `lizard_daily_${lizardYear}_${lizardMonth}`;
    const recKey = `lizard_records_${lizardMonth}_${lizardYear}`;
    localStorage.removeItem(key);
    localStorage.removeItem(recKey);
    loadLizardInspectionData(lizardMonth, lizardYear);
    setAdminMessage({ text: `ล้างข้อมูลกับดักจิ้งจกเดือน ${lizardMonth} ${lizardYear} เรียบร้อยแล้ว`, type: 'info' });
    recordAuditLog({
      category: 'lizards',
      action: 'CLEAR',
      target_period: `${lizardMonth} ${lizardYear}`,
      target_scope: 'กับดักจิ้งจกทั้งหมด',
      reason: lizardEditReason.trim() || 'ล้างข้อมูลประจำเดือน',
      summary: `ล้างข้อมูลกับดักจิ้งจกเดือน ${lizardMonth} ${lizardYear}`
    });
  };

  // Inspection Point Modal Handlers
  const handleOpenAddPointFromInspection = (category, defaultDept = '') => {
    const points = getStoredPoints(category);
    let nextNo = '';
    if (category === 'light_traps') {
      let maxNum = 0;
      points.forEach(p => {
        const m = p.no?.match(/\d+/);
        if (m) {
          const n = parseInt(m[0], 10);
          if (n > maxNum) maxNum = n;
        }
      });
      nextNo = `(${String(maxNum + 1).padStart(2, '0')})`;
    } else if (category === 'cockroaches') {
      let maxNum = 0;
      points.forEach(p => {
        const n = parseInt(p.no, 10);
        if (!isNaN(n) && n > maxNum) maxNum = n;
      });
      nextNo = String(maxNum + 1).padStart(2, '0');
    } else if (category === 'lizards') {
      let maxNum = 0;
      points.forEach(p => {
        const m = p.no?.match(/\d+/) || p.name?.match(/\d+/);
        if (m) {
          const n = parseInt(m[0], 10);
          if (n > maxNum) maxNum = n;
        }
      });
      nextNo = `สถานีที่ ${maxNum + 1}`;
    } else {
      nextNo = `สถานี ${points.length + 1}`;
    }

    setInspectionPointModal({
      open: true,
      mode: 'add',
      category,
      no: nextNo,
      departmentOrZone: defaultDept || (category === 'lizards' ? 'โรงงาน' : ''),
      location: '',
      code: '',
      notes: ''
    });
  };

  const handleOpenEditPointFromInspection = (category, ptObj) => {
    setInspectionPointModal({
      open: true,
      mode: 'edit',
      category,
      id: ptObj.id,
      no: ptObj.no || ptObj.name || '',
      departmentOrZone: ptObj.department || ptObj.zone || (category === 'lizards' ? 'โรงงาน' : ''),
      location: ptObj.location || ptObj.area || '',
      code: ptObj.code || '',
      notes: ptObj.notes || ''
    });
  };

  const handleSaveInspectionPointModal = () => {
    if (!inspectionPointModal) return;
    const { mode, category, id, no, departmentOrZone, location, code, notes } = inspectionPointModal;
    if (!no?.trim()) {
      alert('กรุณาระบุหมายเลขจุด');
      return;
    }

    const payload = {
      no: no.trim(),
      department: (category !== 'cockroaches' && category !== 'lizards') ? (departmentOrZone?.trim() || '') : (category === 'lizards' ? 'โรงงาน' : ''),
      zone: category === 'cockroaches' ? (departmentOrZone?.trim() || '') : '',
      location: location.trim() || departmentOrZone.trim() || (category === 'lizards' ? `จุดตรวจดักจับจิ้งจก ${no.trim()}` : ''),
      code: code ? code.trim() : '',
      status: 'active',
      notes: notes ? notes.trim() : ''
    };

    if (mode === 'add') {
      addPoint(category, payload);
      setAdminMessage({ text: `เพิ่มจุด/สถานี ${no} สำเร็จ`, type: 'success' });
    } else {
      updatePoint(category, id, payload);
      setAdminMessage({ text: `บันทึกการแก้ไขจุด/สถานี ${no} สำเร็จ`, type: 'success' });
    }

    setInspectionPointModal(null);

    // Refresh active view
    if (category === 'light_traps') {
      handleLoadInspectionData();
    } else if (category === 'cockroaches') {
      loadCockroachInspectionData(cockroachMonth, cockroachYear);
    } else if (category === 'rodents') {
      loadRodentInspectionData(rodentMonth, rodentYear);
    } else if (category === 'lizards') {
      loadLizardInspectionData(lizardMonth, lizardYear);
    }
  };

  const handleDeletePointFromInspection = (category, ptId, ptName) => {
    if (!confirm(`คุณต้องการลบจุด "${ptName}" ออกจากระบบใช่หรือไม่?\nการดำเนินการนี้จะอัปเดตแบบฟอร์มบันทึกทันที`)) return;
    deletePoint(category, ptId);
    setAdminMessage({ text: `ลบจุด ${ptName} เรียบร้อยแล้ว`, type: 'success' });

    if (category === 'light_traps') {
      handleLoadInspectionData();
    } else if (category === 'cockroaches') {
      loadCockroachInspectionData(cockroachMonth, cockroachYear);
    } else if (category === 'rodents') {
      loadRodentInspectionData(rodentMonth, rodentYear);
    } else if (category === 'lizards') {
      loadLizardInspectionData(lizardMonth, lizardYear);
    }
  };

  // Get unique dates available in database
  const getUniqueDates = () => {
    const dates = new Set();
    allInspections.forEach(item => {
      if (item.inspected_at) {
        dates.add(item.inspected_at);
      }
    });
    return [...dates].sort((a, b) => new Date(b) - new Date(a));
  };

  // --- USER FORM HANDLERS ---
  const handleSaveUser = async (e) => {
    e.preventDefault();
    if (!fullName || !username || !password) {
      setAdminMessage({ text: 'กรุณากรอกข้อมูลให้ครบถ้วน', type: 'error' });
      return;
    }
    
    const targetDept = showCustomDeptInput ? customDept.trim() : department;
    if (!targetDept) {
      setAdminMessage({ text: 'กรุณาระบุแผนก', type: 'error' });
      return;
    }

    const payload = {
      action: isEditing ? 'update' : 'create',
      id: userId || undefined,
      full_name: fullName,
      username: username,
      password: password,
      role: role,
      department: targetDept
    };

    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await res.json();
      
      if (res.ok) {
        if (result.isDemo) {
          let updatedUsers = [...users];
          if (isEditing) {
            updatedUsers = updatedUsers.map(u => u.id === userId ? { ...u, full_name: fullName, username, password, role, department: targetDept } : u);
          } else {
            const newUser = {
              id: 'mock-' + Date.now(),
              full_name: fullName,
              username,
              password,
              role,
              department: targetDept,
              created_at: new Date().toISOString()
            };
            updatedUsers.unshift(newUser);
          }
          setUsers(updatedUsers);
          localStorage.setItem('users_profile_mock', JSON.stringify(updatedUsers));
        } else {
          await fetchUsers();
        }
        
        setUserId('');
        setFullName('');
        setUsername('');
        setPassword('');
        setRole('Operator');
        setDepartment('โรงฆ่า');
        setCustomDept('');
        setShowCustomDeptInput(false);
        setIsEditing(false);
        setAdminMessage({ text: isEditing ? 'แก้ไขข้อมูลผู้ใช้สำเร็จ' : 'เพิ่มผู้ใช้สำเร็จ', type: 'success' });
      } else {
        setAdminMessage({ text: result.error || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล', type: 'error' });
      }
    } catch (err) {
      console.error(err);
      setAdminMessage({ text: 'เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์', type: 'error' });
    }
  };

  const handleEditUser = (user) => {
    setUserId(user.id);
    setFullName(user.full_name);
    setUsername(user.username);
    setPassword(user.password || '');
    setRole(user.role);
    
    if (DEPTS_LIST.includes(user.department)) {
      setDepartment(user.department);
      setShowCustomDeptInput(false);
    } else {
      setDepartment('CUSTOM');
      setCustomDept(user.department);
      setShowCustomDeptInput(true);
    }
    
    setIsEditing(true);
    setAdminMessage({ text: 'กำลังแก้ไขข้อมูลผู้ใช้งาน: ' + user.full_name, type: 'info' });
  };

  const handleDeleteUser = async (id) => {
    if (!confirm('คุณแน่ใจหรือไม่ที่จะลบผู้ใช้งานนี้?')) return;
    
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', id })
      });
      const result = await res.json();
      
      if (res.ok) {
        if (result.isDemo) {
          const updatedUsers = users.filter(u => u.id !== id);
          setUsers(updatedUsers);
          localStorage.setItem('users_profile_mock', JSON.stringify(updatedUsers));
        } else {
          await fetchUsers();
        }
        setAdminMessage({ text: 'ลบผู้ใช้งานสำเร็จ', type: 'success' });
      } else {
        setAdminMessage({ text: result.error || 'เกิดข้อผิดพลาดในการลบข้อมูล', type: 'error' });
      }
    } catch (err) {
      console.error(err);
      setAdminMessage({ text: 'เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์', type: 'error' });
    }
  };

  // --- INSPECTION EDIT HANDLERS ---
  const handleCellChange = (rowIndex, field, value) => {
    const updated = [...inspectionRows];
    if (value === '') {
      updated[rowIndex][field] = '';
    } else {
      const val = parseInt(value, 10);
      updated[rowIndex][field] = isNaN(val) ? '' : Math.max(0, val);
    }
    setInspectionRows(updated);
  };

  const handleOpenOthersModal = (rowIndex) => {
    setActiveRowIndex(rowIndex);
    setModalItems([...(inspectionRows[rowIndex].othersDetails || [])]);
    setIsOthersModalOpen(true);
  };

  const handleAddModalItem = () => {
    setModalItems([...modalItems, { name: '', count: 1 }]);
  };

  const handleModalItemChange = (idx, field, value) => {
    const updated = [...modalItems];
    if (field === 'count') {
      const val = parseInt(value, 10);
      updated[idx][field] = isNaN(val) ? 0 : Math.max(0, val);
    } else {
      updated[idx][field] = value;
    }
    setModalItems(updated);
  };

  const handleRemoveModalItem = (idx) => {
    setModalItems(modalItems.filter((_, itemIdx) => itemIdx !== idx));
  };

  const handleApplyModalItems = () => {
    if (activeRowIndex === null) return;
    const filtered = modalItems.filter(item => item.name.trim() !== '');
    const totalCount = filtered.reduce((sum, item) => sum + (Number(item.count) || 0), 0);

    const updated = [...inspectionRows];
    updated[activeRowIndex].othersDetails = filtered;
    
    // Auto-update total "others" count if breakdown exists
    if (totalCount > 0) {
      updated[activeRowIndex].others = totalCount;
    }

    setInspectionRows(updated);
    setIsOthersModalOpen(false);
    setActiveRowIndex(null);
  };

  const handleSaveInspectionEdits = async () => {
    if (!selectedInspectionDept || !selectedInspectionDate) {
      setAdminMessage({ text: 'กรุณาระบุแผนกและวันที่ตรวจนับ', type: 'error' });
      return;
    }

    setIsLoading(true);

    const formattedRows = inspectionRows.map(r => ({
      area: `${r.department || selectedInspectionDept}: ${r.area}`,
      flies: r.flies === '' ? 0 : r.flies,
      mosquitoes: r.mosquitoes === '' ? 0 : r.mosquitoes,
      ants: r.ants === '' ? 0 : r.ants,
      others: r.others === '' ? 0 : r.others,
      othersDetails: r.othersDetails || []
    }));

    try {
      const res = await fetch('/api/inspection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update',
          weekDate: selectedInspectionDate,
          rows: formattedRows
        })
      });
      const result = await res.json();
      
      if (res.ok) {
        const speciesMeta = [
          { key: 'flies', label: 'แมลงวัน' },
          { key: 'mosquitoes', label: 'ยุง' },
          { key: 'ants', label: 'มด' },
          { key: 'others', label: 'แมลงอื่นๆ' }
        ];
        const diffChanges = [];
        inspectionRows.forEach((row, idx) => {
          const orig = originalInspectionRows[idx];
          const areaFull = `${row.department || selectedInspectionDept}: ${row.area}`;
          speciesMeta.forEach(({ key, label }) => {
            const oldNum = orig && orig[key] !== '' && orig[key] !== undefined ? Number(orig[key]) : 0;
            const newNum = row[key] !== '' && row[key] !== undefined ? Number(row[key]) : 0;
            if (!orig || oldNum !== newNum || (orig[key] === '' && row[key] !== '')) {
              diffChanges.push({
                area: areaFull,
                insect_type: label,
                old_value: orig && orig[key] !== '' ? oldNum : 0,
                new_value: newNum
              });
            }
          });
        });

        await recordAuditLog({
          category: 'light_traps',
          action: 'UPDATE',
          target_period: selectedInspectionDate.split('-').reverse().join('/'),
          target_scope: selectedInspectionDept === 'ALL' ? 'ทุกแผนก' : `แผนก ${selectedInspectionDept}`,
          reason: lightTrapEditReason.trim(),
          summary: diffChanges.length > 0
            ? `แก้ไข ${diffChanges.length} รายการ (${selectedInspectionDept === 'ALL' ? 'ทุกแผนก' : `แผนก ${selectedInspectionDept}`})`
            : `บันทึกข้อมูล (${selectedInspectionDept === 'ALL' ? 'ทุกแผนก' : `แผนก ${selectedInspectionDept}`}) โดยไม่มีค่าเปลี่ยนแปลง`,
          changes: diffChanges.slice(0, 50)
        });

        setLightTrapEditReason('');
        setAdminMessage({ text: 'อัปเดตสถิติผลการตรวจนับสำเร็จเรียบร้อย!', type: 'success' });
        await fetchInspections();
      } else {
        setAdminMessage({ text: result.error || 'เกิดข้อผิดพลาดในการบันทึกสถิติ', type: 'error' });
      }
    } catch (err) {
      console.error(err);
      setAdminMessage({ text: 'เกิดข้อผิดพลาดในการติดต่อเซิร์ฟเวอร์', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteInspectionEdits = async () => {
    if (!selectedInspectionDept || selectedInspectionDept === 'ALL' || !selectedInspectionDate) return;
    if (!confirm(`คุณแน่ใจหรือไม่ที่จะลบข้อมูลผลตรวจนับของแผนก "${selectedInspectionDept}" ในวันที่ "${selectedInspectionDate}" ทั้งหมด?\nการดำเนินการนี้จะลบข้อมูลออกถาวร!`)) return;

    setIsLoading(true);

    try {
      const res = await fetch('/api/inspection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete',
          weekDate: selectedInspectionDate,
          department: selectedInspectionDept
        })
      });
      const result = await res.json();
      
      if (res.ok) {
        await recordAuditLog({
          category: 'light_traps',
          action: 'DELETE_DEPT',
          target_period: selectedInspectionDate.split('-').reverse().join('/'),
          target_scope: `แผนก ${selectedInspectionDept}`,
          reason: lightTrapEditReason.trim() || 'ลบข้อมูลรายแผนก',
          summary: `ลบข้อมูลแผนก ${selectedInspectionDept} วันที่ ${selectedInspectionDate.split('-').reverse().join('/')}`
        });
        setAdminMessage({ text: 'ลบข้อมูลผลการตรวจนับรอบนี้เรียบร้อยแล้ว!', type: 'success' });
        setInspectionRows([]);
        await fetchInspections();
      } else {
        setAdminMessage({ text: result.error || 'เกิดข้อผิดพลาดในการลบสถิติ', type: 'error' });
      }
    } catch (err) {
      console.error(err);
      setAdminMessage({ text: 'เกิดข้อผิดพลาดในการติดต่อเซิร์ฟเวอร์', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteAllDeptsInspectionEdits = async () => {
    if (!selectedInspectionDate) {
      setAdminMessage({ text: 'กรุณาระบุวันที่ที่ต้องการลบข้อมูล', type: 'error' });
      return;
    }
    if (!confirm(`⚠️ คำเตือน: คุณแน่ใจหรือไม่ที่จะลบข้อมูลผลตรวจนับของ "ทุกแผนก" ในวันที่ "${selectedInspectionDate}" ทั้งหมด?\nการดำเนินการนี้จะลบข้อมูลสถิติของทุกแผนกในรอบสัปดาห์นี้ออกถาวร!`)) return;

    setIsLoading(true);

    try {
      const res = await fetch('/api/inspection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete',
          weekDate: selectedInspectionDate,
          department: 'ALL'
        })
      });
      const result = await res.json();
      
      if (res.ok) {
        await recordAuditLog({
          category: 'light_traps',
          action: 'DELETE_ALL',
          target_period: selectedInspectionDate.split('-').reverse().join('/'),
          target_scope: 'ทุกแผนก',
          reason: lightTrapEditReason.trim() || 'ลบข้อมูลทุกแผนกในสัปดาห์นี้',
          summary: `ลบข้อมูลทุกแผนก วันที่ ${selectedInspectionDate.split('-').reverse().join('/')}`
        });
        setAdminMessage({ text: `ลบข้อมูลผลตรวจนับของทุกแผนกในวันที่ ${selectedInspectionDate.split('-').reverse().join('/')} เรียบร้อยแล้ว!`, type: 'success' });
        setInspectionRows([]);
        await fetchInspections();
      } else {
        setAdminMessage({ text: result.error || 'เกิดข้อผิดพลาดในการลบสถิติ', type: 'error' });
      }
    } catch (err) {
      console.error(err);
      setAdminMessage({ text: 'เกิดข้อผิดพลาดในการติดต่อเซิร์ฟเวอร์', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  if (!mounted) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-slate-50 dark:bg-slate-955">
        <RefreshCw className="w-6 h-6 animate-spin text-indigo-500" />
      </div>
    );
  }

  // If not logged in
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-955 text-slate-900 dark:text-slate-100 py-10 transition-colors duration-300 font-sans">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-3xl p-10 text-center shadow-sm max-w-2xl mx-auto mt-10">
            <div className="w-16 h-16 bg-red-50 dark:bg-red-955/20 border border-red-100 dark:border-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl animate-pulse">
              🚫
            </div>
            <h3 className="text-sm sm:text-base font-extrabold text-red-650 dark:text-red-400 mb-2 font-sans">
              ปฏิเสธการเข้าถึง - กรุณาเข้าสู่ระบบก่อนใช้งาน
            </h3>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-semibold max-w-md mx-auto mb-6 leading-relaxed font-sans">
              หน้านี้สำหรับผู้ดูแลระบบ (Admin) ในการจัดการบัญชีผู้ใช้งานระบบหลังบ้าน กรุณาเข้าสู่ระบบเพื่อเข้าถึงข้อมูลและดำเนินการ
            </p>
            <div className="flex justify-center gap-3">
              <Link 
                href="/login"
                className="inline-flex items-center gap-1.5 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black rounded-2xl transition-all shadow-md active:scale-[0.98] cursor-pointer"
              >
                <span>เข้าสู่ระบบ (Login)</span>
              </Link>
              <Link 
                href="/"
                className="inline-flex items-center gap-1.5 px-6 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-black rounded-2xl transition-all shadow-sm cursor-pointer"
              >
                <span>กลับไปหน้าแดชบอร์ดหลัก</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const userRoleLower = currentUser?.role?.toLowerCase() || '';
  const isAdmin = userRoleLower === 'admin';
  const isOperator = userRoleLower === 'operator';
  const canAccessPortal = isAdmin || isOperator;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-10 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {!canAccessPortal ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-855 rounded-3xl p-10 text-center shadow-sm max-w-2xl mx-auto mt-10">
            <div className="w-16 h-16 bg-red-50 dark:bg-red-955/20 border border-red-100 dark:border-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl animate-pulse">
              🚫
            </div>
            <h3 className="text-sm sm:text-base font-extrabold text-red-655 dark:text-red-400 mb-2">
              ปฏิเสธการเข้าถึง - เฉพาะผู้ดูแลระบบ (Admin) หรือ Operator เท่านั้น
            </h3>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-semibold max-w-md mx-auto mb-6 leading-relaxed">
              บัญชีปัจจุบันของคุณคือ <strong>{currentUser?.full_name || 'ไม่ระบุ'}</strong> (บทบาท: {currentUser?.role || 'พนักงานทั่วไป'}) ซึ่งไม่มีสิทธิ์เข้าใช้งานหน้านี้ กรุณาเข้าสู่ระบบด้วยบัญชี Admin หรือ Operator เพื่อดำเนินการ
            </p>
            <div className="flex justify-center gap-3">
              <Link 
                href="/login"
                className="inline-flex items-center gap-1.5 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black rounded-2xl transition-all shadow-md active:scale-[0.98] cursor-pointer"
              >
                <span>เข้าสู่ระบบด้วยบัญชีอื่น</span>
              </Link>
              <Link 
                href="/"
                className="inline-flex items-center gap-1.5 px-6 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-black rounded-2xl transition-all shadow-sm cursor-pointer"
              >
                <span>กลับไปหน้าแดชบอร์ดหลัก</span>
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Header Section */}
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {isAdmin ? 'ผู้จัดการระบบหลังบ้าน (Admin Portal)' : 'แก้ไขปรับปรุงข้อมูลผลตรวจนับ (Operator)'}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className={`px-4 py-2 border rounded-2xl flex items-center gap-2 text-xs font-bold shadow-sm bg-white dark:bg-slate-900 ${
                  isDemoMode 
                    ? 'border-amber-500/20 text-amber-600 dark:text-amber-400' 
                    : 'border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                }`}>
                  <span className={`w-2.5 h-2.5 rounded-full ${isDemoMode ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`} />
                  <span>{isDemoMode ? 'เดโมโหมด (พรีเซนต์)' : 'ระบบจริงเชื่อมต่อแล้ว'}</span>
                </div>

                <button
                  onClick={activeTab === 'users' && isAdmin ? fetchUsers : fetchInspections}
                  disabled={isLoading}
                  className="p-2.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-800 shadow-sm transition-all cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 text-slate-600 dark:text-slate-300 ${isLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex border-b border-slate-200 dark:border-slate-800 mb-6 gap-2 overflow-x-auto no-scrollbar pb-px">
              {isAdmin && (
                <button
                  onClick={() => setActiveTab('users')}
                  className={`pb-2.5 px-4 text-xs font-black border-b-2 transition-all cursor-pointer ${
                    activeTab === 'users'
                      ? 'border-indigo-650 text-indigo-650 dark:border-indigo-500 dark:text-indigo-400'
                      : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  👥 จัดการบัญชีผู้ใช้ระบบ ({users.length})
                </button>
              )}
              <button
                onClick={() => setActiveTab('inspections')}
                className={`pb-2.5 px-4 text-xs font-black border-b-2 transition-all cursor-pointer ${
                  activeTab === 'inspections'
                    ? 'border-indigo-650 text-indigo-650 dark:border-indigo-500 dark:text-indigo-400'
                    : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                📝 แก้ไขปรับปรุงข้อมูลผลตรวจนับ
              </button>
              <button
                onClick={() => setActiveTab('approvals')}
                className={`pb-2.5 px-4 text-xs font-black border-b-2 transition-all cursor-pointer ${
                  activeTab === 'approvals'
                    ? 'border-indigo-650 text-indigo-650 dark:border-indigo-500 dark:text-indigo-400'
                    : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                🚀 ส่งอนุมัติรายงานประจำเดือน
              </button>
              {isAdmin && (
                <>
                  <button
                    onClick={() => setActiveTab('presentation')}
                    className={`pb-2.5 px-4 text-xs font-black border-b-2 transition-all cursor-pointer ${
                      activeTab === 'presentation'
                        ? 'border-indigo-650 text-indigo-650 dark:border-indigo-500 dark:text-indigo-400'
                        : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    📊 ดึงข้อมูลทำรายงานนำเสนอ
                  </button>
                  <button
                    onClick={() => setActiveTab('points')}
                    className={`pb-2.5 px-4 text-xs font-black border-b-2 transition-all cursor-pointer ${
                      activeTab === 'points'
                        ? 'border-indigo-650 text-indigo-650 dark:border-indigo-500 dark:text-indigo-400'
                        : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    📍 จัดการจุดตรวจและเครื่องดัก (Points & Traps)
                  </button>
                </>
              )}
            </div>

            {/* Admin Alerts Panel */}
            {adminMessage.text && (
              <div className={`p-4 rounded-2xl border text-xs font-bold transition-all flex items-center gap-2 mb-6 ${
                adminMessage.type === 'success' 
                  ? 'bg-emerald-50/70 border-emerald-250 text-emerald-800 dark:bg-emerald-950/20 dark:border-emerald-900/50 dark:text-emerald-400' 
                  : adminMessage.type === 'error' 
                    ? 'bg-red-50/80 border-red-250 text-red-750 dark:bg-red-955/20 dark:border-red-900/50 dark:text-red-400' 
                    : 'bg-blue-50/80 border-blue-250 text-blue-750 dark:bg-blue-955/20 dark:border-blue-900/50 dark:text-blue-450'
              }`}>
                <span className="text-sm">
                  {adminMessage.type === 'success' ? '✅' : adminMessage.type === 'error' ? '❌' : 'ℹ️'}
                </span>
                <p>{adminMessage.text}</p>
              </div>
            )}

            {activeTab === 'users' && (
              /* --- TAB 1: USERS MANAGEMENT --- */
              <div className="grid lg:grid-cols-12 gap-8 animate-in fade-in duration-200">
                {/* Form Side - Left Column (4 cols) */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-3xl p-6 shadow-sm lg:col-span-4 h-fit">
                  <div>
                    <div className="flex items-center gap-2 mb-5">
                      <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-650 dark:text-indigo-400 flex items-center justify-center font-bold text-base">
                        {isEditing ? '✏️' : '👤'}
                      </div>
                      <h3 className="text-sm font-bold text-slate-850 dark:text-white">
                        {isEditing ? 'แก้ไขข้อมูลผู้ใช้ระบบ' : 'เพิ่มผู้ใช้งานระบบใหม่'}
                      </h3>
                    </div>

                    <form onSubmit={handleSaveUser} className="space-y-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1">ชื่อ-นามสกุล พนักงาน</label>
                        <input
                          type="text"
                          placeholder="เช่น นายสมชาย รักดี"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-semibold text-slate-800 dark:text-slate-200"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-455 uppercase mb-1">Username / รหัสพนักงาน</label>
                        <input
                          type="text"
                          placeholder="สำหรับใช้ล็อกอินเข้าระบบ"
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-semibold text-slate-800 dark:text-slate-200"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-455 uppercase mb-1">Password</label>
                        <input
                          type="password"
                          placeholder="รหัสผ่านสำหรับล็อกอิน"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-semibold text-slate-800 dark:text-slate-200"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-455 uppercase mb-1">ระดับสิทธิ์การเข้าใช้งาน</label>
                        <select
                          value={role}
                          onChange={(e) => setRole(e.target.value)}
                          className="w-full px-3.5 py-2 text-xs font-bold rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none cursor-pointer text-slate-850 dark:text-slate-200"
                        >
                          <option value="Operator">Operator (ผู้กรอกข้อมูล)</option>
                          <option value="Department Supervisor">Department Supervisor (หัวหน้าแผนก)</option>
                          <option value="QA Manager">QA Manager (ผู้จัดการ QA)</option>
                          <option value="Admin">Admin (ผู้ดูแลระบบ)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-455 uppercase mb-1">แผนกที่สังกัด</label>
                        <select
                          value={showCustomDeptInput ? 'CUSTOM' : department}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === 'CUSTOM') {
                              setShowCustomDeptInput(true);
                              setDepartment('CUSTOM');
                            } else {
                              setShowCustomDeptInput(false);
                              setDepartment(val);
                            }
                          }}
                          className="w-full px-3.5 py-2 text-xs font-bold rounded-xl bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 focus:outline-none cursor-pointer text-slate-855 dark:text-slate-200 mb-2"
                        >
                          <option value="">-- เลือกแผนก --</option>
                          {DEPTS_LIST.map((d) => (
                            <option key={d} value={d}>แผนก {d}</option>
                          ))}
                          <option value="CUSTOM">อื่น ๆ (พิมพ์ระบุเอง)</option>
                        </select>

                        {showCustomDeptInput && (
                          <input
                            type="text"
                            placeholder="กรอกระบุแผนกใหม่ที่นี่..."
                            value={customDept}
                            onChange={(e) => setCustomDept(e.target.value)}
                            className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-semibold text-slate-800 dark:text-slate-200 animate-in slide-in-from-top-1 duration-200"
                            required
                          />
                        )}
                      </div>

                      <div className="flex gap-2 pt-3 border-t border-slate-100 dark:border-slate-855">
                        <button
                          type="submit"
                          className="flex-1 px-4 py-2.5 bg-slate-950 text-white hover:bg-indigo-650 dark:bg-white dark:text-slate-950 dark:hover:bg-indigo-500 dark:hover:text-white text-xs font-extrabold rounded-2xl transition-all shadow-sm cursor-pointer text-center"
                        >
                          {isEditing ? 'บันทึกการแก้ไข' : 'บันทึกสร้างผู้ใช้งาน'}
                        </button>

                        {isEditing && (
                          <button
                            type="button"
                            onClick={() => {
                              setUserId('');
                              setFullName('');
                              setUsername('');
                              setPassword('');
                              setRole('Operator');
                              setDepartment('โรงฆ่า');
                              setCustomDept('');
                              setShowCustomDeptInput(false);
                              setIsEditing(false);
                              setAdminMessage({ text: 'ยกเลิกการแก้ไขข้อมูล', type: 'info' });
                            }}
                            className="px-4 py-2.5 border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold rounded-2xl transition-all cursor-pointer"
                          >
                            ยกเลิก
                          </button>
                        )}
                      </div>
                    </form>
                  </div>
                </div>

                {/* List Side - Right Column (8 cols) */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-3xl p-6 shadow-sm lg:col-span-8 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                      <div className="flex items-center gap-2">
                        <Users className="w-5 h-5 text-indigo-500" />
                        <div>
                          <h3 className="text-sm font-bold text-slate-855 dark:text-white">
                            รายชื่อผู้ใช้งานระบบ ({users.length})
                          </h3>
                          <p className="text-[10px] text-slate-450 mt-0.5">
                            แสดงรายชื่อพนักงานทั้งหมดที่มีสิทธิ์เข้าใช้งานระบบตามระดับสิทธิ์ที่ระบุ
                          </p>
                        </div>
                      </div>

                      <div className="relative max-w-xs w-full">
                        <input
                          type="text"
                          placeholder="🔍 ค้นหาตามชื่อ, username, แฝก..."
                          value={userSearchQuery}
                          onChange={(e) => setUserSearchQuery(e.target.value)}
                          className="w-full pl-8 pr-3.5 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-semibold text-slate-800 dark:text-slate-200"
                        />
                      </div>
                    </div>

                    <div className="overflow-x-auto min-h-[350px]">
                      <table className="min-w-full text-xs text-left text-slate-600 dark:text-slate-400">
                        <thead className="text-[10px] uppercase text-slate-400 border-b border-slate-100 dark:border-slate-800">
                          <tr>
                            <th className="py-2.5 px-3 font-bold">ชื่อ-นามสกุล พนักงาน</th>
                            <th className="py-2.5 px-2 font-bold">Username</th>
                            <th className="py-2.5 px-2 font-bold text-center">ระดับสิทธิ์</th>
                            <th className="py-2.5 px-2 font-bold text-center">แผนกที่สังกัด</th>
                            <th className="py-2.5 px-3 font-bold text-right">การจัดการ</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                          {users.filter(u => {
                            const q = userSearchQuery.trim().toLowerCase();
                            if (!q) return true;
                            return (
                              u.full_name?.toLowerCase().includes(q) ||
                              u.username?.toLowerCase().includes(q) ||
                              u.role?.toLowerCase().includes(q) ||
                              u.department?.toLowerCase().includes(q)
                            );
                          }).map((u) => {
                            let roleStyle = 'bg-slate-100 text-slate-855 dark:bg-slate-800 dark:text-slate-350';
                            if (u.role === 'Admin') roleStyle = 'bg-red-50 text-red-655 border border-red-200 dark:bg-red-950/20 dark:border-red-900/50 dark:text-red-400';
                            else if (u.role === 'QA Manager') roleStyle = 'bg-blue-50 text-blue-655 border border-blue-200 dark:bg-blue-950/20 dark:border-blue-900/50 dark:text-blue-400';
                            else if (u.role === 'Department Supervisor') roleStyle = 'bg-emerald-50 text-emerald-655 border border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-900/50 dark:text-emerald-450';
                            
                            return (
                              <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/50 transition-colors">
                                <td className="py-3 px-3 font-bold text-slate-800 dark:text-slate-200">
                                  {u.full_name}
                                </td>
                                <td className="py-3 px-2 font-semibold font-mono text-slate-550 dark:text-slate-400">
                                  {u.username}
                                </td>
                                <td className="py-3 px-2 text-center">
                                  <span className={`inline-block px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider ${roleStyle}`}>
                                    {u.role === 'Admin' ? 'Admin' : u.role === 'QA Manager' ? 'QA' : u.role === 'Department Supervisor' ? 'Supervisor' : 'Operator'}
                                  </span>
                                </td>
                                <td className="py-3 px-2 text-center">
                                  <span className="inline-block px-2.5 py-0.5 rounded-lg text-[10px] font-bold bg-slate-50 dark:bg-slate-950 border border-slate-150 dark:border-slate-800 text-slate-655 dark:text-slate-355">
                                    แผนก {u.department}
                                  </span>
                                </td>
                                <td className="py-3 px-3 text-right">
                                  <div className="flex justify-end gap-1.5">
                                    <button
                                      onClick={() => handleEditUser(u)}
                                      className="p-1.5 text-slate-400 hover:text-indigo-650 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all cursor-pointer"
                                      title="แก้ไขข้อมูล"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteUser(u.id)}
                                      className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all cursor-pointer"
                                      title="ลบผู้ใช้งาน"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'inspections' && (
              /* --- TAB 2: INSPECTION DATA EDITING (MULTI-PEST & INLINE POINTS MANAGEMENT) --- */
              <div className="space-y-6 animate-in fade-in duration-200">
                {/* Category Switcher Banner */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">
                        Data & Points Editor
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                        แก้ไขผลตรวจนับและจุดติดตั้ง
                      </span>
                    </div>
                    <h3 className="text-sm font-black text-slate-900 dark:text-white mt-1">
                      เลือกหมวดหมู่ที่ต้องการแก้ไขปรับปรุง
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {[
                      { id: 'light_traps', label: 'เครื่องดักแมลง', icon: '🪰' },
                      { id: 'cockroaches', label: 'บ้านแมลงสาบ', icon: '🪳' },
                      { id: 'rodents', label: 'กับดักหนู', icon: '🐀' },
                      { id: 'lizards', label: 'กับดักจิ้งจก', icon: '🦎' },
                    ].map(cat => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setInspectionPestCategory(cat.id)}
                        className={`px-3.5 py-2 rounded-2xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                          inspectionPestCategory === cat.id
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25 ring-2 ring-indigo-500/20'
                            : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span>{cat.icon}</span>
                        <span>{cat.label}</span>
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={() => {
                        setShowAuditLogs(prev => !prev);
                        if (!showAuditLogs) fetchAuditLogs();
                      }}
                      className={`px-3.5 py-2 rounded-2xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 border ${
                        showAuditLogs
                          ? 'bg-amber-500 text-white border-amber-500 shadow-md shadow-amber-500/20'
                          : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800 hover:bg-amber-100'
                      }`}
                    >
                      <span>📜 ประวัติการแก้ไข ({auditLogs.length})</span>
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setPointInitialCategory(inspectionPestCategory);
                          setActiveTab('points');
                        }}
                        title="ไปที่แท็บจัดการจุดตรวจและเครื่องดักแบบละเอียด"
                        className="px-3.5 py-2 rounded-2xl text-xs font-bold text-slate-600 dark:text-slate-300 border border-dashed border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all flex items-center gap-1.5 cursor-pointer ml-auto sm:ml-2"
                      >
                        <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                        <span>จัดการจุดทั้งหมด</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* --- 1. LIGHT TRAPS INSPECTION EDITING --- */}
                {inspectionPestCategory === 'light_traps' && (
                  <div className="grid lg:grid-cols-12 gap-8">
                    {/* Control Panel - Left Column (4 cols) */}
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-3xl p-6 shadow-sm lg:col-span-4 h-fit">
                      <div className="flex items-center gap-2 mb-5">
                        <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold text-base">
                          🪰
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-slate-855 dark:text-white">
                            ชุดข้อมูลเครื่องดักแมลง
                          </h3>
                          <p className="text-[10px] text-slate-450">เลือกแผนกและสัปดาห์ที่ต้องการแก้ไข</p>
                        </div>
                      </div>

                      <div className="space-y-4">
                        {/* Department Selector */}
                        <div>
                          <label className="block text-[10px] font-bold text-slate-455 uppercase mb-1">เลือกแผนก</label>
                          <select
                            value={selectedInspectionDept}
                            onChange={(e) => setSelectedInspectionDept(e.target.value)}
                            className="w-full px-3.5 py-2 text-xs font-bold rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none cursor-pointer text-slate-855 dark:text-slate-200"
                          >
                            <option value="">-- เลือกแผนก --</option>
                            <option value="ALL">ทุกแผนก (แสดงทั้งหมด)</option>
                            {deriveDepartmentsList().map((d) => (
                              <option key={d} value={d}>แผนก {d}</option>
                            ))}
                          </select>
                        </div>

                        {/* Date Selector */}
                        <div>
                          <label className="block text-[10px] font-bold text-slate-455 uppercase mb-1">เลือกวันที่มีบันทึกแล้วในระบบ</label>
                          <select
                            value={selectedInspectionDate}
                            onChange={(e) => setSelectedInspectionDate(e.target.value)}
                            className="w-full px-3.5 py-2 text-xs font-bold rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none cursor-pointer text-slate-855 dark:text-slate-200 mb-2"
                          >
                            <option value="">-- เลือกวันที่ --</option>
                            {getUniqueDates().map((d) => (
                              <option key={d} value={d}>
                                {d.split('-').reverse().join('/')} (ค.ศ. {d.split('-')[0]})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex items-center gap-2 text-slate-400 py-1">
                          <div className="border-t border-slate-200 dark:border-slate-800 flex-grow" />
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">หรือระบุวันที่เอง</span>
                          <div className="border-t border-slate-200 dark:border-slate-800 flex-grow" />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-455 uppercase mb-1">ระบุวันที่ตรวจนับ (ปฏิทิน)</label>
                          <input
                            type="date"
                            value={selectedInspectionDate}
                            onChange={(e) => {
                              const val = e.target.value;
                              const parts = val.split('-');
                              if (parts.length === 3) {
                                let y = parseInt(parts[0], 10);
                                if (y > 2400) {
                                  y -= 543;
                                  setSelectedInspectionDate(`${y}-${parts[1]}-${parts[2]}`);
                                  return;
                                }
                              }
                              setSelectedInspectionDate(val);
                            }}
                            className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none text-slate-800 dark:text-slate-200"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-455 uppercase mb-1">
                            เหตุผลในการแก้ไข (บันทึกใน Log)
                          </label>
                          <input
                            type="text"
                            value={lightTrapEditReason}
                            onChange={(e) => setLightTrapEditReason(e.target.value)}
                            placeholder="เช่น นับทวนซ้ำหน้างาน / แก้ไขเลขคีย์ผิด"
                            className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-200"
                          />
                        </div>

                        {/* Action Buttons */}
                        <div className="flex flex-col gap-2 pt-4 border-t border-slate-100 dark:border-slate-855">
                          <button
                            type="button"
                            onClick={handleSaveInspectionEdits}
                            disabled={inspectionRows.length === 0 || isLoading}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs font-extrabold rounded-2xl transition-all shadow-md shadow-indigo-600/25 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>บันทึกการปรับปรุงข้อมูล</span>
                          </button>

                          <button
                            type="button"
                            onClick={handleDeleteInspectionEdits}
                            disabled={inspectionRows.length === 0 || selectedInspectionDept === 'ALL' || isLoading}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold rounded-2xl transition-all shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <Trash className="w-3.5 h-3.5" />
                            <span>ลบแผนกนี้ในสัปดาห์นี้</span>
                          </button>

                          <button
                            type="button"
                            onClick={handleDeleteAllDeptsInspectionEdits}
                            disabled={!selectedInspectionDate || isLoading}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 border border-red-600 dark:border-red-500 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 text-xs font-extrabold rounded-2xl transition-all shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <Trash className="w-3.5 h-3.5" />
                            <span>ลบของทุกแผนกในสัปดาห์นี้</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Table Side - Right Column (8 cols) */}
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-3xl p-6 shadow-sm lg:col-span-8 flex flex-col justify-between">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-5 h-5 text-indigo-500 shrink-0" />
                            <div>
                              <h3 className="text-sm font-bold text-slate-855 dark:text-white">
                                ตารางแก้ไขยอดสถิติจำนวนแมลงรายจุด
                              </h3>
                              <p className="text-[10px] text-slate-450 mt-0.5">
                                {selectedInspectionDept && selectedInspectionDate 
                                  ? selectedInspectionDept === 'ALL'
                                    ? `แสดงรายการเครื่องดักของ "ทุกแผนก" ณ วันที่ ${selectedInspectionDate.split('-').reverse().join('/')}`
                                    : `แสดงรายการเครื่องดักของแผนก "${selectedInspectionDept}" ณ วันที่ ${selectedInspectionDate.split('-').reverse().join('/')}`
                                  : 'กรุณาเลือกแผนกและระบุวันที่ตรวจนับที่แผงควบคุมซ้ายมือ เพื่อเรียกดูตารางข้อมูล'}
                              </p>
                            </div>
                          </div>

                          {selectedInspectionDept && (
                            <button
                              type="button"
                              onClick={() => handleOpenAddPointFromInspection('light_traps', selectedInspectionDept === 'ALL' ? (deriveDepartmentsList()[0] || '') : selectedInspectionDept)}
                              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1 shadow-sm cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5 stroke-[3]" />
                              <span>{selectedInspectionDept === 'ALL' ? '+ เพิ่มเครื่องดักแมลง' : '+ เพิ่มเครื่องดักในแผนกนี้'}</span>
                            </button>
                          )}
                        </div>

                        {inspectionRows.length === 0 ? (
                          <div className="py-16 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50/50 dark:bg-slate-950/20">
                            <AlertCircle className="w-8 h-8 text-slate-400 mx-auto mb-2.5 animate-pulse" />
                            <h4 className="text-xs font-extrabold text-slate-600 dark:text-slate-400 mb-1">
                              ไม่มีข้อมูลแสดงผลในรอบนี้
                            </h4>
                            <p className="text-[10px] text-slate-450 max-w-sm mx-auto mb-3">
                              แผนกนี้ยังไม่มีข้อมูลบันทึกในวันที่ระบุ หรือไม่ได้มีการเลือกวันที่/แผนก กรุณาระบุข้อมูลเพื่อทำการแก้ไขหรือเริ่มบันทึกใหม่
                            </p>
                            {selectedInspectionDept && (
                              <button
                                type="button"
                                onClick={() => handleOpenAddPointFromInspection('light_traps', selectedInspectionDept === 'ALL' ? (deriveDepartmentsList()[0] || '') : selectedInspectionDept)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>{selectedInspectionDept === 'ALL' ? '+ เพิ่มเครื่องดักแมลงจุดแรก' : `+ เพิ่มเครื่องดักแมลงจุดแรกในแผนก ${selectedInspectionDept}`}</span>
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="min-w-full text-xs text-left text-slate-600 dark:text-slate-400">
                              <thead className="text-[10px] uppercase text-slate-400 border-b border-slate-100 dark:border-slate-800">
                                <tr>
                                  <th className="py-2.5 px-3 font-bold">ตำแหน่งเครื่องดักแมลง (Trap Area)</th>
                                  <th className="py-2.5 px-2 font-bold text-center">แมลงวัน</th>
                                  <th className="py-2.5 px-2 font-bold text-center">ยุง</th>
                                  <th className="py-2.5 px-2 font-bold text-center">มด</th>
                                  <th className="py-2.5 px-2 font-bold text-center">แมลงอื่นๆ</th>
                                  <th className="py-2.5 px-3 font-bold text-center">รายละเอียด</th>
                                  <th className="py-2.5 px-2 font-bold text-center w-20">จัดการจุด</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                                {inspectionRows.map((row, idx) => {
                                  const storedTraps = getStoredPoints('light_traps');
                                  const ptObj = storedTraps.find(p =>
                                    (!p.department || !row.department || p.department === row.department) &&
                                    (p.name === row.area || row.area?.includes(p.location) || (p.no && row.area?.startsWith(p.no)))
                                  );

                                  return (
                                    <tr key={`${row.department || ''}-${row.area}-${idx}`} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/50 transition-colors">
                                      <td className="py-3 px-3 font-bold text-slate-800 dark:text-slate-200 max-w-[260px]">
                                        {selectedInspectionDept === 'ALL' && row.department && (
                                          <span className="inline-block px-2 py-0.5 mb-1 rounded-md bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300 text-[10px] font-bold">
                                            แผนก {row.department}
                                          </span>
                                        )}
                                        <div className="truncate" title={row.area}>{row.area}</div>
                                      </td>
                                      <td className="py-3 px-2 text-center">
                                        <input
                                          type="number"
                                          min="0"
                                          placeholder="0"
                                          value={row.flies}
                                          onChange={(e) => handleCellChange(idx, 'flies', e.target.value)}
                                          className="w-16 px-2 py-1 text-center font-extrabold text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-200"
                                        />
                                      </td>
                                      <td className="py-3 px-2 text-center">
                                        <input
                                          type="number"
                                          min="0"
                                          placeholder="0"
                                          value={row.mosquitoes}
                                          onChange={(e) => handleCellChange(idx, 'mosquitoes', e.target.value)}
                                          className="w-16 px-2 py-1 text-center font-extrabold text-xs rounded-lg bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-200"
                                        />
                                      </td>
                                      <td className="py-3 px-2 text-center">
                                        <input
                                          type="number"
                                          min="0"
                                          placeholder="0"
                                          value={row.ants}
                                          onChange={(e) => handleCellChange(idx, 'ants', e.target.value)}
                                          className="w-16 px-2 py-1 text-center font-extrabold text-xs rounded-lg bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-200"
                                        />
                                      </td>
                                      <td className="py-3 px-2 text-center">
                                        <input
                                          type="number"
                                          min="0"
                                          placeholder="0"
                                          value={row.others}
                                          onChange={(e) => handleCellChange(idx, 'others', e.target.value)}
                                          className="w-16 px-2 py-1 text-center font-extrabold text-xs rounded-lg bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-200"
                                        />
                                      </td>
                                      <td className="py-3 px-3 text-center">
                                        <button
                                          type="button"
                                          onClick={() => handleOpenOthersModal(idx)}
                                          className="mx-auto inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-350 transition-all cursor-pointer"
                                        >
                                          <span>💬 ({row.othersDetails?.length || 0})</span>
                                        </button>
                                      </td>
                                      <td className="py-3 px-2 text-center">
                                        <div className="flex items-center justify-center gap-1">
                                          <button
                                            type="button"
                                            onClick={() => handleOpenEditPointFromInspection('light_traps', ptObj || { no: row.area.match(/\((.*?)\)/)?.[0] || '(XX)', location: row.area, department: row.department || selectedInspectionDept })}
                                            title="แก้ไขชื่อหรือตำแหน่งจุดนี้"
                                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 hover:text-indigo-600 text-slate-400 transition-all cursor-pointer"
                                          >
                                            <Pencil className="w-3 h-3" />
                                          </button>
                                          {ptObj && (
                                            <button
                                              type="button"
                                              onClick={() => handleDeletePointFromInspection('light_traps', ptObj.id, ptObj.name || row.area)}
                                              title="ลบจุดนี้ออกจากระบบ"
                                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-red-50 dark:hover:bg-red-950/50 hover:text-red-600 text-slate-400 transition-all cursor-pointer"
                                            >
                                              <Trash2 className="w-3 h-3" />
                                            </button>
                                          )}
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}

                        {inspectionRows.length > 0 && selectedInspectionDept && (
                          <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
                            <span className="text-[11px] text-slate-450">
                              {selectedInspectionDept === 'ALL'
                                ? `ทั้งหมด ${inspectionRows.length} เครื่อง (ทุกแผนก)`
                                : `ทั้งหมด ${inspectionRows.length} เครื่อง ในแผนก ${selectedInspectionDept}`}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleOpenAddPointFromInspection('light_traps', selectedInspectionDept === 'ALL' ? (deriveDepartmentsList()[0] || '') : selectedInspectionDept)}
                              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>{selectedInspectionDept === 'ALL' ? '+ เพิ่มเครื่องดักแมลง' : '+ เพิ่มเครื่องดักในแผนกนี้'}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* --- 2. COCKROACH TRAPS INSPECTION EDITING --- */}
                {inspectionPestCategory === 'cockroaches' && (
                  <div className="grid lg:grid-cols-12 gap-8">
                    {/* Control Panel - Left Column */}
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-3xl p-6 shadow-sm lg:col-span-4 h-fit">
                      <div className="flex items-center gap-2 mb-5">
                        <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold text-base">
                          🪳
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-slate-855 dark:text-white">
                            ชุดข้อมูลบ้านแมลงสาบ
                          </h3>
                          <p className="text-[10px] text-slate-450">เลือกเดือนและปีที่ต้องการแก้ไข</p>
                        </div>
                      </div>

                      <div className="space-y-4">
                        {/* Year */}
                        <div>
                          <label className="block text-[10px] font-bold text-slate-455 uppercase mb-1">ปี พ.ศ.</label>
                          <select
                            value={cockroachYear}
                            onChange={(e) => setCockroachYear(e.target.value)}
                            className="w-full px-3.5 py-2 text-xs font-bold rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none cursor-pointer text-slate-855 dark:text-slate-200"
                          >
                            <option value="2569">2569 (2026)</option>
                            <option value="2568">2568 (2025)</option>
                            <option value="2567">2567 (2024)</option>
                          </select>
                        </div>

                        {/* Month */}
                        <div>
                          <label className="block text-[10px] font-bold text-slate-455 uppercase mb-1">เดือน</label>
                          <select
                            value={cockroachMonth}
                            onChange={(e) => setCockroachMonth(e.target.value)}
                            className="w-full px-3.5 py-2 text-xs font-bold rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none cursor-pointer text-slate-855 dark:text-slate-200"
                          >
                            {['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'].map(m => (
                              <option key={m} value={m}>{m}</option>
                            ))}
                          </select>
                        </div>

                        {/* Zone Filter */}
                        <div>
                          <label className="block text-[10px] font-bold text-slate-455 uppercase mb-1">กรองตามโซนพื้นที่</label>
                          <select
                            value={cockroachZoneFilter}
                            onChange={(e) => setCockroachZoneFilter(e.target.value)}
                            className="w-full px-3.5 py-2 text-xs font-bold rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none cursor-pointer text-slate-855 dark:text-slate-200"
                          >
                            <option value="all">ทุกโซนพื้นที่ ({cockroachRows.length} จุด)</option>
                            {deriveCockroachZones().map(z => (
                              <option key={z} value={z}>{z}</option>
                            ))}
                          </select>
                        </div>

                        {/* Edit Reason */}
                        <div>
                          <label className="block text-[10px] font-black uppercase text-slate-455 mb-1">
                            เหตุผลที่แก้ไข <span className="text-red-500">*</span>
                          </label>
                          <textarea
                            rows={3}
                            value={cockroachEditReason}
                            onChange={(e) => setCockroachEditReason(e.target.value)}
                            placeholder="ระบุเหตุผลที่แก้ไขข้อมูล เช่น นับผิดพลาด / ข้อมูลหาย / ปรับปรุงหลังตรวจสอบ"
                            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border border-amber-300 dark:border-amber-700 focus:outline-none focus:ring-1 focus:ring-amber-500 text-slate-800 dark:text-slate-200 resize-none"
                          />
                          {cockroachEditReason && (
                            <p className="mt-1 text-[10px] text-amber-600 dark:text-amber-400 flex items-center gap-1">
                              <span>📝</span> บันทึกเหตุผลแล้ว
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-455 uppercase mb-1">
                            เหตุผลในการแก้ไข (บันทึกใน Log)
                          </label>
                          <input
                            type="text"
                            value={lightTrapEditReason}
                            onChange={(e) => setLightTrapEditReason(e.target.value)}
                            placeholder="เช่น นับทวนซ้ำหน้างาน / แก้ไขเลขคีย์ผิด"
                            className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-200"
                          />
                        </div>

                        {/* Action Buttons */}
                        <div className="flex flex-col gap-2 pt-4 border-t border-slate-100 dark:border-slate-855">
                          <button
                            type="button"
                            onClick={handleSaveCockroachEdits}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-amber-600 hover:bg-amber-700 active:scale-95 text-white text-xs font-extrabold rounded-2xl transition-all shadow-md shadow-amber-600/25 cursor-pointer"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>บันทึกข้อมูลบ้านแมลงสาบ</span>
                          </button>

                          <button
                            type="button"
                            onClick={handleClearCockroachEdits}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold rounded-2xl transition-all shadow-sm cursor-pointer"
                          >
                            <Trash className="w-3.5 h-3.5" />
                            <span>ล้างข้อมูลเดือนนี้</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Table Side - Right Column */}
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-3xl p-6 shadow-sm lg:col-span-8 flex flex-col justify-between">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-5 h-5 text-amber-500 shrink-0" />
                            <div>
                              <h3 className="text-sm font-bold text-slate-855 dark:text-white">
                                ตารางแก้ไขผลตรวจนับบ้านแมลงสาบ ({cockroachMonth} {cockroachYear})
                              </h3>
                              <p className="text-[10px] text-slate-450 mt-0.5">
                                บันทึกยอดตัวเลขแมลงสาบเยอรมัน / แมลงสาบอเมริกัน รายจุด
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleOpenAddPointFromInspection('cockroaches', cockroachZoneFilter !== 'all' ? cockroachZoneFilter : '')}
                            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 active:scale-95 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1 shadow-sm cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5 stroke-[3]" />
                            <span>+ เพิ่มจุดวางบ้านแมลงสาบ</span>
                          </button>
                        </div>

                        {cockroachEditReason && (
                          <div className="mb-4 px-3.5 py-2.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                            <span className="shrink-0 mt-0.5">📝</span>
                            <div><span className="font-bold">เหตุผลที่แก้ไข: </span>{cockroachEditReason}</div>
                          </div>
                        )}

                        <div className="overflow-x-auto">
                          <table className="min-w-full text-xs text-left text-slate-600 dark:text-slate-400">
                            <thead className="text-[10px] uppercase text-slate-400 border-b border-slate-100 dark:border-slate-800">
                              <tr>
                                <th className="py-2.5 px-3 font-bold w-16 text-center">จุดที่</th>
                                <th className="py-2.5 px-3 font-bold">โซนพื้นที่</th>
                                <th className="py-2.5 px-2 font-bold text-center">แมลงสาบเยอรมัน</th>
                                <th className="py-2.5 px-2 font-bold text-center">แมลงสาบอเมริกัน</th>
                                <th className="py-2.5 px-2 font-bold text-center">รวม (ตัว)</th>
                                <th className="py-2.5 px-3 font-bold">หมายเหตุ</th>
                                <th className="py-2.5 px-2 font-bold text-center w-20">จัดการ</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                              {cockroachRows
                                .filter(r => cockroachZoneFilter === 'all' || r.zone === cockroachZoneFilter)
                                .map((row, idx) => (
                                  <tr key={row.id || idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/50 transition-colors">
                                    <td className="py-3 px-3 font-mono font-black text-center text-amber-800 dark:text-amber-300">
                                      {row.no}
                                    </td>
                                    <td className="py-3 px-3 font-bold text-slate-800 dark:text-slate-200">
                                      {row.zone}
                                    </td>
                                    <td className="py-3 px-2 text-center">
                                      <input
                                        type="number"
                                        min="0"
                                        placeholder="0"
                                        value={row.german}
                                        onChange={(e) => handleCellChangeCockroach(idx, 'german', e.target.value)}
                                        className="w-16 px-2 py-1 text-center font-extrabold text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500 text-slate-800 dark:text-slate-200"
                                      />
                                    </td>
                                    <td className="py-3 px-2 text-center">
                                      <input
                                        type="number"
                                        min="0"
                                        placeholder="0"
                                        value={row.american}
                                        onChange={(e) => handleCellChangeCockroach(idx, 'american', e.target.value)}
                                        className="w-16 px-2 py-1 text-center font-extrabold text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500 text-slate-800 dark:text-slate-200"
                                      />
                                    </td>
                                    <td className="py-3 px-2 text-center font-mono font-black text-xs text-amber-700 dark:text-amber-400">
                                      {row.total}
                                    </td>
                                    <td className="py-3 px-3">
                                      <input
                                        type="text"
                                        placeholder="เช่น มีคราบมัน"
                                        value={row.notes || ''}
                                        onChange={(e) => {
                                          const updated = [...cockroachRows];
                                          updated[idx].notes = e.target.value;
                                          setCockroachRows(updated);
                                        }}
                                        className="w-full px-2 py-1 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none text-slate-800 dark:text-slate-200"
                                      />
                                    </td>
                                    <td className="py-3 px-2 text-center">
                                      <div className="flex items-center justify-center gap-1">
                                        <button
                                          type="button"
                                          onClick={() => handleOpenEditPointFromInspection('cockroaches', row)}
                                          title="แก้ไขจุดวางบ้านแมลงสาบนี้"
                                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-amber-50 dark:hover:bg-amber-950/50 hover:text-amber-600 text-slate-400 transition-all cursor-pointer"
                                        >
                                          <Pencil className="w-3 h-3" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleDeletePointFromInspection('cockroaches', row.id, `จุด ${row.no} (${row.zone})`)}
                                          title="ลบจุดนี้ออกจากระบบ"
                                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-red-50 dark:hover:bg-red-950/50 hover:text-red-600 text-slate-400 transition-all cursor-pointer"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                            </tbody>
                          </table>
                        </div>

                        <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
                          <span className="text-[11px] text-slate-450">
                            รวมยอดแมลงสาบเดือนนี้: {cockroachRows.reduce((sum, r) => sum + (Number(r.total) || 0), 0)} ตัว
                          </span>
                          <button
                            type="button"
                            onClick={() => handleOpenAddPointFromInspection('cockroaches', cockroachZoneFilter !== 'all' ? cockroachZoneFilter : '')}
                            className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>+ เพิ่มจุดวางบ้านแมลงสาบใหม่</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* --- 3. RODENT STATIONS INSPECTION EDITING --- */}
                {inspectionPestCategory === 'rodents' && (
                  <div className="grid lg:grid-cols-12 gap-8">
                    {/* Control Panel - Left Column */}
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-3xl p-6 shadow-sm lg:col-span-4 h-fit">
                      <div className="flex items-center gap-2 mb-5">
                        <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-base">
                          🐀
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-slate-855 dark:text-white">
                            ชุดข้อมูลกับดักหนู
                          </h3>
                          <p className="text-[10px] text-slate-450">เลือกเดือนและปีที่ต้องการแก้ไข</p>
                        </div>
                      </div>

                      <div className="space-y-4">
                        {/* Year */}
                        <div>
                          <label className="block text-[10px] font-bold text-slate-455 uppercase mb-1">ปี พ.ศ.</label>
                          <select
                            value={rodentYear}
                            onChange={(e) => setRodentYear(e.target.value)}
                            className="w-full px-3.5 py-2 text-xs font-bold rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none cursor-pointer text-slate-855 dark:text-slate-200"
                          >
                            <option value="2569">2569 (2026)</option>
                            <option value="2568">2568 (2025)</option>
                          </select>
                        </div>

                        {/* Month */}
                        <div>
                          <label className="block text-[10px] font-bold text-slate-455 uppercase mb-1">เดือน</label>
                          <select
                            value={rodentMonth}
                            onChange={(e) => setRodentMonth(e.target.value)}
                            className="w-full px-3.5 py-2 text-xs font-bold rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none cursor-pointer text-slate-855 dark:text-slate-200"
                          >
                            {['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'].map(m => (
                              <option key={m} value={m}>{m}</option>
                            ))}
                          </select>
                        </div>

                        {/* Edit Reason */}
                        <div>
                          <label className="block text-[10px] font-black uppercase text-slate-455 mb-1">
                            เหตุผลที่แก้ไข <span className="text-red-500">*</span>
                          </label>
                          <textarea
                            rows={3}
                            value={rodentEditReason}
                            onChange={(e) => setRodentEditReason(e.target.value)}
                            placeholder="ระบุเหตุผลที่แก้ไขข้อมูล เช่น นับผิดพลาด / ข้อมูลหาย / ปรับปรุงหลังตรวจสอบ"
                            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border border-emerald-300 dark:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-slate-800 dark:text-slate-200 resize-none"
                          />
                          {rodentEditReason && (
                            <p className="mt-1 text-[10px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                              <span>📝</span> บันทึกเหตุผลแล้ว
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-455 uppercase mb-1">
                            เหตุผลในการแก้ไข (บันทึกใน Log)
                          </label>
                          <input
                            type="text"
                            value={lightTrapEditReason}
                            onChange={(e) => setLightTrapEditReason(e.target.value)}
                            placeholder="เช่น นับทวนซ้ำหน้างาน / แก้ไขเลขคีย์ผิด"
                            className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-200"
                          />
                        </div>

                        {/* Action Buttons */}
                        <div className="flex flex-col gap-2 pt-4 border-t border-slate-100 dark:border-slate-855">
                          <button
                            type="button"
                            onClick={handleSaveRodentEdits}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-extrabold rounded-2xl transition-all shadow-md shadow-emerald-600/25 cursor-pointer"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>บันทึกข้อมูลกับดักหนู</span>
                          </button>

                          <button
                            type="button"
                            onClick={handleClearRodentEdits}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold rounded-2xl transition-all shadow-sm cursor-pointer"
                          >
                            <Trash className="w-3.5 h-3.5" />
                            <span>ล้างข้อมูลเดือนนี้</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Table Side - Right Column */}
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-3xl p-6 shadow-sm lg:col-span-8 flex flex-col justify-between">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-5 h-5 text-emerald-500 shrink-0" />
                            <div>
                              <h3 className="text-sm font-bold text-slate-855 dark:text-white">
                                ตารางแก้ไขผลตรวจนับกับดักหนู ({rodentMonth} {rodentYear})
                              </h3>
                              <p className="text-[10px] text-slate-450 mt-0.5">
                                บันทึกยอดตรวจพบตามประเภทกับดัก (เหยื่อ, กรง, ถัง, แร็ท)
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleOpenAddPointFromInspection('rodents', 'สโตร์')}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1 shadow-sm cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5 stroke-[3]" />
                            <span>+ เพิ่มสถานีกับดักหนู</span>
                          </button>
                        </div>

                        {rodentEditReason && (
                          <div className="mb-4 px-3.5 py-2.5 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
                            <span className="shrink-0 mt-0.5">📝</span>
                            <div><span className="font-bold">เหตุผลที่แก้ไข: </span>{rodentEditReason}</div>
                          </div>
                        )}

                        <div className="overflow-x-auto">
                          <table className="min-w-full text-xs text-left text-slate-600 dark:text-slate-400">
                            <thead className="text-[10px] uppercase text-slate-400 border-b border-slate-100 dark:border-slate-800">
                              <tr>
                                <th className="py-2.5 px-3 font-bold">สถานีตรวจวัด</th>
                                <th className="py-2.5 px-2 font-bold text-center">เหยื่อหนู</th>
                                <th className="py-2.5 px-2 font-bold text-center">กรงดักหนู</th>
                                <th className="py-2.5 px-2 font-bold text-center">ถังดักหนู</th>
                                <th className="py-2.5 px-2 font-bold text-center">แร็ทดักหนู</th>
                                <th className="py-2.5 px-2 font-bold text-center">รวมพบ</th>
                                <th className="py-2.5 px-3 font-bold">หมายเหตุ</th>
                                <th className="py-2.5 px-2 font-bold text-center w-20">จัดการ</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                              {rodentRows.map((row, idx) => (
                                <tr key={row.id || idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/50 transition-colors">
                                  <td className="py-3 px-3 font-bold text-slate-800 dark:text-slate-200">
                                    <div>{row.name} ({row.code})</div>
                                    <div className="text-[10px] text-slate-450">{row.area}</div>
                                  </td>
                                  <td className="py-3 px-2 text-center">
                                    <input
                                      type="number"
                                      min="0"
                                      placeholder="0"
                                      value={row.bait}
                                      onChange={(e) => handleCellChangeRodent(idx, 'bait', e.target.value)}
                                      className="w-14 px-2 py-1 text-center font-extrabold text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-slate-800 dark:text-slate-200"
                                    />
                                  </td>
                                  <td className="py-3 px-2 text-center">
                                    <input
                                      type="number"
                                      min="0"
                                      placeholder="0"
                                      value={row.cage}
                                      onChange={(e) => handleCellChangeRodent(idx, 'cage', e.target.value)}
                                      className="w-14 px-2 py-1 text-center font-extrabold text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-slate-800 dark:text-slate-200"
                                    />
                                  </td>
                                  <td className="py-3 px-2 text-center">
                                    <input
                                      type="number"
                                      min="0"
                                      placeholder="0"
                                      value={row.bucket}
                                      onChange={(e) => handleCellChangeRodent(idx, 'bucket', e.target.value)}
                                      className="w-14 px-2 py-1 text-center font-extrabold text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-slate-800 dark:text-slate-200"
                                    />
                                  </td>
                                  <td className="py-3 px-2 text-center">
                                    <input
                                      type="number"
                                      min="0"
                                      placeholder="0"
                                      value={row.rat}
                                      onChange={(e) => handleCellChangeRodent(idx, 'rat', e.target.value)}
                                      className="w-14 px-2 py-1 text-center font-extrabold text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-slate-800 dark:text-slate-200"
                                    />
                                  </td>
                                  <td className="py-3 px-2 text-center font-mono font-black text-xs text-emerald-700 dark:text-emerald-400">
                                    {row.total}
                                  </td>
                                  <td className="py-3 px-3">
                                    <input
                                      type="text"
                                      placeholder="เช่น สภาพปกติ"
                                      value={row.notes || ''}
                                      onChange={(e) => {
                                        const updated = [...rodentRows];
                                        updated[idx].notes = e.target.value;
                                        setRodentRows(updated);
                                      }}
                                      className="w-full px-2 py-1 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none text-slate-800 dark:text-slate-200"
                                    />
                                  </td>
                                  <td className="py-3 px-2 text-center">
                                    <div className="flex items-center justify-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => handleOpenEditPointFromInspection('rodents', row)}
                                        title="แก้ไขสถานีกับดักหนูนี้"
                                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:text-emerald-600 text-slate-400 transition-all cursor-pointer"
                                      >
                                        <Pencil className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeletePointFromInspection('rodents', row.id, row.name)}
                                        title="ลบสถานีนี้ออกจากระบบ"
                                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-red-50 dark:hover:bg-red-950/50 hover:text-red-600 text-slate-400 transition-all cursor-pointer"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
                          <span className="text-[11px] text-slate-450">
                            รวมพบหนูทุกสถานี: {rodentRows.reduce((sum, r) => sum + (Number(r.total) || 0), 0)} ตัว
                          </span>
                          <button
                            type="button"
                            onClick={() => handleOpenAddPointFromInspection('rodents', 'สโตร์')}
                            className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>+ เพิ่มสถานีกับดักหนูใหม่</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* --- 4. LIZARD TRAPS INSPECTION EDITING --- */}
                {inspectionPestCategory === 'lizards' && (
                  <div className="grid lg:grid-cols-12 gap-8">
                    {/* Control Panel - Left Column */}
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-3xl p-6 shadow-sm lg:col-span-4 h-fit">
                      <div className="flex items-center gap-2 mb-5">
                        <div className="w-8 h-8 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center font-bold text-base">
                          🦎
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-slate-855 dark:text-white">
                            ชุดข้อมูลกับดักจิ้งจก
                          </h3>
                          <p className="text-[10px] text-slate-450">เลือกเดือนและปีที่ต้องการแก้ไข</p>
                        </div>
                      </div>

                      <div className="space-y-4">
                        {/* Year */}
                        <div>
                          <label className="block text-[10px] font-bold text-slate-455 uppercase mb-1">ปี พ.ศ.</label>
                          <select
                            value={lizardYear}
                            onChange={(e) => setLizardYear(e.target.value)}
                            className="w-full px-3.5 py-2 text-xs font-bold rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none cursor-pointer text-slate-855 dark:text-slate-200"
                          >
                            <option value="2569">2569 (2026)</option>
                            <option value="2568">2568 (2025)</option>
                          </select>
                        </div>

                        {/* Month */}
                        <div>
                          <label className="block text-[10px] font-bold text-slate-455 uppercase mb-1">เดือน</label>
                          <select
                            value={lizardMonth}
                            onChange={(e) => setLizardMonth(e.target.value)}
                            className="w-full px-3.5 py-2 text-xs font-bold rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none cursor-pointer text-slate-855 dark:text-slate-200"
                          >
                            {['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'].map(m => (
                              <option key={m} value={m}>{m}</option>
                            ))}
                          </select>
                        </div>

                        {/* Edit Reason */}
                        <div>
                          <label className="block text-[10px] font-black uppercase text-slate-455 mb-1">
                            เหตุผลที่แก้ไข <span className="text-red-500">*</span>
                          </label>
                          <textarea
                            rows={3}
                            value={lizardEditReason}
                            onChange={(e) => setLizardEditReason(e.target.value)}
                            placeholder="ระบุเหตุผลที่แก้ไขข้อมูล เช่น นับผิดพลาด / ข้อมูลหาย / ปรับปรุงหลังตรวจสอบ"
                            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border border-cyan-300 dark:border-cyan-700 focus:outline-none focus:ring-1 focus:ring-cyan-500 text-slate-800 dark:text-slate-200 resize-none"
                          />
                          {lizardEditReason && (
                            <p className="mt-1 text-[10px] text-cyan-600 dark:text-cyan-400 flex items-center gap-1">
                              <span>📝</span> บันทึกเหตุผลแล้ว
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-455 uppercase mb-1">
                            เหตุผลในการแก้ไข (บันทึกใน Log)
                          </label>
                          <input
                            type="text"
                            value={lightTrapEditReason}
                            onChange={(e) => setLightTrapEditReason(e.target.value)}
                            placeholder="เช่น นับทวนซ้ำหน้างาน / แก้ไขเลขคีย์ผิด"
                            className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-200"
                          />
                        </div>

                        {/* Action Buttons */}
                        <div className="flex flex-col gap-2 pt-4 border-t border-slate-100 dark:border-slate-855">
                          <button
                            type="button"
                            onClick={handleSaveLizardEdits}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-cyan-600 hover:bg-cyan-700 active:scale-95 text-white text-xs font-extrabold rounded-2xl transition-all shadow-md shadow-cyan-600/25 cursor-pointer"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>บันทึกข้อมูลกับดักจิ้งจก</span>
                          </button>

                          <button
                            type="button"
                            onClick={handleClearLizardEdits}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold rounded-2xl transition-all shadow-sm cursor-pointer"
                          >
                            <Trash className="w-3.5 h-3.5" />
                            <span>ล้างข้อมูลเดือนนี้</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Table Side - Right Column */}
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-3xl p-6 shadow-sm lg:col-span-8 flex flex-col justify-between">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-5 h-5 text-cyan-500 shrink-0" />
                            <div>
                              <h3 className="text-sm font-bold text-slate-855 dark:text-white">
                                ตารางแก้ไขผลตรวจนับกับดักจิ้งจก ({lizardMonth} {lizardYear})
                              </h3>
                              <p className="text-[10px] text-slate-450 mt-0.5">
                                บันทึกยอดจำนวนจิ้งจกที่พบ/ดักจับได้ประจำเดือน
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleOpenAddPointFromInspection('lizards', 'โรงงาน')}
                            className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-700 active:scale-95 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1 shadow-sm cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5 stroke-[3]" />
                            <span>+ เพิ่มสถานีกับดักจิ้งจก</span>
                          </button>
                        </div>

                        {lizardEditReason && (
                          <div className="mb-4 px-3.5 py-2.5 bg-cyan-50 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-800 rounded-xl text-xs text-cyan-800 dark:text-cyan-300 flex items-start gap-2">
                            <span className="shrink-0 mt-0.5">📝</span>
                            <div><span className="font-bold">เหตุผลที่แก้ไข: </span>{lizardEditReason}</div>
                          </div>
                        )}

                        <div className="overflow-x-auto">
                          <table className="min-w-full text-xs text-left text-slate-600 dark:text-slate-400">
                            <thead className="text-[10px] uppercase text-slate-400 border-b border-slate-100 dark:border-slate-800">
                              <tr>
                                <th className="py-2.5 px-3 font-bold w-28 text-center">สถานี</th>
                                <th className="py-2.5 px-3 font-bold">ตำแหน่งติดตั้ง / พื้นที่</th>
                                <th className="py-2.5 px-2 font-bold text-center w-36">จิ้งจกที่พบ (ตัว)</th>
                                <th className="py-2.5 px-3 font-bold">หมายเหตุ / สภาพ</th>
                                <th className="py-2.5 px-2 font-bold text-center w-20">จัดการ</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                              {lizardRows.map((row, idx) => (
                                <tr key={row.id || idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/50 transition-colors">
                                  <td className="py-3 px-3 font-mono font-black text-center text-cyan-800 dark:text-cyan-300">
                                    {row.name}
                                  </td>
                                  <td className="py-3 px-3 font-bold text-slate-800 dark:text-slate-200">
                                    {row.area}
                                  </td>
                                  <td className="py-3 px-2 text-center">
                                    <input
                                      type="number"
                                      min="0"
                                      placeholder="0"
                                      value={row.count}
                                      onChange={(e) => handleCellChangeLizard(idx, 'count', e.target.value)}
                                      className="w-20 px-2 py-1 text-center font-extrabold text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-cyan-500 text-slate-800 dark:text-slate-200"
                                    />
                                  </td>
                                  <td className="py-3 px-3">
                                    <input
                                      type="text"
                                      placeholder="เช่น แผ่นกาวสะอาด ปกติ"
                                      value={row.notes || ''}
                                      onChange={(e) => handleCellChangeLizard(idx, 'notes', e.target.value)}
                                      className="w-full px-2 py-1 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none text-slate-800 dark:text-slate-200"
                                    />
                                  </td>
                                  <td className="py-3 px-2 text-center">
                                    <div className="flex items-center justify-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => handleOpenEditPointFromInspection('lizards', row)}
                                        title="แก้ไขสถานีกับดักจิ้งจกนี้"
                                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-cyan-50 dark:hover:bg-cyan-950/50 hover:text-cyan-600 text-slate-400 transition-all cursor-pointer"
                                      >
                                        <Pencil className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeletePointFromInspection('lizards', row.id, row.name)}
                                        title="ลบสถานีนี้ออกจากระบบ"
                                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-red-50 dark:hover:bg-red-950/50 hover:text-red-600 text-slate-400 transition-all cursor-pointer"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
                          <span className="text-[11px] text-slate-450">
                            รวมพบจิ้งจกทุกสถานี: {lizardRows.reduce((sum, r) => sum + (Number(r.count) || 0), 0)} ตัว
                          </span>
                          <button
                            type="button"
                            onClick={() => handleOpenAddPointFromInspection('lizards', 'โรงงาน')}
                            className="text-xs font-bold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>+ เพิ่มสถานีกับดักจิ้งจกใหม่</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* --- AUDIT LOG HISTORY PANEL --- */}
                {showAuditLogs && (
                  <div className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/50 rounded-3xl p-6 shadow-sm space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                      <div>
                        <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                          <span>📜 ประวัติการแก้ไขข้อมูลผลตรวจนับ (Audit Log)</span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                            {auditLogs.length} รายการ
                          </span>
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          บันทึกทุกการแก้ไขและลบข้อมูล (ผู้ทำรายการ, วันเวลา, ค่าเดิม → ค่าใหม่, และเหตุผล) เพื่อความโปร่งใสในการตรวจสอบ
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={auditLogActorFilter}
                          onChange={(e) => setAuditLogActorFilter(e.target.value)}
                          className="px-3 py-1.5 text-xs font-bold rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none cursor-pointer"
                        >
                          <option value="all">ผู้ใช้งาน: ทั้งหมด</option>
                          {[...new Set(auditLogs.map(l => l.actor_name).filter(Boolean))].map(name => (
                            <option key={name} value={name}>{name}</option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={auditLogSearch}
                          onChange={(e) => setAuditLogSearch(e.target.value)}
                          placeholder="ค้นหาชื่อผู้แก้ / แผนก / เหตุผล..."
                          className="px-3 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                        <button
                          type="button"
                          onClick={fetchAuditLogs}
                          className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          รีเฟรช Log
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { id: 'all', label: 'ทั้งหมด' },
                        { id: 'light_traps', label: '🪰 เครื่องดักแมลง' },
                        { id: 'cockroaches', label: '🪳 บ้านแมลงสาบ' },
                        { id: 'rodents', label: '🐀 กับดักหนู' },
                        { id: 'lizards', label: '🦎 กับดักจิ้งจก' }
                      ].map(f => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setAuditLogCategoryFilter(f.id)}
                          className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                            auditLogCategoryFilter === f.id
                              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>

                    {(() => {
                      const q = auditLogSearch.trim().toLowerCase();
                      const filteredLogs = auditLogs.filter(log => {
                        if (auditLogCategoryFilter !== 'all' && log.category !== auditLogCategoryFilter) return false;
                        if (auditLogActorFilter !== 'all' && log.actor_name !== auditLogActorFilter) return false;
                        if (!q) return true;
                        return (
                          (log.actor_name || '').toLowerCase().includes(q) ||
                          (log.target_scope || '').toLowerCase().includes(q) ||
                          (log.target_period || '').toLowerCase().includes(q) ||
                          (log.reason || '').toLowerCase().includes(q) ||
                          (log.summary || '').toLowerCase().includes(q)
                        );
                      });

                      if (filteredLogs.length === 0) {
                        return (
                          <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                            ยังไม่มีประวัติการแก้ไขข้อมูลในหมวดหมู่นี้
                          </div>
                        );
                      }

                      const catLabels = {
                        light_traps: '🪰 เครื่องดักแมลง',
                        cockroaches: '🪳 บ้านแมลงสาบ',
                        rodents: '🐀 กับดักหนู',
                        lizards: '🦎 กับดักจิ้งจก'
                      };
                      const actionBadge = {
                        CREATE: { text: 'บันทึกใหม่', cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' },
                        OVERWRITE: { text: 'บันทึกทับ', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300' },
                        UPDATE: { text: 'แก้ไขข้อมูล', cls: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300' },
                        DELETE_DEPT: { text: 'ลบรายแผนก', cls: 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300' },
                        DELETE_ALL: { text: 'ลบทุกแผนก', cls: 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300' },
                        CLEAR: { text: 'ล้างข้อมูล', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300' }
                      };

                      return (
                        <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                          {filteredLogs.map((log, idx) => {
                            const badge = actionBadge[log.action] || actionBadge.UPDATE;
                            const dtStr = log.created_at
                              ? new Date(log.created_at).toLocaleString('th-TH', {
                                  year: 'numeric', month: 'short', day: 'numeric',
                                  hour: '2-digit', minute: '2-digit', second: '2-digit'
                                })
                              : '-';
                            return (
                              <div key={log.id || idx} className="p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${badge.cls}`}>
                                      {badge.text}
                                    </span>
                                    <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                                      {catLabels[log.category] || log.category}
                                    </span>
                                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                                      • {log.target_scope} ({log.target_period})
                                    </span>
                                  </div>
                                  <span className="text-[11px] font-mono text-slate-400">{dtStr}</span>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                                  <span>
                                    ผู้ดำเนินการ: <strong>{log.actor_name}</strong>
                                    {log.actor_username && (
                                      <span className="text-slate-400 font-mono ml-1">(@{log.actor_username})</span>
                                    )}
                                  </span>
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    (log.actor_role || '').toLowerCase() === 'admin'
                                      ? 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300'
                                      : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  }`}>
                                    {log.actor_role}
                                  </span>
                                  {log.reason && (
                                    <span className="text-amber-700 dark:text-amber-300 font-semibold">
                                      | เหตุผล: "{log.reason}"
                                    </span>
                                  )}
                                </div>

                                {log.summary && (
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{log.summary}</p>
                                )}

                                {Array.isArray(log.changes) && log.changes.length > 0 && (
                                  <div className="flex flex-wrap gap-1.5 pt-1">
                                    {log.changes.map((c, cIdx) => (
                                      <span
                                        key={cIdx}
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-mono text-slate-700 dark:text-slate-200"
                                      >
                                        <span className="font-bold text-slate-500">{c.area}</span>
                                        <span>[{c.insect_type}]:</span>
                                        <span className="text-red-500 line-through">{c.old_value}</span>
                                        <span>→</span>
                                        <span className="text-emerald-600 dark:text-emerald-400 font-black">{c.new_value}</span>
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* Inspection Point Quick Edit / Add Modal */}
                {inspectionPointModal && (
                  <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-in fade-in duration-150">
                    <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 duration-150">
                      <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                        <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                          <span>{inspectionPointModal.mode === 'add' ? '➕ เพิ่มจุด/สถานีใหม่' : '✏️ แก้ไขข้อมูลจุดติดตั้ง'}</span>
                        </h3>
                        <button
                          type="button"
                          onClick={() => setInspectionPointModal(null)}
                          className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>

                      <div className="space-y-3.5 mt-4 text-xs">
                        <div>
                          <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">
                            หมายเลขจุด / รหัสสถานี <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={inspectionPointModal.no}
                            onChange={(e) => setInspectionPointModal(prev => ({ ...prev, no: e.target.value }))}
                            placeholder="เช่น (34) หรือ 24 หรือ สถานีที่ 7"
                            className="w-full px-3 py-2 font-bold rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-200"
                          />
                        </div>

                        {inspectionPointModal.category !== 'lizards' && (
                          <div>
                            <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">
                              {inspectionPointModal.category === 'cockroaches' ? 'โซนพื้นที่' : 'แผนกที่รับผิดชอบ'}
                            </label>
                            <input
                              type="text"
                              value={inspectionPointModal.departmentOrZone}
                              onChange={(e) => setInspectionPointModal(prev => ({ ...prev, departmentOrZone: e.target.value }))}
                              placeholder="เช่น โรงฆ่า หรือ โซนตัดแต่ง"
                              className="w-full px-3 py-2 font-bold rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-200"
                            />
                          </div>
                        )}

                        <div>
                          <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">
                            ตำแหน่งติดตั้งโดยละเอียด <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={inspectionPointModal.location}
                            onChange={(e) => setInspectionPointModal(prev => ({ ...prev, location: e.target.value }))}
                            placeholder="เช่น ห้องตัดแต่ง บริเวณทางหนีไฟ"
                            className="w-full px-3 py-2 font-medium rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-200"
                          />
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                          <button
                            type="button"
                            onClick={() => setInspectionPointModal(null)}
                            className="px-3.5 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl text-xs font-bold transition-all cursor-pointer"
                          >
                            ยกเลิก
                          </button>
                          <button
                            type="button"
                            onClick={handleSaveInspectionPointModal}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black transition-all shadow-md cursor-pointer"
                          >
                            บันทึกข้อมูลจุด
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'presentation' && (
              /* --- TAB 4: PRESENTATION EXPORTS --- */
              <div className="grid lg:grid-cols-12 gap-8 animate-in fade-in duration-200">
                {/* Control Panel - Left Column (4 cols) */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-3xl p-6 shadow-sm lg:col-span-4 h-fit">
                  <div className="flex items-center gap-2 mb-5">
                    <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-650 dark:text-indigo-400 flex items-center justify-center font-bold text-base">
                      📊
                    </div>
                    <h3 className="text-sm font-bold text-slate-855 dark:text-white">
                      เลือกเดือนที่ต้องการส่งออก
                    </h3>
                  </div>

                  <div className="space-y-4 mb-6">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] font-bold text-slate-450 uppercase">ปีประมวลผล</label>
                      <select
                        value={selectedPresYear}
                        onChange={(e) => setSelectedPresYear(e.target.value)}
                        className="w-full px-3.5 py-2 text-xs font-bold rounded-xl bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-880 focus:outline-none cursor-pointer text-slate-800 dark:text-slate-200"
                      >
                        {getAvailableYearsForPresentation(allInspections, isDemoMode).map(y => (
                          <option key={y} value={y}>{parseInt(y, 10) + 543}</option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] font-bold text-slate-450 uppercase">เดือน</label>
                      <select
                        value={selectedPresMonth}
                        onChange={(e) => setSelectedPresMonth(e.target.value)}
                        className="w-full px-3.5 py-2 text-xs font-bold rounded-xl bg-slate-50 dark:bg-slate-955 border border-slate-200 dark:border-slate-880 focus:outline-none cursor-pointer text-slate-800 dark:text-slate-200"
                      >
                        {getAvailableMonthsForPresentation(selectedPresYear, allInspections, isDemoMode).map(m => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>
                    
                    <button
                      onClick={handleDownloadAllCharts}
                      disabled={isExporting}
                      className={`w-full mt-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-650 hover:to-violet-750 text-white text-xs font-black shadow-md cursor-pointer flex items-center justify-center gap-1.5 transition-all ${
                        isExporting ? 'opacity-50 cursor-not-allowed' : ''
                      }`}
                    >
                      <span>📥 บันทึกทุกภาพ (ทุกแผนก)</span>
                    </button>

                    <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-850 space-y-2">
                      <h4 className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">
                        จัดการและส่งออกข้อมูล
                      </h4>
                      <button
                        onClick={handleExportExcel}
                        className="w-full py-2 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer flex items-center justify-center gap-1.5 transition-all"
                      >
                        <span>📥 ส่งออกรายงาน Excel (ตามฟอร์ม QC)</span>
                      </button>
                      <button
                        onClick={handleExportYearlyExcel}
                        className="w-full py-2 px-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs cursor-pointer flex items-center justify-center gap-1.5 transition-all"
                      >
                        <span>📅 ส่งออกรายงาน Excel ทั้งปี {parseInt(selectedPresYear, 10) + 543} (ชีทละ 1 เดือน)</span>
                      </button>
                      <button
                        onClick={() => setIsBackupModalOpen(true)}
                        className="w-full py-2.5 px-3.5 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 hover:from-emerald-700 hover:to-indigo-700 text-white text-xs font-bold shadow-sm cursor-pointer flex items-center justify-center gap-1.5 transition-all"
                      >
                        <HardDrive className="w-3.5 h-3.5 text-emerald-200" />
                        <span>💾 ศูนย์สำรองและกู้คืนข้อมูล (Save to Drive / Backup)</span>
                      </button>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 dark:border-slate-855 space-y-4">
                    {/* Criteria Reference */}
                    <div className="p-4 bg-slate-50 dark:bg-slate-950/65 rounded-2xl border border-slate-100 dark:border-slate-850">
                      <h5 className="text-[11px] font-black text-slate-700 dark:text-slate-350 uppercase tracking-wider mb-2">
                        เกณฑ์วัดระดับแมลงระบาด
                      </h5>
                      <ul className="space-y-1.5 text-xs font-black text-slate-600 dark:text-slate-400">
                        <li className="flex items-center gap-1.5">🪰 แมลงวัน &gt; 30 ตัว</li>
                        <li className="flex items-center gap-1.5">🦟 ยุง &gt; 50 ตัว</li>
                        <li className="flex items-center gap-1.5">🐜 มด &gt; 10 ตัว</li>
                        <li className="flex items-center gap-1.5">🪲 อื่นๆ &gt; 100 ตัว</li>
                      </ul>
                    </div>

                    {/* Trap Layout Map Card */}
                    <div className="p-4 bg-slate-50 dark:bg-slate-950/65 rounded-2xl border border-slate-100 dark:border-slate-850 flex flex-col gap-3">
                      <div className="flex items-center justify-between">
                        <h5 className="text-[11px] font-black text-slate-700 dark:text-slate-350 uppercase tracking-wider flex items-center gap-1.5">
                          <span>🗺️ แผนผังจุดติดตั้งเครื่องดัก</span>
                        </h5>
                        <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {selectedPresDept}
                        </span>
                      </div>

                      {/* Image container with click-to-zoom */}
                      {selectedPresDept === 'ล้างตะกร้า' ? (
                        <div className="flex flex-col items-center justify-center p-4 text-center h-44 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                          <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-black text-xl mb-2 shadow-xs">
                            🧺
                          </div>
                          <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200 mb-1">
                            จุดติดตั้งทีมล้างตะกร้า
                          </p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bold leading-relaxed max-w-[220px]">
                            เป็นพื้นที่ทางเชื่อมเฉพาะ (ไม่มีผังแยกอาคาร)<br />
                            จุดติดตั้ง: <span className="text-indigo-600 dark:text-indigo-400 font-extrabold">(32) ทางลำเลียงตะกร้าเข้าไลน์ผลิต</span>
                          </p>
                        </div>
                      ) : (
                        <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 group">
                          <img 
                            src={`/layouts/${selectedPresDept}.png`}
                            alt={`แผนผังจุดติดตั้งเครื่องดักแมลง แผนก ${selectedPresDept}`}
                            className="w-full h-44 object-contain p-1 rounded-xl cursor-pointer hover:scale-[1.02] transition-transform duration-200"
                            onError={(e) => {
                              e.target.style.display = 'none';
                              if (e.target.nextElementSibling) {
                                e.target.nextElementSibling.style.display = 'flex';
                              }
                            }}
                            onClick={() => setZoomedLayoutImg(`/layouts/${selectedPresDept}.png`)}
                          />
                          {/* Fallback Placeholder when layout image is pending */}
                          <div 
                            className="flex-col items-center justify-center p-4 text-center h-44 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-950"
                            style={{ display: 'none' }}
                          >
                            <div className="w-9 h-9 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-black text-lg mb-2 shadow-xs">
                              📍
                            </div>
                            <p className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200 mb-1">
                              ผังจุดติดตั้ง แผนก{selectedPresDept}
                            </p>
                            <p className="text-[9px] text-slate-400 font-bold leading-tight max-w-[200px]">
                              วางไฟล์รูปภาพชื่อ <span className="font-mono text-indigo-500 font-extrabold">{selectedPresDept}.png</span> ในโฟลเดอร์ <span className="font-mono">public/layouts/</span>
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Traps List in this department */}
                      {(() => {
                        const presTraps = deriveDeptTrapsMapping()[selectedPresDept] || DEPT_TRAPS_MAPPING[selectedPresDept] || [];
                        return (
                          <div className="space-y-1 mt-1">
                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                              รายการเครื่องดัก ({presTraps.length} เครื่อง):
                            </p>
                            <div className="flex flex-col gap-1 max-h-32 overflow-y-auto no-scrollbar pr-1 text-[10px] font-bold text-slate-600 dark:text-slate-400">
                              {presTraps.map((t, idx) => (
                                <div key={idx} className="flex items-center gap-1.5 bg-white dark:bg-slate-900 px-2 py-1 rounded-lg border border-slate-100 dark:border-slate-800">
                                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />
                                  <span className="truncate">{t}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </div>

                {/* Main Content Area - Right Column (8 cols) */}
                <div className="lg:col-span-8 flex flex-col gap-6">
                  {/* Department selectors */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-855 rounded-3xl p-6 shadow-sm">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-4">
                      เลือกแผนกแสดงข้อมูล
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {DEPTS_LIST.map((d) => (
                        <button
                          key={d}
                          onClick={() => setSelectedPresDept(d)}
                          className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all border cursor-pointer ${
                            selectedPresDept === d
                              ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white font-extrabold'
                              : 'bg-white text-slate-650 border-slate-200 hover:bg-slate-955 dark:text-slate-400 dark:border-slate-800 dark:hover:bg-slate-855'
                          }`}
                        >
                          แผนก {d}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Chart Container wrapper */}
                  {(() => {
                    const chartData = getDeptDetailedDataForPresentation(selectedPresDept, selectedPresMonth, selectedPresYear, allInspections, isDemoMode);
                    const formattedData = mapZeroToTinyDecimal(chartData);
                    
                    const isAllGreen = chartData.every(item => 
                      item.flies <= 30 && 
                      item.mosquitoes <= 50 && 
                      item.ants <= 10 && 
                      item.others <= 100
                    );

                    const summaryText = generatePresentationSummary(chartData);

                    const deptIndex = DEPTS_LIST.indexOf(selectedPresDept);
                    const containerId = `pres-chart-dept-${deptIndex}`;
                    const chartTitle = `กราฟแสดงรายงานการตรวจนับจำนวนแมลง ของทีม${selectedPresDept} ประจำเดือน ${selectedPresMonth} ${parseInt(selectedPresYear) + 543}`;

                    const yAxisConfig = (() => {
                      let maxVal = 10;
                      chartData.forEach(item => {
                        const sum = Math.max(item.flies || 0, item.mosquitoes || 0, item.ants || 0, item.others || 0);
                        if (sum > maxVal) {
                          maxVal = sum;
                        }
                      });

                      const neededStep = Math.ceil(maxVal / 5);
                      const cleanSteps = [5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100, 150, 200, 250, 300, 400, 500, 1000];
                      let finalStep = cleanSteps.find(s => s >= neededStep) || neededStep;
                      
                      const finalTicks = [];
                      for (let i = 0; i <= 5; i++) {
                        finalTicks.push(i * finalStep);
                      }
                      
                      return {
                        domain: [0, finalTicks[5]],
                        ticks: finalTicks
                      };
                    })();

                    return (
                      <>
                        <style dangerouslySetInnerHTML={{ __html: `
                          @import url('https://fonts.googleapis.com/css2?family=Niramit:wght@400;500;600;700&display=swap');
                          
                          #${containerId} * {
                            font-family: 'Niramit', sans-serif !important;
                          }
                        `}} />
                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-3xl p-6 shadow-sm flex flex-col gap-6 relative">
                          {/* Inner container to capture via html2canvas */}
                          <div id={containerId} className="bg-white dark:bg-slate-900 p-6 rounded-2xl relative w-full md:aspect-[16/9] flex flex-col justify-between overflow-hidden">
                            {/* Chart Title */}
                            <h4 className="text-center font-bold text-[14px] text-slate-855 dark:text-slate-100 mb-6 px-12">
                              {chartTitle}
                            </h4>
                            
                            {/* A+ Badge Overlay */}
                            {isAllGreen && (
                              <div className="absolute top-10 right-10 z-10 flex items-center justify-center pointer-events-none">
                                <div className="w-16 h-16 rounded-full border-[4px] border-emerald-600 bg-white flex items-center justify-center shadow-md">
                                  <span className="text-emerald-655 text-3xl font-black italic tracking-tighter text-emerald-600">A+</span>
                                </div>
                              </div>
                            )}

                            {/* Recharts chart */}
                            <div className="chart-wrapper flex-grow min-h-[340px] md:min-h-0 w-full text-xs font-bold pb-2 relative">
                              <ResponsiveContainer width="100%" height="100%">
                                <BarChart 
                                  data={formattedData} 
                                  margin={{ top: 48, right: 10, left: -10, bottom: 40 }}
                                >
                                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" className="dark:hidden" />
                                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" className="hidden dark:block" />
                                  <XAxis 
                                    dataKey="name" 
                                    stroke="#94a3b8" 
                                    fontSize={9} 
                                    tickLine={false} 
                                    style={{ fontFamily: 'Niramit, sans-serif' }}
                                    interval={0}
                                    height={40}
                                    tick={<CustomTick />}
                                  />
                                  <YAxis 
                                    stroke="#94a3b8" 
                                    fontSize={10} 
                                    tickLine={false} 
                                    style={{ fontFamily: 'Niramit, sans-serif' }}
                                    domain={yAxisConfig.domain}
                                    ticks={yAxisConfig.ticks}
                                    label={{ 
                                      value: 'จำนวน (ตัว)', 
                                      angle: -90, 
                                      position: 'insideLeft', 
                                      offset: 0, 
                                      style: { fontSize: 11, fontStyle: 'normal', fontWeight: 'bold', fill: '#475569', fontFamily: 'Niramit, sans-serif' } 
                                    }}
                                  />
                                  {!isExporting && <Tooltip content={<CustomTooltip />} />}
                                  <Legend content={<RenderCustomLegend hideTitle={true} />} wrapperStyle={{ bottom: -20, left: 0, width: '100%' }} />
                                  
                                  <Bar dataKey="flies" name="แมลงวัน" fill={INSECT_CHART_COLORS.flies} isAnimationActive={false}>
                                    <LabelList dataKey="flies" content={renderCustomLabelWithThreshold(30)} />
                                  </Bar>
                                  <Bar dataKey="mosquitoes" name="ยุง" fill={INSECT_CHART_COLORS.mosquitoes} isAnimationActive={false}>
                                    <LabelList dataKey="mosquitoes" content={renderCustomLabelWithThreshold(50)} />
                                  </Bar>
                                  <Bar dataKey="ants" name="มด" fill={INSECT_CHART_COLORS.ants} isAnimationActive={false}>
                                    <LabelList dataKey="ants" content={renderCustomLabelWithThreshold(10)} />
                                  </Bar>
                                  <Bar dataKey="others" name="อื่นๆ" fill={INSECT_CHART_COLORS.others} isAnimationActive={false}>
                                    <LabelList dataKey="others" content={renderCustomLabelWithThreshold(100)} />
                                  </Bar>
                                </BarChart>
                              </ResponsiveContainer>
                            </div>
                          </div>

                          {/* Export Actions & Summary display */}
                          <div className="flex flex-col gap-4 border-t border-slate-100 dark:border-slate-850 pt-6">
                            <div className="flex items-center justify-between">
                              <h5 className="text-xs font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                                <ShieldAlert className="w-4 h-4 text-amber-500" />
                                <span>สรุปการวิเคราะห์และแมลงที่เกินเกณฑ์</span>
                              </h5>
                              
                              <button
                                onClick={() => handleDownloadChart(containerId, `chart_${selectedPresDept}_${selectedPresMonth}_${selectedPresYear}`)}
                                className="px-4 py-2 border border-slate-200 dark:border-slate-850 bg-white dark:bg-slate-900 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer text-slate-700 dark:text-slate-350"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>บันทึกรูปภาพกราฟ (PNG)</span>
                              </button>
                            </div>

                            {/* Summary Textbox */}
                            <div className="bg-slate-50 dark:bg-slate-950/50 border border-slate-100 dark:border-slate-850 rounded-2xl p-4 flex flex-col gap-3">
                              <div className="text-xs font-bold text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line select-text">
                                {summaryText}
                              </div>
                              
                              {summaryText !== 'ไม่มีเครื่องดักแมลงที่ตรวจพบจำนวนแมลงเกินเกณฑ์ที่กำหนดในเดือนนี้' && (
                                <button
                                  onClick={() => handleCopySummary(summaryText)}
                                  className="w-fit px-3 py-1.5 bg-slate-900 hover:bg-slate-850 dark:bg-slate-800 dark:hover:bg-slate-750 text-white rounded-xl text-[10px] font-black flex items-center gap-1.5 transition-all cursor-pointer self-end"
                                >
                                  <Copy className="w-3 h-3" />
                                  <span>คัดลอกข้อความสรุป</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>
            )}

        {/* Layout Image Zoom Lightbox Modal */}
        {zoomedLayoutImg && (
          <div 
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200 cursor-pointer"
            onClick={() => setZoomedLayoutImg(null)}
          >
            <div className="relative max-w-4xl max-h-[90vh] bg-white dark:bg-slate-900 p-3 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col items-center">
              <button 
                onClick={() => setZoomedLayoutImg(null)}
                className="absolute top-4 right-4 z-10 p-2 bg-slate-900/80 hover:bg-slate-900 text-white rounded-full transition-all cursor-pointer font-bold text-xs"
              >
                ✕ ปิด
              </button>
              <img 
                src={zoomedLayoutImg} 
                alt="Layout zoom" 
                className="max-h-[80vh] w-auto object-contain rounded-2xl" 
              />
            </div>
          </div>
        )}

                        {activeTab === 'approvals' && (
              /* --- TAB 3: MONTHLY REPORT APPROVALS --- */
              <div className="grid lg:grid-cols-12 gap-8 animate-in fade-in duration-200">
                {/* Control Panel - Left Column (4 cols) */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-3xl p-6 shadow-sm lg:col-span-4 h-fit">
                  <div className="flex items-center gap-2 mb-5">
                    <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-650 dark:text-blue-400 flex items-center justify-center font-bold text-base">
                      🚀
                    </div>
                    <h3 className="text-sm font-bold text-slate-855 dark:text-white">
                      เลือกเดือนที่ต้องการส่งอนุมัติ
                    </h3>
                  </div>

                  <div className="space-y-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] font-bold text-slate-450 uppercase">ปีประมวลผล</label>
                      <select
                        value={selectedApprovalYear}
                        onChange={(e) => {
                          const newYear = e.target.value;
                          setSelectedApprovalYear(newYear);
                          const months = getAvailableMonthsForApproval(newYear, allInspections, isDemoMode);
                          if (months.length > 0) {
                            setSelectedApprovalMonth(months[0]);
                          } else {
                            setSelectedApprovalMonth('');
                          }
                        }}
                        className="w-full px-3.5 py-2 text-xs font-bold rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none cursor-pointer text-slate-800 dark:text-slate-200"
                      >
                        {getAvailableYearsForApproval(allInspections, isDemoMode).map(y => (
                          <option key={y} value={y}>{parseInt(y, 10) + 543}</option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] font-bold text-slate-450 uppercase">เดือน</label>
                      <select
                        value={selectedApprovalMonth}
                        onChange={(e) => setSelectedApprovalMonth(e.target.value)}
                        className="w-full px-3.5 py-2 text-xs font-bold rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none cursor-pointer text-slate-800 dark:text-slate-200"
                      >
                        {getAvailableMonthsForApproval(selectedApprovalYear, allInspections, isDemoMode).length === 0 ? (
                          <option value="">-- ไม่พบข้อมูลเดือนที่บันทึก --</option>
                        ) : (
                          getAvailableMonthsForApproval(selectedApprovalYear, allInspections, isDemoMode).map(m => (
                            <option key={m} value={m}>{m}</option>
                          ))
                        )}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Status & Action Panel - Right Column (8 cols) */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-855 rounded-3xl p-6 shadow-sm lg:col-span-8 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-6">
                      <Sparkles className="w-5 h-5 text-blue-500" />
                      <div>
                        <h3 className="text-sm font-bold text-slate-855 dark:text-white">
                          สถานะการกรอกข้อมูลและส่งอนุมัติ
                        </h3>
                        <p className="text-[10px] text-slate-450 mt-0.5">
                          ตรวจสอบความครบถ้วนรายสัปดาห์ของเดือน {selectedApprovalMonth} ปี {parseInt(selectedApprovalYear) + 543}
                        </p>
                      </div>
                    </div>

                    <div className="p-5 bg-slate-50 dark:bg-slate-950/40 rounded-2xl border border-slate-100 dark:border-slate-850 mb-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                            สถานะปัจจุบันของเดือนนี้:
                          </p>
                          <span className={`inline-block mt-1 font-black px-2.5 py-0.5 rounded-lg text-[10px] uppercase tracking-wider ${
                            approvalStatus === 'Draft' 
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/20 dark:text-amber-400' 
                              : approvalStatus === 'Pending'
                                ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/20 dark:text-blue-400'
                                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-400'
                          }`}>
                            {approvalStatus === 'Draft' ? 'Draft (ร่าง)' : approvalStatus === 'Pending' ? 'Pending (รออนุมัติ)' : 'Approved (อนุมัติแล้ว)'}
                          </span>
                        </div>

                        <div>
                          <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                            ความครบถ้วนรายสัปดาห์:
                          </p>
                          <p className="text-xs font-black text-slate-800 dark:text-slate-200 mt-1">
                            {approvalCompleteness.submittedWeeks.length} / {approvalCompleteness.requiredWeeks} สัปดาห์
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-4 mt-5 pt-4 border-t border-slate-100 dark:border-slate-850">
                        {Array.from({ length: approvalCompleteness.requiredWeeks }).map((_, idx) => {
                          const wNum = idx + 1;
                          const isDone = approvalCompleteness.submittedWeeks.includes(wNum);
                          return (
                            <div key={wNum} className={`flex items-center gap-1.5 text-[11px] font-black ${isDone ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
                              <span>{isDone ? '✅' : '⚪'}</span>
                              <span>สัปดาห์ที่ {wNum}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {isAutoApprovedDate(`${selectedApprovalYear}-${selectedApprovalMonth === 'มกราคม' ? '01' : selectedApprovalMonth === 'กุมภาพันธ์' ? '02' : selectedApprovalMonth === 'มีนาคม' ? '03' : selectedApprovalMonth === 'เมษายน' ? '04' : selectedApprovalMonth === 'พฤษภาคม' ? '05' : selectedApprovalMonth === 'มิถุนายน' ? '06' : selectedApprovalMonth === 'กรกฎาคม' ? '07' : selectedApprovalMonth === 'สิงหาคม' ? '08' : selectedApprovalMonth === 'กันยายน' ? '09' : selectedApprovalMonth === 'ตุลาคม' ? '10' : selectedApprovalMonth === 'พฤศจิกายน' ? '11' : '12'}-15`) ? (
                      <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 dark:text-emerald-300 rounded-2xl flex items-center gap-2 text-[11px] font-bold">
                        <span>✅</span>
                        <p>ข้อมูลของเดือนนี้เป็นข้อมูลย้อนหลัง (Auto-Approved) ข้อมูลถูกอนุมัติโดยระบบและแสดงผลบนแดชบอร์ดเรียบร้อยแล้ว</p>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-3">
                        {approvalStatus !== 'Approved' ? (
                          <>
                            <button
                              type="button"
                              disabled={false}
                              onClick={handleAdminApproveMonth}
                              className={`w-full py-3.5 text-xs font-black rounded-2xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer ${
                                approvalCompleteness.isComplete
                                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white hover:scale-[1.01] active:scale-[0.99] shadow-emerald-500/20'
                                  : 'bg-slate-100 text-slate-400 dark:bg-slate-800/40 dark:text-slate-650 cursor-not-allowed'
                              }`}
                            >
                              <span>👑</span>
                              <span>อนุมัติรายงานประจำเดือน (อนุมัติทั้งระบบทันที)</span>
                            </button>

                            <p className="text-[10px] text-slate-500 dark:text-slate-400 text-center font-bold">
                              💡 <strong>นโยบายระบบ:</strong> เมื่อแอดมินอนุมัติ ถือว่าอนุมัติทั้งระบบ ทุกแผนกและผู้ใช้งานทุกคนจะมองเห็นข้อมูลทันที
                            </p>
                          </>
                        ) : (
                          <div className="space-y-3">
                            <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 rounded-2xl flex items-center justify-between text-xs font-bold shadow-sm">
                              <div className="flex items-center gap-2">
                                <span className="text-base">✅</span>
                                <div>
                                  <p className="font-extrabold">เดือนนี้ได้รับการอนุมัติทั้งระบบเรียบร้อยแล้ว</p>
                                  <p className="text-[10px] text-emerald-700/80 dark:text-emerald-400 font-medium">ข้อมูลถูกปลดล็อกให้แสดงผลบนแดชบอร์ดแก่ผู้ใช้งานทุกคนแล้ว</p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={handleAdminResetMonth}
                                className="px-3.5 py-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-700 dark:text-red-300 text-[11px] font-extrabold rounded-xl transition-all cursor-pointer shrink-0"
                              >
                                🔄 ยกเลิกการอนุมัติ (กลับเป็น Draft)
                              </button>
                            </div>
                          </div>
                        )}
                        
                        {!approvalCompleteness.isComplete && (
                          <p className="text-[10px] text-amber-600 dark:text-amber-400 font-bold text-center">
                            * ต้องบันทึกข้อมูลสถิติให้ครบถ้วนทุกสัปดาห์ก่อน ({approvalCompleteness.submittedWeeks.length}/{approvalCompleteness.requiredWeeks} สัปดาห์) จึงจะกดอนุมัติทั้งระบบได้
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'points' && (
              /* --- TAB 5: POINTS & TRAPS MANAGEMENT --- */
              <PointsManagementTab
                initialCategory={pointInitialCategory}
                onNotify={(msg) => setAdminMessage(msg)}
              />
            )}
          </>
        )}
      </div>

      {/* --- OTHERS BREAKDOWN MODAL --- */}
      {isOthersModalOpen && activeRowIndex !== null && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col justify-between animate-in zoom-in-95 duration-150">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold text-sm">
                  🦋
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    รายละเอียดแมลงอื่นๆ (Others Breakdown)
                  </h3>
                  <p className="text-[10px] text-slate-450 mt-0.5 max-w-[320px] truncate">
                    {inspectionRows[activeRowIndex]?.area}
                  </p>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-3 my-4 max-h-[220px] overflow-y-auto pr-1">
                {modalItems.length === 0 ? (
                  <p className="text-center py-8 text-[11px] text-slate-450 font-bold">
                    ยังไม่มีข้อมูลแมลงชนิดอื่น กรุณากดปุ่มเพื่อเพิ่มข้อมูล
                  </p>
                ) : (
                  modalItems.map((item, mIdx) => (
                    <div key={mIdx} className="flex gap-2 items-center animate-in slide-in-from-top-1 duration-150">
                      <input
                        type="text"
                        placeholder="เช่น ผีเสื้อ, แมลงหวี่..."
                        value={item.name}
                        onChange={(e) => handleModalItemChange(mIdx, 'name', e.target.value)}
                        className="flex-grow px-3 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none font-semibold text-slate-800 dark:text-slate-200"
                        required
                      />
                      <input
                        type="number"
                        min="1"
                        placeholder="จำนวน"
                        value={item.count}
                        onChange={(e) => handleModalItemChange(mIdx, 'count', e.target.value)}
                        className="w-16 px-2 py-1.5 text-center font-extrabold text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none text-slate-800 dark:text-slate-200"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveModalItem(mIdx)}
                        className="p-2 border border-slate-100 dark:border-slate-800 hover:bg-red-500/10 hover:text-red-500 text-slate-400 rounded-xl transition-all cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Add New Item Button */}
              <button
                type="button"
                onClick={handleAddModalItem}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 border border-dashed border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl text-xs font-bold text-slate-500 dark:text-slate-400 transition-all cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5 text-indigo-500" />
                <span>เพิ่มชนิดแมลงและจำนวน</span>
              </button>
            </div>

            {/* Actions */}
            <div className="flex gap-2 mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={handleApplyModalItems}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-slate-950 text-white hover:bg-indigo-650 dark:bg-white dark:text-slate-950 dark:hover:bg-indigo-500 dark:hover:text-white text-xs font-extrabold rounded-2xl transition-all cursor-pointer text-center"
              >
                <Check className="w-3.5 h-3.5" />
                <span>ตกลง (Apply)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsOthersModalOpen(false);
                  setActiveRowIndex(null);
                }}
                className="px-4 py-2.5 border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold rounded-2xl transition-all cursor-pointer"
              >
                ยกเลิก
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Backup & Restore Modal */}
      <BackupModal 
        isOpen={isBackupModalOpen} 
        onClose={() => setIsBackupModalOpen(false)} 
      />
    </div>
  );
}
