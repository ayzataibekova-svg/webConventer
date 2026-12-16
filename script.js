
const API_URL = "https://open.er-api.com/v6/latest/USD";

const amount = document.querySelector("#amount");
const from = document.querySelector("#from");
const to = document.querySelector("#to");
const swap = document.querySelector("#swap");
const form = document.querySelector("#converter-form");

const result = document.querySelector("#result");
const rateInfo = document.querySelector("#rate-info");
const error = document.querySelector("#error");

const favoritesBox = document.querySelector("#favorites");
const addFavorite = document.querySelector("#add-favorite");

const compare = document.querySelector("#compare");
const compareBtn = document.querySelector("#compare-btn");
const comparison = document.querySelector("#comparison");

const historyBox = document.querySelector("#history");
const clearHistory = document.querySelector("#clear-history");

const chartFrom = document.querySelector("#chart-from");
const chartTo = document.querySelector("#chart-to");
const chart = document.querySelector("#chart");

let rates = {};

let favorites = JSON.parse(localStorage.getItem("favorites") || "[]");
let history = JSON.parse(localStorage.getItem("history") || "[]");

// Получение курсов валют

async function loadCurrencies(){
    try{
        const response = await fetch(API_URL);

        if(!response.ok){
            throw new Error("API error");
        }

        const data = await response.json();

        if(data.result !== "success"){
            throw new Error("Currency data unavailable");
        }

        rates = data.rates;

        const currencies = Object.keys(rates).sort();

        [from,to,compare,chartFrom,chartTo].forEach(select => {
            select.innerHTML = "";

            currencies.forEach(currency => {
                const option = document.createElement("option");
                option.value = currency;
                option.textContent = currency;
                select.appendChild(option);
            });
        });

        from.value = "USD";
        to.value = "KGS";
        chartFrom.value = "USD";
        chartTo.value = "EUR";

        renderFavorites();
        renderHistory();

    }catch(err){
        error.textContent = "Не удалось загрузить курсы валют.";
        console.log(err);
    }
}

// Конвертация валют

form.addEventListener("submit", function(e){
    e.preventDefault();

    const sum = Number(amount.value);
    const currencyFrom = from.value;
    const currencyTo = to.value;

    if(sum <= 0 || !rates[currencyFrom] || !rates[currencyTo]){
        error.textContent = "Введите правильную сумму.";
        return;
    }

    const converted = sum / rates[currencyFrom] * rates[currencyTo];
    const rate = rates[currencyTo] / rates[currencyFrom];

    result.textContent = converted.toFixed(2) + " " + currencyTo;

    rateInfo.textContent =
        "1 " + currencyFrom + " = " + rate.toFixed(4) + " " + currencyTo;

    error.textContent = "";

    saveHistory(sum,currencyFrom,converted,currencyTo);
});

// Поменять валюты местами

swap.addEventListener("click",function(){
    const temp = from.value;
    from.value = to.value;
    to.value = temp;
});

// Избранное

addFavorite.addEventListener("click",function(){
    const currency = from.value;

    if(!favorites.includes(currency)){
        favorites.push(currency);
        localStorage.setItem("favorites",JSON.stringify(favorites));
        renderFavorites();
    }
});

function renderFavorites(){
    favoritesBox.innerHTML = "";

    favorites.forEach(currency => {
        const div = document.createElement("div");
        div.className = "item";

        const name = document.createElement("span");
        name.textContent = currency;

        const btn = document.createElement("button");
        btn.textContent = "Remove";

        btn.addEventListener("click",function(){
            favorites = favorites.filter(item => item !== currency);
            localStorage.setItem("favorites",JSON.stringify(favorites));
            renderFavorites();
        });

        div.append(name,btn);
        favoritesBox.appendChild(div);
    });
}

// Сравнение валют

compareBtn.addEventListener("click",function(){
    comparison.innerHTML = "";

    const sum = Number(amount.value) || 1;

    Array.from(compare.selectedOptions).forEach(option => {
        const currency = option.value;

        const converted = sum / rates[from.value] * rates[currency];

        const div = document.createElement("div");
        div.className = "item";
        div.textContent = sum + " " + from.value + " = " +
            converted.toFixed(2) + " " + currency;

        comparison.appendChild(div);
    });
});

// История

function saveHistory(sum,currencyFrom,converted,currencyTo){
    history.unshift({
        sum:sum,
        from:currencyFrom,
        result:converted,
        to:currencyTo
    });

    history = history.slice(0,30);

    localStorage.setItem("history",JSON.stringify(history));

    renderHistory();
}

function renderHistory(){
    historyBox.innerHTML = "";

    history.forEach(item => {
        const div = document.createElement("div");
        div.className = "item";

        div.textContent =
            item.sum + " " + item.from + " = " +
            item.result.toFixed(2) + " " + item.to;

        historyBox.appendChild(div);
    });
}

clearHistory.addEventListener("click",function(){
    history = [];
    localStorage.setItem("history",JSON.stringify(history));
    renderHistory();
});

// График курса валют

async function loadChart(days){
    chart.innerHTML = "Loading...";

    try{
        const end = new Date();
        const start = new Date();

        start.setDate(end.getDate() - days);

        const formatDate = date => date.toISOString().split("T")[0];

        const url =
            `https://api.frankfurter.dev/v1/${formatDate(start)}..${formatDate(end)}?base=${chartFrom.value}&symbols=${chartTo.value}`;

        const response = await fetch(url);

        if(!response.ok){
            throw new Error("Chart error");
        }

        const data = await response.json();

        const values = Object.values(data.rates).map(item => {
            return item[chartTo.value];
        });

        chart.innerHTML = "";

        if(values.length === 0){
            chart.textContent = "No data";
            return;
        }

        const max = Math.max(...values);

        values.forEach(value => {
            const bar = document.createElement("div");
            bar.className = "bar";

            bar.style.height = (value / max * 100) + "%";
            bar.title = value.toFixed(4);

            chart.appendChild(bar);
        });

    }catch(err){
        chart.textContent = "Chart unavailable";
        console.log(err);
    }
}

// Выбор периода

document.querySelectorAll(".period button").forEach(button => {
    button.addEventListener("click",function(){
        loadChart(Number(this.dataset.days));
    });
});

// Обновление графика при смене валют

chartFrom.addEventListener("change",function(){
    loadChart(7);
});

chartTo.addEventListener("change",function(){
    loadChart(7);
});

// Запуск программы

loadCurrencies().then(() => {
    if(Object.keys(rates).length > 0){
        loadChart(7);
    }
});
