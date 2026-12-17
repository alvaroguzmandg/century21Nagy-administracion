import {restoreConfiguration} from '../src/model.js';
export function canonicalSnapshot(input){
 let s;try{s=restoreConfiguration(input);}catch{throw Object.assign(Error('Datos de liquidación inválidos.'),{status:400});}
 return {version:1,period:s.period,expensesPeriod:s.expensesPeriod,discount:s.discount,deadlineDay:s.deadlineDay,twoWeight:1.25,expenses:s.expenses.map(e=>({name:e.name,amount:e.amount})),units:s.units.map(u=>({id:u.id,name:u.name,rooms:u.rooms}))};
}
