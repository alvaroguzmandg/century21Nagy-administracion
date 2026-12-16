export const people = ['Alejandro Pacheco','María Luz Villafañez','Juan Manuel Rodriguez','Cecilia Martínez','Gabriela Vallejos','José Luis Barrios','Francesca Liccardo','Facundo García','Iara Mendoza','Kevin Medina','Joaco Wolber','Cristian Joel Gallo','Florencia Medranda','René Bua','Soledad Correa','Viviana Monteamore','María Florencia Palermo','Walter Figueroa','Monica Celendano','Gringo Perez','Horacio Krampe','Rodrigo Díaz','Diego Caretti','Vilma Farias'];
export const initial = {version:1,period:'2026-12',expensesPeriod:'2026-11',discount:5,deadlineDay:10,twoWeight:1.25,expenses:['EDENOR (ESPACIOS COMÚNES)','ABL','AYSA','ABL PLAN','LIMPIEZA','FUMIGACIÓN','MATAFUEGOS','ADMINISTRACION'].map((name,i)=>({name,amount:[156871,168100,489000,168100,350000,179000,0,500000][i]})),units:people.map((name,i)=>({id:'ABCDEFGHIJKLMNÑOPQRSTUVW'[i],name,rooms:[16,17,18,19,22,23].includes(i)?2:1}))};
export const money = n => new Intl.NumberFormat('es-AR',{style:'currency',currency:'ARS',minimumFractionDigits:2}).format(n);
export const month = value => new Intl.DateTimeFormat('es-AR',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(value+'-15T12:00:00Z'));
export function calculate(s){
 const totalCents=s.expenses.reduce((sum,e)=>sum+Math.round(e.amount*100),0);
 const weights=initial.units.map(u=>u.rooms===2?1.25:1),weight=weights.reduce((a,b)=>a+b,0);
 const raw=weights.map(w=>totalCents*w/weight),cents=raw.map(Math.floor);
 const order=raw.map((v,i)=>({i,f:v-cents[i]})).sort((a,b)=>b.f-a.f||a.i-b.i);
 let remainder=totalCents-cents.reduce((a,b)=>a+b,0);
 for(let i=0;i<remainder;i++)cents[order[i].i]++;
 return {total:totalCents/100,weight,rows:s.units.map((u,i)=>({...u,amount:cents[i]/100,discounted:Math.round(cents[i]*(1-s.discount/100))/100}))};
}
export function validate(s){
 if(!s||s.version!==1||!/^\d{4}-(0[1-9]|1[0-2])$/.test(s.period)||!/^\d{4}-(0[1-9]|1[0-2])$/.test(s.expensesPeriod))throw Error('Períodos inválidos.');
 if(!Number.isFinite(s.discount)||s.discount<0||s.discount>100||!Number.isInteger(s.deadlineDay)||s.deadlineDay<2||s.deadlineDay>28||s.twoWeight!==1.25)throw Error('Configuración inválida.');
 if(!Array.isArray(s.expenses)||s.expenses.length!==8||s.expenses.some(e=>typeof e.name!=='string'||!e.name.trim()||e.name.length>40||!Number.isFinite(e.amount)||e.amount<0||e.amount>1e10))throw Error('Revisá los ocho gastos y sus importes.');
 if(!Array.isArray(s.units)||s.units.length!==24||s.units.some((u,i)=>u.id!==initial.units[i].id||typeof u.name!=='string'||!u.name.trim()||u.name.length>48||u.rooms!==initial.units[i].rooms))throw Error('Revisá las 24 unidades.');
 return s;
}

export function restoreConfiguration(s){
 const restored=structuredClone(s);restored.twoWeight=1.25;
 if(Array.isArray(restored.units))restored.units.forEach((u,i)=>{if(initial.units[i])u.rooms=initial.units[i].rooms;});
 return validate(restored);
}
