import './style.css';
import {initial,calculate,money,unitMoney,month,validate,restoreConfiguration} from './model.js';
import {readHistory,saveSettlement,deleteSettlement,getSettlement,downloadSettlement} from './remote-history.js';
import {readHistory as readLocalHistory,historyKey} from './history.js';
import {logoDataUrl} from './brand.js';
import {loadDraft,saveDraft} from './remote-draft.js';
let state=structuredClone(initial),tab='expenses',pendingDeleteId,historyGeneration=0;
let draftBase=structuredClone(initial),draftRevision=null,draftReady=false,draftLoading=true,draftSaving=false,draftPhase='loaded',draftIssue='';
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M7 3h7l4 4v14H6V3zM14 3v5h5M9 12h6m-6 4h6"/></svg>';
document.querySelector('#app').innerHTML=`
<header><a class="brand" href="./" aria-label="Century 21 Nagy Administración"><img class="brand-logo" src="${logoDataUrl}" alt="Century 21 Nagy · Administración de consorcios"><span class="brand-wordmark">CENTURY 21 <b>NAGY</b><span class="brand-sub">ADMINISTRACIÓN DE CONSORCIOS</span></span></a></header>
<main><div class="intro"><h1>Liquidación de expensas</h1></div>
<div class="workspace"><section class="editor"><div class="panel-top"><span class="step">01</span><h2>Prepará tu liquidación</h2></div>
<div class="periods"><label>Mes de liquidación<input type="month" id="period" required></label><label>Gastos correspondientes a<input type="month" id="expensesPeriod" required></label></div>
<div class="tabs" role="tablist" aria-label="Datos de liquidación"><button role="tab" id="expenses-tab" data-tab="expenses">Gastos <span>8</span></button><button role="tab" id="units-tab" data-tab="units">Unidades <span>24</span></button><button role="tab" id="settings-tab" data-tab="settings">Descuento</button></div><div id="tab-content" role="tabpanel"></div>
<div class="save-state"><button class="secondary" id="save-draft" disabled>Guardar borrador</button><span class="draft-status" id="save-state" role="status" aria-live="polite">Cargando borrador…</span></div><p class="draft-error" id="draft-error" role="alert" hidden></p><button class="text-button" id="reload-draft" hidden>Cargar gastos actualizados</button></section>
<section class="preview-panel"><div class="preview-toolbar"><div><span class="step">02</span><h2>Tu liquidación</h2></div><span class="a4">PDF · A4</span></div><div class="summary"><div><span>Total de gastos</span><strong id="total"></strong></div><div class="unit-count"><strong>24</strong><span>unidades funcionales</span></div></div><div class="paper-area"><div id="paper" class="paper" aria-label="Vista previa de la liquidación"></div></div><div class="download-bar"><button class="secondary" id="save-settlement" disabled>Guardar liquidación</button><button class="primary" id="download" disabled>${icon} Descargar PDF</button></div></section></div>
<section class="history-panel" aria-labelledby="history-title"><div class="history-heading"><h2 id="history-title" tabindex="-1">Liquidaciones guardadas</h2><span>Registro compartido · guardado en servidor</span></div><div id="local-migration"></div><div id="history-list"></div></section>
<footer><span>CENTURY 21 NAGY · Administración</span><p>Las liquidaciones guardadas están disponibles para cualquiera que abra este enlace.</p></footer></main><div id="toast" role="status"></div><dialog id="reset-dialog"><h2>¿Volver al modelo original?</h2><p>Se reemplazará la liquidación actual. El registro de liquidaciones guardadas se conserva.</p><div><button id="cancel-reset">Cancelar</button><button id="confirm-reset" class="primary">Restablecer modelo</button></div></dialog><dialog id="delete-dialog" aria-labelledby="delete-title" aria-describedby="delete-description"><form id="delete-form"><h2 id="delete-title">Eliminar liquidación</h2><p id="delete-entry"></p><p id="delete-description">Esta liquidación se eliminará del registro. Para confirmar, escribí <strong>borrar</strong>.</p><label for="delete-confirmation">Palabra de confirmación</label><input id="delete-confirmation" name="confirmation" type="text" autocomplete="off" spellcheck="false" autocapitalize="none" pattern="borrar" required><p id="delete-error" role="alert" hidden></p><div class="dialog-actions"><button type="button" id="cancel-delete">Cancelar</button><button type="submit" id="confirm-delete" class="primary" disabled>Eliminar liquidación</button></div></form></dialog><dialog id="reload-draft-dialog" aria-labelledby="reload-draft-title"><h2 id="reload-draft-title">¿Cargar gastos actualizados?</h2><p>Se reemplazarán los cambios que todavía no guardaste por el borrador del servidor.</p><div><button id="cancel-reload-draft">Cancelar</button><button class="primary" id="confirm-reload-draft">Cargar gastos actualizados</button></div></dialog>`;
const $=s=>document.querySelector(s);
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('show');setTimeout(()=>$('#toast').classList.remove('show'),4000);}
function legacyDraft(){try{const raw=localStorage.getItem('sof-ia-administracion-v1');return raw?restoreConfiguration(JSON.parse(raw)):initial;}catch{return initial;}}
function hasUnsavedChanges(){return JSON.stringify(state)!==JSON.stringify(draftBase)||[...document.querySelectorAll('.editor input')].some(input=>!input.checkValidity());}
function updateDraftControls(){
 const status=$('#save-state'),busy=draftLoading||draftSaving;status.className='draft-status';
 if(draftLoading)status.textContent='Cargando borrador…';
 else if(draftSaving)status.textContent='Guardando borrador…';
 else if(!draftReady){status.textContent='No se pudo cargar el borrador';status.classList.add('draft-status--error');}
 else if(hasUnsavedChanges()){status.textContent='Los cambios todavía no se han guardado';status.classList.add('draft-status--error');}
 else{status.textContent=draftPhase==='saved'?'Cambios guardados':'Gastos actualizados';status.classList.add('draft-status--saved');}
 $('#save-draft').disabled=busy||!draftReady;$('#reload-draft').hidden=!draftIssue;$('#reload-draft').disabled=busy;$('#reload-draft').textContent=draftReady?'Cargar gastos actualizados':'Reintentar carga';$('#draft-error').textContent=draftIssue;$('#draft-error').hidden=!draftIssue;
 for(const input of document.querySelectorAll('.editor input,.editor .tabs button,#reset'))input.disabled=busy||!draftReady;
}
async function refreshDraft(){
 draftLoading=true;draftIssue='';updateDraftControls();
 try{const draft=await loadDraft();state=structuredClone(draft?.state||legacyDraft());draftBase=structuredClone(draft?.state||initial);draftRevision=draft?.revision||null;draftReady=true;draftPhase='loaded';setPeriodFields();renderTab();}
 catch{draftIssue='No se pudo cargar el borrador del servidor. Reintentá antes de editar los gastos.';}
 finally{draftLoading=false;updateDraftControls();$('#save-settlement').disabled=!draftReady;$('#download').disabled=!draftReady;}
}
async function storeDraft(){
 if(!formValid())return;const snapshot=structuredClone(state);draftSaving=true;draftIssue='';updateDraftControls();
 try{const draft=await saveDraft(snapshot,draftRevision);state=structuredClone(draft.state);draftBase=structuredClone(state);draftRevision=draft.revision;draftPhase='saved';setPeriodFields();renderTab();}
 catch(error){draftIssue=error.message||'No se pudo guardar el borrador. Intentá nuevamente.';}
 finally{draftSaving=false;updateDraftControls();}
}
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
 $('#paper').innerHTML=`<div class="paper-heading"><img class="paper-logo" src="${logoDataUrl}" alt="Century 21 Nagy"><div class="paper-accent"></div><h3>LIQUIDACIÓN DE EXPENSAS</h3><p class="paper-period">${esc(month(state.period).toUpperCase())}</p></div><table class="paper-expenses"><tbody>${state.expenses.map(e=>`<tr><td>${esc(e.name)}</td><td>${money(e.amount)}</td></tr>`).join('')}<tr class="paper-total"><td>TOTAL</td><td>${money(data.total)}</td></tr></tbody></table><table class="paper-units"><colgroup><col style="width:6.4%"><col style="width:37.3%"><col style="width:18.9%"><col style="width:16.8%"><col style="width:20.6%"></colgroup><thead><tr><th>UF</th><th>TITULAR</th><th>TIPOLOGÍA</th><th>EXPENSAS</th><th>PAGO EN TÉRMINO</th></tr></thead><tbody>${data.rows.map(r=>`<tr><td>${r.id}</td><td>${esc(r.name)}</td><td>${r.rooms===1?'Monoambiente':'Dos ambientes'}</td><td>${unitMoney(r.amount,r.rooms)}</td><td>${money(r.discounted)}</td></tr>`).join('')}</tbody></table><p class="paper-note">Los pagos realizados antes del día ${state.deadlineDay} acceden al beneficio<br><b>de un ${state.discount}% de descuento.</b></p>`;
 updateDraftControls();
}
async function renderHistory(){
 const generation=++historyGeneration;
 $('#history-list').setAttribute('aria-busy','true');
 try{const entries=await readHistory();if(generation!==historyGeneration)return;$('#history-list').innerHTML=entries.length?entries.map(e=>`<article class="history-row"><div><h3>${esc(month(e.state.period))}</h3><span>${esc(new Intl.DateTimeFormat('es-AR',{dateStyle:'short',timeStyle:'short'}).format(new Date(e.savedAt)))}</span></div><strong>${money(calculate(e.state).total)}</strong><div class="history-actions"><button class="secondary" data-open="${esc(e.id)}">Abrir</button><button class="text-button" data-pdf="${esc(e.id)}">Descargar PDF</button><button class="text-button delete-button" data-delete="${esc(e.id)}">Eliminar</button></div></article>`).join(''):'<p class="history-empty">Todavía no guardaste liquidaciones.</p>';}catch{if(generation!==historyGeneration)return;$('#history-list').innerHTML='<p class="history-empty">No se pudo cargar el registro del servidor. <button class="text-button" id="retry-history">Reintentar</button></p>';}finally{if(generation===historyGeneration)$('#history-list').setAttribute('aria-busy','false');}
}
function renderMigration(){
 try{const entries=readLocalHistory(localStorage);$('#local-migration').innerHTML=entries.length?`<p>Hay ${entries.length} liquidación${entries.length===1?'':'es'} guardada${entries.length===1?'':'s'} solo en este navegador.</p><button class="secondary" id="migrate-history">Subir al registro compartido</button>`:'';}catch{$('#local-migration').textContent='No se pudieron leer las liquidaciones anteriores de este navegador.';}
}
function downloadBlob(blob,filename){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);}
async function downloadPdf(snapshot){const {createPdf}=await import('./pdf.js');downloadBlob(new Blob([await createPdf(snapshot)],{type:'application/pdf'}),`expensas-${snapshot.period}.pdf`);}
function formValid(){if(!draftReady||draftLoading||draftSaving){toast('Esperá a que termine de cargar o guardar el borrador.');return false;}for(const input of document.querySelectorAll('.editor input'))if(!input.checkValidity()){input.reportValidity();return false;}try{validate(state);return true;}catch(e){toast(e.message);return false;}}
function setPeriodFields(){$('#period').value=state.period;$('#expensesPeriod').value=state.expensesPeriod;}
setPeriodFields();
document.addEventListener('input',e=>{const t=e.target;if(t.id==='delete-confirmation'){$('#confirm-delete').disabled=t.value!=='borrar';$('#delete-error').hidden=true;return;}if(!t.closest('.editor'))return;if(t.dataset.name!==undefined)t.setCustomValidity(t.value.trim()?'':'Ingresá el nombre del titular.');if(!t.checkValidity()){updateDraftControls();return;}let changed=true;if(t.dataset.expense!==undefined)state.expenses[t.dataset.expense].amount=Number(t.value);else if(t.dataset.name!==undefined)state.units[t.dataset.name].name=t.value;else if(['period','expensesPeriod'].includes(t.id))state[t.id]=t.value;else if(['discount','deadlineDay'].includes(t.id))state[t.id]=Number(t.value);else changed=false;if(changed)update();});
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
 if(b.id==='save-draft')await storeDraft();
 if(b.id==='reload-draft'){if(hasUnsavedChanges())$('#reload-draft-dialog').showModal();else await refreshDraft();}
 if(b.id==='cancel-reload-draft')$('#reload-draft-dialog').close();
 if(b.id==='confirm-reload-draft'){$('#reload-draft-dialog').close();await refreshDraft();}
 if(b.dataset.tab){if(!formValid())return;tab=b.dataset.tab;renderTab();}
 if(b.id==='retry-history')await renderHistory();
 if(b.id==='migrate-history'){b.disabled=true;try{const entries=readLocalHistory(localStorage);for(const entry of entries)await saveSettlement(entry.state,entry.savedAt);localStorage.removeItem(historyKey);renderMigration();await renderHistory();toast('Liquidaciones anteriores guardadas en el servidor.');}catch(error){toast(error.message);}finally{b.disabled=false;}}
 if(b.id==='save-settlement'){if(!formValid())return;const snapshot=structuredClone(state);b.disabled=true;try{const result=await saveSettlement(snapshot);await renderHistory();toast(result.duplicate?'Esta liquidación ya está guardada en el servidor.':'Liquidación guardada en el servidor.');}catch(error){toast(error.message);}finally{b.disabled=false;}}
 if(b.dataset.delete){b.disabled=true;try{const entry=await getSettlement(b.dataset.delete);pendingDeleteId=entry.id;$('#delete-entry').textContent=`${month(entry.state.period)} · ${money(calculate(entry.state).total)} · ${new Intl.DateTimeFormat('es-AR',{dateStyle:'short',timeStyle:'short'}).format(new Date(entry.savedAt))}`;$('#delete-form').reset();$('#confirm-delete').disabled=true;$('#delete-error').hidden=true;$('#delete-dialog').showModal();$('#delete-confirmation').focus();}catch{toast('No se pudo abrir la confirmación de eliminación.');}finally{b.disabled=false;}}
 if(b.id==='cancel-delete')$('#delete-dialog').close();
 if(b.dataset.open){if(draftLoading||draftSaving){toast('Esperá a que termine de cargar o guardar el borrador.');return;}try{const entry=await getSettlement(b.dataset.open);if(!entry)throw Error();state=structuredClone(entry.state);setPeriodFields();renderTab();toast('Liquidación abierta.');$('#period').focus();}catch{toast('No se pudo abrir la liquidación.');}}
 if(b.dataset.pdf){b.disabled=true;try{const file=await downloadSettlement(b.dataset.pdf);downloadBlob(file.blob,file.filename);}catch(error){toast(error.message);}finally{b.disabled=false;}}
 if(b.id==='download'){if(!formValid())return;b.disabled=true;try{await downloadPdf(structuredClone(state));}catch{toast('No se pudo generar el PDF. Intentá nuevamente.');}finally{b.disabled=false;}}
 if(b.id==='reset')$('#reset-dialog').showModal();
 if(b.id==='cancel-reset')$('#reset-dialog').close();
 if(b.id==='confirm-reset'){state=structuredClone(initial);setPeriodFields();$('#reset-dialog').close();renderTab();toast('Modelo original restablecido.');}
});
$('.tabs').addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();if(!formValid())return;const tabs=['expenses','units','settings'];let i=tabs.indexOf(tab);i=e.key==='Home'?0:e.key==='End'?2:(i+(e.key==='ArrowRight'?1:2))%3;tab=tabs[i];renderTab();$('#'+tab+'-tab').focus();});
$('#delete-form').addEventListener('submit',async e=>{
 e.preventDefault();if(!pendingDeleteId||$('#delete-confirmation').value!=='borrar')return;
 $('#confirm-delete').disabled=true;$('#cancel-delete').disabled=true;
 try{await deleteSettlement(pendingDeleteId,$('#delete-confirmation').value);$('#delete-dialog').close();await renderHistory();$('#history-title').focus();toast('Liquidación eliminada.');}catch{$('#delete-error').textContent='No se pudo eliminar la liquidación. El registro se conserva; intentá nuevamente.';$('#delete-error').hidden=false;}finally{$('#confirm-delete').disabled=$('#delete-confirmation').value!=='borrar';$('#cancel-delete').disabled=false;}
});
$('#delete-dialog').addEventListener('cancel',e=>{if($('#cancel-delete').disabled)e.preventDefault();});
$('#delete-dialog').addEventListener('close',()=>{pendingDeleteId=undefined;$('#delete-form').reset();$('#confirm-delete').disabled=true;$('#delete-error').hidden=true;});
renderTab();renderMigration();renderHistory();refreshDraft();
