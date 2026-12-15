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
