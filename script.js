
const API_URL="https://open.er-api.com/v6/latest/USD";

const amountInput=document.getElementById("amount");
const fromSelect=document.getElementById("from");
const toSelect=document.getElementById("to");
const form=document.getElementById("converter-form");
const resultEl=document.getElementById("result");
const rateInfoEl=document.getElementById("rate-info");
const errorEl=document.getElementById("error");
const swapBtn=document.getElementById("swap");

let rates={};
let currencies=[];

// Загрузка валют
async function loadCurrencies(){
    try{
        const res=await fetch(API_URL);
        const data=await res.json();

        if(data.result!=="success") throw new Error();

        rates=data.rates;
        currencies=Object.keys(rates).sort();

        [fromSelect,toSelect,document.getElementById("chart-from"),document.getElementById("chart-to"),document.getElementById("compare")].forEach((select)=>{
            fillSelect(select,currencies);
        });

        fromSelect.value="USD";
        toSelect.value="EUR";
        document.getElementById("chart-from").value="USD";
        document.getElementById("chart-to").value="EUR";

        showFavorites();
        showHistory();
    }catch(e){
        showError("Не удалось загрузить валюты");
    }
}

function fillSelect(select,list){
    select.innerHTML="";
    list.forEach(code=>{
        const opt=document.createElement("option");
        opt.value=code;
        opt.textContent=code;
        select.appendChild(opt);
    });
}

// Конвертация
async function convertCurrency(amount,from,to){
    const res=await fetch(API_URL);
    const data=await res.json();

    if(data.result!=="success") throw new Error();

    const rates=data.rates;
    if(!rates[from]||!rates[to]) throw new Error();

    const rate=rates[to]/rates[from];

    return{
        result:amount*rate,
        rate,
        date:data.time_last_update_utc
    };
}

form.addEventListener("submit",async e=>{
    e.preventDefault();
    clearError();

    const amount=Number(amountInput.value);
    const from=fromSelect.value;
    const to=toSelect.value;

    if(!amount||amount<=0){
        showError("Введите сумму больше 0");
        return;
    }

    if(from===to){
        showError("Выберите разные валюты");
        return;
    }

    resultEl.textContent="Загрузка...";

    try{
        const {result,rate,date}=await convertCurrency(amount,from,to);

        resultEl.textContent=`${amount.toFixed(2)} ${from} = ${result.toFixed(2)} ${to}`;
        rateInfoEl.textContent=`1 ${from} = ${rate.toFixed(4)} ${to}`;

        let history=JSON.parse(localStorage.getItem("history"))||[];
        history.unshift(`${amount} ${from} = ${result.toFixed(2)} ${to}`);
        localStorage.setItem("history",JSON.stringify(history.slice(0,10)));

        showHistory();
    }catch(e){
        showError("Ошибка загрузки курса");
        resultEl.textContent="";
    }
});

// Обмен валют
swapBtn.addEventListener("click",()=>{
    const temp=fromSelect.value;
    fromSelect.value=toSelect.value;
    toSelect.value=temp;
});

// Избранное
document.getElementById("add-favorite").addEventListener("click",()=>{
    const code=toSelect.value;
    let favorites=JSON.parse(localStorage.getItem("favorites"))||[];

    if(!favorites.includes(code)){
        favorites.push(code);
        localStorage.setItem("favorites",JSON.stringify(favorites));
    }

    showFavorites();
});

function showFavorites(){
    const favorites=JSON.parse(localStorage.getItem("favorites"))||[];
    document.getElementById("favorites").innerHTML="";

    favorites.forEach(code=>{
        const div=document.createElement("div");
        div.className="item";
        div.textContent=code;

        const btn=document.createElement("button");
        btn.textContent="×";
        btn.onclick=()=>{
            favorites.splice(favorites.indexOf(code),1);
            localStorage.setItem("favorites",JSON.stringify(favorites));
            showFavorites();
        };

        div.appendChild(btn);
        document.getElementById("favorites").appendChild(div);
    });
}

// Сравнение валют
document.getElementById("compare-btn").addEventListener("click",async()=>{
    const selected=[...document.getElementById("compare").selectedOptions].map(o=>o.value);
    const amount=Number(amountInput.value)||1;
    const from=fromSelect.value;
    const box=document.getElementById("comparison");

    box.innerHTML="Загрузка...";

    try{
        const res=await fetch(API_URL);
        const data=await res.json();

        if(data.result!=="success") throw new Error();

        box.innerHTML="";

        selected.forEach(code=>{
            const value=amount*data.rates[code]/data.rates[from];
            const div=document.createElement("div");
            div.className="item";
            div.textContent=`${code} — ${value.toFixed(2)}`;
            box.appendChild(div);
        });
    }catch(e){
        box.textContent="Ошибка загрузки";
    }
});

// История
function showHistory(){
    const history=JSON.parse(localStorage.getItem("history"))||[];
    const box=document.getElementById("history");
    box.innerHTML="";

    history.forEach(item=>{
        const div=document.createElement("div");
        div.className="item";
        div.textContent=item;
        box.appendChild(div);
    });
}

document.getElementById("clear-history").addEventListener("click",()=>{
    localStorage.removeItem("history");
    showHistory();
});

// График курса за 7 или 30 дней
async function showChart(days){
    const from=document.getElementById("chart-from").value;
    const to=document.getElementById("chart-to").value;
    const box=document.getElementById("chart");

    if(from===to){
        box.textContent="Выберите разные валюты";
        return;
    }

    box.textContent="Загрузка...";

    try{
        const end=new Date();
        const start=new Date();
        start.setDate(end.getDate()-days);

        const format=d=>d.toISOString().split("T")[0];

        const url=`https://api.frankfurter.dev/v1/${format(start)}..${format(end)}?base=${from}&symbols=${to}`;

        const res=await fetch(url);
        const data=await res.json();

        const values=Object.values(data.rates).map(item=>item[to]);
        const max=Math.max(...values);
        const min=Math.min(...values);

        box.innerHTML="";

        values.forEach(value=>{
            const bar=document.createElement("div");
            bar.className="bar";
            bar.style.height=`${20+(value-min)/(max-min||1)*110}px`;
            bar.title=value.toFixed(4);
            box.appendChild(bar);
        });
    }catch(e){
        box.textContent="График недоступен";
    }
}

document.querySelectorAll(".period button").forEach(btn=>{
    btn.addEventListener("click",()=>{
        showChart(Number(btn.dataset.days));
    });
});

document.getElementById("chart-from").addEventListener("change",()=>showChart(7));
document.getElementById("chart-to").addEventListener("change",()=>showChart(7));

function showError(msg){
    errorEl.textContent=msg;
    errorEl.classList.remove("hidden");
}

function clearError(){
    errorEl.classList.add("hidden");
    errorEl.textContent="";
}
// Синий при очистке истории
document.getElementById("clear-history").addEventListener("click",()=>{
    document.body.style.backgroundColor="blue";
});

// Желтый при добавлении валюты
document.getElementById("add-favorite").addEventListener("click",()=>{
    document.body.style.backgroundColor="yellow";
});

// Красные квадраты при вводе 1 или 100
const squares=document.querySelectorAll(".color-square");

amountInput.addEventListener("input",()=>{
    if(amountInput.value==="1"||amountInput.value==="67"){
        squares.forEach(square=>square.style.backgroundColor="lightcoral");
    }else{
        squares.forEach(square=>square.style.backgroundColor="white");
    }
});
loadCurrencies();
