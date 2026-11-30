<?php

namespace Database\Seeders;

use App\Models\Complaint;
use App\Models\District;
use App\Models\RegionCluster;
use App\Models\Village;
use Illuminate\Database\Seeder;

class RegionSeeder extends Seeder
{
    /**
     * Seed Master Data Hierarki Wilayah Kabupaten Sumedang:
     * 5 Kluster Wilayah, 26 Kecamatan (Kode Kemendagri & Centroid), dan 277 Desa/Kelurahan (270 Desa + 7 Kelurahan).
     */
    public function run(): void
    {
        $clusters = [
            [
                'slug' => 'barat',
                'name' => 'Wilayah Barat',
                'subtitle' => 'Pendidikan & Jalur Cadas Pangeran',
                'color' => '#3b82f6',
                'is_active' => true,
            ],
            [
                'slug' => 'kota',
                'name' => 'Sumedang Kota',
                'subtitle' => 'Pusat Pemerintahan & Perkotaan',
                'color' => '#0ea5e9',
                'is_active' => true,
            ],
            [
                'slug' => 'timur',
                'name' => 'Wilayah Timur',
                'subtitle' => 'Pesisir Waduk Jatigede & Selatan',
                'color' => '#10b981',
                'is_active' => true,
            ],
            [
                'slug' => 'utara',
                'name' => 'Wilayah Utara',
                'subtitle' => 'Kawasan Gn. Tampomas & Agraris',
                'color' => '#f59e0b',
                'is_active' => true,
            ],
            [
                'slug' => 'perbatasan',
                'name' => 'Wilayah Gerbang Timur',
                'subtitle' => 'Perbatasan & Junction Cisumdawu',
                'color' => '#8b5cf6',
                'is_active' => true,
            ],
        ];

        $clusterMap = [];
        foreach ($clusters as $clusterData) {
            $cluster = RegionCluster::withTrashed()->where('slug', $clusterData['slug'])->first();
            if ($cluster) {
                $cluster->restore();
                $cluster->update($clusterData);
            } else {
                $cluster = RegionCluster::create($clusterData);
            }
            $clusterMap[$clusterData['slug']] = $cluster;
        }

        // 26 Kecamatan Kabupaten Sumedang (Kode Kemendagri 32.11.01 - 32.11.26) + Centroid + 277 Desa/Kelurahan
        $districtsData = [
            [
                'code' => '32.11.01', 'name' => 'Wado', 'cluster' => 'timur', 'lat' => -6.9531000, 'lng' => 108.0894000, 'postal' => '45373',
                'villages' => ['Cikareo Selatan', 'Cikareo Utara', 'Cilengkrang', 'Cimungkal', 'Cisurat', 'Ganjaresik', 'Mulyajaya', 'Sukajadi', 'Sukapura', 'Wado'],
            ],
            [
                'code' => '32.11.02', 'name' => 'Jatinunggal', 'cluster' => 'timur', 'lat' => -6.9472000, 'lng' => 108.1419000, 'postal' => '45376',
                'villages' => ['Banjarsari', 'Cimanintin', 'Cipeundeuy', 'Kirisik', 'Pawenang', 'Sarimekar', 'Sirnasari', 'Sukamanah', 'Tarikolot'],
            ],
            [
                'code' => '32.11.03', 'name' => 'Darmaraja', 'cluster' => 'timur', 'lat' => -6.9125000, 'lng' => 108.0758000, 'postal' => '45372',
                'villages' => ['Cieunteung', 'Cikeusi', 'Cipeuteuy', 'Darmajaya', 'Darmaraja', 'Karangpakuan', 'Neglasari', 'Pakualam', 'Ranggon', 'Sukamenak', 'Sukaratu', 'Tarunajaya'],
            ],
            [
                'code' => '32.11.04', 'name' => 'Cibugel', 'cluster' => 'timur', 'lat' => -6.9764000, 'lng' => 108.0322000, 'postal' => '45375',
                'villages' => ['Buana Mekar', 'Cibugel', 'Cipasang', 'Jaya Mandiri', 'Jaya Mekar', 'Sukaraja', 'Tamansari'],
            ],
            [
                'code' => '32.11.05', 'name' => 'Cisitu', 'cluster' => 'timur', 'lat' => -6.8891000, 'lng' => 108.0319000, 'postal' => '45363',
                'villages' => ['Cigintung', 'Cilopang', 'Cimarga', 'Cinangsi', 'Cisitu', 'Linggajaya', 'Pajagan', 'Ranjeng', 'Situmekar', 'Sundamekar'],
            ],
            [
                'code' => '32.11.06', 'name' => 'Situraja', 'cluster' => 'timur', 'lat' => -6.8428000, 'lng' => 108.0156000, 'postal' => '45371',
                'villages' => ['Ambit', 'Bangbayang', 'Cicarimanah', 'Cijati', 'Cijeler', 'Cikadu', 'Jatimekar', 'Kaduwulung', 'Karangheuleut', 'Malaka', 'Mekarmulya', 'Situraja', 'Situraja Utara', 'Sukatali', 'Wanakerta'],
            ],
            [
                'code' => '32.11.07', 'name' => 'Conggeang', 'cluster' => 'utara', 'lat' => -6.7575000, 'lng' => 108.0169000, 'postal' => '45391',
                'villages' => ['Babakan Asem', 'Cacaban', 'Cibeureuyeuh', 'Cibubuan', 'Cipamekar', 'Conggeang Kulon', 'Conggeang Wetan', 'Jambu', 'Karanglayung', 'Narimbang', 'Padaasih', 'Ungkal'],
            ],
            [
                'code' => '32.11.08', 'name' => 'Paseh', 'cluster' => 'utara', 'lat' => -6.7989000, 'lng' => 108.0183000, 'postal' => '45381',
                'villages' => ['Bongkok', 'Cijambe', 'Citepok', 'Haurkuning', 'Legok Kaler', 'Legok Kidul', 'Padanaan', 'Paseh Kaler', 'Paseh Kidul', 'Pasireungit'],
            ],
            [
                'code' => '32.11.09', 'name' => 'Surian', 'cluster' => 'utara', 'lat' => -6.6806000, 'lng' => 107.8861000, 'postal' => '45393',
                'villages' => ['Nanjungwangi', 'Pamekarsari', 'Ranggasari', 'Suriamedal', 'Suriamukti', 'Surian', 'Tanjung', 'Wanajaya', 'Wanasari'],
            ],
            [
                'code' => '32.11.10', 'name' => 'Buahdua', 'cluster' => 'utara', 'lat' => -6.7239000, 'lng' => 107.9478000, 'postal' => '45392',
                'villages' => ['Bojongloa', 'Buahdua', 'Ciawitali', 'Cibitung', 'Cikurubuk', 'Cilangkap', 'Citaleus', 'Gendereh', 'Hariang', 'Karangbungur', 'Mekarmukti', 'Nagrak', 'Panyindangan', 'Sekarwangi'],
            ],
            [
                'code' => '32.11.11', 'name' => 'Tanjungsari', 'cluster' => 'barat', 'lat' => -6.9044000, 'lng' => 107.8017000, 'postal' => '45362',
                'villages' => ['Cijambu', 'Cinanjung', 'Gudang', 'Gunungmanik', 'Jatisari', 'Kadakajaya', 'Kutamandiri', 'Marga Jaya', 'Margaluyu', 'Pasigaran', 'Raharja', 'Tanjungsari'],
            ],
            [
                'code' => '32.11.12', 'name' => 'Sukasari', 'cluster' => 'barat', 'lat' => -6.8717000, 'lng' => 107.7850000, 'postal' => '45366',
                'villages' => ['Banyuresmi', 'Genteng', 'Mekarsari', 'Nanggerang', 'Sindangsari', 'Sukarapih', 'Sukasari'],
            ],
            [
                'code' => '32.11.13', 'name' => 'Pamulihan', 'cluster' => 'barat', 'lat' => -6.8858000, 'lng' => 107.8433000, 'postal' => '45365',
                'villages' => ['Cigendel', 'Cijeruk', 'Cilembu', 'Cimarias', 'Cinanggerang', 'Ciptasari', 'Citali', 'Haurngombong', 'Mekarbakti', 'Pamulihan', 'Sukawangi'],
            ],
            [
                'code' => '32.11.14', 'name' => 'Cimanggung', 'cluster' => 'barat', 'lat' => -6.9539000, 'lng' => 107.8267000, 'postal' => '45364',
                'villages' => ['Cihanjuang', 'Cikahuripan', 'Cimanggung', 'Mangunarga', 'Pasirnanjung', 'Sawahdadap', 'Sindanggalih', 'Sindangpakuon', 'Sindulang', 'Sukadana', 'Tegalmanggung'],
            ],
            [
                'code' => '32.11.15', 'name' => 'Jatinangor', 'cluster' => 'barat', 'lat' => -6.9311000, 'lng' => 107.7725000, 'postal' => '45363',
                'villages' => ['Cikeruh', 'Cibeusi', 'Cilayung', 'Cileles', 'Cinta Mulya', 'Cipacing', 'Cisempur', 'Hegarmanah', 'Jatimukti', 'Jatiroke', 'Mekargalih', 'Sayang'],
            ],
            [
                'code' => '32.11.16', 'name' => 'Rancakalong', 'cluster' => 'barat', 'lat' => -6.8350000, 'lng' => 107.8356000, 'postal' => '45361',
                'villages' => ['Cibunar', 'Cibungur', 'Nagarawangi', 'Pamekaran', 'Pangadegan', 'Pasir Biru', 'Rancakalong', 'Sukahayu', 'Sukamaju', 'Sukasirnarasa'],
            ],
            [
                'code' => '32.11.17', 'name' => 'Sumedang Selatan', 'cluster' => 'kota', 'lat' => -6.8614000, 'lng' => 107.9197000, 'postal' => '45311',
                'kelurahan' => ['Cipameungpeuk', 'Kotakulon', 'Pasanggrahan Baru', 'Regol Wetan'],
                'villages' => ['Baginda', 'Ciherang', 'Cipancar', 'Citengah', 'Gunasari', 'Margalaksana', 'Margamekar', 'Mekar Rahayu', 'Sukagalih', 'Sukajaya'],
            ],
            [
                'code' => '32.11.18', 'name' => 'Sumedang Utara', 'cluster' => 'kota', 'lat' => -6.8425000, 'lng' => 107.9250000, 'postal' => '45323',
                'kelurahan' => ['Kotakaler', 'Situ', 'Talun'],
                'villages' => ['Girimukti', 'Jatihurip', 'Jatimulya', 'Kebonjati', 'Margamukti', 'Mekarjaya', 'Mulyasari', 'Padasuka', 'Rancamulya', 'Sirnamulya'],
            ],
            [
                'code' => '32.11.19', 'name' => 'Ganeas', 'cluster' => 'kota', 'lat' => -6.8542000, 'lng' => 107.9711000, 'postal' => '45356',
                'villages' => ['Cikondang', 'Cikoneng', 'Cikonengkulon', 'Dayeuh Luhur', 'Ganeas', 'Sukaluyu', 'Sukawening', 'Tanjunghurip'],
            ],
            [
                'code' => '32.11.20', 'name' => 'Tanjungkerta', 'cluster' => 'utara', 'lat' => -6.7747000, 'lng' => 107.8825000, 'postal' => '45354',
                'villages' => ['Awilega', 'Banyuasih', 'Boros', 'Cigentur', 'Cipanas', 'Gunturmekar', 'Kertaharja', 'Kertamekar', 'Mulyamekar', 'Sukamantri', 'Tanjungmekar', 'Tanjungmulya'],
            ],
            [
                'code' => '32.11.21', 'name' => 'Tanjungmedar', 'cluster' => 'utara', 'lat' => -6.7436000, 'lng' => 107.8492000, 'postal' => '45354',
                'villages' => ['Cikaramas', 'Jingkang', 'Kamal', 'Kertamukti', 'Sukamukti', 'Sukatani', 'Tanjungmedar', 'Tanjungwangi', 'Wargaluyu'],
            ],
            [
                'code' => '32.11.22', 'name' => 'Cimalaka', 'cluster' => 'utara', 'lat' => -6.8094000, 'lng' => 107.9486000, 'postal' => '45353',
                'villages' => ['Cibeureum Kulon', 'Cibeureum Wetan', 'Cikole', 'Cimalaka', 'Cimuja', 'Citimun', 'Galudra', 'Licin', 'Mandalaherang', 'Naluk', 'Nyalindung', 'Padasari', 'Serang', 'Trunamanggala'],
            ],
            [
                'code' => '32.11.23', 'name' => 'Cisarua', 'cluster' => 'utara', 'lat' => -6.8225000, 'lng' => 107.9781000, 'postal' => '45355',
                'villages' => ['Bantarmara', 'Cimara', 'Cipandanwangi', 'Cisalak', 'Cisarua', 'Ciuyah', 'Kebonkalapa'],
            ],
            [
                'code' => '32.11.24', 'name' => 'Tomo', 'cluster' => 'perbatasan', 'lat' => -6.7597000, 'lng' => 108.1114000, 'postal' => '45382',
                'villages' => ['Bugel', 'Cicarimanah', 'Cipeles', 'Darmawangi', 'Jembarwangi', 'Karyamukti', 'Marongge', 'Tolengas', 'Tomo'],
            ],
            [
                'code' => '32.11.25', 'name' => 'Ujungjaya', 'cluster' => 'perbatasan', 'lat' => -6.7169000, 'lng' => 108.0956000, 'postal' => '45383',
                'villages' => ['Cibuluh', 'Cipelang', 'Kebon Cau', 'Kudangwangi', 'Palabuan', 'Palasari', 'Sakurjaya', 'Sukamulya', 'Ujungjaya'],
            ],
            [
                'code' => '32.11.26', 'name' => 'Jatigede', 'cluster' => 'timur', 'lat' => -6.8453000, 'lng' => 108.1136000, 'postal' => '45377',
                'villages' => ['Cijeungjing', 'Cintajaya', 'Cipicung', 'Ciranggem', 'Cisampih', 'Jemah', 'Kadu', 'Kadujaya', 'Karedok', 'Mekarasih', 'Sukakersa'],
            ],
        ];

        $districtModels = [];
        foreach ($districtsData as $d) {
            $cluster = $clusterMap[$d['cluster']];
            $districtPayload = [
                'region_cluster_id' => $cluster->id,
                'kemendagri_code' => $d['code'],
                'name' => $d['name'],
                'latitude' => $d['lat'],
                'longitude' => $d['lng'],
                'is_active' => true,
            ];

            $district = District::withTrashed()->where('kemendagri_code', $d['code'])->first();
            if ($district) {
                $district->restore();
                $district->update($districtPayload);
            } else {
                $district = District::create($districtPayload);
            }

            $districtModels[] = $district;

            // Seed Kelurahan (1001..100x)
            $kelIdx = 1;
            foreach ($d['kelurahan'] ?? [] as $kelName) {
                $villageCode = sprintf('%s.1%03d', $d['code'], $kelIdx++);
                $this->upsertVillage($district->id, $villageCode, $kelName, 'Kelurahan', $d['postal']);
            }

            // Seed Desa (2001..20xx)
            $desaIdx = 1;
            foreach ($d['villages'] ?? [] as $desaName) {
                $villageCode = sprintf('%s.2%03d', $d['code'], $desaIdx++);
                $this->upsertVillage($district->id, $villageCode, $desaName, 'Desa', $d['postal']);
            }
        }

        // Backfill district_id / village_id untuk pengaduan lama yang belum memiliki relasi wilayah
        $villagesByDistrict = Village::all()->groupBy('district_id');
        Complaint::whereNull('district_id')->get()->each(function (Complaint $complaint) use ($districtModels, $villagesByDistrict) {
            $haystack = strtolower(implode(' ', array_filter([
                $complaint->location_name,
                $complaint->region,
                $complaint->title,
            ])));

            foreach ($districtModels as $district) {
                if (str_contains($haystack, strtolower($district->name))) {
                    $matchedVillage = ($villagesByDistrict[$district->id] ?? collect())
                        ->first(fn (Village $v) => str_contains($haystack, strtolower($v->name)));

                    $complaint->update([
                        'district_id' => $district->id,
                        'village_id' => $matchedVillage?->id,
                    ]);
                    break;
                }
            }
        });
    }

    private function upsertVillage(int $districtId, string $code, string $name, string $type, string $postalCode): void
    {
        $payload = [
            'district_id' => $districtId,
            'kemendagri_code' => $code,
            'name' => $name,
            'type' => $type,
            'postal_code' => $postalCode,
            'is_active' => true,
        ];

        $existing = Village::withTrashed()->where('kemendagri_code', $code)->first();
        if ($existing) {
            $existing->restore();
            $existing->update($payload);
        } else {
            Village::create($payload);
        }
    }
}
