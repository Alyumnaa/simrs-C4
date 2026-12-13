<?php

use App\Http\Controllers\Api\IgdLaporanStatistikController;
use Illuminate\Support\Facades\Route;

Route::get('/igd/laporan-statistik', IgdLaporanStatistikController::class);
