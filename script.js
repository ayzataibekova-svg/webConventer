
const from = document.querySelector("#from");
const to = document.querySelector("#to");
const amount = document.querySelector("#amount");
const form = document.querySelector("#converter-form");
const result = document.querySelector("#result");
const rateInfo = document.querySelector("#rate-info");
const error = document.querySelector("#error");

const favoritesBox = document.querySelector("#favorites");
const addFavorite = document.querySelector("#add-favorite");

const compare = document.querySelector("#compare");
const compareBtn = document.querySelector("#compare-btn");
const comparison = document.querySelector("#comparison");

const history = document.querySelector("#history");
const clearHistory = document.querySelector("#clear-history");

const chartFrom = document.querySelector("#chart-from");
const chartTo = document.querySelector("#chart-to");
const chart = document.querySelector("#chart");

let rates = {};

let favorites = JSON.parse(localStorage.getItem("favorites") || '["EUR"]');
let historyList = JSON.parse(localStorage.getItem("history") || "[]");

// Загрузка валют

async function loadCurrencies() {
    try {
        const response = await fetch("https://open.er-api.com/v6/latest/USD");
        const data = await response.json();

        if (data.result !== "success") {
            throw new Error("Не удалось загрузить валюты");
        }

        rates = data.rates;

        const currencies = Object.keys(rates);

        [from, to, compare, chartFrom, chartTo].forEach(select => {
            currencies.forEach(currency => {
                const option = document.createElement("option");
                option.value = currency;
                option.textContent = currency;
                select.appendChild(option);
            });
        });

        from.value = "USD";
        to.value = "EUR";
        chartFrom.value = "USD";
        chartTo.value = "EUR";

        renderFavorites();
        renderHistory();

    } catch (err) {
        error.textContent = "Ошибка загрузки валют. Проверьте интернет.";
        console.log(err);
    }
}

// Конвертация валют

form.addEventListener("submit", function(e) {
    e.preventDefault();

    const sum = Number(amount.value);
    const currencyFrom = from.value;
    const currencyTo = to.value;

    if (!sum || sum < 0) {
        error.textContent = "Введите правильную сумму";
        return;
    }

    error.textContent = "";

    const usd = sum / rates[currencyFrom];
    const converted = usd * rates[currencyTo];

    const rate = rates[currencyTo] / rates[currencyFrom];

    result.textContent = `${converted.toFixed(2)} ${currencyTo}`;

    rateInfo.textContent =
        `1 ${currencyFrom} = ${rate.toFixed(4)} ${currencyTo}`;

    const item = {
        sum: sum,
        from: currencyFrom,
        to: currencyTo,
        result: converted.toFixed(2)
    };

    historyList.unshift(item);
    historyList = historyList.slice(0, 10);

    localStorage.setItem("history", JSON.stringify(historyList));

    renderHistory();
});

// Поменять валюты местами

document.querySelector("#swap").addEventListener("click", function() {
    const oldFrom = from.value;
    from.value = to.value;
    to.value = oldFrom;
});

// Избранные валюты

function renderFavorites() {
    favoritesBox.innerHTML = "";

    favorites.forEach(currency => {
        const div = document.createElement("div");
        div.className = "item";

        div.innerHTML = `
            <span>${currency}</span>
            <button class="delete">×</button>
        `;

        div.querySelector(".delete").addEventListener("click", () => {
            favorites = favorites.filter(c => c !== currency);
            localStorage.setItem("favorites", JSON.stringify(favorites));
            renderFavorites();
        });

        favoritesBox.appendChild(div);
    });
}

addFavorite.addEventListener("click", function() {
    const currency = prompt("Введите валюту, например EUR:");

    if (currency && rates[currency.toUpperCase()]) {
        const code = currency.toUpperCase();

        if (!favorites.includes(code)) {
            favorites.push(code);
            localStorage.setItem("favorites", JSON.stringify(favorites));
            renderFavorites();
        }
    } else if (currency) {
        alert("Такой валюты нет!");
    }
});

// Сравнение валют

compareBtn.addEventListener("click", function() {
    comparison.innerHTML = "";

    const selected = Array.from(compare.selectedOptions);

    selected.forEach(option => {
        const currency = option.value;
        const value = rates[currency] / rates["USD"];

        const div = document.createElement("div");
        div.className = "item";
        div.textContent = `1 USD = ${value.toFixed(4)} ${currency}`;

        comparison.appendChild(div);
    });
});

// История

function renderHistory() {
    history.innerHTML = "";

    historyList.forEach(item => {
        const div = document.createElement("div");
        div.className = "item";

        div.textContent =
            `${item.sum} ${item.from} = ${item.result} ${item.to}`;

        history.appendChild(div);
    });
}

clearHistory.addEventListener("click", function() {
    historyList = [];
    localStorage.removeItem("history");
    renderHistory();
});

// График валют

async function loadChart(days) {
    chart.innerHTML = "Загрузка...";

    const currencyFrom = chartFrom.value;
    const currencyTo = chartTo.value;

    if (currencyFrom === currencyTo) {
        chart.innerHTML = "Выберите разные валюты";
        return;
    }

    try {
        const end = new Date();
        const start = new Date();
        start.setDate(end.getDate() - days);

        const formatDate = date => date.toISOString().split("T")[0];

        const url = `https://api.frankfurter.dev/v1/${formatDate(start)}..${formatDate(end)}?from=${currencyFrom}&to=${currencyTo}`;

        const response = await fetch(url);
        const data = await response.json();

        const values = Object.values(data.rates)
            .map(day => day[currencyTo]);

        if (!values.length) {
            chart.textContent = "Нет данных для графика";
            return;
        }

        const max = Math.max(...values);
        const min = Math.min(...values);

        chart.innerHTML = "";

        values.forEach(value => {
            const bar = document.createElement("div");
            bar.className = "bar";

            const height = max === min
                ? 100
                : 20 + ((value - min) / (max - min)) * 100;

            bar.style.height = height + "%";
            bar.title = value.toFixed(4);

            chart.appendChild(bar);
        });

    } catch (err) {
        chart.textContent = "Не удалось загрузить график";
    }
}

document.querySelectorAll(".period button").forEach(button => {
    button.addEventListener("click", function() {
        loadChart(Number(this.dataset.days));
    });
});

chartFrom.addEventListener("change", () => loadChart(7));
chartTo.addEventListener("change", () => loadChart(7));

// Запуск

loadCurrencies();
