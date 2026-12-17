import { useEffect, useMemo, useRef, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import Chart from 'react-apexcharts';
import TrendChart from './components/TrendChart.jsx';

const periods = [
  { value: '1_bulan', label: '1 Bulan' },
  { value: '3_bulan', label: '3 Bulan' },
  { value: '6_bulan', label: '6 Bulan' },
  { value: '1_tahun', label: '1 Tahun' },
  { value: 'custom', label: 'Rentang tanggal' },
];

const datasetLabels = {
  transaksi_harian: 'Transaksi Harian',
  distribusi_ruangan: 'Distribusi Ruangan',
  distribusi_asuransi: 'Distribusi Asuransi',
  transaksi_bulanan: 'Transaksi Bulanan',
  distribusi_igd_ranap: 'Distribusi IGD Ranap',
  distribusi_lama_baru: 'Distribusi Lama Baru',
};

const emptyData = Object.fromEntries(Object.keys(datasetLabels).map((key) => [key, []]));
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();
const supabase = supabaseUrl && supabaseKey
  ? createClient(supabaseUrl, supabaseKey)
  : null;
const triageRooms = [
  'P1',
  'P2',
  'P3',
  'PONEK',
  'Posko COVID19',
  'P1 INFEKSI',
  'P2 INFEKSI',
  'P3 INFEKSI',
  'PONEK INFEKSI',
  'UGD KARANGPUCUNG',
  'RAWAT INAP SEMENTARA',
  'OBSERVASI',
  'TRANSIT',
];
const insuranceTypes = ['BPJS', 'Umum', 'Asuransi Swasta', 'Jasa Raharja'];
const exitStatuses = ['Pulang', 'Rawat Inap', 'Rujuk', 'Meninggal'];

function normalizeHeader(value) {
  const header = String(value ?? '')
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  const aliases = {
    id: 'id_kunjungan',
    idkunjungan: 'id_kunjungan',
    nomor_rm: 'no_rm',
    norm: 'no_rm',
    tanggal_masuk: 'waktu_masuk',
    waktu_masuk_igd: 'waktu_masuk',
    tanggal_keluar: 'waktu_keluar',
    status: 'status_keluar',
    asuransi: 'jenis_asuransi',
    ruangan: 'ruangan_triase',
  };
  return aliases[header] ?? header;
}

function parseCsv(text) {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? '';
  let commas = 0;
  let semicolons = 0;
  let quoted = false;
  for (let index = 0; index < firstLine.length; index += 1) {
    if (firstLine[index] === '"') {
      if (quoted && firstLine[index + 1] === '"') index += 1;
      else quoted = !quoted;
    } else if (!quoted && firstLine[index] === ',') commas += 1;
    else if (!quoted && firstLine[index] === ';') semicolons += 1;
  }
  const delimiter = semicolons > commas ? ';' : ',';
  const rows = [];
  let row = [];
  let cell = '';
  quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character === '"') {
      if (quoted && text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (!quoted && character === delimiter) {
      row.push(cell);
      cell = '';
    } else if (!quoted && (character === '\n' || character === '\r')) {
      if (character === '\r' && text[index + 1] === '\n') index += 1;
      row.push(cell);
      if (row.some((value) => String(value).trim() !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += character;
    }
  }

  row.push(cell);
  if (row.some((value) => String(value).trim() !== '')) rows.push(row);
  if (rows.length < 2) throw new Error('File CSV tidak berisi baris data.');

  const headers = rows[0].map(normalizeHeader);
  return rows.slice(1).map((values) => Object.fromEntries(
    headers.map((header, index) => [header, values[index] ?? '']),
  ));
}

function readDate(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    const hours = String(value.getHours()).padStart(2, '0');
    const minutes = String(value.getMinutes()).padStart(2, '0');
    const seconds = String(value.getSeconds()).padStart(2, '0');
    return { date: `${year}-${month}-${day}`, datetime: `${year}-${month}-${day} ${hours}:${minutes}:${seconds}` };
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    const date = new Date(Date.UTC(1899, 11, 30) + Math.floor(value) * 86400000);
    if (!Number.isNaN(date.getTime())) {
      const year = date.getUTCFullYear();
      const month = String(date.getUTCMonth() + 1).padStart(2, '0');
      const day = String(date.getUTCDate()).padStart(2, '0');
      const fraction = value - Math.floor(value);
      const secondsOfDay = Math.round(fraction * 86400);
      const hours = String(Math.floor(secondsOfDay / 3600)).padStart(2, '0');
      const minutes = String(Math.floor((secondsOfDay % 3600) / 60)).padStart(2, '0');
      const seconds = String(secondsOfDay % 60).padStart(2, '0');
      return { date: `${year}-${month}-${day}`, datetime: `${year}-${month}-${day} ${hours}:${minutes}:${seconds}` };
    }
  }

  const text = String(value ?? '').trim();
  let match = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (match) {
    const [, yearText, monthText, dayText, hourText = '00', minuteText = '00', secondText = '00'] = match;
    const year = Number(yearText);
    const month = Number(monthText);
    const day = Number(dayText);
    const dateObject = new Date(year, month - 1, day, Number(hourText), Number(minuteText), Number(secondText));
    if (dateObject.getFullYear() === year && dateObject.getMonth() === month - 1 && dateObject.getDate() === day) {
      const date = `${yearText}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const datetime = `${date} ${String(Number(hourText)).padStart(2, '0')}:${minuteText}:${secondText}`;
      return { date, datetime };
    }
  }

  match = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (match) {
    const [, dayText, monthText, yearText, hourText = '00', minuteText = '00', secondText = '00'] = match;
    return readDate(`${yearText}-${monthText}-${dayText} ${hourText}:${minuteText}:${secondText}`);
  }

  return null;
}

function normalizeVisitRows(records) {
  const requiredHeaders = ['no_rm', 'waktu_masuk', 'status_pasien', 'ruangan_triase', 'jenis_asuransi'];
  const headers = new Set(records.flatMap((record) => Object.keys(record).map(normalizeHeader)));
  const missingHeaders = requiredHeaders.filter((header) => !headers.has(header));
  if (missingHeaders.length) {
    throw new Error(`Kolom wajib tidak ditemukan: ${missingHeaders.join(', ')}.`);
  }

  const rooms = new Map(triageRooms.map((room) => [room.toLowerCase(), room]));
  const insurances = new Map(insuranceTypes.map((insurance) => [insurance.toLowerCase(), insurance]));
  const statuses = new Map(['Baru', 'Lama'].map((status) => [status.toLowerCase(), status]));
  const exits = new Map(exitStatuses.map((status) => [status.toLowerCase(), status]));
  const errors = [];
  const visits = [];

  records.forEach((source, index) => {
    const row = Object.fromEntries(
      Object.entries(source).map(([header, value]) => [normalizeHeader(header), value]),
    );
    if (Object.values(row).every((value) => String(value ?? '').trim() === '')) return;

    const line = index + 2;
    const entered = readDate(row.waktu_masuk);
    const status = statuses.get(String(row.status_pasien ?? '').trim().toLowerCase());
    const room = rooms.get(String(row.ruangan_triase ?? '').trim().toLowerCase());
    const insurance = insurances.get(String(row.jenis_asuransi ?? '').trim().toLowerCase());
    const exitValue = String(row.status_keluar ?? '').trim();
    const exit = exitValue ? exits.get(exitValue.toLowerCase()) : null;
    const issues = [];

    if (!String(row.no_rm ?? '').trim()) issues.push('no_rm kosong');
    if (!entered) issues.push('waktu_masuk tidak valid');
    if (!status) issues.push('status_pasien harus Baru atau Lama');
    if (!room) issues.push('ruangan_triase tidak dikenal');
    if (!insurance) issues.push('jenis_asuransi tidak dikenal');
    if (exitValue && !exit) issues.push('status_keluar tidak dikenal');

    if (issues.length) {
      if (errors.length < 5) errors.push(`Baris ${line}: ${issues.join(', ')}`);
      return;
    }

    visits.push({
      no_rm: String(row.no_rm).trim(),
      waktu_masuk: entered.datetime,
      tanggal: entered.date,
      status_pasien: status,
      ruangan_triase: room,
      jenis_asuransi: insurance,
      status_keluar: exit,
    });
  });

  if (errors.length) throw new Error(errors.join('. '));
  if (!visits.length) throw new Error('Tidak ada baris kunjungan valid untuk diimpor.');
  return visits;
}

function getDateRange(period, startDate, endDate) {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  if (period === 'custom') {
    if (!startDate || !endDate) return null;
    if (startDate > endDate) throw new Error('Tanggal mulai harus sama dengan atau sebelum tanggal akhir.');
    return { start: startDate, end: endDate };
  }

  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const months = { '1_bulan': 0, '3_bulan': 2, '6_bulan': 5, '1_tahun': 11 };
  start.setMonth(start.getMonth() - (months[period] ?? 5));
  return {
    start: `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-01`,
    end: today,
  };
}

function aggregateVisits(visits, period, startDate, endDate) {
  const range = getDateRange(period, startDate, endDate);
  if (!range) return { data: emptyData, filters: null };
  const filtered = visits.filter((visit) => visit.tanggal >= range.start && visit.tanggal <= range.end);
  const daily = new Map();
  const monthly = new Map();
  const roomMonthly = new Map();
  const insuranceCounts = new Map();
  const exitMonthly = new Map();
  const patientMonthly = new Map();

  filtered.forEach((visit) => {
    const month = visit.tanggal.slice(0, 7);
    daily.set(visit.tanggal, (daily.get(visit.tanggal) ?? 0) + 1);
    monthly.set(month, (monthly.get(month) ?? 0) + 1);
    const roomKey = `${month}|${visit.ruangan_triase}`;
    roomMonthly.set(roomKey, (roomMonthly.get(roomKey) ?? 0) + 1);
    insuranceCounts.set(visit.jenis_asuransi, (insuranceCounts.get(visit.jenis_asuransi) ?? 0) + 1);

    if (visit.status_keluar === 'Pulang' || visit.status_keluar === 'Rawat Inap') {
      const counts = exitMonthly.get(month) ?? { pulang: 0, rawat_inap: 0 };
      counts[visit.status_keluar === 'Pulang' ? 'pulang' : 'rawat_inap'] += 1;
      exitMonthly.set(month, counts);
    }

    const patientCounts = patientMonthly.get(month) ?? { baru: 0, lama: 0 };
    patientCounts[visit.status_pasien === 'Baru' ? 'baru' : 'lama'] += 1;
    patientMonthly.set(month, patientCounts);
  });

  const percentages = (countsByMonth, firstKey, secondKey) => [...countsByMonth.entries()]
    .sort(([first], [second]) => first.localeCompare(second))
    .map(([bulan, counts]) => {
      const total = counts[firstKey] + counts[secondKey];
      return {
        bulan,
        [firstKey]: total ? Number(((counts[firstKey] / total) * 100).toFixed(2)) : 0,
        [`${firstKey}_total`]: counts[firstKey],
        [secondKey]: total ? Number(((counts[secondKey] / total) * 100).toFixed(2)) : 0,
        [`${secondKey}_total`]: counts[secondKey],
      };
    });

  const totalInsurance = [...insuranceCounts.values()].reduce((total, count) => total + count, 0);
  return {
    filters: { start_date: range.start, end_date: range.end },
    data: {
      transaksi_harian: [...daily.entries()]
        .sort(([first], [second]) => first.localeCompare(second))
        .map(([tanggal, total]) => ({ tanggal, total })),
      distribusi_ruangan: [...roomMonthly.entries()]
        .sort(([first], [second]) => first.localeCompare(second))
        .map(([key, total]) => {
          const [bulan, ruangan_triase] = key.split('|');
          return { bulan, ruangan_triase, total };
        }),
      distribusi_asuransi: [...insuranceCounts.entries()]
        .sort(([first], [second]) => first.localeCompare(second))
        .map(([jenis_asuransi, total]) => ({
          jenis_asuransi,
          total,
          persentase: totalInsurance ? Number(((total / totalInsurance) * 100).toFixed(2)) : 0,
        })),
      transaksi_bulanan: [...monthly.entries()]
        .sort(([first], [second]) => first.localeCompare(second))
        .map(([bulan, total]) => ({ bulan, total })),
      distribusi_igd_ranap: percentages(exitMonthly, 'pulang', 'rawat_inap'),
      distribusi_lama_baru: percentages(patientMonthly, 'baru', 'lama'),
    },
  };
}

async function readImportFile(file) {
  const extension = file.name.split('.').pop()?.toLowerCase();
  let records;
  if (extension === 'csv') {
    records = parseCsv(await file.text());
  } else if (extension === 'xlsx') {
    const { readSheet } = await import('read-excel-file/browser');
    const sheets = await readSheet(file);
    const table = sheets[0]?.data ?? [];
    if (table.length < 2) throw new Error('Workbook tidak berisi baris data.');
    const headers = table[0].map(normalizeHeader);
    records = table.slice(1).map((values) => Object.fromEntries(
      headers.map((header, index) => [header, values[index] ?? '']),
    ));
  } else {
    throw new Error('Format file belum didukung. Pilih file .csv atau .xlsx.');
  }
  return normalizeVisitRows(records);
}

function formatMonth(month) {
  if (typeof month !== 'string' || !/^\d{4}-\d{2}$/.test(month)) return String(month ?? '');
  const [year, number] = month.split('-');
  return new Intl.DateTimeFormat('id-ID', { month: 'short', year: 'numeric' })
    .format(new Date(Number(year), Number(number) - 1, 1));
}

function EmptyState({ children = 'Belum ada data pada periode ini.' }) {
  return <div className="empty-state">{children}</div>;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  window.setTimeout(() => {
    link.remove();
    URL.revokeObjectURL(url);
  }, 1000);
}

function ReportCard({ title, description, children }) {
  return (
    <section className="report-card">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
      {children}
    </section>
  );
}

function App() {
  const [period, setPeriod] = useState('6_bulan');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [data, setData] = useState(emptyData);
  const [importedRows, setImportedRows] = useState(null);
  const [sourceName, setSourceName] = useState('');
  const [filters, setFilters] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (period === 'custom' && (!startDate || !endDate)) {
      setLoading(false);
      setError('');
      setData(emptyData);
      setFilters(null);
      return undefined;
    }

    if (importedRows) {
      try {
        const result = aggregateVisits(importedRows, period, startDate, endDate);
        setData(result.data);
        setFilters(result.filters);
        setError('');
      } catch (aggregationError) {
        setData(emptyData);
        setError(aggregationError.message);
      } finally {
        setLoading(false);
      }
      return undefined;
    }

    if (supabase) {
      const loadSupabase = async () => {
        setLoading(true);
        setError('');
        try {
          const range = getDateRange(period, startDate, endDate);
          if (!range) {
            setLoading(false);
            return;
          }

          let query = supabase
            .from('tb_kunjungan_igd')
            .select('*')
            .gte('waktu_masuk', `${range.start}T00:00:00`)
            .lte('waktu_masuk', `${range.end}T23:59:59`)
            .order('waktu_masuk', { ascending: true });

          const pageSize = 1000;
          let from = 0;
          let records = [];
          while (true) {
            const { data: rows, error: queryError } = await query.range(from, from + pageSize - 1);
            if (queryError) throw queryError;
            records = records.concat(rows ?? []);
            if (!rows || rows.length < pageSize) break;
            from += pageSize;
          }

          const visits = normalizeVisitRows(records);
          const result = aggregateVisits(visits, period, startDate, endDate);
          setSourceName('Supabase: tb_kunjungan_igd');
          setData(result.data);
          setFilters(result.filters);
        } catch (supabaseError) {
          setData(emptyData);
          setError(supabaseError.message || 'Gagal membaca data dari Supabase.');
        } finally {
          setLoading(false);
        }
      };

      loadSupabase();
      return undefined;
    }

    const controller = new AbortController();
    const params = new URLSearchParams();
    if (period === 'custom') {
      params.set('start_date', startDate);
      params.set('end_date', endDate);
    } else {
      params.set('periode', period);
    }

    setLoading(true);
    setError('');
    fetch(`/api/igd/laporan-statistik?${params.toString()}`, { signal: controller.signal })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) {
          const validationMessage = payload.errors
            ? Object.values(payload.errors).flat().join(' ')
            : payload.message;
          throw new Error(validationMessage || 'Gagal memuat laporan.');
        }
        return payload;
      })
      .then((payload) => {
        setData(payload.data ?? emptyData);
        setFilters(payload.filters ?? null);
      })
      .catch((fetchError) => {
        if (fetchError.name !== 'AbortError') {
          setError(fetchError.message || 'Gagal memuat laporan.');
          setData(emptyData);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [period, startDate, endDate, importedRows]);

  const loadRows = async (file) => {
    setLoading(true);
    setError('');
    try {
      const rows = await readImportFile(file);
      setImportedRows(rows);
      setSourceName(file.name);
    } catch (importError) {
      setError(importError.message || 'Gagal membaca file.');
    } finally {
      setLoading(false);
    }
  };

  const loadSample = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('./data-dummy-kunjungan-igd.csv');
      if (!response.ok) throw new Error('File contoh tidak dapat dimuat.');
      const records = parseCsv(await response.text());
      const rows = normalizeVisitRows(records);
      setImportedRows(rows);
      setSourceName('data-dummy-kunjungan-igd.csv');
    } catch (importError) {
      setError(importError.message || 'Gagal memuat data contoh.');
    } finally {
      setLoading(false);
    }
  };

  const clearImport = () => {
    setImportedRows(null);
    setSourceName('');
    setLoading(true);
  };

  const roomChart = useMemo(() => {
    const months = [...new Set(data.distribusi_ruangan.map((row) => row.bulan))];
    const rooms = [...new Set(data.distribusi_ruangan.map((row) => row.ruangan_triase))];
    const lookup = new Map(data.distribusi_ruangan.map((row) => [`${row.bulan}|${row.ruangan_triase}`, row.total]));
    return {
      categories: months,
      series: rooms.map((room) => ({
        name: room,
        data: months.map((month) => lookup.get(`${month}|${room}`) ?? 0),
      })),
    };
  }, [data.distribusi_ruangan]);

  const monthlyCompare = (rows, firstKey, secondKey, firstName, secondName) => ({
    categories: rows.map((row) => row.bulan),
    series: [
      { name: firstName, data: rows.map((row) => row[firstKey]) },
      { name: secondName, data: rows.map((row) => row[secondKey]) },
    ],
  });

  const ranapChart = useMemo(
    () => monthlyCompare(data.distribusi_igd_ranap, 'pulang', 'rawat_inap', 'Pulang', 'Rawat Inap'),
    [data.distribusi_igd_ranap],
  );
  const patientChart = useMemo(
    () => monthlyCompare(data.distribusi_lama_baru, 'baru', 'lama', 'Baru', 'Lama'),
    [data.distribusi_lama_baru],
  );

  const compareOptions = (categories) => ({
    chart: { type: 'bar', height: 310, toolbar: { show: true }, fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif' },
    colors: ['#2563eb', '#f5b82e'],
    plotOptions: { bar: { horizontal: false, columnWidth: '46%', borderRadius: 4, dataLabels: { position: 'center' } } },
    dataLabels: {
      enabled: true,
      formatter: (value) => `${Number(value).toFixed(1)}%`,
      style: { colors: ['#ffffff'], fontSize: '11px' },
      background: { enabled: false },
    },
    xaxis: {
      categories,
      labels: { formatter: (value) => value ? formatMonth(value) : '' },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: { min: 0, max: 100, tickAmount: 5, labels: { formatter: (value) => `${value}%` } },
    grid: { borderColor: '#e8edf5', strokeDashArray: 4 },
    legend: { position: 'bottom', horizontalAlign: 'center' },
    tooltip: { y: { formatter: (value) => `${Number(value).toFixed(2)}%` } },
    noData: { text: 'Belum ada data pada periode ini' },
  });

  const exportRows = (key) => {
    const rows = data[key] ?? [];
    if (!rows.length) return [{ Informasi: 'Tidak ada data pada periode ini' }];
    return rows.map((row) => {
      const mapped = {};
      Object.entries(row).forEach(([column, value]) => {
        mapped[column] = column === 'bulan' ? formatMonth(value) : value;
      });
      return mapped;
    });
  };

  const exportExcel = async () => {
    try {
      const { default: writeXlsxFile } = await import('write-excel-file/browser');
      const sheets = [];
      Object.entries(datasetLabels).forEach(([key, title]) => {
        const rows = exportRows(key);
        const headers = Object.keys(rows[0]);
        const data = [
          headers.map((header) => ({ value: header, fontWeight: 'bold', backgroundColor: '#2563EB', fontColor: '#FFFFFF' })),
          ...rows.map((row) => headers.map((header) => ({
            value: row[header] ?? '',
          }))),
        ];
        sheets.push({ sheet: title.slice(0, 31), data });
      });

      await writeXlsxFile(sheets).toFile('laporan-statistik-igd.xlsx');
    } catch (exportError) {
      setError(`Gagal mengekspor Excel: ${exportError.message}`);
    }
  };

  const exportPdf = async () => {
    try {
      const [{ jsPDF }, { default: autoTable }] = await Promise.all([
        import('jspdf'),
        import('jspdf-autotable'),
      ]);
      const document = new jsPDF({ orientation: 'landscape' });
      document.setFontSize(16);
      document.text('Laporan & Statistik IGD', 14, 16);
      document.setFontSize(10);
      document.text(
        filters ? `Periode: ${filters.start_date} sampai ${filters.end_date}` : 'Periode belum dipilih',
        14,
        23,
      );
      let y = 31;

      Object.entries(datasetLabels).forEach(([key, title], index) => {
        if (index > 0) {
          document.addPage();
          y = 18;
        }
        document.setFontSize(12);
        document.text(title, 14, y);
        const rows = data[key] ?? [];
        const columns = rows.length ? Object.keys(rows[0]) : ['informasi'];
        const body = rows.length
          ? rows.map((row) => columns.map((column) => (
            column === 'bulan' ? formatMonth(row[column]) : String(row[column] ?? '')
          )))
          : [['Tidak ada data pada periode ini']];
        autoTable(document, {
          startY: y + 5,
          head: [columns],
          body,
          styles: { fontSize: 8, cellPadding: 2.5 },
          headStyles: { fillColor: [37, 99, 235] },
        });
      });

      downloadBlob(document.output('blob'), 'laporan-statistik-igd.pdf');
    } catch (exportError) {
      setError(`Gagal mengekspor PDF: ${exportError.message}`);
    }
  };

  const hasData = Object.values(data).some((rows) => rows.length > 0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="topbar">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="brand-mark">S</div>
            <div>
              <p className="text-sm font-bold tracking-wide text-slate-900">SIMRS</p>
              <p className="text-xs text-slate-500">Instalasi Gawat Darurat</p>
            </div>
          </div>
          <button className="primary-button" type="button">+ Triage</button>
        </div>
      </header>

      <nav className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl gap-7 overflow-x-auto px-5">
          {['Ruangan IGD', 'Ambulans', 'Histori Transaksi', 'Antrian', 'Laporan & Statistik', 'Morning Report'].map((tab) => (
            <button className={`nav-tab ${tab === 'Laporan & Statistik' ? 'nav-tab-active' : ''}`} key={tab} type="button">
              {tab}
            </button>
          ))}
        </div>
      </nav>

      <main className="mx-auto max-w-7xl px-5 py-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-1 text-sm font-medium text-blue-700">Analitik IGD</p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-950">Laporan &amp; Statistik</h1>
            <p className="mt-1 text-sm text-slate-500">Ringkasan kunjungan dan distribusi pasien IGD.</p>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <label className="field-label">
              Periode
              <select className="field-control" value={period} onChange={(event) => setPeriod(event.target.value)}>
                {periods.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
            <button className="secondary-button" type="button" onClick={exportExcel} disabled={loading || !hasData}>
              Export Excel
            </button>
            <button className="secondary-button" type="button" onClick={exportPdf} disabled={loading || !hasData}>
              Export PDF
            </button>
          </div>
        </div>

        <section className="import-panel mb-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Uji dashboard dengan data tabel</h2>
              <p className="mt-1 text-xs text-slate-500">
                Impor .xlsx atau .csv untuk membuat grafik langsung tanpa koneksi backend.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                ref={fileInputRef}
                aria-label="Pilih file data kunjungan"
                className="hidden"
                type="file"
                accept=".xlsx,.csv"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) loadRows(file);
                  event.target.value = '';
                }}
              />
              <button
                className="secondary-button"
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={loading}
              >
                Import Excel / CSV
              </button>
              <button className="secondary-button" type="button" onClick={loadSample} disabled={loading}>
                Muat Data Contoh
              </button>
              <a className="secondary-button inline-flex items-center no-underline" href="./data-dummy-kunjungan-igd.csv" download>
                Unduh File Contoh
              </a>
              {importedRows && (
                <button className="secondary-button" type="button" onClick={clearImport} disabled={loading}>
                  Kembali ke API
                </button>
              )}
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500" aria-live="polite">
            {importedRows
              ? `Sumber: ${sourceName} · ${importedRows.length} baris berhasil dibaca. Filter periode tetap dapat digunakan.`
              : supabase
                ? `Sumber: Supabase tb_kunjungan_igd · Mengambil data berdasarkan periode yang dipilih.`
                : 'Kolom wajib: no_rm, waktu_masuk, status_pasien, ruangan_triase, jenis_asuransi. Status keluar bersifat opsional.'}
          </p>
        </section>

        {period === 'custom' && (
          <div className="mb-5 flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <label className="field-label">
              Dari tanggal
              <input className="field-control" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
            </label>
            <label className="field-label">
              Sampai tanggal
              <input className="field-control" type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
            </label>
          </div>
        )}

        {filters && !loading && (
          <p className="mb-4 text-xs text-slate-500">
            Data {filters.start_date} – {filters.end_date}
          </p>
        )}
        {loading && <div className="mb-4 rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-800">Memuat laporan...</div>}
        {error && <div role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        <div className="space-y-5">
          <ReportCard title="Transaksi Harian" description="Jumlah kunjungan IGD berdasarkan tanggal masuk.">
            {data.transaksi_harian.length
              ? <TrendChart rows={data.transaksi_harian} categoryKey="tanggal" valueKey="total" />
              : <EmptyState />}
          </ReportCard>

          <ReportCard title="Distribusi Ruangan" description="Jumlah pasien per ruangan triase, dikelompokkan per bulan.">
            {roomChart.series.length
              ? (
                <Chart
                  type="bar"
                  height={350}
                  series={roomChart.series}
                  options={{
                    chart: { type: 'bar', height: 350, toolbar: { show: true }, fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif' },
                    colors: ['#2563eb', '#14b8a6', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4', '#84cc16', '#f97316', '#6366f1', '#ec4899', '#0ea5e9', '#a855f7', '#64748b'],
                    plotOptions: { bar: { horizontal: false, columnWidth: '65%', borderRadius: 3 } },
                    dataLabels: { enabled: false },
                    xaxis: { categories: roomChart.categories, labels: { formatter: (value) => value ? formatMonth(value) : '' } },
                    yaxis: { min: 0, forceNiceScale: true },
                    grid: { borderColor: '#e8edf5', strokeDashArray: 4 },
                    legend: { position: 'bottom', horizontalAlign: 'center', onItemClick: { toggleDataSeries: true } },
                    tooltip: { y: { formatter: (value) => `${value} pasien` } },
                  }}
                />
              )
              : <EmptyState />}
          </ReportCard>

          <ReportCard title="Distribusi Asuransi" description="Jumlah dan persentase kunjungan berdasarkan jenis asuransi.">
            {data.distribusi_asuransi.length
              ? (
                <Chart
                  type="donut"
                  height={320}
                  series={data.distribusi_asuransi.map((row) => row.total)}
                  options={{
                    labels: data.distribusi_asuransi.map((row) => row.jenis_asuransi),
                    colors: ['#2563eb', '#14b8a6', '#f5b82e', '#8b5cf6'],
                    legend: { position: 'bottom' },
                    dataLabels: { enabled: true, formatter: (value) => `${value.toFixed(1)}%` },
                    tooltip: { y: { formatter: (value, { seriesIndex }) => `${value} pasien (${data.distribusi_asuransi[seriesIndex].persentase}%)` } },
                    noData: { text: 'Belum ada data pada periode ini' },
                  }}
                />
              )
              : <EmptyState />}
          </ReportCard>

          <ReportCard title="Transaksi Bulanan" description="Akumulasi jumlah kunjungan IGD per bulan.">
            {data.transaksi_bulanan.length
              ? <TrendChart rows={data.transaksi_bulanan} categoryKey="bulan" valueKey="total" monthly />
              : <EmptyState />}
          </ReportCard>

          <ReportCard title="Distribusi IGD Ranap" description="Persentase Pulang dan Rawat Inap dari kedua status tersebut per bulan.">
            {ranapChart.categories.length
              ? <Chart type="bar" height={330} series={ranapChart.series} options={compareOptions(ranapChart.categories)} />
              : <EmptyState />}
          </ReportCard>

          <ReportCard title="Distribusi Lama Baru" description="Persentase pasien Baru dan Lama per bulan.">
            {patientChart.categories.length
              ? <Chart type="bar" height={330} series={patientChart.series} options={compareOptions(patientChart.categories)} />
              : <EmptyState />}
          </ReportCard>
        </div>
      </main>
    </div>
  );
}

export default App;
