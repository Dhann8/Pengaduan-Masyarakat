<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Complaint;
use App\Models\ComplaintRating;
use App\Models\ComplaintResponse;
use App\Models\Department;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Halaman Utama (Ringkasan Eksekutif) Super Admin.
 * Satu response ringan: KPI, grafik tren per periode, SLA watchlist, dan audit log terkini.
 */
class AdminDashboardController extends Controller
{
    private const PERIODS = ['weekly', 'monthly', 'yearly'];

    private const MONTHS = [
        1 => ['Januari', 'Jan'], 2 => ['Februari', 'Feb'], 3 => ['Maret', 'Mar'],
        4 => ['April', 'Apr'], 5 => ['Mei', 'Mei'], 6 => ['Juni', 'Jun'],
        7 => ['Juli', 'Jul'], 8 => ['Agustus', 'Agu'], 9 => ['September', 'Sep'],
        10 => ['Oktober', 'Okt'], 11 => ['November', 'Nov'], 12 => ['Desember', 'Des'],
    ];

    private const DAYS = [
        1 => ['Senin', 'Sen'], 2 => ['Selasa', 'Sel'], 3 => ['Rabu', 'Rab'],
        4 => ['Kamis', 'Kam'], 5 => ['Jumat', 'Jum'], 6 => ['Sabtu', 'Sab'], 7 => ['Minggu', 'Min'],
    ];

    /**
     * GET /api/v1/admin/analytics/overview?period=weekly|monthly|yearly (opsional; kosong = ketiganya)
     */
    public function overview(Request $request)
    {
        $requested = $request->query('period');
        $periods = in_array($requested, self::PERIODS, true) ? [$requested] : self::PERIODS;

        $now = CarbonImmutable::now();

        $periodPayload = [];
        foreach ($periods as $period) {
            $periodPayload[$period] = $this->buildPeriod($period, $now);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'summary' => $this->buildSummary(),
                'periods' => $periodPayload,
                'sla_watchlist' => $this->buildSlaWatchlist($now),
                'activity_feed' => $this->buildActivityFeed(),
                'generated_at' => $now->toIso8601String(),
            ],
        ]);
    }

    // =========================================================================
    // KPI GLOBAL (kondisi backlog saat ini)
    // =========================================================================

    private function buildSummary(): array
    {
        $row = Complaint::query()
            ->selectRaw("
                count(*) as total,
                sum(case when status in ('pending','submitted') then 1 else 0 end) as pending,
                sum(case when status = 'verified' then 1 else 0 end) as verified,
                sum(case when status = 'in_progress' then 1 else 0 end) as in_progress,
                sum(case when status = 'resolved' then 1 else 0 end) as resolved,
                sum(case when is_emergency = 1 and status not in ('resolved','closed','rejected') then 1 else 0 end) as emergency
            ")
            ->first();

        $total = (int) $row->total;
        $resolved = (int) $row->resolved;

        return [
            'total' => $total,
            'pending' => (int) $row->pending,
            'verified' => (int) $row->verified,
            'in_progress' => (int) $row->in_progress,
            'resolved' => $resolved,
            'emergency' => (int) $row->emergency,
            'resolve_rate' => $this->percent($resolved, $total),
            'departments_count' => Department::count(),
        ];
    }

    // =========================================================================
    // GRAFIK TREN + METRIK PER PERIODE
    // =========================================================================

    private function buildPeriod(string $period, CarbonImmutable $now): array
    {
        [$start, $end, $prevStart, $prevEnd, $unit, $label, $comparison] = match ($period) {
            'weekly' => [
                $now->startOfWeek(), $now->endOfWeek(),
                $now->startOfWeek()->subWeek(), $now->endOfWeek()->subWeek(),
                'day', 'Mingguan (Senin s/d Minggu)', 'vs Minggu Sebelumnya',
            ],
            'monthly' => [
                $now->startOfYear(), $now->endOfYear(),
                $now->startOfYear()->subYear(), $now->endOfYear()->subYear(),
                'month', "Bulanan (Januari s/d Desember {$now->year})", 'vs Tahun Sebelumnya',
            ],
            default => [
                $now->startOfYear()->subYears(9), $now->endOfYear(),
                $now->startOfYear()->subYears(10), $now->endOfYear()->subYears(10),
                'year', 'Tahunan ('.($now->year - 9)." s/d {$now->year})", 'vs Tahun Sebelumnya',
            ],
        };

        // Satu query agregat untuk periode berjalan + satu untuk pembanding (bukan N query per titik)
        $current = $this->bucketCounts($unit, $start, $end);
        $previous = $this->bucketCounts($unit, $prevStart, $prevEnd);

        $rows = [];
        $slots = $this->slots($period, $now, $start);
        foreach ($slots as $slot) {
            $cur = $current[$slot['key']] ?? ['total' => 0, 'resolved' => 0, 'processing' => 0];
            $prev = $previous[$slot['prev_key']] ?? ['total' => 0];

            $rows[] = [
                'label' => $slot['label'],
                'shortLabel' => $slot['short'],
                'current' => $cur['total'],
                'processing' => $cur['processing'],
                'resolved' => $cur['resolved'],
                'prev' => $prev['total'],
                'rate' => $this->percent($cur['resolved'], $cur['total']).'%',
            ];
        }

        $total = array_sum(array_column($rows, 'current'));
        $prevTotal = array_sum(array_column($rows, 'prev'));
        $resolved = array_sum(array_column($rows, 'resolved'));
        $processing = array_sum(array_column($rows, 'processing'));
        $maxValue = max(array_column($rows, 'current') ?: [0]);

        $avgHours = $this->averageResolutionHours($start, $end);
        $ratings = ComplaintRating::query()
            ->whereHas('complaint')
            ->whereBetween('created_at', [$start, $end])
            ->selectRaw('count(*) as total, sum(case when stars >= 4 then 1 else 0 end) as positive')
            ->first();
        $ratingTotal = (int) $ratings->total;

        return [
            'label' => $label,
            'comparisonLabel' => $comparison,
            'yAxisMax' => (int) max(5, ceil($maxValue * 1.5)),
            'metrics' => [
                'total' => $total,
                'prevTotal' => $prevTotal,
                'deltaTotal' => $this->delta($total, $prevTotal),
                'processing' => $processing,
                'resolved' => $resolved,
                'resolveRate' => $this->percent($resolved, $total).'%',
                'avgHours' => $avgHours !== null ? number_format($avgHours, 1, ',', '.').' Jam' : '-',
                'satisfaction' => $ratingTotal > 0 ? $this->percent((int) $ratings->positive, $ratingTotal).'%' : '-',
                'reviewsCount' => $ratingTotal,
            ],
            'chartData' => $rows,
        ];
    }

    /**
     * @return array<string, array{total:int, resolved:int, processing:int}>
     */
    private function bucketCounts(string $unit, CarbonImmutable $start, CarbonImmutable $end): array
    {
        $expr = $this->bucketExpression($unit);

        return Complaint::query()
            ->whereBetween('created_at', [$start, $end])
            ->selectRaw("{$expr} as bucket,
                count(*) as total,
                sum(case when status in ('resolved','closed') then 1 else 0 end) as resolved,
                sum(case when status in ('verified','in_progress') then 1 else 0 end) as processing")
            ->groupBy('bucket')
            ->get()
            ->mapWithKeys(fn ($r) => [(string) $r->bucket => [
                'total' => (int) $r->total,
                'resolved' => (int) $r->resolved,
                'processing' => (int) $r->processing,
            ]])
            ->all();
    }

    private function bucketExpression(string $unit): string
    {
        $sqlite = DB::connection()->getDriverName() === 'sqlite';

        return match ($unit) {
            'day' => $sqlite ? 'date(created_at)' : 'DATE(created_at)',
            'month' => $sqlite ? "strftime('%Y-%m', created_at)" : "DATE_FORMAT(created_at, '%Y-%m')",
            default => $sqlite ? "strftime('%Y', created_at)" : 'YEAR(created_at)',
        };
    }

    private function slots(string $period, CarbonImmutable $now, CarbonImmutable $start): array
    {
        $slots = [];

        if ($period === 'weekly') {
            for ($i = 0; $i < 7; $i++) {
                $day = $start->addDays($i);
                $slots[] = [
                    'key' => $day->toDateString(),
                    'prev_key' => $day->subWeek()->toDateString(),
                    'label' => self::DAYS[$i + 1][0],
                    'short' => self::DAYS[$i + 1][1],
                ];
            }
        } elseif ($period === 'monthly') {
            foreach (self::MONTHS as $m => [$full, $short]) {
                $slots[] = [
                    'key' => sprintf('%d-%02d', $now->year, $m),
                    'prev_key' => sprintf('%d-%02d', $now->year - 1, $m),
                    'label' => $full,
                    'short' => $short,
                ];
            }
        } else {
            for ($y = $now->year - 9; $y <= $now->year; $y++) {
                $slots[] = [
                    'key' => (string) $y,
                    'prev_key' => (string) ($y - 1),
                    'label' => "Tahun {$y}",
                    'short' => (string) $y,
                ];
            }
        }

        return $slots;
    }

    private function averageResolutionHours(CarbonImmutable $start, CarbonImmutable $end): ?float
    {
        $diff = DB::connection()->getDriverName() === 'sqlite'
            ? '(julianday(updated_at) - julianday(created_at)) * 24'
            : 'TIMESTAMPDIFF(MINUTE, created_at, updated_at) / 60';

        $avg = Complaint::query()
            ->whereIn('status', ['resolved', 'closed'])
            ->whereBetween('created_at', [$start, $end])
            ->selectRaw("avg({$diff}) as avg_hours")
            ->value('avg_hours');

        return $avg !== null ? round((float) $avg, 1) : null;
    }

    // =========================================================================
    // SLA WATCHLIST (status Sedang Proses dengan sisa waktu paling kritis)
    // =========================================================================

    private function buildSlaWatchlist(CarbonImmutable $now): array
    {
        $tickets = Complaint::query()
            ->where('status', 'in_progress')
            ->with(['category:id,name,sla_hours', 'department:id,name,code,sla_target_hours'])
            ->get(['id', 'ticket_code', 'title', 'category_id', 'department_id', 'is_emergency', 'created_at']);

        $evaluated = $tickets->map(function (Complaint $c) use ($now) {
            $slaHours = (int) ($c->category?->sla_hours ?: $c->department?->sla_target_hours ?: 24);
            $dueAt = CarbonImmutable::parse($c->created_at)->addHours($slaHours);
            $remainingMinutes = (int) $now->diffInMinutes($dueAt, false);
            $criticalThreshold = (int) round($slaHours * 60 * 0.25);

            $level = $remainingMinutes < 0
                ? 'overdue'
                : ($remainingMinutes <= $criticalThreshold ? 'warning' : 'safe');

            return [
                'id' => $c->id,
                'ticket_code' => $c->ticket_code,
                'title' => $c->title,
                'department_name' => $c->department?->name ?? 'Belum Disposisi',
                'department_code' => $c->department?->code,
                'category_name' => $c->category?->name,
                'is_emergency' => (bool) $c->is_emergency,
                'sla_hours' => $slaHours,
                'due_at' => $dueAt->toIso8601String(),
                'remaining_minutes' => $remainingMinutes,
                'level' => $level,
            ];
        });

        $critical = $evaluated->where('level', '!=', 'safe')->sortBy('remaining_minutes')->values();

        return [
            'items' => $critical->take(5)->values()->all(),
            'overdue_count' => $critical->where('level', 'overdue')->count(),
            'warning_count' => $critical->where('level', 'warning')->count(),
            'monitored_count' => $evaluated->count(),
        ];
    }

    // =========================================================================
    // AKTIVITAS TERKINI (audit trail dari complaint_responses + rating warga)
    // =========================================================================

    private function buildActivityFeed(): array
    {
        $responses = ComplaintResponse::query()
            ->where('is_internal', false)
            ->whereHas('complaint')
            ->with('complaint:id,ticket_code,title')
            ->latest()
            ->limit(5)
            ->get()
            ->map(fn (ComplaintResponse $r) => [
                'id' => "response-{$r->id}",
                'type' => $this->activityType($r->status_after),
                'actor' => $r->actor_name ?: 'Sistem',
                'message' => $r->message,
                'ticket_code' => $r->complaint?->ticket_code,
                'title' => $r->complaint?->title,
                'created_at' => $r->created_at?->toIso8601String(),
            ]);

        $ratings = ComplaintRating::query()
            ->whereHas('complaint')
            ->with(['complaint:id,ticket_code,title', 'user:id,name'])
            ->latest()
            ->limit(5)
            ->get()
            ->map(fn (ComplaintRating $r) => [
                'id' => "rating-{$r->id}",
                'type' => 'rating',
                'actor' => $r->user?->name ?? 'Warga',
                'message' => $r->review ?: "Memberikan penilaian {$r->stars} dari 5 bintang.",
                'stars' => $r->stars,
                'ticket_code' => $r->complaint?->ticket_code,
                'title' => $r->complaint?->title,
                'created_at' => $r->created_at?->toIso8601String(),
            ]);

        return Collection::make($responses)
            ->merge($ratings)
            ->sortByDesc('created_at')
            ->take(5)
            ->values()
            ->all();
    }

    private function activityType(?string $statusAfter): string
    {
        return match ($statusAfter) {
            'pending', 'submitted' => 'submitted',
            'verified' => 'verified',
            'in_progress' => 'progress',
            'resolved', 'closed' => 'resolved',
            'rejected' => 'rejected',
            default => 'update',
        };
    }

    // =========================================================================
    // HELPERS
    // =========================================================================

    private function percent(int|float $part, int|float $whole): int|float
    {
        return $whole > 0 ? round(($part / $whole) * 100, 1) : 0;
    }

    private function delta(int $current, int $previous): string
    {
        if ($previous === 0) {
            return $current > 0 ? 'Baru' : '0%';
        }

        $pct = round((($current - $previous) / $previous) * 100, 1);

        return ($pct > 0 ? '+' : '').$pct.'%';
    }
}
