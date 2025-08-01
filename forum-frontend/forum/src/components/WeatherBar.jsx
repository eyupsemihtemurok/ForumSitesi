import React, { useEffect, useState } from "react";

// Türkiye'nin 81 ili ve koordinatları:
const cities81 = [
  { name: "Adana", lat: 37.0, lon: 35.3213 },
  { name: "Adıyaman", lat: 37.7648, lon: 38.2786 },
  { name: "Afyonkarahisar", lat: 38.7638, lon: 30.5403 },
  { name: "Ağrı", lat: 39.7191, lon: 43.0503 },
  { name: "Amasya", lat: 40.6539, lon: 35.8331 },
  { name: "Ankara", lat: 39.9334, lon: 32.8597 },
  { name: "Antalya", lat: 36.8969, lon: 30.7133 },
  { name: "Artvin", lat: 41.1828, lon: 41.8183 },
  { name: "Aydın", lat: 37.845, lon: 27.8396 },
  { name: "Balıkesir", lat: 39.6484, lon: 27.8826 },
  { name: "Bilecik", lat: 40.1426, lon: 29.9793 },
  { name: "Bingöl", lat: 39.0626, lon: 40.7696 },
  { name: "Bitlis", lat: 38.4006, lon: 42.1099 },
  { name: "Bolu", lat: 40.576, lon: 31.5788 },
  { name: "Burdur", lat: 37.7203, lon: 30.2908 },
  { name: "Bursa", lat: 40.1828, lon: 29.0665 },
  { name: "Çanakkale", lat: 40.1553, lon: 26.4142 },
  { name: "Çankırı", lat: 40.6013, lon: 33.6134 },
  { name: "Çorum", lat: 40.5506, lon: 34.9556 },
  { name: "Denizli", lat: 37.7833, lon: 29.0969 },
  { name: "Diyarbakır", lat: 37.9144, lon: 40.2306 },
  { name: "Edirne", lat: 41.6818, lon: 26.5623 },
  { name: "Elazığ", lat: 38.6809, lon: 39.2264 },
  { name: "Erzincan", lat: 39.7504, lon: 39.4928 },
  { name: "Erzurum", lat: 39.9043, lon: 41.2679 },
  { name: "Eskişehir", lat: 39.7843, lon: 30.5192 },
  { name: "Gaziantep", lat: 37.0662, lon: 37.3833 },
  { name: "Giresun", lat: 40.9128, lon: 38.3895 },
  { name: "Gümüşhane", lat: 40.4603, lon: 39.4817 },
  { name: "Hakkari", lat: 37.5744, lon: 43.7408 },
  { name: "Hatay", lat: 36.2021, lon: 36.1602 },
  { name: "Isparta", lat: 37.7648, lon: 30.5566 },
  { name: "Mersin", lat: 36.8121, lon: 34.6415 },
  { name: "İstanbul", lat: 41.0082, lon: 28.9784 },
  { name: "İzmir", lat: 38.4192, lon: 27.1287 },
  { name: "Kars", lat: 40.6082, lon: 43.0931 },
  { name: "Kastamonu", lat: 41.3891, lon: 33.7833 },
  { name: "Kayseri", lat: 38.7207, lon: 35.4834 },
  { name: "Kırklareli", lat: 41.7351, lon: 27.2251 },
  { name: "Kırşehir", lat: 39.1458, lon: 34.1606 },
  { name: "Kocaeli", lat: 40.7654, lon: 29.9406 },
  { name: "Konya", lat: 37.8715, lon: 32.4846 },
  { name: "Kütahya", lat: 39.4242, lon: 29.9833 },
  { name: "Malatya", lat: 38.3552, lon: 38.3095 },
  { name: "Manisa", lat: 38.6191, lon: 27.4289 },
  { name: "Kahramanmaraş", lat: 37.5736, lon: 36.9371 },
  { name: "Mardin", lat: 37.3129, lon: 40.7339 },
  { name: "Muğla", lat: 37.2153, lon: 28.3636 },
  { name: "Muş", lat: 38.9462, lon: 41.7539 },
  { name: "Nevşehir", lat: 38.6246, lon: 34.7161 },
  { name: "Niğde", lat: 37.9667, lon: 34.6833 },
  { name: "Ordu", lat: 40.9847, lon: 37.8789 },
  { name: "Rize", lat: 41.0201, lon: 40.5234 },
  { name: "Sakarya", lat: 40.7569, lon: 30.3781 },
  { name: "Samsun", lat: 41.2867, lon: 36.33 },
  { name: "Siirt", lat: 37.9274, lon: 41.9455 },
  { name: "Sinop", lat: 42.0267, lon: 35.1551 },
  { name: "Sivas", lat: 39.7477, lon: 37.0179 },
  { name: "Tekirdağ", lat: 40.978, lon: 27.511 },
  { name: "Tokat", lat: 40.3167, lon: 36.5537 },
  { name: "Trabzon", lat: 41.0015, lon: 39.7178 },
  { name: "Tunceli", lat: 39.1081, lon: 39.5482 },
  { name: "Şanlıurfa", lat: 37.1591, lon: 38.7969 },
  { name: "Uşak", lat: 38.6823, lon: 29.4082 },
  { name: "Van", lat: 38.4924, lon: 43.3832 },
  { name: "Yozgat", lat: 39.8181, lon: 34.8147 },
  { name: "Zonguldak", lat: 41.4564, lon: 31.7987 },
  { name: "Aksaray", lat: 38.3687, lon: 34.036 },
  { name: "Bayburt", lat: 40.256, lon: 40.2249 },
  { name: "Karaman", lat: 37.1759, lon: 33.2287 },
  { name: "Kırıkkale", lat: 39.8453, lon: 33.5064 },
  { name: "Batman", lat: 37.8812, lon: 41.1351 },
  { name: "Şırnak", lat: 37.4187, lon: 42.4918 },
  { name: "Bartın", lat: 41.6358, lon: 32.3375 },
  { name: "Ardahan", lat: 41.1105, lon: 42.7022 },
  { name: "Iğdır", lat: 39.9199, lon: 44.0421 },
  { name: "Yalova", lat: 40.6543, lon: 29.284 },
  { name: "Karabük", lat: 41.2061, lon: 32.6204 },
  { name: "Kilis", lat: 36.7184, lon: 37.1212 },
  { name: "Osmaniye", lat: 37.0745, lon: 36.2464 },
  { name: "Düzce", lat: 40.8438, lon: 31.1565 }
];

function weatherInfo(code) {
  if (code === 0) return { text: "Açık", emoji: "☀️" };
  if (code === 1 || code === 2 || code === 3) return { text: "Bulutlu", emoji: "⛅" };
  if (code === 45 || code === 48) return { text: "Sisli", emoji: "🌫️" };
  if (code >= 51 && code <= 67) return { text: "Çiseli", emoji: "🌦️" };
  if (code >= 80 && code <= 82) return { text: "Sağanak", emoji: "🌧️" };
  if (code >= 71 && code <= 77) return { text: "Kar", emoji: "❄️" };
  return { text: "Bilinmiyor", emoji: "❔" };
}

export default function WeatherBar() {
  const [weatherData, setWeatherData] = useState(() => {
    // İlk yüklemede localStorage'dan veriyi çek
    const cached = localStorage.getItem("weather81");
    return cached ? JSON.parse(cached) : [];
  });

  useEffect(() => {
    async function fetchAll() {
      const promises = cities81.map(city =>
        fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current_weather=true`
        )
          .then(res => res.json())
          .then(data => ({
            name: city.name,
            temp: data.current_weather?.temperature,
            code: data.current_weather?.weathercode
          }))
          .catch(() => ({
            name: city.name,
            temp: "-",
            code: null
          }))
      );
      const results = await Promise.all(promises);
      setWeatherData(results);
      localStorage.setItem("weather81", JSON.stringify(results));
    }
    fetchAll();
  }, []);

  // İlk açılışta localStorage'dan veri varsa direkt gösterir, yoksa boş gösterir. "Yükleniyor" mesajı yok.
  if (weatherData.length === 0) return null;

  // Her şehir için ayrı span ve emoji ile
  const renderData = weatherData.map((city, i) => {
    const info = weatherInfo(city.code);
    return (
      <span key={city.name} style={{ display: "inline-block", minWidth: 130, marginRight: 28 }}>
        <b>{city.name}:</b> {city.temp}°C, {info.text} {info.emoji}
        {i !== weatherData.length - 1 && <span style={{ marginLeft: 24 }} />}
      </span>
    );
  });

  return (
    <div className="weather-bar-marquee">
      <div className="weather-marquee-inner">
        {renderData}
        {renderData}
      </div>
    </div>
  );
}