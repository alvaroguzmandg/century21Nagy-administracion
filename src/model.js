export const people = ['Alejandro Pacheco','María Luz Villafañez','Juan Manuel Rodriguez','Cecilia Martínez','Gabriela Vallejos','José Luis Barrios','Francesca Liccardo','Facundo García','Iara Mendoza','Kevin Medina','Joaco Wolber','Cristian Joel Gallo','Florencia Medranda','René Bua','Soledad Correa','Viviana Monteamore','María Florencia Palermo','Walter Figueroa','Monica Celendano','Gringo Perez','Horacio Krampe','Rodrigo Díaz','Diego Caretti','Vilma Farias'];
export const initial = {version:1,period:'2026-12',expensesPeriod:'2026-11',discount:5,deadlineDay:10,twoWeight:1.25,expenses:['EDENOR (ESPACIOS COMÚNES)','ABL','AYSA','ABL PLAN','LIMPIEZA','FUMIGACIÓN','MATAFUEGOS','ADMINISTRACION'].map((name,i)=>({name,amount:[156871,168100,489000,168100,350000,179000,0,500000][i]})),units:people.map((name,i)=>({id:'ABCDEFGHIJKLMNÑOPQRSTUVW'[i],name,rooms:[16,17,18,19,22,23].includes(i)?2:1}))};
export const money = n => new Intl.NumberFormat('es-AR',{style:'currency',currency:'ARS',minimumFractionDigits:2}).format(n);
export const month = value => new Intl.DateTimeFormat('es-AR',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(value+'-15T12:00:00Z'));
// Exact reference amounts, stored as ten-thousandths of a peso.
// The source PDF does not reconcile these unit amounts to its expense total.
// Scale each source amount independently; do not normalize or redistribute it.
export const reference={totalCents:201107100,amountUnits:{1:837952954,2:1047426110}};
export const unitMoney=(amount,rooms)=>new Intl.NumberFormat('es-AR',{style:'currency',currency:'ARS',minimumFractionDigits:2,maximumFractionDigits:rooms===1?4:3}).format(amount);
export function calculate(s){
 const totalCents=s.expenses.reduce((sum,e)=>sum+Math.round(e.amount*100),0);
 const referenceTotal=BigInt(reference.totalCents),scale=BigInt(totalCents);
 const benefit=BigInt(1000-Math.round(s.discount*10));
 const roundRatio=(numerator,denominator)=>Number((numerator+denominator/2n)/denominator);
 return {total:totalCents/100,rows:s.units.map((u,i)=>{
  const rooms=initial.units[i].rooms,base=BigInt(reference.amountUnits[rooms]);
  const precision=rooms===1?10000n:1000n;
  const amount=roundRatio(base*scale*precision,referenceTotal*10000n)/Number(precision);
  // Round the discounted raw amount only once, directly to cents.
  const discounted=roundRatio(base*scale*benefit,referenceTotal*100000n)/100;
  return {...u,rooms,amount,discounted};
 })};
}
export function validate(s){
 if(!s||s.version!==1||!/^\d{4}-(0[1-9]|1[0-2])$/.test(s.period)||!/^\d{4}-(0[1-9]|1[0-2])$/.test(s.expensesPeriod))throw Error('Períodos inválidos.');
 if(!Number.isFinite(s.discount)||s.discount<0||s.discount>100||Math.abs(s.discount*10-Math.round(s.discount*10))>1e-7||!Number.isInteger(s.deadlineDay)||s.deadlineDay<2||s.deadlineDay>28||s.twoWeight!==1.25)throw Error('Configuración inválida.');
 if(!Array.isArray(s.expenses)||s.expenses.length!==8||s.expenses.some(e=>typeof e.name!=='string'||!e.name.trim()||e.name.length>40||!Number.isFinite(e.amount)||e.amount<0||e.amount>1e10))throw Error('Revisá los ocho gastos y sus importes.');
 if(!Array.isArray(s.units)||s.units.length!==24||s.units.some((u,i)=>u.id!==initial.units[i].id||typeof u.name!=='string'||!u.name.trim()||u.name.length>48||u.rooms!==initial.units[i].rooms))throw Error('Revisá las 24 unidades.');
 return s;
}

export function restoreConfiguration(s){
 const restored=structuredClone(s);restored.twoWeight=1.25;
 if(Array.isArray(restored.units))restored.units.forEach((u,i)=>{if(initial.units[i])u.rooms=initial.units[i].rooms;});
 return validate(restored);
}
