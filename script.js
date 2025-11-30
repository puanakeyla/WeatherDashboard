// Konfigurasi
const API_KEY = '562b01685e7f2b098a4580e88001d551';

// Aplikasi Cuaca
const weatherApp = {
    // State aplikasi
    state: {
        currentUnit: 'metric', // 'metric' untuk °C, 'imperial' untuk °F
        currentTheme: 'light',
        favorites: [],
        currentWeather: null,
        forecastData: null,
        isLoading: false,
        autoRefreshId: null
    },

    // Inisialisasi aplikasi
    init() {
        console.log('🚀 Initializing Akeyla Weather Hub...');
        
        // Muat data dari localStorage
        const hasSavedState = this.loadFromStorage();
        if (!hasSavedState) {
            this.updateFavoritesUI();
        }
        
        // Setup event listeners
        this.setupEventListeners();
        
        // Tampilkan loading state
        this.showLoadingState();
        
        // Coba dapatkan lokasi user atau tampilkan default
        setTimeout(() => {
            this.hideLoadingState();
            // Coba dapatkan lokasi user
            this.getUserLocation();
            this.startAutoRefresh();
        }, 1500);
    },

    // Setup event listeners
    setupEventListeners() {
        // Toggle tema
        document.getElementById('themeToggle').addEventListener('click', () => {
            this.toggleTheme();
        });

        // Toggle unit
        document.getElementById('unitToggle').addEventListener('click', () => {
            this.toggleUnit();
        });

        // Refresh data
        document.getElementById('refreshBtn').addEventListener('click', () => {
            this.refreshWeather();
        });

        // Pencarian
        document.getElementById('searchBtn').addEventListener('click', () => {
            this.searchWeather();
        });

        // Input pencarian dengan Enter
        document.getElementById('cityInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.searchWeather();
            }
        });

        // Auto-suggestions
        document.getElementById('cityInput').addEventListener('input', (e) => {
            this.handleInputChange(e.target.value);
        });

        // Klik di luar untuk menutup suggestions
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.search-container')) {
                this.hideSuggestions();
            }
        });

        const addFavoriteBtn = document.getElementById('addFavoriteBtn');
        const removeFavoriteBtn = document.getElementById('removeFavoriteBtn');
        addFavoriteBtn?.addEventListener('click', () => this.addCurrentCityToFavorites());
        removeFavoriteBtn?.addEventListener('click', () => this.removeCurrentCityFromFavorites());

        const favoritesContainer = document.getElementById('favoritesContainer');
        favoritesContainer?.addEventListener('click', (event) => {
            const cityChip = event.target.closest('[data-city]');
            if (!cityChip) return;
            const cityName = decodeURIComponent(cityChip.dataset.city);
            if (event.target.closest('.remove-favorite')) {
                event.stopPropagation();
                this.removeFromFavorites(cityName);
            } else {
                this.fetchWeatherData(cityName);
            }
        });
    },

    // Toggle tema gelap/terang
    toggleTheme() {
        const app = document.querySelector('.app');
        const themeIcon = document.getElementById('themeToggle').querySelector('i');
        
        if (this.state.currentTheme === 'light') {
            app.classList.remove('light-theme');
            app.classList.add('dark-theme');
            themeIcon.classList.remove('fa-moon');
            themeIcon.classList.add('fa-sun');
            this.state.currentTheme = 'dark';
        } else {
            app.classList.remove('dark-theme');
            app.classList.add('light-theme');
            themeIcon.classList.remove('fa-sun');
            themeIcon.classList.add('fa-moon');
            this.state.currentTheme = 'light';
        }
        
        this.saveToStorage();
    },

    // Toggle unit (Celsius/Fahrenheit)
    toggleUnit() {
        const unitBtn = document.getElementById('unitToggle');
        const unitText = unitBtn.querySelector('.unit-text');
        const previousUnit = this.state.currentUnit;
        
        if (this.state.currentUnit === 'metric') {
            this.state.currentUnit = 'imperial';
            unitText.textContent = '°F';
        } else {
            this.state.currentUnit = 'metric';
            unitText.textContent = '°C';
        }
        
        if (this.state.currentWeather) {
            this.convertStoredWeatherUnits(previousUnit, this.state.currentUnit);
            this.displayWeather(this.state.currentWeather, this.state.forecastData);
            const targetCity = this.state.currentWeather.name;
            if (targetCity) {
                this.fetchWeatherData(targetCity, { silent: true, trigger: 'unit-toggle' });
            }
        }
        
        this.saveToStorage();
    },

    convertStoredWeatherUnits(previousUnit, nextUnit) {
        if (!this.state.currentWeather || previousUnit === nextUnit) return;
        const toImperial = nextUnit === 'imperial';
        const convertTemp = (value) => {
            if (typeof value !== 'number') return value;
            return toImperial
                ? (value * 9 / 5) + 32
                : (value - 32) * 5 / 9;
        };
        const convertWind = (value) => {
            if (typeof value !== 'number') return value;
            return toImperial ? value * 2.237 : value / 2.237;
        };

        const currentMain = this.state.currentWeather.main;
        if (currentMain) {
            ['temp', 'feels_like', 'temp_max', 'temp_min'].forEach((key) => {
                if (currentMain[key] !== undefined) {
                    currentMain[key] = convertTemp(currentMain[key]);
                }
            });
        }
        if (this.state.currentWeather.wind && this.state.currentWeather.wind.speed !== undefined) {
            this.state.currentWeather.wind.speed = convertWind(this.state.currentWeather.wind.speed);
        }

        if (this.state.forecastData?.list?.length) {
            this.state.forecastData.list.forEach((entry) => {
                if (entry.main) {
                    ['temp', 'feels_like', 'temp_max', 'temp_min'].forEach((key) => {
                        if (entry.main[key] !== undefined) {
                            entry.main[key] = convertTemp(entry.main[key]);
                        }
                    });
                }
                if (entry.wind && entry.wind.speed !== undefined) {
                    entry.wind.speed = convertWind(entry.wind.speed);
                }
            });
        }
    },

    // Refresh data cuaca
    refreshWeather(trigger = 'manual') {
        if (!this.state.currentWeather) return;
        const city = this.state.currentWeather.name;
        this.fetchWeatherData(city, { silent: true, trigger });
    },

    // Auto refresh setiap 5 menit
    startAutoRefresh() {
        if (this.state.autoRefreshId) {
            clearInterval(this.state.autoRefreshId);
        }
        this.state.autoRefreshId = setInterval(() => {
            if (this.state.currentWeather) {
                this.fetchWeatherData(this.state.currentWeather.name, { silent: true, trigger: 'auto' });
            }
        }, 5 * 60 * 1000);
    },

    setRefreshingState(isRefreshing, trigger = 'manual') {
        if (trigger !== 'manual') return;
        const refreshBtn = document.getElementById('refreshBtn');
        if (!refreshBtn) return;
        if (isRefreshing) {
            refreshBtn.classList.add('refreshing');
            refreshBtn.setAttribute('aria-busy', 'true');
        } else {
            refreshBtn.classList.remove('refreshing');
            refreshBtn.removeAttribute('aria-busy');
        }
    },

    // Cari cuaca berdasarkan input
    searchWeather() {
        const cityInput = document.getElementById('cityInput');
        const city = cityInput.value.trim();
        
        if (!city) {
            this.showError('Please enter a city name');
            return;
        }
        
        this.fetchWeatherData(city);
        this.hideSuggestions();
        cityInput.value = '';
    },

    // Handle input change untuk suggestions
    handleInputChange(value) {
        if (value.length < 2) {
            this.hideSuggestions();
            return;
        }
        
        // Simulasi suggestions (dalam aplikasi nyata, ini akan memanggil API)
        const suggestions = this.getCitySuggestions(value);
        this.showSuggestions(suggestions);
    },

    // Dapatkan suggestions kota (simulasi)
    getCitySuggestions(query) {
        const cities = [
            'Jakarta, Indonesia',
            'London, United Kingdom',
            'Tokyo, Japan',
            'New York, United States',
            'Sydney, Australia',
            'Paris, France',
            'Berlin, Germany',
            'Singapore, Singapore',
            'Bangkok, Thailand',
            'Seoul, South Korea'
        ];
        
        return cities.filter(city => 
            city.toLowerCase().includes(query.toLowerCase())
        );
    },

    // Tampilkan suggestions
    showSuggestions(suggestions) {
        const dropdown = document.getElementById('suggestions');
        
        if (suggestions.length === 0) {
            dropdown.innerHTML = '<div class="suggestion-item">No results found</div>';
            dropdown.style.display = 'block';
            return;
        }
        
        dropdown.innerHTML = suggestions.map(city => 
            `<div class="suggestion-item" onclick="weatherApp.selectSuggestion('${city}')">
                <i class="fas fa-map-marker-alt"></i>
                <span>${city}</span>
            </div>`
        ).join('');
        
        dropdown.style.display = 'block';
    },

    // Sembunyikan suggestions
    hideSuggestions() {
        document.getElementById('suggestions').style.display = 'none';
    },

    // Pilih suggestion
    selectSuggestion(city) {
        document.getElementById('cityInput').value = city;
        this.fetchWeatherData(city);
        this.hideSuggestions();
    },

    // Dapatkan lokasi user
    getUserLocation() {
        if (!navigator.geolocation) {
            this.showError('Geolocation is not supported by your browser');
            return;
        }
        
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude;
                const lon = position.coords.longitude;
                this.fetchWeatherByCoords(lat, lon, { trigger: 'auto' });
            },
            (error) => {
                console.log('Geolocation error:', error);
                // Fallback ke kota default
                this.fetchWeatherData('Jakarta', { trigger: 'auto' });
            }
        );
    },

    // Fetch data cuaca berdasarkan koordinat
    async fetchWeatherByCoords(lat, lon, options = {}) {
        const { silent = false, trigger = 'default' } = options;
        try {
            if (silent) {
                this.setRefreshingState(true, trigger);
            } else {
                this.showLoadingState();
            }
            
            const cacheBuster = Date.now();
            const response = await fetch(
                `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${this.state.currentUnit}&_=${cacheBuster}`
            );
            
            if (!response.ok) throw new Error('Weather data not found');
            
            const weatherData = await response.json();
            const forecastData = await this.fetchForecastData(lat, lon);
            
            this.state.currentWeather = weatherData;
            this.state.forecastData = forecastData;
            
            this.displayWeather(weatherData, forecastData);
            if (silent) {
                this.setRefreshingState(false, trigger);
            } else {
                this.hideLoadingState();
            }
            this.startAutoRefresh();
            if (trigger === 'manual') {
                this.showNotification('Weather data updated');
            }
            
        } catch (error) {
            console.error('Error fetching weather by coordinates:', error);
            if (silent) {
                this.setRefreshingState(false, trigger);
                this.showNotification('Unable to refresh weather right now');
            } else {
                this.showError('Failed to get weather data for your location');
                this.hideLoadingState();
            }
        }
    },

    // Fetch data cuaca berdasarkan nama kota
    async fetchWeatherData(city, options = {}) {
        const { silent = false, trigger = 'default' } = options;
        try {
            if (silent) {
                this.setRefreshingState(true, trigger);
            } else {
                this.showLoadingState();
            }
            
            const cacheBuster = Date.now();
            const response = await fetch(
                `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${API_KEY}&units=${this.state.currentUnit}&_=${cacheBuster}`
            );
            
            if (!response.ok) throw new Error('City not found');
            
            const weatherData = await response.json();
            const forecastData = await this.fetchForecastData(weatherData.coord.lat, weatherData.coord.lon);
            
            this.state.currentWeather = weatherData;
            this.state.forecastData = forecastData;
            
            this.displayWeather(weatherData, forecastData);
            if (silent) {
                this.setRefreshingState(false, trigger);
            } else {
                this.hideLoadingState();
            }
            this.startAutoRefresh();
            if (trigger === 'manual') {
                this.showNotification('Weather data updated');
            }
            
        } catch (error) {
            console.error('Error fetching weather data:', error);
            if (silent) {
                this.setRefreshingState(false, trigger);
                this.showNotification('Unable to refresh weather right now');
            } else {
                this.showError(`City "${city}" not found. Please try another location.`);
                this.hideLoadingState();
            }
        }
    },

    // Fetch data forecast
    async fetchForecastData(lat, lon) {
        try {
            const cacheBuster = Date.now();
            const response = await fetch(
                `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${this.state.currentUnit}&_=${cacheBuster}`
            );
            
            if (!response.ok) throw new Error('Forecast data not available');
            
            return await response.json();
        } catch (error) {
            console.error('Error fetching forecast:', error);
            return null;
        }
    },

    // Tampilkan data cuaca
    displayWeather(weatherData, forecastData) {
        // Tampilkan section cuaca
        document.getElementById('weatherDisplay').style.display = 'block';
        
        // Update informasi lokasi
        this.updateLocationInfo(weatherData);
        
        // Update kondisi cuaca saat ini
        this.updateCurrentWeather(weatherData);
        
        // Update statistik cuaca
        this.updateWeatherStats(weatherData);
        
        // Update forecast
        if (forecastData) {
            this.updateForecast(forecastData);
        }
        
        // Update info tambahan
        this.updateAdditionalInfo(weatherData);

        // Sinkronkan tombol favorites
        this.updateFavoriteButtons(this.getCityLabel(weatherData));
        
        // Simpan ke storage
        this.saveToStorage();
    },

    // Update informasi lokasi
    updateLocationInfo(weatherData) {
        document.getElementById('cityName').textContent = `${weatherData.name}, ${weatherData.sys.country}`;
        
        const lat = weatherData.coord.lat.toFixed(2);
        const lon = weatherData.coord.lon.toFixed(2);
        document.getElementById('coordinates').textContent = `${lat}°N, ${lon}°E`;
        
        // Update last updated
        const now = new Date();
        document.getElementById('lastUpdated').textContent = 
            `Last updated: ${now.toLocaleTimeString()}`;
    },

    getCityLabel(weatherData) {
        return `${weatherData.name}, ${weatherData.sys.country}`;
    },

    escapeHtml(text) {
        const value = String(text);
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return value.replace(/[&<>"']/g, (m) => map[m]);
    },

    capitalize(text = '') {
        if (!text) return '';
        return text.charAt(0).toUpperCase() + text.slice(1);
    },

    formatWindSpeed(speed) {
        const value = Number(speed) || 0;
        if (this.state.currentUnit === 'metric') {
            return `${value.toFixed(1)} m/s`;
        }
        return `${value.toFixed(1)} mph`;
    },

    // Update cuaca saat ini
    updateCurrentWeather(weatherData) {
        const temp = Math.round(weatherData.main.temp);
        const feelsLike = Math.round(weatherData.main.feels_like);
        const tempMax = Math.round(weatherData.main.temp_max);
        const tempMin = Math.round(weatherData.main.temp_min);
        
        document.getElementById('temperature').textContent = `${temp}°`;
        document.getElementById('feelsLike').textContent = `RealFeel® ${feelsLike}°`;
        document.getElementById('tempHigh').textContent = `H: ${tempMax}°`;
        document.getElementById('tempLow').textContent = `L: ${tempMin}°`;
        
        // Update kondisi cuaca
        const condition = weatherData.weather[0].main;
        const description = weatherData.weather[0].description;
        
        document.getElementById('conditionText').textContent = condition;
        document.getElementById('weatherDescription').textContent = this.capitalize(description);
        
        // Update ikon cuaca
        const iconCode = weatherData.weather[0].icon;
        document.getElementById('weatherIcon').src = 
            `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
        
        // Update badge cuaca
        this.updateWeatherBadge(condition);
    },

    // Update badge kondisi cuaca
    updateWeatherBadge(condition) {
        const badge = document.getElementById('weatherCondition');
        const icon = badge.querySelector('i');
        
        // Reset classes
        badge.className = 'weather-badge';
        icon.className = 'fas';
        
        // Set classes berdasarkan kondisi
        switch(condition.toLowerCase()) {
            case 'clear':
                badge.classList.add('sunny');
                icon.classList.add('fa-sun');
                break;
            case 'clouds':
                badge.classList.add('cloudy');
                icon.classList.add('fa-cloud');
                break;
            case 'rain':
            case 'drizzle':
                badge.classList.add('rainy');
                icon.classList.add('fa-cloud-rain');
                break;
            case 'thunderstorm':
                badge.classList.add('stormy');
                icon.classList.add('fa-bolt');
                break;
            case 'snow':
                badge.classList.add('snowy');
                icon.classList.add('fa-snowflake');
                break;
            case 'mist':
            case 'fog':
            case 'haze':
                badge.classList.add('foggy');
                icon.classList.add('fa-smog');
                break;
            default:
                badge.classList.add('default');
                icon.classList.add('fa-cloud');
        }
    },

    // Update statistik cuaca
    updateWeatherStats(weatherData) {
        // Kelembaban
        document.getElementById('humidityValue').textContent = `${weatherData.main.humidity}%`;
        document.getElementById('humidityTrend').textContent = this.getHumidityTrend(weatherData.main.humidity);
        
        // Angin
        const windDisplay = this.formatWindSpeed(weatherData.wind.speed);
        document.getElementById('windSpeedValue').textContent = windDisplay;
        document.getElementById('windTrend').textContent = this.getWindTrend(weatherData.wind.speed);
        
        // Tekanan
        const pressure = weatherData.main.pressure;
        document.getElementById('pressureValue').textContent = `${pressure} hPa`;
        document.getElementById('pressureTrend').textContent = this.getPressureTrend(pressure);
        
        // Visibilitas
        const visibility = weatherData.visibility / 1000; // Convert to km
        document.getElementById('visibilityValue').textContent = 
            this.state.currentUnit === 'metric' ? `${visibility} km` : `${(visibility * 0.621).toFixed(1)} mi`;
        document.getElementById('visibilityTrend').textContent = this.getVisibilityTrend(visibility);
        
        // Metrik tambahan
        document.getElementById('uvIndex').textContent = this.getRandomUVIndex();
        document.getElementById('dewPoint').textContent = `${Math.round(weatherData.main.temp - ((100 - weatherData.main.humidity) / 5))}°`;
        document.getElementById('cloudCover').textContent = `${weatherData.clouds.all}%`;
    },

    // Update forecast
    updateForecast(forecastData) {
        const container = document.getElementById('forecastContainer');
        
        // Kelompokkan forecast per hari
        const dailyForecasts = this.groupForecastByDay(forecastData.list);
        
        const next5Days = Object.keys(dailyForecasts)
            .sort((a, b) => new Date(a) - new Date(b))
            .slice(0, 5);

        if (!next5Days.length) {
            container.innerHTML = '<div class="empty-forecast">Forecast data unavailable</div>';
            return;
        }
        
        container.innerHTML = next5Days.map(date => {
            const dayData = dailyForecasts[date];
            const dayName = new Date(date).toLocaleDateString('en-US', { weekday: 'short' });
            const dateStr = new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            
            const temps = dayData.map(item => item.main.temp);
            const maxTemp = Math.round(Math.max(...temps));
            const minTemp = Math.round(Math.min(...temps));
            const conditionSample = dayData[Math.floor(dayData.length / 2)];
            const condition = conditionSample.weather[0].main;
            const iconCode = conditionSample.weather[0].icon;
            const description = this.capitalize(conditionSample.weather[0].description);
            const avgHumidity = Math.round(dayData.reduce((sum, item) => sum + item.main.humidity, 0) / dayData.length);
            const avgWindSpeed = dayData.reduce((sum, item) => sum + item.wind.speed, 0) / dayData.length;
            const windDisplay = this.formatWindSpeed(avgWindSpeed);
            
            return `
                <div class="forecast-card">
                    <div class="forecast-date">
                        <div class="day-name">${dayName}</div>
                        <div class="date">${dateStr}</div>
                    </div>
                    <div class="forecast-icon">
                        <img src="https://openweathermap.org/img/wn/${iconCode}@2x.png" alt="${condition}" loading="lazy">
                    </div>
                    <div class="forecast-temp">
                        <span class="temp-max">H: ${maxTemp}°</span>
                        <span class="temp-min">L: ${minTemp}°</span>
                    </div>
                    <div class="forecast-condition">${condition}</div>
                    <div class="forecast-desc">${description}</div>
                    <div class="forecast-details">
                        <div class="detail-item">
                            <i class="fas fa-tint"></i>
                            <span>${avgHumidity}%</span>
                        </div>
                        <div class="detail-item">
                            <i class="fas fa-wind"></i>
                            <span>${windDisplay}</span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    },

    // Kelompokkan forecast berdasarkan hari
    groupForecastByDay(forecastList) {
        const grouped = {};
        
        forecastList.forEach(item => {
            const date = new Date(item.dt * 1000).toDateString();
            if (!grouped[date]) {
                grouped[date] = [];
            }
            grouped[date].push(item);
        });
        
        return grouped;
    },

    // Update info tambahan
    updateAdditionalInfo(weatherData) {
        // Sunrise & sunset
        const sunrise = new Date(weatherData.sys.sunrise * 1000);
        const sunset = new Date(weatherData.sys.sunset * 1000);
        
        document.getElementById('sunriseTime').textContent = sunrise.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        document.getElementById('sunsetTime').textContent = sunset.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        // Durasi siang dan malam
        const dayLength = (sunset - sunrise) / (1000 * 60 * 60);
        const nightLength = 24 - dayLength;
        
        document.getElementById('dayLength').textContent = `${dayLength.toFixed(1)}h daylight`;
        document.getElementById('nightLength').textContent = `${nightLength.toFixed(1)}h darkness`;
        
        // Kualitas udara (simulasi)
        const aqi = this.getRandomAQI();
        document.getElementById('airQuality').textContent = aqi.value;
        document.getElementById('aqiLevel').textContent = aqi.level;
        
        // Update class AQI card berdasarkan level
        const aqiCard = document.querySelector('.aqi');
        aqiCard.className = `info-card aqi ${aqi.level.toLowerCase().replace(' ', '-')}`;
    },

    // Helper functions untuk trends
    getHumidityTrend(humidity) {
        if (humidity < 30) return 'Very Dry';
        if (humidity < 50) return 'Comfortable';
        if (humidity < 70) return 'Moderate';
        return 'Humid';
    },

    getWindTrend(windSpeed) {
        const speedMs = this.state.currentUnit === 'metric'
            ? windSpeed
            : windSpeed / 2.237;
        if (speedMs < 3) return 'Calm';
        if (speedMs < 6) return 'Light Breeze';
        if (speedMs < 10) return 'Moderate';
        return 'Windy';
    },

    getPressureTrend(pressure) {
        if (pressure < 1000) return 'Low';
        if (pressure < 1020) return 'Normal';
        return 'High';
    },

    getVisibilityTrend(visibility) {
        if (visibility < 5) return 'Poor';
        if (visibility < 10) return 'Moderate';
        return 'Good';
    },

    getRandomUVIndex() {
        const uvValues = ['Low', 'Moderate', 'High', 'Very High', 'Extreme'];
        return uvValues[Math.floor(Math.random() * uvValues.length)];
    },

    getRandomAQI() {
        const aqiLevels = [
            { value: 'Good', level: 'Excellent' },
            { value: 'Moderate', level: 'Fair' },
            { value: 'Unhealthy', level: 'Poor' },
            { value: 'Very Unhealthy', level: 'Very Poor' }
        ];
        return aqiLevels[Math.floor(Math.random() * aqiLevels.length)];
    },

    // Tampilkan loading state
    showLoadingState() {
        document.getElementById('loadingState').style.display = 'flex';
        document.getElementById('weatherDisplay').style.display = 'none';
        document.getElementById('errorMessage').style.display = 'none';
        this.state.isLoading = true;
    },

    // Sembunyikan loading state
    hideLoadingState() {
        document.getElementById('loadingState').style.display = 'none';
        this.state.isLoading = false;
    },

    // Tampilkan error
    showError(message) {
        const errorEl = document.getElementById('errorMessage');
        errorEl.textContent = message;
        errorEl.style.display = 'block';
        
        document.getElementById('weatherDisplay').style.display = 'none';
        document.getElementById('loadingState').style.display = 'none';
        
        // Sembunyikan error setelah 5 detik
        setTimeout(() => {
            errorEl.style.display = 'none';
        }, 5000);
    },

    // Simpan ke localStorage
    saveToStorage() {
        const data = {
            unit: this.state.currentUnit,
            theme: this.state.currentTheme,
            favorites: this.state.favorites
        };
        localStorage.setItem('akeylaWeatherData', JSON.stringify(data));
    },

    // Muat dari localStorage
    loadFromStorage() {
        const saved = localStorage.getItem('akeylaWeatherData');
        if (saved) {
            const data = JSON.parse(saved);
            this.state.currentUnit = data.unit || 'metric';
            this.state.currentTheme = data.theme || 'light';
            this.state.favorites = data.favorites || [];
            
            // Update UI berdasarkan data yang disimpan
            this.updateUIFromStorage();
            return true;
        }
        return false;
    },

    // Update UI berdasarkan data yang disimpan
    updateUIFromStorage() {
        // Update unit toggle
        const unitText = document.getElementById('unitToggle').querySelector('.unit-text');
        unitText.textContent = this.state.currentUnit === 'metric' ? '°C' : '°F';
        
        // Update tema
        const app = document.querySelector('.app');
        const themeIcon = document.getElementById('themeToggle').querySelector('i');
        
        if (this.state.currentTheme === 'dark') {
            app.classList.remove('light-theme');
            app.classList.add('dark-theme');
            themeIcon.classList.remove('fa-moon');
            themeIcon.classList.add('fa-sun');
        } else {
            app.classList.remove('dark-theme');
            app.classList.add('light-theme');
            themeIcon.classList.remove('fa-sun');
            themeIcon.classList.add('fa-moon');
        }
        
        // Update favorites UI
        this.updateFavoritesUI();
    },

    addCurrentCityToFavorites() {
        if (!this.state.currentWeather) {
            this.showNotification('Search a city before adding to favorites');
            return;
        }
        const cityLabel = this.getCityLabel(this.state.currentWeather);
        this.addToFavorites(cityLabel);
    },

    removeCurrentCityFromFavorites() {
        if (!this.state.currentWeather) {
            this.showNotification('No selected city to remove from favorites');
            return;
        }
        const cityLabel = this.getCityLabel(this.state.currentWeather);
        this.removeFromFavorites(cityLabel);
    },

    // Update favorites count
    updateFavoritesCount() {
        const countEl = document.getElementById('favoritesCount');
        if (countEl) {
            countEl.textContent = `${this.state.favorites.length} locations`;
        }
    },

    updateFavoritesUI() {
        this.updateFavoritesCount();
        const container = document.getElementById('favoritesContainer');
        if (!container) return;

        if (!this.state.favorites.length) {
            container.innerHTML = `
                <div class="no-favorites">
                    <i class="fas fa-star"></i>
                    <p>No favorites yet</p>
                    <small>Search for a city and add it to your managed locations</small>
                </div>
            `;
            return;
        }

        container.innerHTML = this.state.favorites.map(city => {
            const safeLabel = this.escapeHtml(city);
            const encodedCity = encodeURIComponent(city);
            return `
                <button class="favorite-city" data-city="${encodedCity}">
                    <span class="favorite-label">${safeLabel}</span>
                    <span class="remove-favorite" title="Remove ${safeLabel}">
                        <i class="fas fa-times"></i>
                    </span>
                </button>
            `;
        }).join('');
    },

    updateFavoriteButtons(cityLabel) {
        if (!cityLabel) return;
        const addBtn = document.getElementById('addFavoriteBtn');
        const removeBtn = document.getElementById('removeFavoriteBtn');
        const isFavorite = this.state.favorites.includes(cityLabel);

        if (addBtn) {
            addBtn.disabled = isFavorite;
        }
        if (removeBtn) {
            removeBtn.disabled = !isFavorite;
        }
    },

    // Tambah ke favorites
    addToFavorites(city) {
        if (!this.state.favorites.includes(city)) {
            this.state.favorites.push(city);
            this.updateFavoritesUI();
            this.saveToStorage();
            this.showNotification(`Added ${city} to managed locations`);
            const currentCityLabel = this.state.currentWeather ? this.getCityLabel(this.state.currentWeather) : null;
            this.updateFavoriteButtons(currentCityLabel);
        } else {
            this.showNotification(`${city} already in managed locations`);
            const currentCityLabel = this.state.currentWeather ? this.getCityLabel(this.state.currentWeather) : null;
            this.updateFavoriteButtons(currentCityLabel);
        }
    },

    // Hapus dari favorites
    removeFromFavorites(city) {
        const index = this.state.favorites.indexOf(city);
        if (index > -1) {
            this.state.favorites.splice(index, 1);
            this.updateFavoritesUI();
            this.saveToStorage();
            this.showNotification(`Removed ${city} from managed locations`);
            const currentCityLabel = this.state.currentWeather ? this.getCityLabel(this.state.currentWeather) : null;
            this.updateFavoriteButtons(currentCityLabel);
        }
    },

    // Tampilkan notifikasi
    showNotification(message) {
        // Buat elemen notifikasi
        const notification = document.createElement('div');
        notification.className = 'notification';
        const safeMessage = this.escapeHtml(message);
        notification.innerHTML = `
            <i class="fas fa-check-circle"></i>
            <span>${safeMessage}</span>
        `;
        
        // Tambahkan ke body
        document.body.appendChild(notification);
        
        // Tampilkan
        setTimeout(() => {
            notification.classList.add('show');
        }, 100);
        
        // Sembunyikan setelah 3 detik
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }
};

// Inisialisasi aplikasi saat DOM siap
document.addEventListener('DOMContentLoaded', () => {
    weatherApp.init();
});

// Handle errors global
window.addEventListener('error', (e) => {
    console.error('Global error:', e.error);
});