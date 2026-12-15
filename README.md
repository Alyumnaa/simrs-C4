# SIMRS C4

## SIMRS IGD

Aplikasi web IGD terintegrasi dengan alur pemeriksaan awal, antrian, panggilan, ruangan, Morning Report, dan dashboard laporan statistik. Tampilan halaman statis memakai desain bersama dari `assets/css/styles.css`; dashboard statistik dijalankan oleh React dan Vite.

## Struktur direktori

```text
Morning_Report/
├── README.md
├── index.html
├── login.html
├── morning-report.html
├── pemeriksaan-awal.html
├── antrian-igd.html
├── nomor-antrian.html
├── panggilan-serah-terima.html
├── resusitasi.html
├── coba baru lagi.html
├── assets/
│   ├── css/styles.css
│   └── js/app.js
├── backend/
│   ├── .env.example
│   ├── app/
│   │   ├── Http/Controllers/Api/IgdLaporanStatistikController.php
│   │   └── Models/KunjunganIgd.php
│   ├── bootstrap/app.php
│   ├── database/migrations/2026_12_03_000000_create_tb_kunjungan_igd_table.php
│   └── routes/api.php
└── frontend/
    ├── index.html
    ├── package-lock.json
    ├── package.json
    ├── postcss.config.js
    ├── public/
    │   └── data-dummy-kunjungan-igd.csv
    ├── tailwind.config.js
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── components/TrendChart.jsx
        ├── index.css
        └── main.jsx
```

## Menjalankan backend

File di `backend/` ditujukan untuk dipasang ke aplikasi Laravel 11. Buat proyek di folder terpisah, lalu salin isi folder `backend/` ke root proyek Laravel tersebut:

```bash
composer create-project laravel/laravel laravel-app "^11.0"
```

Salin `.env.example` dari folder `backend/` sebagai `.env` di `laravel-app/`, sesuaikan kredensial MySQL, dan salin file PHP dari `backend/` ke lokasi yang sama di proyek Laravel. Lalu jalankan:

```bash
cd laravel-app
php artisan key:generate
php artisan migrate
php artisan serve
```

Pastikan MySQL aktif dan database yang disebutkan pada `.env` sudah dibuat. Endpoint tersedia di `GET /api/igd/laporan-statistik`.

Parameter `periode` mendukung `1_bulan`, `3_bulan`, `6_bulan` (default), dan `1_tahun`. Rentang khusus menggunakan `start_date` dan `end_date` dalam format `YYYY-MM-DD`; keduanya wajib diisi bersama.

## Menjalankan aplikasi

Buka `index.html` melalui server statis untuk alur login dan modul IGD. Untuk dashboard laporan statistik, jalankan Vite dari folder `frontend`:

```bash
cd frontend
npm install
npm run dev
```

Konfigurasi workspace telah menambahkan `C:\Program Files\nodejs` ke `PATH` terminal VS Code. Jika terminal lama masih tidak mengenali `npm`, buat terminal baru melalui **Terminal > New Terminal** atau muat ulang jendela VS Code dengan **Developer: Reload Window**.

Vite memakai akar repositori sebagai root sehingga halaman statis dan dashboard dapat saling membuka. Buka URL yang ditampilkan Vite, lalu akses `/login.html`. Vite meneruskan request `/api` ke `http://127.0.0.1:8000`. Jalankan backend di alamat tersebut atau ubah target proxy di `frontend/vite.config.js`.

Untuk membuat build produksi seluruh aplikasi (bukan hanya dashboard), jalankan:

```bash
cd frontend
npm run build
npm run preview
```

Hasil build tersedia di `frontend/dist/` dan mencakup halaman login, ruangan IGD, pemeriksaan awal, antrian, layar antrian, panggilan, Morning Report, serta laporan statistik.

Ekspor Excel menghasilkan workbook dengan satu sheet per dataset. Ekspor PDF menghasilkan tabel ringkasan keenam dataset.

## Menguji dashboard dengan file impor

Dashboard dapat diuji tanpa backend dengan memilih **Muat Data Contoh** atau mengimpor file melalui tombol **Import Excel / CSV**. Contoh data dapat diunduh melalui **Unduh File Contoh**; file sumbernya adalah `frontend/public/data-dummy-kunjungan-igd.csv`. Setelah impor berhasil, grafik dan tombol ekspor memakai data lokal di browser. Pilih **Kembali ke API** untuk kembali membaca endpoint Laravel.

Format impor yang didukung adalah `.csv` dan `.xlsx` (sheet pertama). Kolom wajib:

```text
no_rm,waktu_masuk,status_pasien,ruangan_triase,jenis_asuransi
```

Kolom `id_kunjungan`, `waktu_keluar`, dan `status_keluar` boleh disertakan; status keluar boleh kosong. Gunakan format tanggal `YYYY-MM-DD` atau `YYYY-MM-DD HH:mm:ss`. CSV dengan pemisah koma atau titik koma didukung. Nilai status pasien harus `Baru`/`Lama`, ruangan dan asuransi harus cocok dengan pilihan di skema database. Filter periode tetap dapat digunakan pada data impor.

## Kode sumber

Implementasi terbaru yang dijalankan Vite berada langsung di berkas pada folder `frontend/src/`. Bagian impor data dan agregasi lokal khususnya ada di `frontend/src/App.jsx`; gunakan berkas proyek tersebut sebagai sumber utama saat menjalankan atau mengubah dashboard.

### `backend/.env.example`

```dotenv
APP_NAME="SIMRS IGD"
APP_ENV=local
APP_KEY=
APP_DEBUG=true
APP_TIMEZONE=Asia/Jakarta
APP_URL=http://127.0.0.1:8000

LOG_CHANNEL=stack
LOG_LEVEL=debug

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=simrs
DB_USERNAME=root
DB_PASSWORD=

CACHE_STORE=file
SESSION_DRIVER=file
QUEUE_CONNECTION=database
```

### `backend/bootstrap/app.php`

```php
<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        //
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        //
    })->create();
```

### `backend/routes/api.php`

```php
<?php

use App\Http\Controllers\Api\IgdLaporanStatistikController;
use Illuminate\Support\Facades\Route;

Route::get('/igd/laporan-statistik', IgdLaporanStatistikController::class);
```

### `backend/database/migrations/2026_12_03_000000_create_tb_kunjungan_igd_table.php`

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tb_kunjungan_igd', function (Blueprint $table): void {
            $table->bigIncrements('id_kunjungan');
            $table->string('no_rm', 30);
            $table->dateTime('waktu_masuk');
            $table->dateTime('waktu_keluar')->nullable();
            $table->enum('status_pasien', ['Baru', 'Lama']);
            $table->enum('ruangan_triase', [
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
            ]);
            $table->string('jenis_asuransi', 50);
            $table->enum('status_keluar', ['Pulang', 'Rawat Inap', 'Rujuk', 'Meninggal'])->nullable();
            $table->timestamps();

            $table->index('waktu_masuk');
            $table->index(['waktu_masuk', 'ruangan_triase']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tb_kunjungan_igd');
    }
};
```

### `backend/app/Models/KunjunganIgd.php`

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class KunjunganIgd extends Model
{
    protected $table = 'tb_kunjungan_igd';

    protected $primaryKey = 'id_kunjungan';

    protected $fillable = [
        'no_rm',
        'waktu_masuk',
        'waktu_keluar',
        'status_pasien',
        'ruangan_triase',
        'jenis_asuransi',
        'status_keluar',
    ];

    protected function casts(): array
    {
        return [
            'waktu_masuk' => 'datetime',
            'waktu_keluar' => 'datetime',
        ];
    }
}
```

### `backend/app/Http/Controllers/Api/IgdLaporanStatistikController.php`

```php
<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\KunjunganIgd;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class IgdLaporanStatistikController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'periode' => ['sometimes', 'required', Rule::in(['1_bulan', '3_bulan', '6_bulan', '1_tahun'])],
            'start_date' => ['required_with:end_date', 'date_format:Y-m-d'],
            'end_date' => ['required_with:start_date', 'date_format:Y-m-d'],
        ]);

        [$start, $end] = $this->resolveDateRange($validated);
        $baseQuery = KunjunganIgd::query()
            ->whereBetween('waktu_masuk', [$start->toDateTimeString(), $end->toDateTimeString()]);

        $transaksiHarian = (clone $baseQuery)
            ->selectRaw('DATE(waktu_masuk) as tanggal, COUNT(*) as total')
            ->groupByRaw('DATE(waktu_masuk)')
            ->orderBy('tanggal')
            ->get()
            ->map(fn (object $row): array => [
                'tanggal' => $row->tanggal,
                'total' => (int) $row->total,
            ]);

        $distribusiRuangan = (clone $baseQuery)
            ->selectRaw("DATE_FORMAT(waktu_masuk, '%Y-%m') as bulan, ruangan_triase, COUNT(*) as total")
            ->groupByRaw("DATE_FORMAT(waktu_masuk, '%Y-%m'), ruangan_triase")
            ->orderBy('bulan')
            ->orderBy('ruangan_triase')
            ->get()
            ->map(fn (object $row): array => [
                'bulan' => $row->bulan,
                'ruangan_triase' => $row->ruangan_triase,
                'total' => (int) $row->total,
            ]);

        $asuransiCounts = (clone $baseQuery)
            ->selectRaw('jenis_asuransi, COUNT(*) as total')
            ->groupBy('jenis_asuransi')
            ->orderBy('jenis_asuransi')
            ->get();
        $totalAsuransi = (int) $asuransiCounts->sum('total');
        $distribusiAsuransi = $asuransiCounts->map(fn (object $row): array => [
            'jenis_asuransi' => $row->jenis_asuransi,
            'total' => (int) $row->total,
            'persentase' => $totalAsuransi > 0 ? round(((int) $row->total / $totalAsuransi) * 100, 2) : 0,
        ]);

        $transaksiBulanan = (clone $baseQuery)
            ->selectRaw("DATE_FORMAT(waktu_masuk, '%Y-%m') as bulan, COUNT(*) as total")
            ->groupByRaw("DATE_FORMAT(waktu_masuk, '%Y-%m')")
            ->orderBy('bulan')
            ->get()
            ->map(fn (object $row): array => [
                'bulan' => $row->bulan,
                'total' => (int) $row->total,
            ]);

        $keluarCounts = (clone $baseQuery)
            ->whereIn('status_keluar', ['Pulang', 'Rawat Inap'])
            ->selectRaw("DATE_FORMAT(waktu_masuk, '%Y-%m') as bulan, status_keluar, COUNT(*) as total")
            ->groupByRaw("DATE_FORMAT(waktu_masuk, '%Y-%m'), status_keluar")
            ->orderBy('bulan')
            ->get();
        $distribusiIgdRanap = $this->monthlyPercentages(
            $keluarCounts,
            'status_keluar',
            ['Pulang' => 'pulang', 'Rawat Inap' => 'rawat_inap']
        );

        $pasienCounts = (clone $baseQuery)
            ->selectRaw("DATE_FORMAT(waktu_masuk, '%Y-%m') as bulan, status_pasien, COUNT(*) as total")
            ->groupByRaw("DATE_FORMAT(waktu_masuk, '%Y-%m'), status_pasien")
            ->orderBy('bulan')
            ->get();
        $distribusiLamaBaru = $this->monthlyPercentages(
            $pasienCounts,
            'status_pasien',
            ['Baru' => 'baru', 'Lama' => 'lama']
        );

        return response()->json([
            'success' => true,
            'filters' => [
                'start_date' => $start->toDateString(),
                'end_date' => $end->toDateString(),
            ],
            'data' => [
                'transaksi_harian' => $transaksiHarian,
                'distribusi_ruangan' => $distribusiRuangan,
                'distribusi_asuransi' => $distribusiAsuransi,
                'transaksi_bulanan' => $transaksiBulanan,
                'distribusi_igd_ranap' => $distribusiIgdRanap,
                'distribusi_lama_baru' => $distribusiLamaBaru,
            ],
        ]);
    }

    /**
     * @param  array<string, mixed>  $validated
     * @return array{CarbonImmutable, CarbonImmutable}
     */
    private function resolveDateRange(array $validated): array
    {
        $today = CarbonImmutable::now(config('app.timezone'))->endOfDay();

        if (isset($validated['start_date'], $validated['end_date'])) {
            $start = CarbonImmutable::createFromFormat('Y-m-d', $validated['start_date'], config('app.timezone'))->startOfDay();
            $end = CarbonImmutable::createFromFormat('Y-m-d', $validated['end_date'], config('app.timezone'))->endOfDay();

            if ($start->greaterThan($end)) {
                throw ValidationException::withMessages([
                    'start_date' => ['Tanggal mulai harus sama dengan atau sebelum tanggal akhir.'],
                ]);
            }

            return [$start, $end];
        }

        $period = $validated['periode'] ?? '6_bulan';

        $start = match ($period) {
            '1_bulan' => $today->startOfMonth(),
            '3_bulan' => $today->subMonths(2)->startOfMonth(),
            '1_tahun' => $today->subMonths(11)->startOfMonth(),
            default => $today->subMonths(5)->startOfMonth(),
        };

        return [$start, $today];
    }

    /**
     * @param  Collection<int, object>  $rows
     * @param  array<string, string>  $categories
     * @return Collection<int, array<string, int|string|float>>
     */
    private function monthlyPercentages(Collection $rows, string $categoryColumn, array $categories): Collection
    {
        return $rows
            ->groupBy('bulan')
            ->map(function (Collection $monthRows) use ($categoryColumn, $categories): array {
                $counts = array_fill_keys(array_values($categories), 0);

                foreach ($monthRows as $row) {
                    $key = $categories[$row->{$categoryColumn}] ?? null;
                    if ($key !== null) {
                        $counts[$key] = (int) $row->total;
                    }
                }

                $denominator = array_sum($counts);
                $result = ['bulan' => $monthRows->first()->bulan];

                foreach ($counts as $key => $count) {
                    $result[$key] = $denominator > 0 ? round(($count / $denominator) * 100, 2) : 0;
                    $result[$key.'_total'] = $count;
                }

                return $result;
            })
            ->values();
    }
}
```

### `frontend/package.json`

```json
{
  "name": "simrs-igd-laporan-statistik",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "apexcharts": "^4.7.0",
    "exceljs": "^4.4.0",
    "jspdf": "^4.2.1",
    "jspdf-autotable": "^5.0.2",
    "react": "^19.1.0",
    "react-apexcharts": "^1.7.0",
    "react-dom": "^19.1.0"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "^4.1.8",
    "@vitejs/plugin-react": "^4.5.0",
    "tailwindcss": "^4.1.8",
    "vite": "^6.3.5"
  },
  "overrides": {
    "uuid": "^11.1.1"
  }
}
```

### `frontend/index.html`

```html
<!doctype html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#203B37" />
    <title>Laporan &amp; Statistik IGD | SIMRS</title>
  </head>
  <body class="dashboard-page">
    <div id="root"></div>
    <script type="module" src="/frontend/src/main.jsx"></script>
  </body>
</html>
```

### `frontend/vite.config.js`

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root: '..',
  publicDir: 'frontend/public',
  plugins: [react()],
  build: {
    outDir: 'frontend/dist',
    emptyOutDir: true,
    rollupOptions: {
      input: 'frontend/index.html',
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
});
```

### `frontend/postcss.config.js`

```js
export default {
  plugins: {
    '@tailwindcss/postcss': {},
  },
};
```

### `frontend/tailwind.config.js`

```js
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {},
  },
  plugins: [],
};
```

### `frontend/src/main.jsx`

```jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
```

### `frontend/src/components/TrendChart.jsx`

```jsx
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
    if (monthly) {
      const [year, month] = value.split('-');
      return new Intl.DateTimeFormat('id-ID', { month: 'short', year: 'numeric' })
        .format(new Date(Number(year), Number(month) - 1, 1));
    }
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
```

### `frontend/src/App.jsx`

```jsx
import { useEffect, useMemo, useState } from 'react';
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

function formatMonth(month) {
  const [year, number] = month.split('-');
  return new Intl.DateTimeFormat('id-ID', { month: 'short', year: 'numeric' })
    .format(new Date(Number(year), Number(number) - 1, 1));
}

function EmptyState({ children = 'Belum ada data pada periode ini.' }) {
  return <div className="empty-state">{children}</div>;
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
  const [filters, setFilters] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (period === 'custom' && (!startDate || !endDate)) {
      setLoading(false);
      setError('');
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
  }, [period, startDate, endDate]);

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
      const { default: ExcelJS } = await import('exceljs');
      const workbook = new ExcelJS.Workbook();
      Object.entries(datasetLabels).forEach(([key, title]) => {
        const rows = exportRows(key);
        const worksheet = workbook.addWorksheet(title.slice(0, 31));
        worksheet.columns = Object.keys(rows[0]).map((header) => ({ header, key: header, width: 22 }));
        worksheet.addRows(rows);
        worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
        worksheet.getRow(1).fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FF2563EB' },
        };
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'laporan-statistik-igd.xlsx';
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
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

      document.save('laporan-statistik-igd.pdf');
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
```

### `frontend/src/index.css`

```css
@import "tailwindcss";

:root {
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  color: #1e293b;
  background: #f8fafc;
  font-synthesis: none;
  text-rendering: optimizeLegibility;
}

* {
  box-sizing: border-box;
}

body {
  min-width: 360px;
  min-height: 100vh;
  margin: 0;
}

button,
input,
select {
  font: inherit;
}

.topbar {
  border-bottom: 1px solid #e8edf5;
  background: #fff;
}

.brand-mark {
  display: grid;
  width: 38px;
  height: 38px;
  place-items: center;
  border-radius: 12px;
  background: #eaf1ff;
  color: #1d4ed8;
  font-weight: 800;
}

.primary-button,
.secondary-button {
  border-radius: 8px;
  padding: 9px 14px;
  font-size: 13px;
  font-weight: 600;
  transition: background-color 150ms ease, border-color 150ms ease;
}

.primary-button {
  border: 1px solid #1d4ed8;
  background: #2563eb;
  color: #fff;
}

.primary-button:hover {
  background: #1d4ed8;
}

.secondary-button {
  border: 1px solid #d5deeb;
  background: #fff;
  color: #334155;
}

.secondary-button:hover:not(:disabled) {
  border-color: #9fb3d1;
  background: #f8fafc;
}

.secondary-button:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.nav-tab {
  position: relative;
  flex: none;
  padding: 15px 0;
  color: #64748b;
  font-size: 13px;
  font-weight: 500;
}

.nav-tab-active {
  color: #1d4ed8;
  font-weight: 700;
}

.nav-tab-active::after {
  position: absolute;
  right: 0;
  bottom: -1px;
  left: 0;
  height: 2px;
  background: #2563eb;
  content: "";
}

.field-label {
  display: grid;
  gap: 6px;
  color: #475569;
  font-size: 12px;
  font-weight: 600;
}

.field-control {
  min-width: 145px;
  height: 38px;
  border: 1px solid #d5deeb;
  border-radius: 8px;
  background: #fff;
  padding: 0 10px;
  color: #334155;
  outline: none;
}

.field-control:focus {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgb(37 99 235 / 12%);
}

.report-card {
  border: 1px solid #e6ebf2;
  border-radius: 14px;
  background: #fff;
  padding: 20px;
  box-shadow: 0 2px 6px rgb(15 23 42 / 3%);
}

.empty-state {
  display: grid;
  min-height: 170px;
  place-items: center;
  border: 1px dashed #d9e1ec;
  border-radius: 10px;
  background: #fafcff;
  color: #94a3b8;
  font-size: 14px;
}

.timeline-slider {
  width: 100%;
  accent-color: #2563eb;
}

@media (max-width: 640px) {
  .report-card {
    padding: 15px;
  }
}
```
