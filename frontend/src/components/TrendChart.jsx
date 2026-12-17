import { useMemo, useState } from 'react';
import Chart from 'react-apexcharts';

export default function TrendChart({ rows, categoryKey, valueKey, monthly = false }) {
  const windowSize = monthly ? 12 : 30;
  const maxStart = Math.max(0, rows.length - windowSize);
  const [start, setStart] = useState(maxStart);

  const visibleRows = useMemo(() => {
    const safeStart = Math.min(start, maxStart);
    return rows.slice(safeStart, safeStart + windowSize);
  }, [rows, start, maxStart]);

  const categories = visibleRows.map((row) => row[categoryKey]);
  const series = [{ name: 'Jumlah kunjungan', data: visibleRows.map((row) => row[valueKey]) }];
  const formatDate = (value) => {
    if (typeof value !== 'string') return String(value ?? '');
    if (monthly) {
      if (!/^\d{4}-\d{2}$/.test(value)) return value;
      const [year, month] = value.split('-');
      return new Intl.DateTimeFormat('id-ID', { month: 'short', year: 'numeric' })
        .format(new Date(Number(year), Number(month) - 1, 1));
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
    return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short' })
      .format(new Date(`${value}T00:00:00`));
  };

  const options = {
    chart: {
      type: 'area',
      height: 300,
      toolbar: { show: true },
      zoom: { enabled: true, type: 'x', autoScaleYaxis: true },
      fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
    },
    colors: ['#2563eb'],
    dataLabels: { enabled: false },
    stroke: { curve: 'smooth', width: 2.5 },
    fill: {
      type: 'gradient',
      gradient: { opacityFrom: 0.3, opacityTo: 0.03, stops: [0, 90, 100] },
    },
    xaxis: {
      categories,
      labels: { formatter: (value) => formatDate(value), rotate: -35, trim: true },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: { min: 0, forceNiceScale: true, labels: { formatter: (value) => Math.round(value) } },
    grid: { borderColor: '#e8edf5', strokeDashArray: 4 },
    tooltip: { x: { formatter: (value, { dataPointIndex }) => formatDate(categories[dataPointIndex] ?? value) } },
    noData: { text: 'Belum ada data pada periode ini' },
  };

  return (
    <div>
      {rows.length > windowSize && (
        <div className="mb-3 flex items-center gap-3 text-xs text-slate-500">
          <span className="whitespace-nowrap">Geser rentang</span>
          <input
            aria-label="Geser rentang grafik"
            className="timeline-slider"
            type="range"
            min="0"
            max={maxStart}
            value={Math.min(start, maxStart)}
            onChange={(event) => setStart(Number(event.target.value))}
          />
          <span className="min-w-24 text-right">
            {formatDate(visibleRows[0][categoryKey])} – {formatDate(visibleRows.at(-1)[categoryKey])}
          </span>
        </div>
      )}
      <Chart options={options} series={series} type="area" height={300} />
    </div>
  );
}
