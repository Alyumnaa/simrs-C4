<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\KunjunganIgd;
use Carbon\CarbonImmutable;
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
