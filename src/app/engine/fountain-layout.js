const PRESETS=Object.freeze({
 1:{name:'Одиночный шар',lowerMin:.05,lowerMax:2.3,lowerDefault:1.2,tiers:[]},
 7:{name:'1+3+3',lowerMin:.05,lowerMax:.85,lowerDefault:.55,tiers:[{key:'upper',count:3,radius:.18,phase:0},{key:'lower',count:3,radius:.18,phase:Math.PI/3}]},
 10:{name:'1+3+3+3',lowerMin:.05,lowerMax:.85,lowerDefault:.55,tiers:[{key:'upper',count:3,radius:.18,phase:0},{key:'middle',count:3,radius:.18,phase:Math.PI/3},{key:'lower',count:3,radius:.18,phase:0}]}, /* v66.4: 10 шаров — три тройки, каждая повёрнута на 60° */
 11:{name:'1+3+3+4',lowerMin:.05,lowerMax:.85,lowerDefault:.55,tiers:[{key:'upper',count:3,radius:.18,phase:0},{key:'middle',count:3,radius:.18,phase:Math.PI/3},{key:'lower',count:4,radius:.22,phase:Math.PI/4}]},
 13:{name:'1+3+4+5',lowerMin:.05,lowerMax:.85,lowerDefault:.55,tiers:[{key:'upper',count:3,radius:.18,phase:0},{key:'middle',count:4,radius:.22,phase:Math.PI/4},{key:'lower',count:5,radius:.265,phase:Math.PI/5}]},
 15:{name:'1+3+3+4+4',lowerMin:.05,lowerMax:.60,lowerDefault:.55,tiers:[{key:'crown',count:3,radius:.18,phase:0},{key:'upper',count:3,radius:.18,phase:Math.PI/3},{key:'middle',count:4,radius:.22,phase:Math.PI/4},{key:'lower',count:4,radius:.22,phase:0}]}
});
const TOP_LENGTH=.51,MIDDLE_LENGTH=.27,SIDE_LENGTH=.27,STAR_SIDE_LENGTH=.36,STAR_TOP_LENGTH=.58,LARGE_STAR_TOP_LENGTH=.64,MEDIUM_STAR_TOP_LENGTH=.61,MEDIUM_HEART_TOP_LENGTH=.56,LARGE_HEART_TOP_LENGTH=.59;
const FOUNTAIN_BASES=Object.freeze([23,25,30,45]);
const FOUNTAIN_RULES=Object.freeze({23:{top:[23,25,30,45,60,91.5],side:[23,25,30]},25:{top:[25,30,45,60,91.5],side:[23,25,30,45]},30:{top:[30,45,60,91.5],side:[23,25,30,45]},45:{top:[45,60,91.5],side:[23,25,30,45]}});
function defaultFountainProduct(base=30){return {kind:'latex',sizeCm:base,finish:'fashion'}}
function fountainProductAllowed(base,p,top){
 const product=p||defaultFountainProduct(),rule=FOUNTAIN_RULES[base];if(!rule)return false;
 if(product.kind==='latex')return rule[top?'top':'side'].includes(product.sizeCm);
 if(product.kind==='foilDigit')return top;
 return !!FOIL_SHAPES[product.kind]&&(top||product.sizeCm===FOIL_SHAPES[product.kind].sizeCm);
}
function inferFountainBase(products){
 const counts=new Map(FOUNTAIN_BASES.map(s=>[s,0]));for(const p of (products||[]).slice(1))if(p?.kind==='latex'&&counts.has(p.sizeCm))counts.set(p.sizeCm,counts.get(p.sizeCm)+1);
 return [...counts].sort((a,b)=>b[1]-a[1]||(a[0]===30?-1:b[0]===30?1:a[0]-b[0]))[0][0];
}
function fountainBodyMeasure(spec){
 const ref=productSpec(defaultFountainProduct());
 if(spec.kind==='latex'){const main=spec.parts.reduce((a,b)=>b.r>a.r?b:a);return {width:spec.sizeCm/100,heightScale:(spec.top-spec.tie)/(ref.top-ref.tie),center:main.y-spec.tie,radius:main.r}}
 return {width:(spec.width||spec.radius*2)*.82,heightScale:Math.max(.65,(spec.top-spec.tie)/(ref.top-ref.tie)),center:(spec.geometry.boundingBox.max.y+spec.geometry.boundingBox.min.y)/2-spec.tie,radius:Math.max(spec.width||spec.radius*2,spec.height||spec.radius*2)/2};
}
const COMPACT_FOUNTAIN_LENGTHS=Object.freeze({"30":{"7":{"top":0.52219,"side":{"upper":0.27,"lower":0.27},"links":{"upper":0.2989}},"11":{"top":0.52172,"side":{"upper":0.27,"middle":0.27,"lower":0.27},"links":{"middle":0.29047,"upper":0.29444}},"13":{"top":0.52078,"side":{"upper":0.27,"middle":0.27,"lower":0.27},"links":{"middle":0.28031,"upper":0.28844}},"15":{"top":0.52234,"side":{"crown":0.27,"upper":0.27,"middle":0.27,"lower":0.27},"links":{"middle":0.29708,"upper":0.28813,"crown":0.2952}},"10":{"top":0.5225,"side":{"upper":0.27,"middle":0.27,"lower":0.27},"links":{"middle":0.29844,"upper":0.29672}}},"23":{"7":{"top":0.4140029956695232,"side":{"upper":0.2146675477474383,"lower":0.19933421441410498},"links":{"upper":0.21466825260935543}},"11":{"top":0.4140029956695232,"side":{"upper":0.2146675477474383,"middle":0.2031675477474383,"lower":0.2070005329999273},"links":{"middle":0.22808491927602206,"upper":0.22233491927602209}},"13":{"top":0.4140029956695232,"side":{"upper":0.2146675477474383,"middle":0.19933386633326064,"lower":0.1993333915282901},"links":{"middle":0.21466825260935543,"upper":0.20700158594268878}},"15":{"top":0.4140029956695232,"side":{"crown":0.2146675477474383,"upper":0.20700088108077164,"middle":0.2070005329999273,"lower":0.1955005329999273},"links":{"middle":0.21466825260935543,"upper":0.2261682526093554,"crown":0.22233491927602209}},"10":{"top":0.40038,"side":{"upper":0.207,"middle":0.207,"lower":0.207},"links":{"middle":0.22778,"upper":0.22638}}},"25":{"7":{"top":0.458064076813047,"side":{"upper":0.24158748472580557,"lower":0.2249208180591389},"links":{"upper":0.23319078576376995}},"11":{"top":0.44973074347971365,"side":{"upper":0.23325415139247224,"middle":0.21658748472580558,"lower":0.2166187698107108},"links":{"middle":0.24569078576376996,"upper":0.23319078576376995}},"13":{"top":0.44973074347971365,"side":{"upper":0.23325415139247224,"middle":0.2166187698107108,"lower":0.21666143760784393},"links":{"middle":0.23319078576376995,"upper":0.22485745243043662}},"15":{"top":0.44973074347971365,"side":{"crown":0.23533748472580557,"upper":0.2249208180591389,"middle":0.2228687698107108,"lower":0.2166187698107108},"links":{"middle":0.24152411909710328,"upper":0.24569078576376996,"crown":0.24152411909710328}},"10":{"top":0.4352,"side":{"upper":0.22492,"middle":0.22492,"lower":0.22492},"links":{"middle":0.24783,"upper":0.24626}}},"45":{"7":{"top":0.712214823539055,"side":{"upper":0.3750578464166939,"lower":0.3263078464166938},"links":{"upper":0.34926078893244084}},"11":{"top":0.712214823539055,"side":{"upper":0.3750578464166939,"middle":0.36005784641669386,"lower":0.3421636496395209},"links":{"middle":0.37176078893244086,"upper":0.38676078893244087}},"13":{"top":0.730964823539055,"side":{"upper":0.3900578464166939,"middle":0.3721636496395209,"lower":0.38059094532815496},"links":{"middle":0.3942607889324409,"upper":0.37926078893244086}},"15":{"top":0.712214823539055,"side":{"crown":0.3750578464166939,"upper":0.3750578464166939,"middle":0.3646636496395209,"lower":0.3421636496395209},"links":{"middle":0.37926078893244086,"upper":0.38676078893244087,"crown":0.4017607889324409}},"10":{"top":0.70971,"side":{"upper":0.37506,"middle":0.37506,"lower":0.37506},"links":{"middle":0.40145,"upper":0.39989}}}});
// v66.3: правило студии для одноразмерных фонтанов — «шары яруса касаются друг друга (по кругу), ярусы касаются друг друга».
// Строка основы 30 подобрана в физике по каждой паре соседей в кольце: верхушка 51 → 52,1–52,2 см (на 51 она раздвигала
// первую тройку на ~4 см), отрезки между ярусами 27 → 28,0–29,9 см. У 23/25/45 правило выполнялось с прежними длинами.
// Фоновый расчёт (верхушка не как ярусы) ставит свои отрезки между ярусами — у 1+3+3+4 нижняя четвёрка висела на 3 см ниже
// среднего яруса. Если ярусы одноразмерные, отрезки берём из правила касаний (как у одноразмерного фонтана); длину ленты
// верхушки оставляем от расчёта. Если рассчитанный отрезок длиннее — стартуем с него и подтягиваем (tierPlacementLengths).
// Поправки ленты верхушки (м), подобранные в физике там, где формула промахивается (крупные звёзды, некоторые цифры).
// Ключ: основа:схема:вид:размер:цифра. Проверка всех 312 сочетаний — v66.4.
const TOP_LENGTH_FIX=Object.freeze({"30:7:foilStar:86:":-0.0112,"30:11:foilStar:86:":0.0066,"30:15:foilStar:86:":-0.0075,"23:7:foilStar:64:":-0.0084,"23:7:foilStar:86:":-0.0206,"23:13:foilDigit:102:0":0.0089,"23:15:foilStar:64:":-0.0052,"25:7:foilStar:86:":-0.0234,"25:7:foilDigit:102:1":0.0084,"25:11:foilStar:86:":-0.0042,"25:11:foilDigit:102:1":0.007,"25:13:foilDigit:102:1":0.007,"25:15:foilDigit:102:4":0.0108,"30:10:foilStar:86:":-0.008,"23:10:foilStar:64:":-0.0239,"23:10:foilStar:86:":-0.0206,"25:10:foilStar:86:":-0.0244,"25:10:foilDigit:102:1":0.007,"30:13:foilDigit:102:7":-0.0042,"25:15:foilStar:86:":-0.0047,"25:15:foilDigit:102:1":0.0061});
// v66.5: фольга на верхушке (звёзды, сердца, цифры) стоит НА ярусе, а не тонет в нём: лента длиннее, пока низ фигуры
// не окажется не глубже 4 см ниже верхушек шаров первого яруса — или пока до яруса не останется 3 см (не висит в воздухе).
// Подобрано в физике на всех 320 сочетаниях (база × фонтан × фигура); метры, добавляются к ленте верхушки.
const FOIL_SEAT_FIX=Object.freeze({"23:7:foilStar:42:":0.039,"23:7:foilStar:64:":0.062,"23:7:foilStar:86:":0.089,"23:7:foilHeart:37:":0.0425,"23:7:foilHeart:61:":0.0465,"23:7:foilHeart:75:":0.0499,"23:7:foilDigit:102:0":0.037,"23:7:foilDigit:102:1":0.039,"23:7:foilDigit:102:2":0.035,"23:7:foilDigit:102:3":0.041,"23:7:foilDigit:102:4":0.036,"23:7:foilDigit:102:5":0.036,"23:7:foilDigit:102:6":0.037,"23:7:foilDigit:102:7":0.044,"23:7:foilDigit:102:8":0.038,"23:7:foilDigit:102:9":0.036,"23:10:foilStar:42:":0.039,"23:10:foilStar:64:":0.063,"23:10:foilStar:86:":0.088,"23:10:foilHeart:37:":0.051,"23:10:foilHeart:61:":0.0465,"23:10:foilHeart:75:":0.0427,"23:10:foilDigit:102:0":0.038,"23:10:foilDigit:102:1":0.034,"23:10:foilDigit:102:2":0.035,"23:10:foilDigit:102:3":0.042,"23:10:foilDigit:102:4":0.035,"23:10:foilDigit:102:5":0.035,"23:10:foilDigit:102:6":0.037,"23:10:foilDigit:102:7":0.043,"23:10:foilDigit:102:8":0.037,"23:10:foilDigit:102:9":0.034,"23:11:foilStar:42:":0.039,"23:11:foilStar:64:":0.057,"23:11:foilStar:86:":0.086,"23:11:foilHeart:37:":0.051,"23:11:foilHeart:61:":0.0473,"23:11:foilHeart:75:":0.0435,"23:11:foilDigit:102:0":0.029,"23:11:foilDigit:102:1":0.034,"23:11:foilDigit:102:2":0.033,"23:11:foilDigit:102:3":0.041,"23:11:foilDigit:102:4":0.041,"23:11:foilDigit:102:5":0.036,"23:11:foilDigit:102:6":0.037,"23:11:foilDigit:102:7":0.043,"23:11:foilDigit:102:8":0.037,"23:11:foilDigit:102:9":0.031,"23:13:foilStar:42:":0.038,"23:13:foilStar:64:":0.062,"23:13:foilStar:86:":0.086,"23:13:foilHeart:37:":0.0613,"23:13:foilHeart:61:":0.056,"23:13:foilHeart:75:":0.057,"23:13:foilDigit:102:0":0.038,"23:13:foilDigit:102:1":0.031,"23:13:foilDigit:102:2":0.033,"23:13:foilDigit:102:3":0.042,"23:13:foilDigit:102:4":0.046,"23:13:foilDigit:102:5":0.037,"23:13:foilDigit:102:6":0.036,"23:13:foilDigit:102:7":0.044,"23:13:foilDigit:102:8":0.037,"23:13:foilDigit:102:9":0.036,"23:15:foilStar:42:":0.041,"23:15:foilStar:64:":0.055,"23:15:foilStar:86:":0.0713,"23:15:foilHeart:37:":0.07,"23:15:foilHeart:61:":0.048,"23:15:foilHeart:75:":0.0516,"23:15:foilDigit:102:0":0.033,"23:15:foilDigit:102:1":0.039,"23:15:foilDigit:102:2":0.033,"23:15:foilDigit:102:3":0.041,"23:15:foilDigit:102:4":0.035,"23:15:foilDigit:102:5":0.035,"23:15:foilDigit:102:6":0.036,"23:15:foilDigit:102:7":0.043,"23:15:foilDigit:102:8":0.036,"23:15:foilDigit:102:9":0.036,"25:7:foilStar:42:":0.043,"25:7:foilStar:64:":0.069,"25:7:foilStar:86:":0.09,"25:7:foilHeart:37:":0.0475,"25:7:foilHeart:61:":0.0444,"25:7:foilHeart:75:":0.0488,"25:7:foilDigit:102:0":0.045,"25:7:foilDigit:102:1":0.04,"25:7:foilDigit:102:2":0.04,"25:7:foilDigit:102:3":0.046,"25:7:foilDigit:102:4":0.046,"25:7:foilDigit:102:5":0.045,"25:7:foilDigit:102:6":0.045,"25:7:foilDigit:102:7":0.0455,"25:7:foilDigit:102:8":0.044,"25:7:foilDigit:102:9":0.035,"25:10:foilStar:42:":0.044,"25:10:foilStar:64:":0.068,"25:10:foilStar:86:":0.091,"25:10:foilHeart:37:":0.0475,"25:10:foilHeart:61:":0.0444,"25:10:foilHeart:75:":0.0413,"25:10:foilDigit:102:0":0.045,"25:10:foilDigit:102:1":0.042,"25:10:foilDigit:102:2":0.039,"25:10:foilDigit:102:3":0.046,"25:10:foilDigit:102:4":0.049,"25:10:foilDigit:102:5":0.045,"25:10:foilDigit:102:6":0.045,"25:10:foilDigit:102:7":0.051,"25:10:foilDigit:102:8":0.045,"25:10:foilDigit:102:9":0.039,"25:11:foilStar:42:":0.044,"25:11:foilStar:64:":0.069,"25:11:foilStar:86:":0.089,"25:11:foilHeart:37:":0.0585,"25:11:foilHeart:61:":0.045,"25:11:foilHeart:75:":0.0502,"25:11:foilDigit:102:0":0.044,"25:11:foilDigit:102:1":0.041,"25:11:foilDigit:102:2":0.039,"25:11:foilDigit:102:3":0.046,"25:11:foilDigit:102:4":0.048,"25:11:foilDigit:102:5":0.044,"25:11:foilDigit:102:6":0.044,"25:11:foilDigit:102:7":0.051,"25:11:foilDigit:102:8":0.044,"25:11:foilDigit:102:9":0.038,"25:13:foilStar:42:":0.043,"25:13:foilStar:64:":0.065,"25:13:foilStar:86:":0.088,"25:13:foilHeart:37:":0.0585,"25:13:foilHeart:61:":0.0648,"25:13:foilHeart:75:":0.0578,"25:13:foilDigit:102:0":0.044,"25:13:foilDigit:102:1":0.043,"25:13:foilDigit:102:2":0.039,"25:13:foilDigit:102:3":0.045,"25:13:foilDigit:102:4":0.05,"25:13:foilDigit:102:5":0.042,"25:13:foilDigit:102:6":0.0394,"25:13:foilDigit:102:7":0.052,"25:13:foilDigit:102:8":0.045,"25:13:foilDigit:102:9":0.038,"25:15:foilStar:42:":0.045,"25:15:foilStar:64:":0.069,"25:15:foilStar:86:":0.089,"25:15:foilHeart:37:":0.0488,"25:15:foilHeart:61:":0.0548,"25:15:foilHeart:75:":0.0502,"25:15:foilDigit:102:0":0.044,"25:15:foilDigit:102:1":0.042,"25:15:foilDigit:102:2":0.038,"25:15:foilDigit:102:3":0.047,"25:15:foilDigit:102:4":0.043,"25:15:foilDigit:102:5":0.044,"25:15:foilDigit:102:6":0.043,"25:15:foilDigit:102:7":0.052,"25:15:foilDigit:102:8":0.044,"25:15:foilDigit:102:9":0.039,"30:7:foilStar:42:":0.084,"30:7:foilStar:64:":0.074,"30:7:foilStar:86:":0.096,"30:7:foilHeart:37:":0.049,"30:7:foilHeart:61:":0.047,"30:7:foilHeart:75:":0.044,"30:7:foilDigit:102:0":0.063,"30:7:foilDigit:102:1":0.065,"30:7:foilDigit:102:2":0.054,"30:7:foilDigit:102:3":0.0569,"30:7:foilDigit:102:4":0.078,"30:7:foilDigit:102:5":0.061,"30:7:foilDigit:102:6":0.062,"30:7:foilDigit:102:7":0.054,"30:7:foilDigit:102:8":0.062,"30:7:foilDigit:102:9":0.063,"30:10:foilStar:42:":0.081,"30:10:foilStar:64:":0.074,"30:10:foilStar:86:":0.097,"30:10:foilHeart:37:":0.049,"30:10:foilHeart:61:":0.047,"30:10:foilHeart:75:":0.044,"30:10:foilDigit:102:0":0.061,"30:10:foilDigit:102:1":0.063,"30:10:foilDigit:102:2":0.053,"30:10:foilDigit:102:3":0.064,"30:10:foilDigit:102:4":0.077,"30:10:foilDigit:102:5":0.061,"30:10:foilDigit:102:6":0.061,"30:10:foilDigit:102:7":0.054,"30:10:foilDigit:102:8":0.062,"30:10:foilDigit:102:9":0.056,"30:11:foilStar:42:":0.082,"30:11:foilStar:64:":0.074,"30:11:foilStar:86:":0.097,"30:11:foilHeart:37:":0.0495,"30:11:foilHeart:61:":0.0475,"30:11:foilHeart:75:":0.0445,"30:11:foilDigit:102:0":0.061,"30:11:foilDigit:102:1":0.064,"30:11:foilDigit:102:2":0.052,"30:11:foilDigit:102:3":0.066,"30:11:foilDigit:102:4":0.076,"30:11:foilDigit:102:5":0.06,"30:11:foilDigit:102:6":0.061,"30:11:foilDigit:102:7":0.0548,"30:11:foilDigit:102:8":0.061,"30:11:foilDigit:102:9":0.061,"30:13:foilStar:42:":0.081,"30:13:foilStar:64:":0.071,"30:13:foilStar:86:":0.098,"30:13:foilHeart:37:":0.05,"30:13:foilHeart:61:":0.06,"30:13:foilHeart:75:":0.0668,"30:13:foilDigit:102:0":0.065,"30:13:foilDigit:102:1":0.065,"30:13:foilDigit:102:2":0.055,"30:13:foilDigit:102:3":0.0578,"30:13:foilDigit:102:4":0.077,"30:13:foilDigit:102:5":0.0534,"30:13:foilDigit:102:6":0.056,"30:13:foilDigit:102:7":0.06,"30:13:foilDigit:102:8":0.0473,"30:13:foilDigit:102:9":0.065,"30:15:foilStar:42:":0.082,"30:15:foilStar:64:":0.074,"30:15:foilStar:86:":0.098,"30:15:foilHeart:37:":0.05,"30:15:foilHeart:61:":0.048,"30:15:foilHeart:75:":0.0445,"30:15:foilDigit:102:0":0.062,"30:15:foilDigit:102:1":0.063,"30:15:foilDigit:102:2":0.055,"30:15:foilDigit:102:3":0.064,"30:15:foilDigit:102:4":0.076,"30:15:foilDigit:102:5":0.06,"30:15:foilDigit:102:6":0.06,"30:15:foilDigit:102:7":0.0555,"30:15:foilDigit:102:8":0.061,"30:15:foilDigit:102:9":0.0569,"45:7:foilStar:42:":0.114,"45:7:foilStar:64:":0.135,"45:7:foilStar:86:":0.118,"45:7:foilHeart:37:":0.0589,"45:7:foilHeart:61:":0.0559,"45:7:foilHeart:75:":0.0525,"45:7:foilDigit:102:0":0.0773,"45:7:foilDigit:102:1":0.0971,"45:7:foilDigit:102:2":0.099,"45:7:foilDigit:102:3":0.0694,"45:7:foilDigit:102:4":0.0967,"45:7:foilDigit:102:5":0.078,"45:7:foilDigit:102:6":0.078,"45:7:foilDigit:102:7":0.066,"45:7:foilDigit:102:8":0.078,"45:7:foilDigit:102:9":0.0706,"45:10:foilStar:42:":0.113,"45:10:foilStar:64:":0.133,"45:10:foilStar:86:":0.119,"45:10:foilHeart:37:":0.0585,"45:10:foilHeart:61:":0.0372,"45:10:foilHeart:75:":0.0525,"45:10:foilDigit:102:0":0.0773,"45:10:foilDigit:102:1":0.0971,"45:10:foilDigit:102:2":0.099,"45:10:foilDigit:102:3":0.07,"45:10:foilDigit:102:4":0.0967,"45:10:foilDigit:102:5":0.078,"45:10:foilDigit:102:6":0.0788,"45:10:foilDigit:102:7":0.066,"45:10:foilDigit:102:8":0.0788,"45:10:foilDigit:102:9":0.0706,"45:11:foilStar:42:":0.115,"45:11:foilStar:64:":0.131,"45:11:foilStar:86:":0.119,"45:11:foilHeart:37:":0.08,"45:11:foilHeart:61:":0.057,"45:11:foilHeart:75:":0.0532,"45:11:foilDigit:102:0":0.0892,"45:11:foilDigit:102:1":0.113,"45:11:foilDigit:102:2":0.098,"45:11:foilDigit:102:3":0.084,"45:11:foilDigit:102:4":0.112,"45:11:foilDigit:102:5":0.0773,"45:11:foilDigit:102:6":0.091,"45:11:foilDigit:102:7":0.0675,"45:11:foilDigit:102:8":0.0773,"45:11:foilDigit:102:9":0.0575,"45:13:foilStar:42:":0.119,"45:13:foilStar:64:":0.134,"45:13:foilStar:86:":0.119,"45:13:foilHeart:37:":0.06,"45:13:foilHeart:61:":0.0574,"45:13:foilHeart:75:":0.0536,"45:13:foilDigit:102:0":0.0535,"45:13:foilDigit:102:1":0.0848,"45:13:foilDigit:102:2":0.0866,"45:13:foilDigit:102:3":0.057,"45:13:foilDigit:102:4":0.0819,"45:13:foilDigit:102:5":0.053,"45:13:foilDigit:102:6":0.054,"45:13:foilDigit:102:7":0.0675,"45:13:foilDigit:102:8":0.054,"45:13:foilDigit:102:9":0.0731,"45:15:foilStar:42:":0.121,"45:15:foilStar:64:":0.133,"45:15:foilStar:86:":0.121,"45:15:foilHeart:37:":0.0815,"45:15:foilHeart:61:":0.0585,"45:15:foilHeart:75:":0.0725,"45:15:foilDigit:102:0":0.0901,"45:15:foilDigit:102:1":0.116,"45:15:foilDigit:102:2":0.097,"45:15:foilDigit:102:3":0.174,"45:15:foilDigit:102:4":0.0983,"45:15:foilDigit:102:5":0.0927,"45:15:foilDigit:102:6":0.053,"45:15:foilDigit:102:7":0.155,"45:15:foilDigit:102:8":0.159,"45:15:foilDigit:102:9":0.155});
const topFixKey=(base,type,p)=>[Number(base),Number(type),p?.kind||'latex',p?.sizeCm??'',p?.digit??''].join(':');
function applyTierContactRule(plan,base,type,products){
 if(!plan?.tierLengths||!products?.length||!products.slice(1).every(p=>(p?.kind||'latex')==='latex'&&(p?.sizeCm??30)===Number(base)))return plan;
 const uni=fountainLayout(base,type,Array.from({length:Number(type)},()=>defaultFountainProduct(base))),rule=uni.links,place={...(plan.tierPlacementLengths||{})};
 const links0=Object.keys(rule).reduce((a,k)=>a+(Number.isFinite(plan.tierLengths[k])?plan.tierLengths[k]:0),0),top0=plan.ribbonLengths?.[0];
 for(const [k,v] of Object.entries(rule)){const planned=plan.tierLengths[k];if(!Number.isFinite(planned))continue;if(planned>v+1e-6)place[k]=Math.max(place[k]??0,planned);plan.tierLengths[k]=v}
 plan.tierPlacementLengths=Object.keys(place).length?place:null;
 // ленты шаров ярусов — тоже как у одноразмерного (иначе нижний ярус вклинивается и расходится на 4–7 см).
 // Верхушка: расчёт ставит её точно в касание со своим первым ярусом; первый ярус и верхушка висят на одном узле, поэтому
 // сдвигаем её ленту на столько, на сколько поднялся/опустился первый ярус после замены лент (формула касания давала до 6 см ошибки).
 if(Array.isArray(plan.ribbonLengths)){const first=PRESETS[type].tiers[0],jp=plan.junctionPositions?.[first.key];let shift=0,n=0;
  for(let i=1;i<=first.count&&i<plan.ribbonLengths.length;i++){const p=plan.positions?.[i],Lw=plan.ribbonLengths[i],Lr=uni.lengths[i];if(!p||!jp||!Number.isFinite(Lw)||!Number.isFinite(Lr))continue;
   const h=Math.min(Math.hypot(p.x-jp.x,p.z-jp.z),Math.min(Lw,Lr)*.98);shift+=Math.sqrt(Lr*Lr-h*h)-Math.sqrt(Lw*Lw-h*h);n++}
  if(n&&Number.isFinite(plan.ribbonLengths[0])){const v=THREE.MathUtils.clamp(plan.ribbonLengths[0]+shift/n+(TOP_LENGTH_FIX[topFixKey(base,type,products[0])]||0)+(FOIL_SEAT_FIX[topFixKey(base,type,products[0])]||0),.12,1.5),planned=plan.ribbonLengths[0];if(planned>v+1e-6&&plan.positions?.[0])plan.positions[0]={...plan.positions[0],placementLength:Math.max(plan.positions[0].placementLength||0,planned)};plan.ribbonLengths[0]=v}
  for(let i=1;i<plan.ribbonLengths.length&&i<uni.lengths.length;i++){const planned=plan.ribbonLengths[i],v=uni.lengths[i];if(!Number.isFinite(planned)||!Number.isFinite(v))continue;
   if(planned>v+1e-6&&plan.positions?.[i])plan.positions[i]={...plan.positions[i],placementLength:Math.max(plan.positions[i].placementLength||0,planned)};plan.ribbonLengths[i]=v}}
 // v66.4: правило касаний делает фонтан выше (отрезки длиннее) — на столько же опускаем нижний отрезок над грузиком,
 // чтобы верхушка осталась там, где её поставил расчёт (иначе высокие сборки упирались в потолок, и он вдавливал верхушку в ярус)
 const links1=Object.keys(rule).reduce((a,k)=>a+(Number.isFinite(plan.tierLengths[k])?plan.tierLengths[k]:0),0),rise=(links1-links0)+(Number.isFinite(top0)&&Number.isFinite(plan.ribbonLengths?.[0])?plan.ribbonLengths[0]-top0:0);
 if(rise>.001&&Number.isFinite(plan.height)){const h=Math.max(PRESETS[type].lowerMin,plan.height-rise),drop=plan.height-h;plan.height=h;
  if(drop>0){if(Array.isArray(plan.positions))plan.positions=plan.positions.map(p=>p?{...p,y:p.y-drop}:p);if(plan.junctionPositions)plan.junctionPositions=Object.fromEntries(Object.entries(plan.junctionPositions).map(([k,p])=>[k,{...p,y:p.y-drop}]))}}
 return plan;
}
// v66.5: сочетания, которые выше комнаты (3 м) даже с минимальным нижним отрезком — верхушка упирается в потолок
// и раздвигает первый ярус. Проверка всех 390 сочетаний (v66.4). Ключ: основа:схема:вид:размер.
const FOUNTAIN_TOO_TALL=Object.freeze({'45:15:latex:91.5':'Не помещается под потолок 3 м'});
function fountainFitReason(base,type,product,top){if(!top)return null;const p=product||defaultFountainProduct(base);return FOUNTAIN_TOO_TALL[[Number(base),Number(type),p.kind||'latex',p.sizeCm].join(':')]||null}
function compactFountainParameters(base,type,products){
 const candidate=COMPACT_FOUNTAIN_LENGTHS[base]?.[type];
 return candidate&&products.length===Number(type)&&products.every(p=>(p?.kind||'latex')==='latex'&&(p?.sizeCm??30)===base)?candidate:null;
}
function applyCompactFountainLengths(base,type,products,layout){
 const params=compactFountainParameters(base,type,products);if(!params)return layout;
 layout.lengths[0]=params.top;let i=1;
 for(const tier of PRESETS[type].tiers)for(let j=0;j<tier.count;j++,i++){
  layout.lengths[i]=params.side[tier.key];
 }
 layout.links={...params.links};return layout;
}
function migrateCompactFountainSnapshot(s){
 // v66.3 (contactLayoutVersion 4): сохранённые фонтаны получают длины по правилу касаний — одноразмерные по таблице,
 // с другой верхушкой и одноразмерными ярусами — как в applyTierContactRule. Если прежняя длина больше — подтяжка.
 // v66.5 (5): фольга на верхушке поднята (FOIL_SEAT_FIX); сохранённые по правилу 4 получают только эту добавку.
 if(!s||s.schema!==4||s.contactLayoutVersion>=5)return s;
 const copy=structuredClone(s),from=Number(copy.contactLayoutVersion)||0;copy.contactLayoutVersion=5;
 for(const f of copy.fountains){
  if(f.mode||f.legacyLayout||!Array.isArray(f.products)||!f.products.length)continue;
  if(from>=4){const seat=FOIL_SEAT_FIX[topFixKey(f.baseSize,f.type,f.products[0])];
   if(!seat||!Array.isArray(f.ribbonLengths)||!Number.isFinite(f.ribbonLengths[0])||!f.products.slice(1).every(p=>(p?.kind||'latex')==='latex'&&(p?.sizeCm??30)===Number(f.baseSize)))continue;
   f.ribbonLengths[0]+=seat;
   // как в applyTierContactRule: фонтан выше на столько же — опускаем нижний отрезок, верхушка остаётся под потолком
   if(Number.isFinite(f.height)&&PRESETS[f.type]){const h=Math.max(PRESETS[f.type].lowerMin,f.height-seat),drop=f.height-h;f.height=h;
    if(drop>0){if(Array.isArray(f.positions))f.positions=f.positions.map(p=>p?{...p,y:p.y-drop}:p);if(f.junctionPositions)f.junctionPositions=Object.fromEntries(Object.entries(f.junctionPositions).map(([k,p])=>[k,{...p,y:p.y-drop}]))}}
   continue}
  const current=f.ribbonLengths?.slice();if(!current||!Array.isArray(f.positions))continue;
  const params=compactFountainParameters(f.baseSize,f.type,f.products);
  if(!params){const plan={tierLengths:{...f.tierLengths},ribbonLengths:current.slice(),positions:f.positions.map(p=>({...p})),tierPlacementLengths:f.tierPlacementLengths?{...f.tierPlacementLengths}:null,height:f.height,junctionPositions:f.junctionPositions?structuredClone(f.junctionPositions):null};
   if(applyTierContactRule(plan,f.baseSize,f.type,f.products)&&plan.ribbonLengths.some((v,i)=>v!==current[i])){f.tierLengths=plan.tierLengths;f.ribbonLengths=plan.ribbonLengths;f.positions=plan.positions;f.tierPlacementLengths=plan.tierPlacementLengths||{};if(Number.isFinite(plan.height))f.height=plan.height;if(plan.junctionPositions)f.junctionPositions=plan.junctionPositions}continue}
  f.ribbonLengths=[params.top,...PRESETS[f.type].tiers.flatMap(t=>Array(t.count).fill(params.side[t.key]))];
  f.positions=f.positions.map((position,i)=>{const point={...position},length=point.placementLength??current[i];delete point.placementLength;if(length>f.ribbonLengths[i])point.placementLength=length;return point});
  const currentLinks={...f.tierLengths,...f.tierPlacementLengths};f.tierLengths={...params.links};f.tierPlacementLengths={};
  for(const [key,length] of Object.entries(params.links))if(currentLinks[key]>length)f.tierPlacementLengths[key]=currentLinks[key];
 }
 return copy;
}

function fountainLayout(base,type,products){
 const preset=PRESETS[type],specs=products.map(productSpec),measures=specs.map(fountainBodyMeasure),lengths=[],relative=[],links={},tierData={};let cursor=1;
 for(const tier of preset.tiers){
  const ids=Array.from({length:tier.count},(_,i)=>cursor+i);cursor+=tier.count;
  const scale=Math.max(...ids.map(i=>measures[i].heightScale)),center=Math.max(...ids.map(i=>measures[i].center)),refUp=Math.sqrt(Math.max(0,SIDE_LENGTH**2-tier.radius**2));
  for(let j=0;j<ids.length;j++){
   const i=ids[j],m=measures[i],radius=tier.radius*m.width/.30,up=Math.max(.015,refUp*scale+center-m.center),extra=specs[i].kind==='foilStar'?(STAR_SIDE_LENGTH-SIDE_LENGTH)*scale:0;
   const length=Math.hypot(radius,up)+extra,angle=2*Math.PI*j/tier.count+tier.phase;
   lengths[i]=length;relative[i]={x:radius*Math.cos(angle),y:Math.sqrt(Math.max(.0001,length*length-radius*radius)),z:radius*Math.sin(angle)};
  }
  tierData[tier.key]={ids,scale};
 }
 const keys=preset.tiers.map(t=>t.key).reverse();for(let k=1;k<keys.length;k++)links[keys[k]]=MIDDLE_LENGTH*Math.max(tierData[keys[k]].scale,tierData[keys[k-1]].scale);
 const crown=tierData[preset.tiers[0].key],top=products[0],reference=fountainBodyMeasure(productSpec(defaultFountainProduct()));
 const contactLength=(topMeasure,ids=null)=>{
  if(!ids){const up=Math.sqrt(SIDE_LENGTH**2-preset.tiers[0].radius**2),rad=preset.tiers[0].radius;return up+reference.center+Math.sqrt(Math.max(0,(reference.radius+topMeasure.radius)**2-rad*rad))-topMeasure.center}
  return Math.max(...ids.map(i=>{const p=relative[i],m=measures[i],radius=Math.hypot(p.x,p.z);return p.y+m.center+Math.sqrt(Math.max(0,(m.radius+topMeasure.radius)**2-radius*radius))-topMeasure.center}));
 };
 const uniform=specs[0].kind==='latex'&&crown.ids.every(i=>specs[i].kind==='latex'&&specs[i].sizeCm===specs[0].sizeCm);
 const topLength=uniform?TOP_LENGTH*measures[0].heightScale:specs[0].kind==='latex'&&!isLargeTopProduct(top)?TOP_LENGTH+contactLength(measures[0],crown.ids)-contactLength(reference):topRibbonLength(top)+contactLength(measures[0],crown.ids)-contactLength(measures[0]);
 lengths[0]=THREE.MathUtils.clamp(topLength,.12,1.5);relative[0]={x:0,y:lengths[0],z:0};
 return applyCompactFountainLengths(base,type,products,{lengths,links,relative});
}
function fountainLowerMax(f,layout=f.layout,products=f.balloons.map(b=>b.product)){
 if(f.mode)return looseMaxLength(products[0],f.mode);if(Number.isFinite(layout?.packingRise))return Math.max(f.preset.lowerMin,Math.min(f.preset.lowerMax,ROOM_HEIGHT-.025-layout.packingRise));if(!layout)return f.preset.lowerMax;
 const s=productSpec(products[0]),rise=Object.values(layout.links).reduce((a,b)=>a+b,0),clearance=ROOM_HEIGHT-WEIGHT_ANCHOR_Y-rise-layout.lengths[0]+s.tie-s.top-.025;
 return Math.max(f.preset.lowerMin,Math.min(f.preset.lowerMax,clearance));
}
function setBalloonRopeLimit(b,length){
 if(typeof b.joint?.setLimits==='function')b.joint.setLimits(0,length);
 else{if(b.joint)world.removeImpulseJoint(b.joint,true);const j=getFountain(b.fountainId).junctions[b.junctionKey];b.joint=world.createImpulseJoint(RAPIER.JointData.rope(length,{x:b.tieX||0,y:b.tieY,z:0},{x:0,y:0,z:0}),b.body,j.body,true)}
}
function setTierRopeLimit(seg,length){
 if(typeof seg.joint?.setLimits==='function')seg.joint.setLimits(0,length);
 else{if(seg.joint)world.removeImpulseJoint(seg.joint,true);const f=getFountain(seg.fountainId),child=f.junctions[seg.toKey].body,parent=f.junctions[seg.fromKey].body;seg.joint=world.createImpulseJoint(RAPIER.JointData.rope(length,{x:0,y:0,z:0},{x:0,y:0,z:0}),child,parent,true)}
}
function updateFountainSolver(f){
 if(f.mode)return;const large=f.baseSize===45||f.balloons.some(b=>b.product?.kind==='latex'&&b.product.sizeCm===45),heavyTop=f.balloons[0]?.product?.kind==='latex'&&f.balloons[0].product.sizeCm===91.5,iterations=heavyTop?96:large?48:12;
 for(const j of Object.values(f.junctions))j.body.setAdditionalSolverIterations(iterations);
}
function applyFountainLayout(f,layout,changed=null){
 f.layout=layout;f.legacyLayout=false;
 for(let i=0;i<f.balloons.length;i++){
  const b=f.balloons[i],length=layout.lengths[i];if(b===changed)continue;
  if(b.length>length+.000001)b.placementTarget=length;
  else if(Math.abs(b.length-length)>.000001){b.length=length;setBalloonRopeLimit(b,length);b.ribbon.segmentLength=length/(b.ribbon.nodes.length-1);delete b.placementTarget}
  b.body.wakeUp();
 }
 for(const seg of f.segments)if(seg.fromKey!=='weight'&&Math.abs(seg.length-layout.links[seg.toKey])>.000001)seg.targetLength=layout.links[seg.toKey];
 f.targetHeight=Math.min(f.targetHeight,fountainLowerMax(f));updateFountainSolver(f);
 f.legacyRules=!f.balloons.every((b,i)=>fountainProductAllowed(f.baseSize,b.product,i===0));
}
function reelFountainLayouts(){
 for(const seg of segments){if(seg.targetLength===undefined)continue;const diff=seg.targetLength-seg.length;if(Math.abs(diff)<.000001){delete seg.targetLength;continue}
  seg.length+=Math.sign(diff)*Math.min(.002,Math.abs(diff));setTierRopeLimit(seg,seg.length);seg.ribbon.segmentLength=seg.length/(seg.ribbon.nodes.length-1);
 }
}
function initialFountainLayout(base,type,products,ribbonLengths=null,tierLengths=null){
 const layout=fountainLayout(base,type,products);
 if(ribbonLengths)layout.lengths=ribbonLengths.slice();if(tierLengths)layout.links={...tierLengths};
 return layout;
}
function validateFountainLayoutRecord(f,isNum){
 const count=Number(f.type),keys=PRESETS[f.type].tiers.map(t=>t.key),isLength=n=>isNum(n)&&n>=.01&&n<=1.5;
 if(f.baseSize!==undefined&&!FOUNTAIN_BASES.includes(f.baseSize))throw Error('Неизвестная база фонтана');
 if(f.ribbonLengths!==undefined&&(!Array.isArray(f.ribbonLengths)||f.ribbonLengths.length!==count||!f.ribbonLengths.every(isLength)))throw Error('Повреждены длины лент');
 for(const field of ['tierLengths','tierPlacementLengths'])if(f[field]!==undefined){if(!f[field]||typeof f[field]!=='object'||Array.isArray(f[field]))throw Error('Повреждены длины ярусов');for(const [key,length]of Object.entries(f[field]))if(!keys.includes(key)||!isLength(length))throw Error('Повреждены длины ярусов')}
 if(f.junctionPositions!==undefined){if(!f.junctionPositions||typeof f.junctionPositions!=='object')throw Error('Повреждены узлы');for(const [key,p]of Object.entries(f.junctionPositions))if(!keys.includes(key)||!p||![p.x,p.y,p.z].every(isNum)||Math.abs(p.x)>2.5||Math.abs(p.z)>2.5||p.y<0||p.y>ROOM_HEIGHT+.01)throw Error('Повреждены узлы')}
}
function migrateFountainBases(s){
 if(s.schema===4)return s;const copy=structuredClone(s);copy.schema=4;
 for(const f of copy.fountains){if(f.mode)continue;f.baseSize=inferFountainBase(f.products);f.legacyLayout=true;f.legacyRules=true;
  const products=f.products||Array(Number(f.type)).fill(null);f.ribbonLengths=products.map((p,i)=>i===0?topRibbonLength(p):p?.kind==='foilStar'?STAR_SIDE_LENGTH:SIDE_LENGTH);
  const keys=PRESETS[f.type].tiers.map(t=>t.key).reverse();f.tierLengths=Object.fromEntries(keys.slice(1).map(key=>[key,MIDDLE_LENGTH]));
 }
 return copy;
}

function topRibbonLength(product){return product?.kind==='foilHeart'?(product.sizeCm===61?MEDIUM_HEART_TOP_LENGTH:product.sizeCm===75?LARGE_HEART_TOP_LENGTH:TOP_LENGTH):product?.kind==='foilStar'?(product.sizeCm===64?MEDIUM_STAR_TOP_LENGTH:product.sizeCm===86?LARGE_STAR_TOP_LENGTH:STAR_TOP_LENGTH):product?.kind==='latex'&&product.sizeCm===60?.57:product?.kind==='latex'&&product.sizeCm===91.5?.586:TOP_LENGTH}
function balloonRibbonLength(b,product=b.product){if(b.placementMode)return b.length;const f=getFountain(b.fountainId),index=f?.balloons.indexOf(b);if(f?.layout&&index>=0)return f.layout.lengths[index];return b.fountainRole==='top'?topRibbonLength(product):product?.kind==='foilStar'?STAR_SIDE_LENGTH:SIDE_LENGTH}