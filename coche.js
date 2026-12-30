/* Motor de los coches, calculado al momento en el hilo de audio: cada explosion de cada cilindro recorre su colector y el escape.
   No hay grabaciones en bucle, asi que no se repite nunca. El juego manda vueltas, pedal del gas, volumen, velocidad y como es el sitio (scripts/motor.gd);
   lo que tarda en llenarse la admision, en coger vueltas el turbo o en descargar lo calcula este archivo, como en un motor de verdad.
   Se usa igual desde node para medir y escuchar: tools/oye.mjs. El timbre esta ajustado con grabaciones reales: tools/afina.mjs */
(()=>{
/* orden: momento de cada explosion en el ciclo (0 a 1 = dos vueltas); banco: a que colector va; col: metros de cada tubo; esc: metros del escape;
   sil: corte del silencioso (Hz); eq: decibelios en BANDAS; adm: resonancia de la admision [Hz, cuanto]; ras: aspereza; duro: distorsion; ancho: cuanto dura cada golpe;
   red: vueltas maximas; ral: ralenti; meca: valvulas y distribucion; pet: petardeo; engr: silbido de los engranajes [Hz por m/s, cuanto];
   turbo: el que trae de serie (0 a 3); desc: como descarga el turbo (0 = sin valvula, aletea; 1 = cerrada, suave; 2 = al aire) */
const L4=[0,.25,.5,.75],L6=[0,1/6,2/6,.5,4/6,5/6];
const BANDAS=[70,130,240,450,850,1600,3000,5600];
const COCHES={
 sirena:{orden:L4,col:[.62,.78,.80,.64],esc:2.9,sil:2550,eq:[3,3,5,3,3,0,-3,0],adm:[290,.5],ras:.10,duro:1.0,red:7200,ral:850,meca:.06,pet:.35,ancho:.20,bri:2.2,engr:[41,.4],desc:2},
 latas:{orden:L4,col:[.30,.42,.47,.33],esc:2.1,sil:1840,eq:[0,3,3,7,3,3,-5,-3],adm:[430,.35],ras:.20,duro:.7,red:5600,ral:780,meca:.18,pet:.10,ancho:.27,bri:2.4,engr:[52,1.1],desc:0},
 bavaro:{orden:L4,col:[.86,.90,.88,.84],esc:3.2,sil:3450,eq:[0,2,3,6,4,4,2,0],adm:[520,1.1],ras:.08,duro:1.2,red:7600,ral:900,meca:.096,pet:.45,ancho:.17,bri:2.8,engr:[44,.6],desc:2},
 plio:{orden:L4,col:[.52,.60,.66,.50],esc:2.5,sil:3300,eq:[0,4,6,2,3,6,4,2],adm:[420,1.1],ras:.11,duro:1.0,red:7300,ral:850,meca:.084,pet:.35,ancho:.19,bri:2.6,engr:[43,.4],desc:1},
 zarifa:{orden:L4,col:[.44,.50,.52,.46],esc:3.7,sil:1700,eq:[2,4,9,1,3,8,4,2],adm:[210,.6],ras:.12,duro:1.15,red:6400,ral:820,meca:.05,pet:.45,ancho:.225,bri:2.05,engr:[40,.5],turbo:2,desc:2},
 polo:{orden:L4,col:[.36,.41,.40,.37],esc:2.7,sil:2250,eq:[8,8,2,5,9,5,2,0],adm:[260,.6],ras:.09,duro:1.2,red:7000,ral:820,meca:.045,pet:.8,ancho:.205,bri:2.2,engr:[42,.5],turbo:2,desc:1},
 penault:{orden:L4,col:[.38,.30,.33,.44],esc:1.5,sil:2050,eq:[-1,2,4,8,7,2,0,-1],adm:[340,.6],ras:.18,duro:1.4,red:6800,ral:950,meca:.108,pet:.8,ancho:.21,bri:2.6,engr:[47,1.2],turbo:1,desc:0},
 brute:{orden:[0,.125,.25,.375,.5,.625,.75,.875],banco:[0,1,1,0,1,0,0,1],col:[.55,.72,.60,.84,.78,.58,.86,.66],esc:3.6,sil:2530,eq:[6,5,4,2,2,0,0,0],adm:[190,.7],ras:.13,duro:1.5,red:5700,ral:700,meca:.042,pet:.4,ancho:.24,bri:2.8,engr:[34,.3],desc:2},
 pancer:{orden:L4,col:[.30,.52,.43,.54],esc:2.4,sil:1900,eq:[6,5,11,6,5,5,-1,-1],adm:[260,.45],ras:.155,duro:1.25,red:7300,ral:900,meca:.06,pet:.9,ancho:.195,bri:2.45,des:.115,engr:[45,.9],turbo:2,desc:2},
 eudi:{orden:L4,col:[.34,.36,.36,.34],esc:3.4,sil:1900,eq:[4,6,5,2,1,2,1,0],adm:[230,.55],ras:.07,duro:1.1,red:6900,ral:800,meca:.036,pet:.65,ancho:.22,bri:1.9,engr:[40,.2],turbo:1,desc:1},
 myssan:{orden:L6,col:[.467,.58,.64,.635,.63,.53],esc:3.4,sil:3820,eq:[0,8,2,5.3,7.1,7.8,.7,0],adm:[360,.7],ras:.07,duro:1.0,red:8000,ral:950,meca:.054,pet:.6,ancho:.175,bri:2.4,des:.07,engr:[42,.6],turbo:2,desc:2},
 corsche:{orden:L6,banco:[0,1,0,1,0,1],col:[.595,.73,.74,.636,.735,.65],esc:1.35,sil:3830,eq:[-2.8,6.3,-.7,5.1,5.3,7.4,1.7,4.9],adm:[460,1.2],ras:.059,duro:.77,red:8800,ral:900,meca:.12,pet:.5,ancho:.167,bri:3.48,des:.098,gb:.86,engr:[39,.7],desc:2},
 /* especiales, por parentesco con los ya medidos: diesel de reparto, dos turbos de rally, cinco cilindros, boxer de colectores desiguales, seis en linea, motorcito trasero, V8 plano y V10 */
 caddie:{orden:L4,col:[.40,.44,.44,.40],esc:3.9,sil:1150,eq:[8,7,2,1,3,5,5,-2],adm:[170,.35],ras:.26,duro:1.3,red:4900,ral:800,meca:.20,pet:.04,ancho:.15,bri:2.6,des:.12,engr:[46,.5],turbo:1,desc:1},
 telta:{orden:L4,col:[.40,.46,.48,.42],esc:2.3,sil:2300,eq:[1,3,7,9,6,3,1,0],adm:[280,.6],ras:.14,duro:1.3,red:7000,ral:950,meca:.08,pet:.95,ancho:.20,bri:2.5,engr:[46,1.3],turbo:2,desc:0},
 cuatro:{orden:[0,.2,.4,.6,.8],col:[.46,.60,.52,.66,.50],esc:1.9,sil:3200,eq:[3,5,9,9,2,9,1,0],adm:[330,.8],ras:.12,duro:1.35,red:8000,ral:1000,meca:.07,pet:1.0,ancho:.185,bri:2.8,des:.12,engr:[45,1.4],turbo:2,desc:0},
 impresa:{orden:L4,col:[.42,.98,.50,1.10],esc:2.6,sil:2050,eq:[9,9,5,9,1,-3,-5,-6],adm:[240,.5],ras:.13,duro:1.25,red:7200,ral:850,meca:.05,pet:.9,ancho:.21,bri:2.3,des:.20,engr:[44,1.0],turbo:2,desc:2},
 yeep:{orden:L6,col:[.62,.66,.70,.70,.66,.62],esc:3.8,sil:1500,eq:[8,3,6,6,4,-1,-2,-2],adm:[180,.5],ras:.12,duro:1.0,red:5400,ral:700,meca:.07,pet:.12,ancho:.25,bri:2.2,engr:[36,1.2],desc:0},
 seis:{orden:L4,col:[.24,.28,.28,.24],esc:.9,sil:2300,eq:[-9,-4,-1,5,12,8,-2,-8],adm:[480,.7],ras:.17,duro:1.1,red:6600,ral:950,meca:.16,pet:.3,ancho:.24,bri:2.5,engr:[56,1.0],desc:0},
 skyliner:{orden:L6,col:[.52,.63,.69,.685,.68,.58],esc:3.0,sil:3500,eq:[1,8.5,3,5,6.6,7.0,.4,0],adm:[330,.8],ras:.08,duro:1.05,red:8000,ral:930,meca:.050,pet:.8,ancho:.185,bri:2.2,des:.07,engr:[42,.6],turbo:2,desc:2},
 perrari:{orden:[0,.125,.25,.375,.5,.625,.75,.875],banco:[0,1,0,1,0,1,0,1],col:[.48,.50,.52,.50,.48,.50,.52,.50],esc:1.6,sil:4200,eq:[2,6,2,3,5,9,5,2],adm:[400,.9],ras:.09,duro:1.2,red:7800,ral:1000,meca:.08,pet:.7,ancho:.18,bri:3.0,engr:[41,.8],turbo:2,desc:2},
 formula:{orden:[0,.1,.2,.3,.4,.5,.6,.7,.8,.9],banco:[0,1,0,1,0,1,0,1,0,1],col:[.30,.31,.32,.33,.34,.34,.33,.32,.31,.30],esc:.7,sil:6500,eq:[-6,-2,2,6,8,8,5,3],adm:[620,1.3],ras:.06,duro:1.1,red:15500,ral:3000,meca:.05,pet:.6,ancho:.16,bri:3.4,engr:[52,1.6],desc:2}};
const NT=1024,PULSO=new Float32Array(NT+1);
for(let i=0;i<=NT;i++){const x=i/NT;PULSO[i]=(x/.075)*Math.exp(1-x/.075)+.42*Math.sin(Math.PI*x)**2*(1-x)-.10*Math.sin(Math.PI*Math.min(1,x*1.15))} /* golpe al abrir la valvula y empuje del piston */
const ND=4096,MD=ND-1,NE=16384,ME=NE-1,TAU=6.2832,CB=32;
const BOVEDA=[.0297,.0371,.0411,.0437]; /* rebotes de un tunel, en segundos */
const sua=(x,a,b)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
class Motor{
 constructor(sr){this.sr=sr;this.vivo=0;this.rpm=900;this.rpmQ=900;this.gasQ=0;this.vol=0;this.volQ=0;this.ph=0;this.car=null;this.env=.2;this.phT=0;this.lento=0;this.lento2=0;this.corte=0;this.sem=48271;this.placa=0;this.aire=0;this.emp=0;this.u=0;this.pres=0;this.lista=0;this.sop=0;this.sopT=0;this.alet=0;this.tarde=0;this.velQ=0;this.vel=0;this.phE=0;this.ecoQ=0;this.eco=0;this.mIQ=9;this.mDQ=9;this.mI=9;this.mD=9;this.pum=0;this.pumB=0;this.pumT=9;this.arr=0;this.g=0;this.ks=.1;this.d=1;this.ga=0;this.resto=0;this.b1p=0;this.b2p=0;this.n1=0;this.n2=0;this.e1=0;
  this.rel=0;this.cortado=false;this.car_=0;this.gO=0;this.pon({id:'sirena'})}
 az(){this.sem=(this.sem*48271)%2147483647;return this.sem/1073741823.5-1}
 /* id: coche; esc, adm, arb, cen, tur: niveles 0 a 3 de sus piezas */
 coche(m){const c=this.car=COCHES[m.id]||COCHES.sirena,sr=this.sr,n=c.orden.length;this.id=m.id;const E=m.esc|0,A=m.adm|0,B=m.arb|0,C=m.cen|0,T0=c.turbo|0,T=Math.max(m.tur|0,T0),X=T>T0?1:0;this.nT=T;
  this.n=n;this.A=new Float32Array(n);this.r=new Float32Array(n);this.j=new Int32Array(n);this.viejo=new Float32Array(n).fill(2);this.peso=c.orden.map((_,i)=>1+(c.des||.09)*Math.sin(i*2.4+n)+B*.05*Math.cos(i*3.1)); /* un arbol de levas gordo galopa al ralenti */
  this.dl=c.col.map(x=>Math.round(x/480*sr));this.bk=(c.banco||c.orden.map(()=>0));this.b0=new Float32Array(ND);this.b1=new Float32Array(ND);this.w=0;this.gb=c.gb??.92;
  const g=1+.05*E;this.D1=Math.min(MD-2,Math.round(2*c.esc*.42*g/430*sr));this.D2=Math.min(MD-2,Math.round(2*c.esc*g/430*sr));this.c1=new Float32Array(ND);this.c2=new Float32Array(ND);this.l1=0;this.l2=0;
  this.R1=-(.46+.05*E);this.R2=-(.34+.05*E);this.sil=c.sil*(1+.16*E+.05*A);this.ras=c.ras*(1+.10*E+.35*B);this.duro=c.duro*(1+.20*E+.08*C+.06*A);this.ancho=c.ancho*(1+.03*E+.04*B);this.kadm=c.adm[1]*(1+.35*A);this.pet=c.pet*(1+.45*E+.35*C);
  /* la turbina se come parte del golpe de escape: un motor con turbo suena mas redondo y sordo, y sopla. Solo cambia si se le anade, los de serie ya estan medidos asi */
  this.kt=X&&!T0?.62:1;if(X&&!T0){this.sil*=.86;this.ras*=.8}
  /* turbo gordo: tarda mas, silba mas grave y descarga mas fuerte */
  this.tSube=.26+.13*T;this.tBaja=.75+.2*T;this.fT=7600-900*T;this.kT=T?.034+.018*T:0;this.kS=T?.30+.13*T:0;this.desc=X&&T>1?2:c.desc;if(X&&T===1&&!T0)this.desc=1;
  /* mas gordo: suben los graves y medios-graves (tambien los que da un altavoz de movil) y se abre el escape */
  const gor=E*1.3+(X?T*.5:0)+A*.35+B*.5+C*.4,q=c.eq.slice();q[0]+=gor*.6;q[1]+=gor*.95;q[2]+=gor*.85;q[3]+=gor*.35;
  this.fil=q.map((db,i)=>{const a=10**(db/40),w=TAU*BANDAS[i]/sr,al=Math.sin(w)/2/1.05,k=Math.cos(w),a0=1+al/a;return[(1+al*a)/a0,-2*k/a0,(1-al*a)/a0,-2*k/a0,(1-al/a)/a0,0,0]}).filter((_,i)=>Math.abs(q[i])>.2);
  {const w=TAU*c.adm[0]/sr,al=Math.sin(w)/2/2.6,a0=1+al;this.ad=[al/a0,-2*Math.cos(w)/a0,(1-al)/a0,0,0,0,0]}
  this.bri=(c.bri||2)*(1+.07*E+.05*A);this.nor=1/(1+.22*this.bri);this.br=this.s0=this.s1=this.s2=this.hp=this.nb=this.na=this.ld=0;this.env=.2;
  if(!this.ec){this.ec=new Float32Array(NE);this.wE=0;this.cb=BOVEDA.map(t=>({b:new Float32Array(Math.round(t*sr)),i:0,l:0}))}
  this.u=this.pres=this.sop=this.tarde=this.pum=0}
 /* rel: vueltas de 0 a 1; gas: pedal; vol: volumen; vel: m/s; eco: 0 al aire libre, 1 en un tunel; mi, md: metros hasta el muro de cada lado;
    pum: petardazo (0 a 1); arr: arranca el motor */
 pon(m){if(m.id)this.coche(m);if(m.rel!=null)m.rpm=Math.max(this.car.ral,m.rel*this.car.red);
  if(m.rpm!=null){this.rpmQ=m.rpm;this.gasQ=m.gas;this.volQ=m.vol;this.vivo=.6}
  if(m.vel!=null)this.velQ=m.vel;if(m.eco!=null)this.ecoQ=m.eco;if(m.mi!=null){this.mIQ=m.mi;this.mDQ=m.md}if(m.pum)this.revienta(m.pum);if(m.arr)this.arr=.95}
 revienta(f){this.pum=f;this.pumB=f;this.pumT=0}
 /* cada CB muestras: todo lo que cambia despacio */
 lenta(dt,vq){const c=this.car,k=t=>1-Math.exp(-dt/t);
  if(this.arr>0)this.arr-=dt;const girando=this.arr>.28,gq=this.arr>0?(girando?0:.55):this.gasQ;
  this.placa+=(gq-this.placa)*k(gq>this.placa?.040:.028);                       /* mariposa: lo que tarda un pie */
  this.aire+=(this.placa-this.aire)*k(this.placa>this.aire?.075:.055);         /* la admision se llena y se vacia: el motor nunca responde de golpe */
  this.emp+=((this.aire>.6?1:0)-this.emp)*k(this.aire>.6?1.1:.40);               /* gas mantenido: el motor empuja y se abre cada vez mas; a toques no llega */
  const rel=this.rel=Math.min(1.05,this.rpm/c.red);
  if(this.nT){const ob=this.aire*sua(rel,.20,.62);this.u+=(ob-this.u)*k(ob>this.u?this.tSube:this.tBaja);const p=this.u*this.u*this.placa;
   this.pres+=(p-this.pres)*k(p>this.pres?.06:.03);
   if(this.placa>.6)this.lista=Math.max(this.lista*.995,this.pres); /* presion que hay guardada en los tubos: solo sopla la que hubiera */
   else if(this.placa<.35&&this.lista>.10){const s=this.lista;this.sop=Math.sqrt(s)*(.35+.65*s);this.sopT=0;this.alet=this.desc===0||this.desc===2&&s<.45?1:0;this.lista=0}
   if(this.sop>.003){this.sopT+=dt;this.sop*=Math.exp(-dt/(this.desc===0?.16:this.desc===1?.10:.13+.05*this.nT))}else this.sop=0}
  if(rel>.985&&this.placa>.4){this.corte+=dt;if(this.corte>.075)this.corte=0}else this.corte=0;this.cortado=this.corte>.040; /* corte de inyeccion: rata-ta-ta */
  if(this.aire>.7&&rel>.55)this.tarde=Math.min(1,this.tarde+dt*2.2);else if(this.placa<.25)this.tarde=Math.max(0,this.tarde-dt/1.1); /* gasolina sin quemar que revienta al soltar */
  const car=this.nT?this.aire*(.80+.20*this.pres):this.aire;this.car_=car;
  let db=-13.8+6.6*car+4.8*rel+3.6*this.emp*car*(.4+.6*rel)+1.2*this.pres;if(girando)db-=60;
  this.gO=10**(db/20)*this.vol;this.fsil=this.sil*(.42+.62*car+.50*rel+.22*this.emp*car);this.ks=1-Math.exp(-TAU*this.fsil/this.sr);
  this.d=this.duro*(.50+.62*car+.30*this.emp*rel);this.td=1/Math.tanh(this.d*1.1);this.kad=this.kadm*(.05+.95*car*car)*(.35+.65*rel)*1.5;
  this.vel+=(this.velQ-this.vel)*k(.08);this.eco+=(this.ecoQ-this.eco)*k(.12);this.mI+=(this.mIQ-this.mI)*k(.15);this.mD+=(this.mDQ-this.mD)*k(.15)}
 crea(o,o2){const sr=this.sr,c=this.car,n=this.n,N=o.length,kr=1-Math.exp(-1/(.020*sr)),kv=1-Math.exp(-1/(.03*sr)),ke=1-Math.exp(-1/(.22*sr)),kb=1-Math.exp(-TAU*620/sr),kl=1-Math.exp(-TAU*2.2/sr),kg=1/CB;
  this.vivo-=N/sr;const vq=this.vivo>0?this.volQ:0;if(vq<1e-4&&this.vol<2e-4){o.fill(0);if(o2)o2.fill(0);this.vol=0;return}
  const pg=c.engr[1]*.010,fg=c.engr[0],fil=this.fil,ec=this.ec;
  for(let s=0;s<N;s++){
   this.vol+=(vq-this.vol)*kv;if(this.resto--<=0){this.lenta(CB/sr,vq);this.resto=CB-1}
   const girando=this.arr>.28,rq=girando?240:this.arr>0?c.ral*(1+1.3*this.arr/.28):this.rpmQ;this.rpm+=(rq*(this.cortado?.975:1)-this.rpm)*kr*(this.arr>0?.35:1);
   this.g+=(this.gO-this.g)*.004;const ru=this.az(),car=this.car_,rel=this.rel;
   this.lento+=(ru-this.lento)*kl;this.lento2+=(this.lento-this.lento2)*kl; /* las vueltas de verdad bailan un poco, mas al ralenti */
   this.ph+=this.rpm/120/sr*(1+this.lento2*(.9+1.6*(1-rel)*(1-car)));if(this.ph>=1)this.ph-=1;
   /* escape: una explosion por cilindro, cada una distinta de la anterior */
   const w=this.w=(this.w+1)&MD,an=1/Math.min(.98,this.ancho*(1+.9*rel));
   for(let i=0;i<n;i++){let p=this.ph-c.orden[i];if(p<0)p+=1;
    if(p<this.viejo[i]){let a=this.peso[i]*(1+this.ras*(1.5-car)*this.az());
     if(this.cortado)a*=Math.random()<.10?1.5:.10;
     else if(car<.2){a*=1+.42*this.az();if(rel>.34&&this.tarde>0&&Math.random()<this.pet*.11*this.tarde){a=1.8+2.2*this.pet*Math.random();if(Math.random()<this.pet*.22)this.revienta(.10+.22*Math.random()*this.pet)}}
     this.A[i]=a;this.r[i]=.45+.8*Math.random();this.j[i]=(1+Math.random()*.055*sr*120/Math.max(500,this.rpm)/n)|0}
    this.viejo[i]=p;const x=p*an;if(x<1){const q=x*NT,k=q|0,v=this.A[i]*(PULSO[k]+(PULSO[k+1]-PULSO[k])*(q-k));(this.bk[i]?this.b1:this.b0)[(w+this.dl[i]+this.j[i])&MD]+=v*(1+ru*this.r[i]*(.55+2*this.ras))}}
   let e=this.b0[w]+this.b1[w]*this.gb;this.b0[w]=0;this.b1[w]=0;if(this.kt<1){this.s0+=(e-this.s0)*.10;e=this.s0+(e-this.s0)*this.kt}
   /* tubo: rebotes en el colector y en la boca del escape */
   this.l1+=(this.c1[(w-this.D1)&MD]-this.l1)*.55;let y=e+this.R1*this.l1;this.c1[w]=y;this.l2+=(this.c2[(w-this.D2)&MD]-this.l2)*.38;y=y+this.R2*this.l2;this.c2[w]=y;
   this.hp+=(y-this.hp)*.0045;y-=this.hp;
   const ks=this.ks;this.s1+=(y-this.s1)*ks;this.s2+=(this.s1-this.s2)*(ks>.333?1:ks*3);y=this.s2+.10*(y-this.s1)*(.3+car);
   /* admision: ronquido al abrir gas */
   const pa=(this.ph*n+.45)%1,ex=(pa<.5?Math.sin(TAU*pa):0)*.8+ru*.35*(pa<.5?1:.3),q=this.ad,ya=q[0]*(ex-q[4])-q[1]*q[5]-q[2]*q[6];q[4]=q[3];q[3]=ex;q[6]=q[5];q[5]=ya;y+=ya*this.kad;
   for(let i=0;i<fil.length;i++){const b=fil[i],z=b[0]*y+b[5];b[5]=b[1]*y-b[3]*z+b[6];b[6]=b[2]*y-b[4]*z;y=z}
   /* valvulas y distribucion */
   this.nb+=(ru-this.nb)*.42;const va=(this.ph*n*2)%1;y+=(ru-this.nb)*c.meca*(.10+.35*rel)*(va<.3?1:.25);
   const ab=y<0?-y:y;this.env+=(ab-this.env)*ke;y/=this.env*1.9+.02;y=Math.tanh(y*this.d)*this.td;
   this.br+=(y-this.br)*kb;y=(y+this.bri*(y-this.br))*this.nor; /* fuera del tubo salen mejor los agudos: es lo que da garra y se oye en un movil */
   y=y>1.1?1.1+.5*Math.tanh((y-1.1)*2):y<-1.1?-1.1-.5*Math.tanh((-1.1-y)*2):y;y*=this.g;
   const V=this.vol;
   /* turbo: silbido que sube con la turbina y sigue girando al soltar, aire que entra y descarga */
   if(this.nT){const u=this.u;if(u>.02){this.phT+=(this.fT*(.22+.78*u)+240*this.lento2*9)/sr;if(this.phT>1)this.phT-=1;this.na+=(ru-this.na)*.30;const h=this.placa;
     y+=V*u*u*this.kT*((.35+.65*h)*(Math.sin(TAU*this.phT)+.35*Math.sin(TAU*1.5*this.phT*2))*.55+(ru-this.na)*1.5*h*this.pres)}
    if(this.sop>.003){const f=(this.desc===1?2100:3300)*(.45+.55*this.sop)+500,kf=2*Math.sin(Math.PI*f/sr);this.b1p+=kf*this.b2p;const hi=ru-this.b1p-.7*this.b2p;this.b2p+=kf*hi;
     let m=Math.min(1,this.sopT*140);if(this.alet){const fa=(this.sopT*(30-22*Math.min(.5,this.sopT)))%1;m*=fa<.42?Math.sin(fa/.42*Math.PI)*1.5:.06}
     y+=V*this.b2p*this.sop*m*this.kS*(this.desc===1?.90:this.desc===0?1.25:1)*1.5}}
   /* engranajes de la caja y el grupo: suben con la velocidad, no con las vueltas */
   if(this.vel>3){this.phE+=this.vel*fg/sr;if(this.phE>1)this.phE-=1;const x=Math.min(1,this.vel/26);y+=V*pg*x*x*(.45+.55*Math.abs(car-.3)*1.4)*(Math.sin(TAU*this.phE)+.4*Math.sin(TAU*2*this.phE))}
   /* petardazo: golpe seco y grave que sale del tubo */
   if(this.pum>.004){this.pumT+=1/sr;this.n1+=(ru-this.n1)*.22;this.n2+=(ru-this.n2)*.5;const f=this.pum;y+=V*(this.n1*2.2*f+this.n2*.55*f*f+Math.sin(TAU*(150-420*this.pumT)*this.pumT)*.8*this.pumB*(this.pumT<.09?1-this.pumT/.09:0));this.pum*=1-(this.pum>.2?70:42)/sr}
   if(girando){const l=.5+.5*Math.sin(TAU*this.ph*n);this.ld+=(ru-this.ld)*.12;this.phE+=(330+70*l)/sr;y+=V*(1.2*this.ld*(.25+l*l)+.030*Math.sin(TAU*this.phE)+.05*((this.phE*2)%1-.5))*.7}
   /* el sitio: el sonido rebota en el muro o la roca de cada lado, y en un tunel no se va */
   const k=this.wE=(this.wE+1)&ME;ec[k]=y;let L=y,R=y;
   if(o2){const a=this.mI*.00583*sr,b=this.mD*.00583*sr,ia=a|0,ib=b|0,xa=ec[(k-ia)&ME],xb=ec[(k-ib)&ME];
    const ea=(xa+(ec[(k-ia-1)&ME]-xa)*(a-ia))*.34/(1+.16*this.mI),eb=(xb+(ec[(k-ib-1)&ME]-xb)*(b-ib))*.34/(1+.16*this.mD);
    L+=ea+.25*eb;R+=eb+.25*ea;
    this.e1+=(ec[(k-6100)&ME]+ec[(k-9300)&ME]-this.e1)*.16;L+=.035*this.e1;R+=.028*this.e1; /* eco lejano de la montana */
    if(this.eco>.01){let t=0,z=0;for(let i=0;i<4;i++){const h=this.cb[i],v=h.b[h.i];h.l+=(v-h.l)*.45;h.b[h.i]=y*.5+h.l*.80;if(++h.i>=h.b.length)h.i=0;if(i&1)z+=v;else t+=v}L+=t*.55*this.eco;R+=z*.55*this.eco}
    o2[s]=R}
   o[s]=L}
 }}
if(typeof registerProcessor==='function')registerProcessor('coche',class extends AudioWorkletProcessor{constructor(){super();this.m=new Motor(sampleRate);this.port.onmessage=e=>this.m.pon(e.data)}process(_,o){const s=o[0];this.m.crea(s[0],s[1]);return true}});
globalThis.MotorCoche=Motor;globalThis.FichasMotor=COCHES;globalThis.BandasMotor=BANDAS;
})();
