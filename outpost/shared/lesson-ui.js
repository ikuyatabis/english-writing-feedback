(function(){
"use strict";
const el=id=>document.getElementById(id);
const lesson=JSON.parse(el("lesson-data").textContent);
const task=lesson.kind==="task";
function getAnswer(){
 return task?[1,2,3,4].map(i=>el("answer"+i).value):el("answer").value;
}
function refresh(){
 const photo=el("answerFile").checked;
 el("textAnswers").hidden=photo;
 el("photoGuide").hidden=!photo;
 if(el("wordCount"))el("wordCount").textContent=OutpostCore.countWords(getAnswer())+"語";
}
el("answerFile").addEventListener("change",refresh);
el("textAnswers").addEventListener("input",refresh);
async function copyText(t){
 if(navigator.clipboard&&window.isSecureContext){try{await navigator.clipboard.writeText(t);return true;}catch(e){}}
 const ta=document.createElement("textarea");ta.value=t;ta.style.position="fixed";ta.style.opacity="0";ta.style.left="-9999px";
 document.body.appendChild(ta);ta.focus();ta.select();let ok=false;
 try{ok=document.execCommand("copy");}catch(e){}ta.remove();return ok;
}

el("go").addEventListener("click",async()=>{
 const f=el("feedback");f.className="";f.textContent="";el("manualBox").style.display="none";
 let prompt;
 const photo=el("answerFile").checked;
 try{
  const selected=document.querySelector('input[name="outputFormat"]:checked');
  const builder=lesson.kind==="keio"?window.OutpostKeioPrompt:OutpostCore.buildPrompt;
  prompt=builder(lesson,{mode:selected?selected.value:"screen",photo,answer:getAnswer()});
 }catch(e){f.className="error";f.textContent=e.message;return;}
 const clipboardResult=copyText(prompt);
 let tab=null;
 try{tab=window.open("https://chatgpt.com/","_blank");}catch(e){}
 if(tab){try{tab.opener=null;}catch(e){}}
 let copied=false;
 try{copied=await clipboardResult;}catch(e){}
 el("manual").value=prompt;
 if(copied){f.textContent="採点用データをコピーしました。ChatGPTの入力欄に貼り付け、 "+(lesson.kind==="keio"?"討論本文・設問・注意事項":"問題文")+"を貼り付けるか添付してください。"+(photo?" 答案の写真・PDFも忘れずに添付してください。":"");}
 else {el("manualBox").style.display="block";f.className="error";f.textContent="自動コピーできませんでした。下の欄から手動でコピーしてください。";}
 if(!tab){el("manualBox").style.display="block";f.textContent+=" 新しいタブが開かなかった場合は、下のリンクからChatGPTを開いてください。";}
});
refresh();
if(typeof LabDraft!=="undefined")LabDraft.mount({id:"outpost-2026-winter-"+lesson.id,anchor:"#go"});
})();
