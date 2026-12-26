// Keep the existing text nodes and leave layout alone when a reading is stable.
export function label(id,value){
 const el=document.getElementById(id),text=String(value)
 if(el.textContent!==text)el.textContent=text
}
export function hidden(id,value){
 const el=document.getElementById(id)
 if(el.hidden!==value)el.hidden=value
}
