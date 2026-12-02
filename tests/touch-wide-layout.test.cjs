'use strict';
/* 📱 A touch screen wider than a phone held upright (an iPhone Duo opened, or any phone on its side) is filled edge to edge by
   the phone layout. The desktop build, a mouse-driven browser window and the 900px desktop layout are left as they were. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..');
const css=fs.readFileSync(path.join(root,'style.css'),'utf8'),js=fs.readFileSync(path.join(root,'game.js'),'utf8');

test('the phone column is 480px wide, and only a touch-first web screen under 900px lifts that',()=>{
 assert.match(css,/#app\{width:100%;max-width:480px;/,'the column itself is untouched');
 const rule=css.match(/@media \(max-width:899px\)\{html\.touchweb #app\{([^}]*)\}\}/);
 assert.ok(rule,'the wide rule is inside max-width:899px and asks for html.touchweb');
 assert.match(rule[1],/max-width:none/);
 assert.match(rule[1],/width:calc\(100% - env\(safe-area-inset-left,0px\) - env\(safe-area-inset-right,0px\)\)/,'it stops at the side bands of a phone on its side');
 const bare=css.replace(/\/\*[\s\S]*?\*\//g,'');   /* the rule's own comment names the class */
 assert.equal((bare.match(/html\.touchweb/g)||[]).length,1,'nothing else hangs on the class');
 assert.ok(css.indexOf('html.touchweb #app')<css.indexOf('@media (min-width:900px)'),'the desktop layout comes later and is not inside the rule');
});

test('game.js marks the page only for a touch-first screen in the browser, never the desktop build',()=>{
 const line=js.split('\n').find(l=>l.includes("classList.add('touchweb')"));
 assert.ok(line,'the class is set in game.js');
 const run=(ua,desktop,coarse)=>{
  const added=[];
  const ctx={window:{desktop,matchMedia:q=>({matches:coarse&&/pointer:coarse/.test(q)})},matchMedia:q=>({matches:coarse&&/pointer:coarse/.test(q)}),
   IS_TOUCH:/iPhone|iPad|iPod|Android/i.test(ua),document:{documentElement:{classList:{add:c=>added.push(c)}}}};
  vm.runInNewContext(line,ctx);return added;
 };
 assert.deepEqual(run('Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X)',undefined,true),['touchweb'],'an iPhone');
 assert.deepEqual(run('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',undefined,true),['touchweb'],'a touch screen that calls itself a Mac');
 assert.deepEqual(run('Mozilla/5.0 (Windows NT 10.0; Win64; x64)',undefined,false),[],'a mouse-driven browser window keeps its column');
 assert.deepEqual(run('Mozilla/5.0 (Windows NT 10.0; Win64; x64)',{},true),[],'the desktop build on a touch laptop or handheld');
 assert.deepEqual(run('Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X)',{},true),[],'the desktop build, whatever it is called');
});
