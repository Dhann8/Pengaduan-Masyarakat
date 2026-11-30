<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Kode Verifikasi Pendaftaran Akun</title>
    <style>
        body {
            margin: 0;
            padding: 0;
            background-color: #f1f5f9;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            color: #334155;
            -webkit-font-smoothing: antialiased;
        }
        .container {
            max-width: 560px;
            margin: 30px auto;
            background-color: #ffffff;
            border-radius: 20px;
            overflow: hidden;
            box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.08);
            border: 1px solid #e2e8f0;
        }
        .header {
            background: linear-gradient(135deg, #0d9488 0%, #059669 100%);
            padding: 36px 30px;
            text-align: center;
            color: #ffffff;
        }
        .header h1 {
            margin: 0;
            font-size: 24px;
            font-weight: 800;
            letter-spacing: -0.5px;
        }
        .header p {
            margin: 6px 0 0 0;
            font-size: 13px;
            opacity: 0.9;
        }
        .content {
            padding: 36px 30px;
        }
        .greeting {
            font-size: 16px;
            font-weight: 700;
            color: #0f172a;
            margin-bottom: 12px;
        }
        .text {
            font-size: 14px;
            line-height: 1.6;
            color: #475569;
            margin-bottom: 24px;
        }
        .otp-box {
            background: linear-gradient(180deg, #f0fdfa 0%, #e6fffa 100%);
            border: 2px dashed #0d9488;
            border-radius: 16px;
            padding: 24px 20px;
            text-align: center;
            margin: 28px 0;
        }
        .otp-label {
            font-size: 11px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 1.5px;
            color: #0f766e;
            margin-bottom: 8px;
        }
        .otp-code {
            font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace;
            font-size: 38px;
            font-weight: 900;
            letter-spacing: 10px;
            color: #0d9488;
            margin: 0;
            padding-left: 10px;
        }
        .alert-box {
            background-color: #fffbeb;
            border-left: 4px solid #f59e0b;
            padding: 14px 16px;
            border-radius: 8px;
            margin: 20px 0;
            font-size: 12px;
            color: #92400e;
            line-height: 1.5;
        }
        .footer {
            background-color: #f8fafc;
            border-top: 1px solid #e2e8f0;
            padding: 24px 30px;
            text-align: center;
            font-size: 12px;
            color: #94a3b8;
        }
        .footer p {
            margin: 4px 0;
        }
    </style>
</head>
<body>
    <div class="container">
        <!-- Header -->
        <div class="header">
            <h1>SIPEMAS</h1>
            <p>Sistem Informasi Pengaduan & Aspirasi Masyarakat</p>
        </div>

        <!-- Content -->
        <div class="content">
            <div class="greeting">Halo, {{ $name }}!</div>
            <p class="text">
                Terima kasih telah mendaftar di layanan pengaduan masyarakat SIPEMAS. Untuk menyelesaikan pendaftaran dan memverifikasi identitas akun Anda, silakan gunakan kode verifikasi OTP (One-Time Password) berikut:
            </p>

            <!-- OTP Box -->
            <div class="otp-box">
                <div class="otp-label">Kode Verifikasi Anda</div>
                <div class="otp-code">{{ $otp }}</div>
            </div>

            <!-- Alert Notice -->
            <div class="alert-box">
                <strong>Penting:</strong> Kode OTP ini hanya berlaku selama <strong>10 menit</strong>. Demi keamanan akun Anda, jangan beritahukan kode ini kepada siapa pun termasuk pihak yang mengatasnamakan SIPEMAS.
            </div>

            <p class="text" style="font-size: 13px; color: #64748b; margin-top: 20px;">
                Jika Anda tidak merasa melakukan pendaftaran akun di SIPEMAS, Anda dapat mengabaikan email ini dengan aman.
            </p>
        </div>

        <!-- Footer -->
        <div class="footer">
            <p><strong>SIPEMAS Kabupaten Sumedang</strong></p>
            <p>Email ini dikirim secara otomatis oleh sistem, mohon untuk tidak membalas email ini.</p>
        </div>
    </div>
</body>
</html>
