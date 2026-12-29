'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 if(location.protocol==='https:') document.querySelectorAll('a[href^="docs/"]').forEach(a=>{a.textContent=a.href;});
 const D=window.STUDY;
 const env=$('env'), turn=$('turn'), chart=$('chart');
 const group=(attr,cb)=>{
   const keys=Array.from(document.querySelectorAll('[data-'+attr+']'));
   keys.forEach(b=>b.addEventListener('click',()=>{
     keys.forEach(k=>k.setAttribute('aria-pressed',String(k===b)));
     cb(b.dataset[attr]);
   }));
 };
 const fill=el=>el.style.setProperty('--pos',100*(el.valueAsNumber-Number(el.min))/(Number(el.max)-Number(el.min))+'%');
 let variant='retention';
 function draw(){
   const r=D.games[env.value][variant],i=turn.valueAsNumber-1;
   const before=r.base[i].toFixed(2),after=r.adjusted[i].toFixed(2);
   $('turnLabel').textContent='第 '+(i+1)+' 回合';
   $('oldPower').textContent='调整前 '+before;
   $('newPower').textContent='调整后 '+after;
   fill(turn);
   const text='第 '+(i+1)+' 回合，战力 P90 从 '+before+' 变为 '+after;
   turn.setAttribute('aria-valuetext',text);
   const w=chart.clientWidth,h=Math.max(178,Math.min(292,Math.round(w*.456)));
   if(!w)return;
   const x=n=>36+(w-50)*n/11, y=n=>h-27-(h-44)*n/223;
   const path=arr=>arr.map((v,j)=>x(j)+','+y(v)).join(' ');
   const poly=(arr,col,dashed)=>'<polyline points="'+path(arr)+'" fill="none" stroke="'+col+'" stroke-width="2.6" stroke-linejoin="round" '+(dashed?'stroke-dasharray="6 5"':'')+'/><circle cx="'+x(i)+'" cy="'+y(arr[i])+'" r="4.8" fill="'+col+'" stroke="#122a27" stroke-width="1.7"/>';
   let svg='<svg width="'+w+'" height="'+h+'" role="img" aria-label="'+text+'">';
   for(let k=0;k<=200;k+=50)svg+='<path d="M36 '+y(k)+' H'+(w-14)+'" stroke="#cdece61c"/><text x="27" text-anchor="end" y="'+(y(k)+4)+'">'+k+'</text>';
   for(let j=0;j<12;j++)if(w>=370||[0,3,5,7,9,11].includes(j))svg+='<text x="'+x(j)+'" text-anchor="middle" y="'+(h-5)+'">'+(j+1)+'</text>';
   svg+='<polygon fill="#eac48322" points="'+path(r.base)+' '+path(r.adjusted).split(' ').reverse().join(' ')+'"/><path d="M'+x(i)+' 14 V'+(h-27)+'" stroke="#edf5de77" stroke-dasharray="3 4"/>';
   chart.innerHTML=svg+poly(r.base,'#92c7b7',true)+poly(r.adjusted,'#f1c47b',false)+'</svg>';
 }
 function update(){
   const r=D.games[env.value][variant];
   $('variantTitle').textContent=({retention:'熔岩增益留存率 20%',blue:'蓝调成长系数 0.07',cast:'沙锤施法倍率 1.50'})[variant];
   function value(id,n,unit,pass,d=2){
     $(id).innerHTML=(n===0?'0':n.toFixed(d).replace('-','−'))+'<span>'+unit+'</span>';
     $(id).classList.toggle('fail',!pass);
   }
   value('early',r.early,'个百分点',r.low>=-1,3);
   value('late',r.late,'%',r.late<=-5);
   value('branch',r.branch,'个百分点',r.branch>=-.5);
   $('verdict').innerHTML=(r.passed?'<b>三项通过</b>保留前期爆发，同时降低后期上限。':'<b class="fail">未通过</b>不带熔岩潜伏者的阵容也受到削弱，胜率降幅超出预期。')+' 第 4 回合胜率差的置信区间下界为 '+r.low.toFixed(2).replace('-','−')+' 个百分点。';
   draw();
 }
 function scrub(e){
   const box=chart.getBoundingClientRect();
   turn.value=1+Math.round(11*Math.min(1,Math.max(0,(e.clientX-box.left-36)/(box.width-50))));
   draw();
 }
 chart.addEventListener('pointerdown',e=>{chart.setPointerCapture(e.pointerId);scrub(e)});
 chart.addEventListener('pointermove',e=>{if(e.buttons===1&&chart.hasPointerCapture(e.pointerId))scrub(e)});
 turn.addEventListener('input',draw);
 env.addEventListener('change',update);
 group('variant',v=>{variant=v;update()});
 update();
 const z=D.sampling;
 $('precision').innerHTML=[['独立抽样',z.independent_rms_se_pp],['配对抽样',z.pair_rms_se_pp]].map(([name,v])=>'<p>'+name+'<b>'+v.toFixed(4)+' 个百分点</b></p><i style="width:'+100*v/z.independent_rms_se_pp+'%"></i>').join('')+'<strong>配对模拟的标准误约为独立抽样的 '+(100*z.ratio_of_se).toFixed(1)+'%</strong>';
 const control=$('kingControl');
 let mode='hits';
 function damage(){
   fill(control);
   const n=control.valueAsNumber,clock=mode==='time';
   const shown=clock?(n/10).toFixed(1)+' 秒':n+' 次';
   $('kingValue').textContent=shown; control.setAttribute('aria-valuetext',shown);
   const a=clock?Math.floor(n/15)+1:n,b=clock?Math.floor(n/14)+1:n;
   const old=563+384*a,cur=419+419*b;
   for(const [prefix,hits,total] of [['pre',a,old],['post',b,cur]]){
     $(prefix+'Hits').textContent='普攻 '+hits+' 次';
     $(prefix+'Tower').textContent=total.toLocaleString('zh-CN');
     $(prefix+'Bar').style.width=100*total/Math.max(old,cur)+'%';
   }
   $('kingResult').textContent='新版比旧版'+(cur>old?'多':'少')+'打 '+Math.abs(cur-old)+' 点伤害。'+(b>a?'新版在这段时间内多命中了一刀。':'两版普攻命中次数相同。');
 }
 function reset(){
   const clock=mode==='time';
   $('kingLabel').textContent=clock?'首刀后经过':'普攻次数';
   control.max=clock?'100':'8';control.value=clock?'43':'5';damage();
 }
 group('king',v=>{mode=v;reset()});
 control.addEventListener('input',damage);
 $('resetKing').addEventListener('click',reset);
 reset();
 const period=$('period');
 let frame=0;
 const blades=[['fast',[0,194,421,623]],['slow',[0,2572,2714,2942]]];
 for(const [id,times] of blades)$(id+'Line').innerHTML='<i></i>'+times.map(t=>'<span style="left:'+t/30+'%"></span>').join('');
 function hits(){
   fill(period);
   const ms=period.valueAsNumber;
   $('timeOut').textContent=(ms/1000).toFixed(3)+' 秒';
   const sums=blades.map(([id,times])=>{
     const n=times.filter(t=>t<=ms).length;
     $(id+'Count').textContent='命中 '+n+' 刀';
     $(id+'Total').textContent=(n*61.6).toFixed(1);
     $(id+'Line').querySelector('i').style.width=ms/30+'%';
     $(id+'Line').querySelectorAll('span').forEach((el,j)=>el.classList.toggle('lit',j<n));
     return n*61.6;
   });
   $('diff').textContent=sums[0]===sums[1]?(ms>=2942?'两种反击都已打满，总伤害相同。':'两把刀都已命中第一刀。'):'此时唐刀比陌刀多打了 '+(sums[0]-sums[1]).toFixed(1)+' 点伤害。';
 }
 function stop(){cancelAnimationFrame(frame);frame=0;$('replay').textContent='重放'}
 $('replay').addEventListener('click',()=>{
   if(frame){stop();return}
   const start=performance.now();
   function play(now){period.value=Math.round(now-start);hits();if(period.valueAsNumber>=3000)stop();else frame=requestAnimationFrame(play)}
   $('replay').textContent='暂停';play(start);
 });
 period.addEventListener('input',()=>{stop();hits()});
 hits();
 group('view',v=>{stop();$('hits').hidden=v!=='hits';$('life').hidden=v!=='life'});
 let stage='foot';
 const hp=$('hp');
 function health(){
   const [base,time]=stage==='foot'?[2800,86.523]:[2000,49.386];
   const goal=hp.valueAsNumber,forecast=time*goal/base,upper=Math.max(goal,base);
   $('hpBase').textContent=base+' 点';
   $('hpSet').textContent=$('lifeOut').textContent=goal+' 点';
   $('hpEst').textContent=forecast.toFixed(2)+' 秒';
   $('hpTime').textContent=time.toFixed(2)+' 秒';
   $('hpBefore').style.width=base/upper*100+'%';$('hpAfter').style.width=goal/upper*100+'%';
   $('hpDiff').textContent='按每秒 '+(base/time).toFixed(2)+' 点伤害估算，'+(goal===base?'与实测时长一致。':'战斗预计'+(goal>base?'延长':'缩短')+Math.abs(forecast-time).toFixed(2)+' 秒。')+'实际出招仍受距离和冷却影响。';
   fill(hp);
 }
 group('phase',v=>{stage=v;hp.value=v==='foot'?3000:2200;health()});
 hp.addEventListener('input',health);$('hpReset').addEventListener('click',()=>{hp.value=stage==='foot'?2800:2000;health()});health();
 const carry=[100,125,145,160,170,175],space=[260,320,400,500,620,760];
 const knobs=['packLevel','storeLevel','trips'].map($);
 function trajectory(id,data,idx,caption){
   const plot=$(id),width=plot.clientWidth,height=148;
   if(width<40)return;
   const compact=width<177;
   const xx=i=>14+(width-28)*i/5,yy=v=>111-84*(v-data[0])/(data[5]-data[0]);
   const along=data.map((v,i)=>xx(i)+','+yy(v)).join(' ');
   let s='<svg role="img" width="'+width+'" height="'+height+'" aria-label="'+caption+'，从零级至五级依次为'+data.join('、')+'份。当前'+idx+'级。">';
   s+='<path d="M14 120 H'+(width-14)+'" stroke="currentColor" opacity=".33"/>';
   s+='<polygon points="14,120 '+along+' '+(width-14)+',120" fill="currentColor" opacity=".055"/>';
   s+='<polyline points="'+along+'" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/>';
   data.forEach((v,i)=>{
     const x=xx(i),y=yy(v),on=i===idx;
     s+='<path d="M'+x+' '+y+' V120" stroke="currentColor" opacity="'+(on?.65:.18)+'" stroke-dasharray="3,3"/>';
     if(on)s+='<circle cx="'+x+'" cy="'+y+'" r="8" fill="currentColor" opacity=".18"/>';
     s+='<circle cx="'+x+'" cy="'+y+'" r="'+(on?5:3.4)+'" stroke="#f5f8f7" stroke-width="1.5" fill="currentColor"/>';
     if(!compact||on||(i===0&&idx>1)||(i===5&&idx<4))s+='<text x="'+x+'" y="'+(y-12)+'" fill="currentColor" font-weight="'+(on?750:550)+'">'+v+'</text>';
     s+='<text x="'+x+'" y="140" fill="'+(on?'currentColor':'#516760')+'" font-weight="'+(on?750:400)+'">'+i+'</text>';
   });
   plot.innerHTML=s+'</svg>';
 }
 function growth(){
   const [p,b,t]=knobs.map(k=>k.valueAsNumber);
   knobs.forEach(fill);
   $('packLabel').textContent=p+' 级';
   $('storeLabel').textContent=b+' 级';
   $('tripLabel').textContent=t+' 趟';
   knobs.forEach((k,i)=>k.setAttribute('aria-valuetext',[$('packLabel').textContent,$('storeLabel').textContent,$('tripLabel').textContent][i]));
   trajectory('packPlot',carry,p,'背包单趟载量');trajectory('storePlot',space,b,'仓库总容量');
   const brought=carry[p]*t,cap=space[b],total=Math.min(brought,cap);
   const pack=p<5?Math.min(carry[p+1]*t,cap)-total:null;
   const store=b<5?Math.min(brought,space[b+1])-total:null;
   const extra=n=>n===null?'已满级':'+'+n+' 份';
   $('todayQty').textContent=total+' 份';
   $('packGain').textContent=extra(pack);
   $('storeGain').textContent=extra(store);
   const choice=pack>0?'先升背包':store>0?'先扩仓库':p===5&&b===5?'两项均已满级':brought===cap?'需要同时升级':'单项升级无法增加入库量';
   const after=pack>0||store>0?'升级后可存 '+(total+Math.max(pack||0,store||0))+' 份。':(p===5&&b===5?'':'可调整每日出勤趟数再比较。');
   $('growthDetail').innerHTML='<strong>'+choice+'。</strong>每趟可带回 '+carry[p]+' 份，'+t+' 趟共 '+brought+' 份，仓库能存 '+cap+' 份。'+after;
 }
 knobs.forEach(k=>k.addEventListener('input',growth));
 $('growthReset').addEventListener('click',()=>{knobs.forEach(k=>k.value=k.defaultValue);growth()});
 window.addEventListener('resize',growth);
 growth();

 function nav(){
   let current='#battle';
   for(const anchor of ['naga','reforge','royale'])if($(anchor).getBoundingClientRect().top<=innerHeight*.39)current='#'+anchor;
   if(scrollY+innerHeight>=document.documentElement.scrollHeight-5)current='#royale';
   for(const a of document.querySelectorAll('nav a')){
     if(a.hash===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
   }
 }
 window.addEventListener('scroll',nav,{passive:true});
 window.addEventListener('resize',()=>{draw();nav()});
 nav();
})();