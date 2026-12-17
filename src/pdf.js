import { PDFDocument, StandardFonts, rgb, pushGraphicsState, popGraphicsState, rectangle, clip, endPath } from 'pdf-lib';
import {calculate,month,money,unitMoney} from './model.js';
import {logoDataUrl} from './brand.js';
export async function createPdf(state){
 const doc=await PDFDocument.create();doc.setTitle('Liquidación de expensas '+month(state.period));doc.setAuthor('Century 21 Nagy · Administración de consorcios');
 const page=doc.addPage([595.2,841.68]),regular=await doc.embedFont(StandardFonts.Helvetica),bold=await doc.embedFont(StandardFonts.HelveticaBold);
 const data=calculate(state),accent=rgb(.50,.39,.18),ink=rgb(.09,.09,.09),muted=rgb(.43,.42,.39),line=rgb(.89,.87,.82),pale=rgb(.97,.95,.90),white=rgb(1,1,1);
 const text=(value,x,top,size=9,{font=regular,color=ink,maxWidth,align='left'}={})=>{let label=String(value).replace(/[\u0000-\u001f\u007f]/g,' ');try{font.encodeText(label);}catch{label=label.replace(/[^\x20-\xFFÑñ€]/g,'?');}let actual=maxWidth?Math.min(size,maxWidth/font.widthOfTextAtSize(label,size)*size):size;page.drawText(label,{x:align==='right'?x-font.widthOfTextAtSize(label,actual):x,y:841.68-top-actual,size:actual,font,color});};
 const rect=(x,y,width,height,color)=>page.drawRectangle({x,y:841.68-y-height,width,height,color});
 const rule=(y)=>page.drawLine({start:{x:38,y:841.68-y},end:{x:557.2,y:841.68-y},thickness:.5,color:line});
 const logo=await doc.embedJpg(logoDataUrl),size=76,logoX=481.2,logoTop=31;
 page.pushOperators(pushGraphicsState(),rectangle(logoX,841.68-logoTop-size,size,size),clip(),endPath());
 const logoHeight=size*logo.height/logo.width;
 page.drawImage(logo,{x:logoX,y:841.68-logoTop-size-(logoHeight-size)/2,width:size,height:logoHeight});
 page.pushOperators(popGraphicsState());
 rect(38,42,28,3,rgb(.70,.55,.30));text('LIQUIDACIÓN DE EXPENSAS',38,59,19,{font:bold,color:ink,maxWidth:425});
 text(month(state.period).toUpperCase(),38,90,11,{color:muted});
 state.expenses.forEach((e,i)=>{const y=122+i*18;if(i%2===0)rect(38,y,519.2,18,rgb(.98,.975,.97));text(e.name,48,y+4,8.5,{maxWidth:365});text(money(e.amount),547.2,y+4,9,{align:'right',maxWidth:120});});
 rect(38,270,519.2,31,ink);text('TOTAL',48,279,10,{font:bold,color:white});text(money(data.total),547.2,277,14,{font:bold,color:white,align:'right',maxWidth:200});
 const x=[38,71,265,363,450,557.2],top=326,h=17;
 rect(38,top,519.2,32,pale);text('UF',46,top+11,8,{font:bold,color:accent});text('TITULAR',79,top+11,8,{font:bold,color:accent});text('TIPOLOGÍA',273,top+11,8,{font:bold,color:accent});text('EXPENSAS',442,top+11,8,{font:bold,color:accent,align:'right'});text('PAGO EN TÉRMINO',549.2,top+11,8,{font:bold,color:accent,align:'right',maxWidth:99});
 data.rows.forEach((r,i)=>{let y=top+32+i*h;if(i%2===1)rect(38,y,519.2,h,rgb(.985,.982,.975));rect(x[4],y,x[5]-x[4],h,pale);text(r.id,46,y+4,8.5,{color:muted});text(r.name,79,y+4,8.5,{maxWidth:178});text(r.rooms===1?'Monoambiente':'Dos ambientes',273,y+4,8,{maxWidth:82});text(unitMoney(r.amount,r.rooms),442,y+4,8.3,{align:'right',maxWidth:75});text(money(r.discounted),549.2,y+4,8.5,{align:'right',maxWidth:91,color:accent});});
 rule(766);text(`Los pagos realizados antes del día ${state.deadlineDay} acceden al beneficio`,38,779,9,{color:muted,maxWidth:519});text(`de un ${state.discount}% de descuento.`,38,793,9,{font:bold,color:accent,maxWidth:519});
 return doc.save();
}
