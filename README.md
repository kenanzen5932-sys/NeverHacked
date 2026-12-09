# ARSENİK | NEVER PROFILE ANALYZER

Flask tabanlı, mobil uyumlu profil sorgulama arayüzü.

## Yerelde çalıştırma (Windows)

```powershell
py -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
py app.py
```

Tarayıcı: http://127.0.0.1:5000

## İnternete yayınlama: Render

1. ZIP'i aç ve içindeki dosyaları bir GitHub deposuna yükle.
2. Render hesabı aç: https://render.com/
3. Dashboard > New > Web Service seç ve GitHub deposunu bağla.
4. Runtime: Python 3.
5. Build Command: `pip install -r requirements.txt`
6. Start Command: `gunicorn app:app --workers 2 --threads 4 --timeout 30`
7. Deploy et. Render sana `https://proje-adi.onrender.com` benzeri bir adres verir.

Render ücretsiz planının uykuya geçme, kaynak ve kullanım kısıtları olabilir. Sürekli açık kalması gerekiyorsa ücretli web service seç.

## Özel domain bağlama

1. Bir domain kayıt firmasından alan adı satın al (ör. `.com`, `.net` veya `.com.tr`).
2. Render servisinde Settings > Custom Domains bölümüne gir.
3. `panel.seninalanadin.com` gibi bir alt alan adı ekle.
4. Render'ın gösterdiği DNS kayıtlarını domain firmasının DNS yönetimine aynen gir.
5. Render doğrulamasını tamamlayıp SSL sertifikasının etkinleşmesini bekle.

DNS kayıtları hosting sağlayıcısına göre değişebilir. Render ekranında gösterilen hedef değerleri kullan; tahmin ederek A/CNAME kaydı girme.

## Güvenlik ve kullanım

- Panel IP adresi, cihaz kimliği veya giriş geçmişi döndürmez.
- Uygulama yalnızca izin verilen profil alanlarını tarayıcıya gönderir.
- Basit istek limiti tek sunucu belleğinde tutulur. Birden fazla instance kullanılırsa Redis tabanlı rate limit eklenmelidir.
- API'nin kullanım şartlarını, erişim iznini ve kişisel verilerin işlenmesine ilişkin yükümlülükleri kontrol et. Yalnızca yetkili olduğun verileri sorgula.
- Herkese açık yayında MID sorgulama endpoint'ini korumasız bırakmak kötüye kullanıma yol açabilir. Gerekirse oturum açma, CAPTCHA ve daha sıkı rate limit ekle.
- `debug=False`; üretimde geliştirme sunucusu yerine Gunicorn kullanılır.
