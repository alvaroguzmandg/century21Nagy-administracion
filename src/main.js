import './style.css';
import {initial,calculate,money,unitMoney,month,validate,restoreConfiguration} from './model.js';
import {readHistory,saveSettlement} from './history.js';
import {createPdf} from './pdf.js';
const key='sof-ia-administracion-v1';
let state=structuredClone(initial),tab='expenses',pdfUrl;
try{const previous=localStorage.getItem(key);if(previous)state=restoreConfiguration(JSON.parse(previous));}catch{}
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M7 3h7l4 4v14H6V3zM14 3v5h5M9 12h6m-6 4h6"/></svg>';
document.querySelector('#app').innerHTML=`
<header><a class="brand" href="./"><span class="brandmark">s<span>·</span></span><span>sof-ia<span class="brand-sub">administracion</span></span></a><span class="free"><i></i> Gratis · Sin registro</span></header>
<main><div class="intro"><h1>Liquidación de expensas</h1></div>
<div class="workspace"><section class="editor"><div class="panel-top"><span class="step">01</span><h2>Prepará tu liquidación</h2></div>
<div class="periods"><label>Mes de liquidación<input type="month" id="period" required></label><label>Gastos correspondientes a<input type="month" id="expensesPeriod" required></label></div>
<div class="tabs" role="tablist" aria-label="Datos de liquidación"><button role="tab" id="expenses-tab" data-tab="expenses">Gastos <span>8</span></button><button role="tab" id="units-tab" data-tab="units">Unidades <span>24</span></button><button role="tab" id="settings-tab" data-tab="settings">Descuento</button></div><div id="tab-content" role="tabpanel"></div>
<div class="save-state" id="save-state" role="status"></div></section>
<section class="preview-panel"><div class="preview-toolbar"><div><span class="step">02</span><h2>Tu liquidación</h2></div><span class="a4">PDF · A4</span></div><div class="summary"><div><span>Total de gastos</span><strong id="total"></strong></div><div class="unit-count"><strong>24</strong><span>unidades funcionales</span></div></div><div class="paper-area"><div id="paper" class="paper" aria-label="Vista previa de la liquidación"></div></div><div class="download-bar"><button class="secondary" id="save-settlement">Guardar liquidación</button><button class="primary" id="download">${icon} Descargar PDF</button></div><button id="print" class="text-button print-button">Imprimir liquidación</button></section></div>
<section class="history-panel" aria-labelledby="history-title"><div class="history-heading"><h2 id="history-title">Liquidaciones guardadas</h2><span>En este navegador y dispositivo</span></div><div id="history-list"></div></section>
<footer><span>sof-ia-administracion</span><p>El registro se guarda en este navegador. Si borrás sus datos, se elimina.</p></footer></main><div id="toast" role="status"></div><dialog id="reset-dialog"><h2>¿Volver al modelo original?</h2><p>Se reemplazará la liquidación actual. El registro de liquidaciones guardadas se conserva.</p><div><button id="cancel-reset">Cancelar</button><button id="confirm-reset" class="primary">Restablecer modelo</button></div></dialog>`;
const $=s=>document.querySelector(s);
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('show');setTimeout(()=>$('#toast').classList.remove('show'),4000);}
function persist(){try{localStorage.setItem(key,JSON.stringify(state));$('#save-state').textContent='● Borrador guardado en este navegador';}catch{$('#save-state').textContent='No se pudo guardar el borrador. Descargá el PDF para conservarlo.';}}
function renderTab(){
 document.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===tab);b.setAttribute('aria-selected',String(b.dataset.tab===tab));b.tabIndex=b.dataset.tab===tab?0:-1;});
 $('#tab-content').setAttribute('aria-labelledby',tab+'-tab');
 if(tab==='expenses')$('#tab-content').innerHTML=`<div class="list-heading"><span>CONCEPTO</span><span>IMPORTE EN PESOS</span></div><div class="expense-list">${state.expenses.map((e,i)=>`<label class="expense-row"><span>${esc(e.name)}</span><span class="amount-field"><span>$</span><input aria-label="${esc(e.name)}" type="number" min="0" max="10000000000" step="0.01" data-expense="${i}" value="${e.amount}" required></span></label>`).join('')}</div><div class="editor-total"><span>Total a distribuir</span><strong id="editor-total"></strong></div>`;
 if(tab==='units')$('#tab-content').innerHTML=`<div class="units-intro"><p>18 monoambientes · 6 dos ambientes</p></div><div class="unit-list">${state.units.map((u,i)=>`<div class="unit-row"><span class="unit-badge">${u.id}</span><label class="sr-only" for="name-${i}">Titular de unidad ${u.id}</label><input id="name-${i}" data-name="${i}" value="${esc(u.name)}" maxlength="48" required><span class="unit-type">${u.rooms===1?'Monoambiente':'Dos ambientes'}</span></div>`).join('')}</div>`;
 if(tab==='settings')$('#tab-content').innerHTML=`<div class="settings"><div class="section-label">BENEFICIO POR PAGO EN TÉRMINO</div><div class="settings-grid"><label>Descuento (%)<input id="discount" type="number" min="0" max="100" step="0.1" value="${state.discount}" required></label><label>Pago anterior al día<input id="deadlineDay" type="number" min="2" max="28" step="1" value="${state.deadlineDay}" required></label></div><p class="tip" id="discount-help"></p><button class="text-button reset" id="reset">Restablecer modelo original</button></div>`;
 update();
}
function update(){
 const data=calculate(state);$('#total').textContent=money(data.total);if($('#editor-total'))$('#editor-total').textContent=money(data.total);
 if($('#discount-help'))$('#discount-help').textContent=`${state.discount}% de descuento para pagos anteriores al día ${state.deadlineDay}.`;
 $('#paper').innerHTML=`<div class="paper-accent"></div><h3>LIQUIDACIÓN DE EXPENSAS</h3><p class="paper-period">${esc(month(state.period).toUpperCase())}</p><table class="paper-expenses"><tbody>${state.expenses.map(e=>`<tr><td>${esc(e.name)}</td><td>${money(e.amount)}</td></tr>`).join('')}<tr class="paper-total"><td>TOTAL</td><td>${money(data.total)}</td></tr></tbody></table><table class="paper-units"><colgroup><col style="width:6.4%"><col style="width:37.3%"><col style="width:18.9%"><col style="width:16.8%"><col style="width:20.6%"></colgroup><thead><tr><th>UF</th><th>TITULAR</th><th>TIPOLOGÍA</th><th>EXPENSAS</th><th>PAGO EN TÉRMINO</th></tr></thead><tbody>${data.rows.map(r=>`<tr><td>${r.id}</td><td>${esc(r.name)}</td><td>${r.rooms===1?'Monoambiente':'Dos ambientes'}</td><td>${unitMoney(r.amount,r.rooms)}</td><td>${money(r.discounted)}</td></tr>`).join('')}</tbody></table><p class="paper-note">Los pagos realizados antes del día ${state.deadlineDay} acceden al beneficio<br><b>de un ${state.discount}% de descuento.</b></p>`;
 persist();
}
function renderHistory(){
 try{const entries=readHistory(localStorage);$('#history-list').innerHTML=entries.length?entries.map(e=>`<article class="history-row"><div><h3>${esc(month(e.state.period))}</h3><span>${esc(new Intl.DateTimeFormat('es-AR',{dateStyle:'short',timeStyle:'short'}).format(new Date(e.savedAt)))}</span></div><strong>${money(calculate(e.state).total)}</strong><div class="history-actions"><button class="secondary" data-open="${esc(e.id)}">Abrir</button><button class="text-button" data-pdf="${esc(e.id)}">Descargar PDF</button></div></article>`).join(''):'<p class="history-empty">Todavía no guardaste liquidaciones.</p>';}catch{$('#history-list').innerHTML='<p class="history-empty">No se pudo leer el registro de este navegador.</p>';}
}
function downloadBlob(blob,filename){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);}
async function downloadPdf(snapshot){downloadBlob(new Blob([await createPdf(snapshot)],{type:'application/pdf'}),`expensas-${snapshot.period}.pdf`);}
function formValid(){for(const input of document.querySelectorAll('input'))if(!input.checkValidity()){input.reportValidity();return false;}try{validate(state);return true;}catch(e){toast(e.message);return false;}}
function setPeriodFields(){$('#period').value=state.period;$('#expensesPeriod').value=state.expensesPeriod;}
setPeriodFields();
document.addEventListener('input',e=>{const t=e.target;if(!t.checkValidity())return;let changed=true;if(t.dataset.expense!==undefined)state.expenses[t.dataset.expense].amount=Number(t.value);else if(t.dataset.name!==undefined){if(!t.value.trim())return;state.units[t.dataset.name].name=t.value;}else if(['period','expensesPeriod'].includes(t.id))state[t.id]=t.value;else if(['discount','deadlineDay'].includes(t.id))state[t.id]=Number(t.value);else changed=false;if(changed)update();});
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.tab){if(!formValid())return;tab=b.dataset.tab;renderTab();}
 if(b.id==='save-settlement'){if(!formValid())return;try{const result=saveSettlement(localStorage,state);renderHistory();toast(result.duplicate?'Esta liquidación ya está guardada.':'Liquidación guardada.');}catch{toast('No se pudo guardar la liquidación. El almacenamiento del navegador no está disponible o está lleno.');}}
 if(b.dataset.open){try{const entry=readHistory(localStorage).find(e=>e.id===b.dataset.open);if(!entry)throw Error();state=structuredClone(entry.state);setPeriodFields();renderTab();toast('Liquidación abierta.');$('#period').focus();}catch{toast('No se pudo abrir la liquidación.');}}
 if(b.dataset.pdf){b.disabled=true;try{const entry=readHistory(localStorage).find(e=>e.id===b.dataset.pdf);if(!entry)throw Error();await downloadPdf(entry.state);}catch{toast('No se pudo descargar la liquidación.');}finally{b.disabled=false;}}
 if(b.id==='download'||b.id==='print'){if(!formValid())return;b.disabled=true;try{const snapshot=structuredClone(state);if(b.id==='download')await downloadPdf(snapshot);else{const blob=new Blob([await createPdf(snapshot)],{type:'application/pdf'});if(pdfUrl)URL.revokeObjectURL(pdfUrl);pdfUrl=URL.createObjectURL(blob);const frame=document.createElement('iframe');frame.className='print-frame';frame.src=pdfUrl;frame.title='PDF para imprimir';frame.onload=()=>{try{frame.contentWindow.focus();frame.contentWindow.print();}catch{window.open(pdfUrl,'_blank','noopener');}setTimeout(()=>frame.remove(),60000);};document.body.append(frame);}}catch{toast('No se pudo generar el PDF. Intentá nuevamente.');}finally{b.disabled=false;}}
 if(b.id==='reset')$('#reset-dialog').showModal();
 if(b.id==='cancel-reset')$('#reset-dialog').close();
 if(b.id==='confirm-reset'){state=structuredClone(initial);setPeriodFields();$('#reset-dialog').close();renderTab();toast('Modelo original restablecido.');}
});
$('.tabs').addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();if(!formValid())return;const tabs=['expenses','units','settings'];let i=tabs.indexOf(tab);i=e.key==='Home'?0:e.key==='End'?2:(i+(e.key==='ArrowRight'?1:2))%3;tab=tabs[i];renderTab();$('#'+tab+'-tab').focus();});
renderTab();renderHistory();
