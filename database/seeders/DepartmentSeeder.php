<?php

namespace Database\Seeders;

use App\Models\Department;
use Illuminate\Database\Seeder;

class DepartmentSeeder extends Seeder
{
    public function run(): void
    {
        $departments = [
            [
                'name' => 'Badan Penanggulangan Bencana Daerah (BPBD)',
                'code' => 'BPBD',
                'description' => 'Penanganan kedaruratan bencana alam, evakuasi, dan posko tanggap darurat.',
                'contact_phone' => '0811-2345-678',
                'contact_email' => 'pusdalops@bpbd.go.id',
                'head_officer' => 'Kol. (Purn) Ir. Rahmat Hidayat, M.Si',
                'office_address' => 'Jl. Prabu Gajah Agung No. 15, Sumedang Utara',
                'service_area' => '26 Kecamatan Kab. Sumedang (Siaga 24 Jam)',
                'sla_target_hours' => 2,
                'status' => 'active',
            ],
            [
                'name' => 'Dinas Pekerjaan Umum & Penataan Ruang (PUPR)',
                'code' => 'PUPR',
                'description' => 'Perbaikan jalan, jembatan, penahan tebing longsor, dan drainase perkotaan.',
                'contact_phone' => '0812-9876-543',
                'contact_email' => 'pelayanan@pupr.go.id',
                'head_officer' => 'Dr. Ir. Hendra Gunawan, S.T., M.T.',
                'office_address' => 'Jl. R.A. Kartini No. 13, Sumedang Selatan',
                'service_area' => 'Infrastruktur Jalan & Jembatan Kab. Sumedang',
                'sla_target_hours' => 24,
                'status' => 'active',
            ],
            [
                'name' => 'Dinas Lingkungan Hidup & Kebersihan (DLHK)',
                'code' => 'DLHK',
                'description' => 'Penanganan timbunan sampah liar, pencemaran lingkungan, dan ruang terbuka hijau.',
                'contact_phone' => '0813-1122-334',
                'contact_email' => 'satgas.sampah@dlh.go.id',
                'head_officer' => 'Dra. Hj. Siti Maryam, M.M.',
                'office_address' => 'Jl. Raya Cimalaka KM 4, Kab. Sumedang',
                'service_area' => 'Zona Perkotaan & TPA Kab. Sumedang',
                'sla_target_hours' => 12,
                'status' => 'active',
            ],
            [
                'name' => 'Dinas Perhubungan & Penerangan Jalan (DISHUB)',
                'code' => 'DISHUB',
                'description' => 'Manajemen lalu lintas, rambu jalan, dan penerangan jalan umum (PJU).',
                'contact_phone' => '0815-5566-778',
                'contact_email' => 'lalin@dishub.go.id',
                'head_officer' => 'Agus Priyono, S.STP., M.AP.',
                'office_address' => 'Jl. Prabu Geusan Ulun No. 36, Sumedang Selatan',
                'service_area' => 'Koridor Utama & PJU Kab. Sumedang',
                'sla_target_hours' => 18,
                'status' => 'active',
            ],
            [
                'name' => 'Dinas Kesehatan & Pelayanan Medis Darurat (DINKES)',
                'code' => 'DINKES',
                'description' => 'Ambulans gawat darurat 119 dan posko kesehatan pengungsian.',
                'contact_phone' => '0811-9988-776',
                'contact_email' => 'spgdt119@dinkes.go.id',
                'head_officer' => 'dr. Nurul Aini, Sp.A., M.Kes.',
                'office_address' => 'Jl. Kutamaya No. 21, Sumedang Selatan',
                'service_area' => 'Seluruh Puskesmas & PSC 119 Sumedang',
                'sla_target_hours' => 4,
                'status' => 'active',
            ],
            [
                'name' => 'Satuan Polisi Pamong Praja (SATPOL PP)',
                'code' => 'SATPOL-PP',
                'description' => 'Penegakan ketertiban umum dan perlindungan masyarakat.',
                'contact_phone' => '0812-3444-555',
                'contact_email' => 'tibum@satpolpp.go.id',
                'head_officer' => 'Bambang Trianto, S.Sos.',
                'office_address' => 'Jl. Prabu Gajah Agung No. 9, Sumedang Utara',
                'service_area' => 'Ketertiban Umum Kab. Sumedang',
                'sla_target_hours' => 6,
                'status' => 'active',
            ],
            [
                'name' => 'Dinas Pendidikan (DISDIK)',
                'code' => 'DISDIK',
                'description' => 'Layanan pendidikan dasar, kondisi bangunan sekolah, dan bantuan pendidikan.',
                'contact_phone' => '0261-201555',
                'contact_email' => 'layanan@disdik.go.id',
                'head_officer' => 'Dr. H. Asep Sudrajat, M.Pd.',
                'office_address' => 'Jl. Mayor Abdurachman No. 27, Sumedang Utara',
                'service_area' => 'Seluruh Satuan Pendidikan Kab. Sumedang',
                'sla_target_hours' => 48,
                'status' => 'active',
            ],
            [
                'name' => 'Dinas Sosial (DINSOS)',
                'code' => 'DINSOS',
                'description' => 'Bantuan sosial, penanganan fakir miskin, dan perlindungan kelompok rentan.',
                'contact_phone' => '0261-201666',
                'contact_email' => 'bansos@dinsos.go.id',
                'head_officer' => 'Hj. Euis Kartika, S.Sos., M.Si.',
                'office_address' => 'Jl. Pasanggrahan Baru No. 5, Sumedang Selatan',
                'service_area' => 'Kesejahteraan Sosial Kab. Sumedang',
                'sla_target_hours' => 48,
                'status' => 'active',
            ],
            [
                'name' => 'Dinas Kependudukan & Pencatatan Sipil (DISDUKCAPIL)',
                'code' => 'DISDUKCAPIL',
                'description' => 'Pelayanan KTP-el, KK, akta kelahiran, dan administrasi kependudukan.',
                'contact_phone' => '0261-201777',
                'contact_email' => 'adminduk@disdukcapil.go.id',
                'head_officer' => 'Drs. Dedi Mulyadi, M.AP.',
                'office_address' => 'Jl. Prabu Geusan Ulun No. 2, Sumedang Selatan',
                'service_area' => 'Layanan Adminduk Kab. Sumedang',
                'sla_target_hours' => 72,
                'status' => 'active',
            ],
        ];

        foreach ($departments as $dept) {
            $dept['unit_type'] = in_array($dept['code'], ['BPBD', 'SATPOL-PP'], true)
                ? 'satuan_opd'
                : 'dinas';

            $existing = Department::withTrashed()->where('code', $dept['code'])->first();
            if ($existing) {
                $existing->update($dept);
            } else {
                Department::create($dept);
            }
        }
    }
}
