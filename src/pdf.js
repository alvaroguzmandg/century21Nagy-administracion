import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import {calculate,month} from './model.js';
const number=n=>n.toFixed(2).replace('.',',');
export async function createPdf(state){
 const doc=await PDFDocument.create(); doc.setTitle('Liquidación de expensas '+month(state.period));doc.setAuthor('sof-ia-administracion');
 const page=doc.addPage([595.2,841.68]), regular=await doc.embedFont(StandardFonts.Helvetica),bold=await doc.embedFont(StandardFonts.HelveticaBold);
 const data=calculate(state), black=rgb(0,0,0),blue=rgb(0.65,0.79,0.92);
 const text=(value,x,top,size=10,font=regular,maxWidth)=>{let label=String(value).replace(/[\u0000-\u001f\u007f]/g,' '); try{font.encodeText(label);}catch{label=label.replace(/[^\x20-\xFFÑñ€]/g,'?');}let actual=size;if(maxWidth)actual=Math.min(size,maxWidth/font.widthOfTextAtSize(label,size)*size); page.drawText(label,{x,y:841.68-top-actual,size:actual,font,color:black});};
 const box=(x,y,w,h,fill)=>page.drawRectangle({x,y:841.68-y-h,width:w,height:h,borderWidth:0.7,borderColor:black,...(fill?{color:fill}:{})});
 const right=(v,x,top,size=10)=>{const actual=Math.min(size,58/regular.widthOfTextAtSize(v,size)*size);text(v,x-regular.widthOfTextAtSize(v,actual),top,actual);};
 text('LIQUIDACIÓN DE EXPENSAS '+month(state.period).split(' de ')[0].toUpperCase(),54,129,18,bold,490);
 const x=[51,194,284,346,499],start=239,h=15.3;
 state.expenses.forEach((e,i)=>{let y=start+i*h;box(x[0],y,x[2]-x[0],h);if(i)box(x[1],y,x[2]-x[1],h);box(x[2],y,x[3]-x[2],h);text(e.name,x[0]+2,y+2,10,regular,x[2]-x[0]-5);right(number(e.amount),x[3]-2,y+2,9.5);});
 let y=start+8*h;box(x[0],y,x[1]-x[0],h);box(x[1],y,x[2]-x[1],h);box(x[2],y,x[3]-x[2],h);text('TOTAL',x[0]+2,y+2);right(number(data.total),x[3]-2,y+2,9.5);
 const top=407;box(x[3],top-h,x[4]-x[3],h,blue);text('DESCUENTO PAGO EN TERMINO',x[3]+2,top-h+2,9.5,regular,x[4]-x[3]-4);
 data.rows.forEach((r,i)=>{const yy=top+i*h;for(let j=0;j<4;j++)box(x[j],yy,x[j+1]-x[j],h,j===3?blue:undefined);text('UIF '+r.id+' '+r.name,x[0]+2,yy+2,10,regular,x[1]-x[0]-5);text(r.rooms===1?'Monoambiente':'Dos Ambientes',x[1]+2,yy+2,10,regular,x[2]-x[1]-5);right(number(r.amount),x[3]-2,yy+2,9.5);right(number(r.discounted),x[4]-2,yy+2,10);});
 text(`NOTA   LOS PAGOS REALIZADOS ANTES DEL DIA ${state.deadlineDay}, ACCEDEN AL BENEFICIO DE UN ${state.discount}% DESCUENTO`,51,797,8,regular,493);
 return doc.save();
}
