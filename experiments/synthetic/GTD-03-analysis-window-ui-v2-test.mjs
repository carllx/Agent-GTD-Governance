// 固定离线界面的 DOM 替身事件测试；非浏览器布局、真实触控或跨端验证。
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const raw=readFileSync(new URL('./GTD-03-analysis-window-ui-v2.html',import.meta.url),'utf8');
const data=raw.match(/<script type="application\/json" id="fixture">([\s\S]*?)<\/script>/)[1];
const js=raw.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
class E{
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.attributes={};this.events={};this.classList={add(){},remove(){}};this.textContent=''}
 append(...kids){this.children.push(...kids)}
 replaceChildren(...kids){this.children=kids}
 get firstChild(){return this.children[0]}
 setAttribute(k,v){this.attributes[k]=v}
 addEventListener(k,fn){this.events[k]=fn}
}
const nodes=new Map(),document={createElement:t=>new E(t),getElementById:id=>{if(!nodes.has(id))nodes.set(id,new E(id));return nodes.get(id)}};
document.getElementById('fixture').textContent=data;
const a=new Function('document',js+';return {$,rows,risks,classified}') (document);
const $=a.$, orig=structuredClone(a.rows), row=k=>a.rows.find(r=>r.id===k), pending=()=> $('pending').children.filter(r=>r.dataset.id), risky=()=> $('risk').children.filter(r=>r.dataset.id), quad=i=>$('matrix').children[i], ids=rs=>rs.map(r=>r.dataset.id);
const t=(label,fn)=>{fn();console.log('PASS '+label)};
t('任务默认、项目不混、无重复风险卡',()=>{assert.equal($('tasks').attributes['aria-pressed'],'true');assert(ids(pending()).includes('B'));assert(!ids(pending()).includes('P1'));assert(ids(risky()).includes('P5'));assert(ids(risky()).includes('F'));assert(ids(risky()).includes('D'));assert(ids(risky()).includes('D2'));assert(!ids(pending()).some(i=>ids(risky()).includes(i)))});
t('两轴四个真实目标 DOM 结构',()=>{assert.deepEqual($('matrix').children.map(x=>x.children[0].textContent),['重要 · 紧急','重要 · 不紧急','不重要 · 紧急','不重要 · 不紧急'])});
t('拖放同一ID只改人工分类，并退出待分析',()=>{quad(1).events.drop({preventDefault(){},dataTransfer:{getData:()=> 'B'}});assert(!ids(pending()).includes('B'));assert(quad(1).children.some(x=>x.dataset.id==='B'));assert.deepEqual(row('B'),{...orig.find(r=>r.id==='B'),importance:'high',effective_urgency:'not_urgent',override_lock:true});assert.deepEqual(a.rows.filter(r=>r.id!=='B'),orig.filter(r=>r.id!=='B'))});
t('结束本轮收起卡片，保留任务和分类',()=>{$('finish').onclick();assert(!ids(pending()).includes('B'));assert($('matrix').children.every(x=>x.children.length===1));assert.equal(row('B').importance,'high')});
t('主动重新分析；两步点击无额外数据副本',()=>{$('review').onchange({target:{value:'B'}});quad(3).children[0].onclick();assert.equal(row('B').importance,'low');assert.equal(row('B').effective_urgency,'not_urgent');assert.equal(a.rows.length,orig.length)});
t('风险跨层、人工降级不隐藏客观风险或改变截止',()=>{$('risk').children.find(x=>x.dataset.id==='P5').onclick();assert.equal($('projects').attributes['aria-pressed'],'true');quad(3).children[0].onclick();assert(ids(risky()).includes('P5'));assert.equal(row('P5').hard_deadline,orig.find(r=>r.id==='P5').hard_deadline);assert.equal(row('P5').effective_urgency,'not_urgent')});
t('高风险未分类可直接选并仍保留风险、不重复待分析',()=>{$('risk').children.find(x=>x.dataset.id==='F').onclick();quad(3).children[0].onclick();assert.equal(row('F').effective_urgency,'not_urgent');assert(ids(risky()).includes('F'));assert(!ids(pending()).includes('F'))});
t('跨范围、未知对象、终止对象拖放拒绝',()=>{const before=JSON.stringify(a.rows);for(const k of ['P1','UNKNOWN','A'])quad(0).events.drop({preventDefault(){},dataTransfer:{getData:()=>k}});assert.equal(JSON.stringify(a.rows),before)});
t('风险卡回显人工分类和仍有风险，收起后仍可原入口重评',()=>{$('finish').onclick();const p=$('risk').children.find(x=>x.dataset.id==='P5');assert(p.children[0].textContent.includes('不重要 · 不紧急（人工） · 风险仍在'));assert(!ids(pending()).includes('P5'));$('projects').onclick();assert(!$('review').children.some(x=>x.value==='P5'));p.onclick();quad(0).children[0].onclick();const now=$('risk').children.find(x=>x.dataset.id==='P5');assert(now.children[0].textContent.includes('重要 · 紧急（人工）'));assert(!now.children[0].textContent.includes('风险仍在'));assert(now.children[1].textContent.includes('硬截止'));assert.equal(row('P5').hard_deadline,orig.find(r=>r.id==='P5').hard_deadline)});
t('退出后不丢同名、重复发生期、风险',()=>{$('finish').onclick();assert.equal(a.rows.length,orig.length);assert.equal(row('E').occurrence_id,orig.find(r=>r.id==='E').occurrence_id);assert.deepEqual(row('E').history,orig.find(r=>r.id==='E').history);assert.equal(row('P1V').title,row('P5V').title);assert(ids(risky()).includes('P5')&&ids(risky()).includes('F'))});
