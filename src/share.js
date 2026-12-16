import {createPdf} from './pdf.js';
import {month} from './model.js';
export async function prepareShare(snapshot){
 const period=month(snapshot.period),title=`Liquidación de expensas · ${period}`;
 const text=`Te envío la liquidación de expensas de ${period}.`;
 const file=new File([await createPdf(snapshot)],`expensas-${snapshot.period}.pdf`,{type:'application/pdf'});
 return {file,title,text,whatsappUrl:`https://wa.me/?text=${encodeURIComponent(text)}`,mailUrl:`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(text)}`};
}
export function canShareFile(browser,payload){
 try{return typeof browser.share==='function'&&typeof browser.canShare==='function'&&browser.canShare({files:[payload.file]});}catch{return false;}
}
