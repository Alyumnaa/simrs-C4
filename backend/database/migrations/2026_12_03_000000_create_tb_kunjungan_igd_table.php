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
