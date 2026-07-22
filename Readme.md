# 🛒 UCP Crypto Store (Web3 E-Ticaret Platformu)

UCP Crypto Store, alıcıların ve satıcıların kripto para (Ethereum) kullanarak güvenli bir şekilde alışveriş yapabildiği, yapay zeka destekli merkeziyetsiz bir e-ticaret platformudur. 

Proje, akıllı sözleşmeler aracılığıyla fonları kilitler ve ürün teslimatı onaylandığında satıcıya aktarır. Ayrıca kullanıcılara alışverişlerinde yardımcı olan Gemini destekli bir yapay zeka asistanı içerir.

## ✨ Özellikler

- **Rol Bazlı Sistem:** Alıcı ve Satıcı hesapları için ayrı paneller.
- **Web3 Ödemeleri:** MetaMask entegrasyonu ile Ethereum (Sepolia Testnet) üzerinden ödeme.
- **Güvenli Fon Yönetimi (Emanet/Escrow):** Ödemeler teslimat onaylanana kadar akıllı sözleşmede kilitli kalır.
- **AI Alışveriş Asistanı:** Google Gemini 2.0 Flash modeli ile desteklenen, ürün arama ve önerme botu.
- **Kargo & Oracle Simülasyonu:** Sipariş takibi ve otomatik fon serbest bırakma mekanizmaları.
- **FastUCP Entegrasyonu:** Standartlaştırılmış ve güvenli ödeme (checkout) oturumu yönetimi.

## 🛠️ Kullanılan Teknolojiler

- **Frontend:** React, Vite, TailwindCSS, Ethers.js
- **Backend:** Python, FastAPI, FastUCP, SQLAlchemy, Web3.py
- **Yapay Zeka:** Google Generative AI (Gemini 2.0 Flash)
- **Akıllı Sözleşme:** Solidity (Ethereum Sepolia Testnet)
- **Veritabanı:** SQLite

---

## 🚀 Kurulum ve Çalıştırma

### 1. Önkoşullar
Projeyi çalıştırmadan önce bilgisayarınızda şunların kurulu olduğundan emin olun:
- [Node.js](https://nodejs.org/) (Frontend için)
- [Python 3.8+](https://www.python.org/) (Backend için)
- [MetaMask](https://metamask.io/) Tarayıcı Eklentisi (Test ağında işlem yapabilmek için)

### 2. Çevre Değişkenlerini (Environment Variables) Ayarlama
Projenin ana dizininde `.env.example` adında bir dosya oluşturun ve içini aşağıdaki gibi doldurun. Bu dosya, projeyi kuracak diğer geliştiricilere rehberlik edecektir:

```env
# .env.example

# Google Gemini API Key (AI Asistanı için gerekli)
GOOGLE_API_KEY=YOUR_GEMINI_API_KEY_HERE

# Ethereum Sepolia Cüzdan Özel Anahtarı (Backend admin işlemleri için)
PRIVATE_KEY=YOUR_WALLET_PRIVATE_KEY_HERE

# Ethereum RPC URL
RPC_URL=https://ethereum-sepolia.publicnode.com

# Backend JWT Token şifrelemesi için gizli anahtar (İsteğe bağlı)
SECRET_KEY=super_gizli_anahtar_buraya
```

Daha sonra, bu dosyayı kopyalayarak adını `.env` yapın ve `YOUR_...` yazan kısımlara kendi gerçek ve güvenli API/Private Key bilgilerinizi girin. **(DİKKAT: `.env` dosyasını kesinlikle Git'e yüklemeyin!)**

---

### 3. Backend'i Başlatma

Backend, FastAPI ve Uvicorn kullanılarak Python üzerinde çalışır.

1. Terminali açın ve projenin `backend` dizinine gidin (eğer ayrı bir klasördeyse) veya doğrudan ana dizinde çalışıyorsanız `app` klasörünüze odaklanın.
2. Gerekli Python kütüphanelerini yükleyin:
   ```bash
   pip install fastapi uvicorn fastucp web3 sqlalchemy pydantic python-dotenv python-jose[cryptography] passlib[bcrypt] google-generativeai python-multipart
   ```
3. Sunucuyu başlatın:
   ```bash
   cd backend/app
   python server_ucp.py
   ```
   *(Backend sunucusu varsayılan olarak `http://127.0.0.1:8000` adresinde çalışacaktır. API dokümantasyonuna `http://127.0.0.1:8000/docs` adresinden ulaşabilirsiniz.)*

---

### 4. Frontend'i Başlatma

Frontend, React ve Vite üzerine kuruludur.

1. Yeni bir terminal sekmesi açın ve projenin `frontend` klasörüne gidin:
   ```bash
   cd frontend
   ```
2. Bağımlılıkları yükleyin:
   ```bash
   npm install
   ```
3. Geliştirme sunucusunu başlatın:
   ```bash
   npm run dev
   ```
   *(Frontend uygulaması varsayılan olarak `http://localhost:5173` adresinde çalışacaktır.)*

---

## 📖 Kullanım Senaryosu

1. **Kayıt Ol & Giriş Yap:** Uygulamayı açın ve `Buyer` (Alıcı) veya `Seller` (Satıcı) rolüyle yeni bir hesap oluşturun. Satıcıların bir Ethereum cüzdan adresi girmesi zorunludur.
2. **Satıcı Paneli:** `Seller` hesabı ile giriş yaparak sisteme yeni ürünler (isim, fiyat, resim) ekleyin.
3. **Alışveriş:** `Buyer` hesabı ile giriş yapın. Sağ alttaki AI asistanı ile sohbet ederek ürün arayın (örn: "Do you have any shirts?"). Ürünü sepete ekleyin ve MetaMask kullanarak Sepolia ağı üzerinden ödemeyi tamamlayın.
4. **Sipariş Yönetimi:** 
   - Satıcı, paneli üzerinden siparişi "Kargoya Verildi" olarak işaretler.
   - Alıcı, kendi siparişleri ekranından "Teslim Aldım" butonuna basar.
   - Bu işlem, akıllı sözleşmedeki fonları serbest bırakarak satıcının cüzdanına ETH aktarılmasını sağlar.

## 📄 Lisans
[MIT License](LICENSE)