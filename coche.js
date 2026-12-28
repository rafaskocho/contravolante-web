/* Motor de los coches, calculado al momento en el hilo de audio: cada explosion de cada cilindro recorre su colector y el escape.
   No hay grabaciones en bucle, asi que no se repite nunca. El juego solo manda vueltas, gas y volumen (scripts/motor.gd).
   Se usa igual desde node para medir y escuchar: tools/oye.mjs */
(()=>{
/* orden: momento de cada explosion en el ciclo (0 a 1 = dos vueltas); banco: a que colector va; col: metros de cada tubo; esc: metros del escape;
   sil: corte del silencioso (Hz); forma: resonancias [Hz, dB, Q]; adm: resonancia de la admision [Hz, cuanto]; ras: aspereza; duro: distorsion; red: vueltas maximas; ral: ralenti */
const L4=[0,.25,.5,.75],L6=[0,1/6,2/6,.5,4/6,5/6];
const COCHES={
 sirena:{bri:2.2,orden:L4,col:[.62,.78,.80,.64],esc:2.9,sil:2550,forma:[[118,4,1.1],[330,5,1.6],[900,3,1.4],[2300,-3,1]],adm:[290,.5],ras:.10,duro:1.0,red:7200,ral:850,meca:0.06,pet:.35,ancho:.20},
 latas:{bri:2.4,orden:L4,col:[.30,.42,.47,.33],esc:2.1,sil:1840,forma:[[170,3,1.2],[520,7,2.2],[1350,5,2],[3000,-6,.8]],adm:[430,.35],ras:.20,duro:.7,red:5600,ral:780,meca:0.18,pet:.10,ancho:.27},
 bavaro:{bri:2.8,orden:L4,col:[.86,.90,.88,.84],esc:3.2,sil:3450,forma:[[140,2,1.2],[430,6,1.8],[1150,5,1.8],[2700,2,1.4]],adm:[520,1.1],ras:.08,duro:1.2,red:7600,ral:900,meca:0.096,pet:.45,ancho:.17},
 plio:{bri:2.6,orden:L4,col:[.52,.60,.66,.50],esc:2.5,sil:3040,forma:[[150,3,1.1],[250,5,1.6],[720,5,1.6],[1900,3,1.6]],adm:[380,.8],ras:.11,duro:1.0,red:7300,ral:850,meca:0.084,pet:.35,ancho:.19},
 penault:{bri:2.6,orden:L4,col:[.38,.30,.33,.44],esc:1.5,sil:2250,forma:[[130,3,1.1],[290,4,1.4],[620,6,2],[1600,4,1.5]],adm:[340,.6],ras:.16,duro:1.4,red:6800,ral:950,meca:0.108,pet:.8,ancho:.21,turbo:1},
 brute:{bri:2.8,orden:[0,.125,.25,.375,.5,.625,.75,.875],banco:[0,1,1,0,1,0,0,1],col:[.55,.72,.60,.84,.78,.58,.86,.66],esc:3.6,sil:2530,forma:[[68,6,1],[135,5,1.3],[290,4,1.4],[760,2,1.3]],adm:[190,.7],ras:.13,duro:1.5,red:5700,ral:700,meca:0.042,pet:.4,ancho:.24},
 pancer:{bri:2.4,orden:L4,col:[.40,.66,.52,.76],esc:3.0,sil:2320,forma:[[96,5,1.1],[215,6,1.6],[560,4,1.4],[1500,3,1.4]],adm:[260,.45],ras:.15,duro:1.5,red:7300,ral:900,meca:0.06,pet:.9,ancho:.23,turbo:2},
 eudi:{bri:1.9,orden:L4,col:[.34,.36,.36,.34],esc:3.4,sil:1875,forma:[[105,5,1.2],[185,5,1.5],[410,4,1.6],[1050,2,1.4]],adm:[230,.55],ras:.07,duro:1.1,red:6900,ral:800,meca:0.036,pet:.65,ancho:.22,turbo:1},
 myssan:{bri:2.9,orden:L6,col:[.50,.62,.70,.70,.62,.50],esc:3.3,sil:3570,forma:[[110,4,1.1],[245,5,1.5],[640,5,1.7],[1700,4,1.6]],adm:[360,.7],ras:.08,duro:1.3,red:8000,ral:950,meca:0.054,pet:.6,ancho:.19,turbo:2},
 corsche:{bri:3.4,orden:L6,banco:[0,1,0,1,0,1],col:[.58,.60,.66,.64,.72,.70],esc:1.7,sil:4800,forma:[[125,3,1.2],[260,4,1.4],[830,5,1.6],[2400,5,1.6]],adm:[460,1.2],ras:.07,duro:1.3,red:8800,ral:900,meca:0.12,pet:.5,ancho:.17}};
const NT=1024,PULSO=new Float32Array(NT+1);
for(let i=0;i<=NT;i++){const x=i/NT;PULSO[i]=(x/.075)*Math.exp(1-x/.075)+.42*Math.sin(Math.PI*x)**2*(1-x)-.10*Math.sin(Math.PI*Math.min(1,x*1.15))} /* golpe al abrir la valvula y empuje del piston */
const ND=4096,MD=ND-1;
class Motor{
 constructor(sr){this.sr=sr;this.vivo=0;this.sal=0;this.rpm=900;this.rpmQ=900;this.gas=0;this.gasQ=0;this.vol=0;this.volQ=0;this.ph=0;this.car=null;this.env=.2;this.turbo=0;this.phT=0;this.sop=0;this.sopP=0;this.lento=0;this.lento2=0;this.corte=0;this.sem=48271;this.tarde=0;this.t=0;this.golpe=0;this.pon({id:'sirena'})}
 az(){this.sem=(this.sem*48271)%2147483647;return this.sem/1073741823.5-1}
 /* id: coche; esc, adm, arb, cen, tur: niveles 0 a 3 de sus piezas */
 coche(m){const c=this.car=COCHES[m.id]||COCHES.sirena,sr=this.sr,n=c.orden.length;this.id=m.id;const E=m.esc|0,A=m.adm|0,B=m.arb|0,C=m.cen|0,T=Math.max(m.tur|0,c.turbo|0);this.nT=T;this.T0=c.turbo|0;
  this.n=n;this.A=new Float32Array(n);this.r=new Float32Array(n);this.j=new Int32Array(n);this.viejo=new Float32Array(n).fill(2);this.peso=c.orden.map((_,i)=>1+.09*Math.sin(i*2.4+n)+B*.05*Math.cos(i*3.1)); /* un arbol de levas gordo galopa al ralenti */
  this.dl=c.col.map(x=>Math.round(x/480*sr));this.bk=(c.banco||c.orden.map(()=>0));this.b0=new Float32Array(ND);this.b1=new Float32Array(ND);this.w=0;
  const g=1+.05*E;this.D1=Math.min(MD-2,Math.round(2*c.esc*.42*g/430*sr));this.D2=Math.min(MD-2,Math.round(2*c.esc*g/430*sr));this.c1=new Float32Array(ND);this.c2=new Float32Array(ND);this.l1=0;this.l2=0;
  this.R1=-(.46+.05*E);this.R2=-(.34+.05*E);this.sil=c.sil*(1+.16*E+.05*A);this.ras=c.ras*(1+.10*E+.35*B);this.duro=c.duro*(1+.20*E+.08*C+.06*A);this.ancho=c.ancho*(1+.03*E+.04*B);this.kadm=c.adm[1]*(1+.35*A);this.pet=c.pet*(1+.45*E+.25*C);
  /* mas gordo: suben los graves y medios-graves (tambien los que da un altavoz de movil) y se abre el escape */
  const gor=E*1.3+T*.35*(T>this.T0?1:0)+A*.35+B*.5+C*.4,f=c.forma.map(x=>x.slice());f[0][1]+=gor*.75;f[1][1]+=gor*.95;f[1][0]*=1-.035*E;f[2][1]+=gor*.3;f.push([150,gor*.8,.8]);
  this.fil=f.map(([fr,db,q])=>{const a=10**(db/40),w=2*Math.PI*fr/sr,al=Math.sin(w)/2/q,c=Math.cos(w),a0=1+al/a;return[(1+al*a)/a0,-2*c/a0,(1-al*a)/a0,-2*c/a0,(1-al/a)/a0,0,0]});
  {const w=2*Math.PI*c.adm[0]/sr,al=Math.sin(w)/2/2.6,a0=1+al;this.ad=[al/a0,-2*Math.cos(w)/a0,(1-al)/a0,0,0,0,0]}
  this.bri=(c.bri||2)*(1+.07*E+.05*A);this.nor=1/(1+.22*this.bri);this.br=this.s1=this.s2=this.hp=this.hx=this.nb=this.na=this.m1=0;this.env=.2}
 pon(m){if(m.id)this.coche(m);if(m.rel!=null)m.rpm=Math.max(this.car.ral,m.rel*this.car.red);
  if(m.rpm!=null){this.rpmQ=m.rpm;if(this.gasQ>.5&&m.gas<.25&&this.nT>0&&this.turbo>.42){this.sop=Math.min(1,this.turbo)*(.35+.22*this.nT);this.sopP=0;this.turbo*=.35}if(this.gasQ>.4&&m.gas<.25)this.tarde=1;this.gasQ=m.gas;this.volQ=m.vol;this.vivo=.6}if(m.golpe)this.golpe=1}
 crea(o){const sr=this.sr,c=this.car,n=this.n,N=o.length,kr=1-Math.exp(-1/(.022*sr)),kg=1-Math.exp(-1/(.018*sr)),kv=1-Math.exp(-1/(.03*sr)),ke=1-Math.exp(-1/(.22*sr)),kt=1-Math.exp(-1/(.38*sr)),kb=1-Math.exp(-2*Math.PI*620/sr),kl=1-Math.exp(-2*Math.PI*2.2/sr);
  this.vivo-=N/sr;const vq=this.vivo>0?this.volQ:0;if(vq<1e-4&&this.vol<2e-4){o.fill(0);this.vol=0;return}
  for(let s=0;s<N;s++){
   this.gas+=(this.gasQ-this.gas)*kg;this.rpm+=(this.rpmQ-this.rpm)*kr;this.vol+=(vq-this.vol)*kv;const ru=this.az(),gas=this.gas;
   this.lento+=(ru-this.lento)*kl;this.lento2+=(this.lento-this.lento2)*kl; /* las vueltas de verdad bailan un poco, mas al ralenti */
   const rel=Math.min(1.05,this.rpm/c.red),dp=this.rpm/120/sr*(1+this.lento2*(.9+1.6*(1-rel)*(1-gas)));this.ph+=dp;if(this.ph>=1)this.ph-=1;
   if(this.rpm>c.red*.988&&gas>.5){this.corte+=1/sr;if(this.corte>.078)this.corte=0}else this.corte=0;const cortado=this.corte>.044; /* corte de encendido */
   if(this.tarde>0)this.tarde-=1/sr/1.3;
   /* escape: una explosion por cilindro, cada una distinta de la anterior */
   let sop=0;const w=this.w=(this.w+1)&MD,an=1/Math.min(.98,this.ancho*(1.0+.9*rel));
   for(let i=0;i<n;i++){let p=this.ph-c.orden[i];if(p<0)p+=1;
    if(p<this.viejo[i]){let a=this.peso[i]*(1+this.ras*(1.5-gas)*this.az());
     if(cortado)a*=Math.random()<.12?1.5:.12;
     else if(gas<.2){a*=1+.5*this.az();if(rel>.38&&this.tarde>0&&Math.random()<this.pet*.13*this.tarde)a=2.2+2.4*this.pet*Math.random()}
     this.A[i]=a;this.r[i]=.45+.8*Math.random();this.j[i]=(1+Math.random()*.055*sr*120/Math.max(500,this.rpm)/n)|0}
    this.viejo[i]=p;const x=p*an;if(x<1){const q=x*NT,k=q|0,v=this.A[i]*(PULSO[k]+(PULSO[k+1]-PULSO[k])*(q-k));sop+=Math.abs(v);(this.bk[i]?this.b1:this.b0)[(w+this.dl[i]+this.j[i])&MD]+=v*(1+ru*this.r[i]*(.55+.5*this.ras*4))}}
   let e=this.b0[w]+this.b1[w]*.92;this.b0[w]=0;this.b1[w]=0;
   /* tubo: rebotes en el colector y en la boca del escape */
   this.l1+=(this.c1[(w-this.D1)&MD]-this.l1)*.55;let y=e+this.R1*this.l1;this.c1[w]=y;this.l2+=(this.c2[(w-this.D2)&MD]-this.l2)*.38;y=y+this.R2*this.l2;this.c2[w]=y;
   this.hp+=(y-this.hp)*.0045;y-=this.hp;
   const f=this.sil*(.45+.75*gas+.55*rel),ks=1-Math.exp(-6.2832*f/sr);this.s1+=(y-this.s1)*ks;this.s2+=(this.s1-this.s2)*Math.min(1,ks*3);y=this.s2+.10*(y-this.s1)*(.3+gas);
   /* admision: ronquido al abrir gas */
   let pa=(this.ph*n+.45)%1;const ex=(pa<.5?Math.sin(6.2832*pa):0)*.8+ru*.35*(pa<.5?1:.3),q=this.ad,ya=q[0]*(ex-q[4])-q[1]*q[5]-q[2]*q[6];q[4]=q[3];q[3]=ex;q[6]=q[5];q[5]=ya;y+=ya*this.kadm*(.06+.94*gas*gas)*(.35+.65*rel)*1.5;
   for(const b of this.fil){const z=b[0]*y+b[5];b[5]=b[1]*y-b[3]*z+b[6];b[6]=b[2]*y-b[4]*z;y=z}
   /* valvulas y distribucion */
   this.nb+=(ru-this.nb)*.42;const va=(this.ph*n*2)%1;y+=(ru-this.nb)*c.meca*(.10+.35*rel)*(va<.3?1:.25);
   this.env+=(Math.abs(y)-this.env)*ke;y/=this.env*1.9+.02;const d=this.duro*(.55+.75*gas);y=Math.tanh(y*d)/Math.tanh(d*1.1);
   this.br+=(y-this.br)*kb;y=(y+this.bri*(y-this.br))*this.nor; /* fuera del tubo salen mejor los agudos: es lo que da garra y se oye en un movil */
   /* turbo: silbido con su retraso y soplido al soltar */
   if(this.nT>0){this.turbo+=(gas*Math.min(1,Math.max(0,(rel-.30)/.38))-this.turbo)*kt*(gas>.3?1:1.8);const u=this.turbo;this.phT+=(1700+3300*u+260*this.lento2*9)/sr;if(this.phT>1)this.phT-=1;this.na+=(ru-this.na)*.5;y+=u*u*this.nT*(.006*Math.sin(6.2832*this.phT)+.030*(ru-this.na));
    if(this.sop>.004){this.sopP+=1/sr;this.sop*=1-6.5/sr;this.m1+=(ru-this.m1)*.33;y+=this.sop*(ru-this.m1)*.85*(1+.75*Math.sin(6.2832*(31-14*this.sopP)*this.sopP))}}
   /* mas fuerte con gas y con vueltas */
   y=y>1.1?1.1+.5*Math.tanh((y-1.1)*2):y<-1.1?-1.1-.5*Math.tanh((-1.1-y)*2):y;o[s]=y*this.vol*(.30+.44*gas+.26*rel)}
 }}
if(typeof registerProcessor==='function')registerProcessor('coche',class extends AudioWorkletProcessor{constructor(){super();this.m=new Motor(sampleRate);this.port.onmessage=e=>this.m.pon(e.data)}process(_,o){const s=o[0];this.m.crea(s[0]);for(let i=1;i<s.length;i++)s[i].set(s[0]);return true}});
globalThis.MotorCoche=Motor;globalThis.FichasMotor=COCHES;
})();
