import assert from 'node:assert/strict';
import {installInteractionGuard,isEditable} from '../interaction-guard.js';
const listeners=new Map();
const doc={addEventListener:(n,fn,opt)=>{assert.equal(opt.capture,true);listeners.set(n,fn)},removeEventListener:(n,fn,opt)=>{assert.equal(opt.capture,true);assert.equal(listeners.get(n),fn);listeners.delete(n)}};
const off=installInteractionGuard(doc);
assert.deepEqual([...listeners.keys()],['selectstart','contextmenu','dragstart']);
const label={closest:()=>null};
const editor={closest:()=>editor};
assert.equal(isEditable(label),false);assert.equal(isEditable(editor),true);assert.equal(isEditable({parentElement:editor}),true);
for(const fn of listeners.values()){let canceled=0;fn({target:label,cancelable:true,preventDefault:()=>canceled++});assert.equal(canceled,1);fn({target:editor,cancelable:true,preventDefault:()=>canceled++});assert.equal(canceled,1);fn({target:label,cancelable:false,preventDefault:()=>canceled++});assert.equal(canceled,1)}
off();assert.equal(listeners.size,0);
console.log('PASS: long-press menu/selection and native drag suppression with editable fields preserved; no touch or pointer event cancellation.');
