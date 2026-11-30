<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>SIPEMAS - Sistem Pengaduan & Tanggap Bencana Masyarakat</title>
    <meta name="description" content="Portal Pengaduan Masyarakat dan Tanggap Darurat Bencana Terbuka, Cepat, dan Transparan.">

    <!-- Fonts -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">

    <!-- Vite Scripts -->
    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/app.jsx'])
</head>
<body class="bg-slate-50/60 text-slate-800 antialiased selection:bg-teal-100 selection:text-teal-900 min-h-screen">
    <div id="root"></div>
</body>
</html>
