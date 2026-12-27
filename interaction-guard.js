// Prevent iPad's long-press Look Up/Search and native image drag from interrupting play.
// Never cancel touch/pointer events: swipes, painting and joystick movement still work.
const EDITABLE='input:not([type]),input[type="text"],input[type="search"],input[type="email"],input[type="url"],input[type="tel"],input[type="password"],input[type="number"],textarea,[contenteditable="true"],[contenteditable="plaintext-only"]';
export function isEditable(target){
 const el=target?.closest?target:target?.parentElement;
 return !!(el?.closest?.(EDITABLE)||el?.isContentEditable);
}
export function installInteractionGuard(doc){
 const preventNativeMenu=e=>{if(!isEditable(e.target)&&e.cancelable)e.preventDefault()};
 for(const type of ['selectstart','contextmenu','dragstart'])doc.addEventListener(type,preventNativeMenu,{capture:true});
 return ()=>{for(const type of ['selectstart','contextmenu','dragstart'])doc.removeEventListener(type,preventNativeMenu,{capture:true})};
}
