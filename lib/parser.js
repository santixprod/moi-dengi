let LT='';
const RU=[['Каршеринг',/whoosh|вуш|яндекс\s?драйв|yandex\s?drive|делимобил|delimobil|ситидрайв|citydrive|youdrive|каршеринг|carsharing|anytime|getmancar/],
['Кредиты',/кредит|рассрочк|kaspi\s?red|loan|займ|погашени/],['Снятие',/снятие|снятии|банкомат|\batm\b|обналич|withdraw/],
['Такси',/такси|taxi|yandex[\s.]?go|яндекс[\s.]?go|яндекс\s?такси|indri?ver|индрайвер|\buber\b|uklon|\bbolt\b|ситимобил|citymobil|\bgett\b/],
['Еда',/magnum|магнум|\bsmall\b|смолл|galmart|галмарт|arbuz|арбуз|ramstore|korzinka|wolt|glovo|chocofood|яндекс\s?еда|delivery\s?club|dodo|додо|kfc|burger|бургер|mcdonald|макдон|starbucks|coffee|кофе|кафе|cafe|ресторан|restaurant|pizza|пицц|sushi|суши|столов|пекарн|bakery|продукт|супермаркет|supermarket|сільпо|silpo|(?:^|[^а-яa-z])атб(?![а-яa-z])|novus|новус|ашан|auchan|пятёрочка|пятерочка|магнит|перекрёсток|перекресток|(?:^|[^а-яa-z])лента(?![а-яa-z])|вкусвилл|азбука вкуса|дикси|шаурма|shawarma|doner|донер|subway|\bfood\b|(?:^|[^а-яa-z])еда(?![а-яa-z])|чайхан|рукавичка|varus|варус|(?:^|[^а-яa-z])фора(?![а-яa-z])/],
['Подписки',/netflix|spotify|youtube|apple\.com|itunes|icloud|google\s?(play|one)|яндекс\s?плюс|yandex\s?plus|okko|\bivi\b|кинопоиск|chatgpt|openai|claude|telegram\s?premium|подписк|subscription|patreon|adobe|github/],
['Связь',/beeline|билайн|kcell|activ\b|altel|tele2|теле2|(?:^|[^а-яa-z])мтс(?![а-яa-z])|\bmts\b|megafon|мегафон|киевстар|kyivstar|vodafone|lifecell|ростелеком|интернет|мобильн/],
['Здоровье',/аптек|pharm|europharma|sadykhan|клиник|clinic|стоматолог|dent|больниц|medical|медицин|laborat|invivo|olymp/],
['Развлечения',/кино|cinema|kinopark|chaplin|театр|steam|playstation|bowling|боулинг|concert|караоке|ticketon|afisha/],
['Транспорт',/onay|автобус|азс|helios|sinooil|petrol|fuel|заправк|парковк|parking|aviata|air astana|scat\b|flyarystan|ржд|аэрофлот|aeroflot|ryanair|wizz|укрзалізниця|railway|(?:^|[^а-яa-z])жд(?![а-яa-z])/],
['Жильё',/аренд|\brent\b|квартир|жкх|коммунал|энерго|водоканал|управляющ|осмс/],
['Покупки',/kaspi\s?(магазин|shop)|wildberries|ozon|aliexpress|amazon|lamoda|sulpak|technodom|mechta|мечта|rozetka|розетка|olx|zara|sportmaster|спортмастер|adidas|nike|ikea|fix\s?price|магазин|mall|shop|store/],
['Переводы',/перевод|transfer|p2p|на карту|с карты/]];
const mkey=n=>(n||'').toLowerCase().replace(/^(повернення коштів|повернення|возврат|refund|reversal|скасування)\s*[:\-]?\s*/,'').replace(/[\d*#№.,;:\-_/]/g,' ').replace(/\s+/g,' ').trim().split(' ').slice(0,2).join(' ');
async function pdfRows(f){await loadPdfJs();pdfjsLib.GlobalWorkerOptions.workerSrc='lib/pdf.worker.min.js';
 const pdf=await pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise,out=[];
 for(let p=1;p<=pdf.numPages;p++){const it=(await(await pdf.getPage(p)).getTextContent()).items.filter(i=>i.str.trim()).map(i=>({x:i.transform[4],y:i.transform[5],s:i.str.trim()})).sort((a,b)=>b.y-a.y||a.x-b.x);let ln=[],y0=0;
  const fl2=()=>{if(ln.length)out.push(ln.sort((a,b)=>a.x-b.x).reduce((t,i,k,a)=>k?t+((/^[,.](\d{1,2}(?!\d))?$/.test(i.s)||/\d[,.]$/.test(a[k-1].s))?'':' ')+i.s:i.s,''));ln=[]};
  it.forEach(i=>{if(ln.length&&Math.abs(y0-i.y)>3)fl2();if(!ln.length)y0=i.y;ln.push(i)});fl2()}LT=out.join('\n');return stRows(out)}
const DR=/^\s*(?:(\d{2})[.\/](\d{2})[.\/](\d{4}|\d{2})|(\d{4})-(\d{2})-(\d{2}))/,NU='(\\d{1,3}(?:[\\s\\u00a0]\\d{3})+(?:[.,]\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)',CUR='(?:₸|₽|₴|грн|тг|тенге|руб|KZT|RUB|UAH|\\$|€)',
SK=/страниц|итого|всего|остаток|доступно|период|выписк|баланс|bank|банк|^\s*дата(?=\s)|сумма\s+операц|пополнени[яе]\s*[+\-−–]|покупки\s*[+\-−–]|переводы\s*[+\-−–]|снятия\s*[+\-−–]|разное\s*[+\-−–]|iban|иин|номер/i,
OPW=/^(покупка|перевод|пополнение|снятие|разное|оплата|возврат|зачисление|списание|платеж|платёж)(?=\s|$)/i,INW=/пополн|зачисл|поступл|возврат|кэшб|кешб|cashback|получ|входящ|поповн|зарахув|надход|повернен|отрим|вхідн|refund|credit|переказ від|перевод от/i,pn=s=>{s=String(s).replace(/[\s\u00a0]/g,'');const a=s.lastIndexOf(','),b=s.lastIndexOf('.'),p=Math.max(a,b);if(p>=0){const f=s.slice(p+1);s=(f.length==3&&(a<0||b<0)&&/^-?[1-9]\d{0,2}([.,]\d{3})+$/.test(s))?s.replace(/[.,]/g,''):s.slice(0,p).replace(/[.,]/g,'')+'.'+f}return parseFloat(s)};
const RX=(p,f)=>{try{return new RegExp(p,f)}catch(e){return new RegExp(p.replace(/\(\?<[!=][^()]*\)/g,''),f)}},RXA=RX(String.raw`(?<!\d[.\/]\d{2,4})(\d)[ \u00a0]+(\d{2})(?=\s*(?:₸|тг|тенге|KZT|₴|грн|UAH))`,'g'),RXB=RX(String.raw`(?:^|\s)([+\-−–])?\s*((?<![\d.,:/])\d{1,3}(?:[\s\u00a0]\d{3})*[.,]\d{2}(?![\d]|[.,/]\d)|(?<![\d.,:/])\d+[.,]\d{2}(?![\d]|[.,/]\d))`),RXC=RX(String.raw`(?<![\d.,:/])[+\-−–]?\d{1,3}(?:[\s\u00a0]\d{3})*[.,]\d{2}(?![\d]|[.,/]\d)|(?<![\d.,:/])[+\-−–]?\d+[.,]\d{2}(?![\d]|[.,/]\d)`,'g');
const fixDec=l=>l.replace(/(\d)\s*([,.])\s+(\d{2})(?!\d)/g,'$1$2$3').replace(RXA,'$1,$2');
function stRows(ls){const r=[];ls.forEach(l=>{l=fixDec(l);l=l.replace(/^["'\s]+/,'');if(r.bal==null&&!/начал/i.test(l)&&!DR.test(l)){const b=l.replace(/\d{2}[.\/]\d{2}[.\/]\d{2,4}/g,' ').match(new RegExp('(?:доступно|остаток|баланс|на конец|сальдо)[^\\d]*'+NU+'\\s*'+CUR,'i'));if(b)r.bal=pn(b[1])}const m=l.match(DR);
 if(!m){const p=r[r.length-1];if(p&&!SK.test(l)&&!new RegExp(NU+'\\s*'+CUR).test(l)&&p.note.length<70&&l.trim().length>1)p.note=(p.note+' '+l.trim()).slice(0,70);return}
 const d=m[4]?`${m[4]}-${m[5]}-${m[6]}`:`${m[3].length==2?'20'+m[3]:m[3]}-${m[2]}-${m[1]}`,rest=l.slice(m[0].length);
 if(/^\s*[-–—]\s*\d{2}[.\/]\d{2}[.\/]\d{2,4}/.test(rest))return;
 let a=rest.match(new RegExp('(?:^|[\\s;"])([+\\-−–])\\s*'+NU)),sg,v;
 if(a){sg=a[1];v=pn(a[2])}else if(a=rest.match(new RegExp(NU+'\\s*'+CUR,'i')))v=pn(a[1]);
 else if(l.includes(';')){const c=l.split(';').map(s=>s.replace(/"/g,'').trim()).slice(1).find(s=>/^[+\-−–]?\s*[\d\s.,]+$/.test(s)&&/\d/.test(s));if(c){const q=c.match(/^([+\-−–])?\s*(.+)$/);a=[c];sg=q[1];v=pn(q[2])}}
 if(!a){const q=rest.match(RXB);if(q){a=q;sg=q[1];v=pn(q[2])}}
 if(!a||!v||!isFinite(v))return;let t=rest.replace(a[0],' ').replace(/[₸₽₴$€;"]/g,' ').replace(/\s+/g,' ').trim();const ow=t.match(OPW),op=ow?ow[1]:'',note=((ow?t.slice(ow[0].length):t).trim()||op);
 const kwi=INW.test(op+' '+note),inn=sg?sg=='+':kwi,tm=(rest.match(/^\s*(\d{1,2}:\d{2}(?::\d{2})?)/)||[])[1]||'',nums=[...l.matchAll(RXC)].map(m=>pn(m[0].replace(/[−–]/g,'-')));r.push({date:d,tm,amt:inn?v:-v,op,note:note.replace(/^\d{1,2}:\d{2}(?::\d{2})?\s*/,'').slice(0,70),sg:!!sg,kw:!sg&&kwi,nums})});return r}
