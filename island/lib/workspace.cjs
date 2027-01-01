// File access authority lives here, never in model output or in the renderer.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { TextDecoder } = require('node:util');
const limit = 48 * 1024;
const editable = /\.(?:txt|md|css|html?|[cm]?jsx?|[cm]?tsx?|py|rs|php|go|java|c|cpp|json|toml|yaml|yml|vue|svelte|scss|sql|xml)$/i;
function assert(test, reason) { if (!test) throw Error(reason); }
function realFolder(p) {
  const r = fs.realpathSync.native(p);
  assert(fs.statSync(r).isDirectory() && !r.startsWith('\\\\'), 'Select a folder on a local drive.');
  return r;
}
function relative(root, target) {
  assert(path.isAbsolute(target),'Choose an absolute path.');
  const file = path.relative(root, target);
  const parts = file.split(path.sep);
  assert(file && !path.isAbsolute(file) && !parts.some(p => !p || p.startsWith('.') ||
    /[:\x00-\x1f\u202a-\u202e\u2066-\u2069]/.test(p) || /[ .]$/.test(p) ||
    /^(node_modules|target|vendor|runtime)$/i.test(p)), 'Choose a regular source file in the chosen project.');
  return parts;
}
function snapshot(root, target) {
  assert(fs.realpathSync.native(root)===root,'The project folder changed.');
  const parts = relative(root, target);
  assert(editable.test(target), 'Choose a supported text or source file.');
  let file = root;
  for (const part of parts) {
    file = path.join(file, part);
    assert(!fs.lstatSync(file).isSymbolicLink(), 'Links and junctions are excluded.');
  }
  assert(fs.realpathSync.native(file) === file, 'This file has an indirect path.');
  const st = fs.lstatSync(file);
  assert(st.isFile() && st.nlink === 1 && st.size <= limit, 'Choose a single regular UTF-8 file up to 48 KiB.');
  const bytes = fs.readFileSync(file);
  const text = new TextDecoder('utf-8', {fatal:true,ignoreBOM:true}).decode(bytes);
  assert(!text.includes('\0') && bytes.length <= limit, 'Binary files are excluded.');
  return {root,file,text,mode:st.mode,dev:st.dev,ino:st.ino,mtime:st.mtimeMs};
}
function same(old) {
  const now = snapshot(old.root, old.file);
  assert(['text','mtime','ino','dev','mode'].every(k => old[k] === now[k]), 'This file changed. Select it again to review a fresh version.');
  return now;
}
function writeOnce(base, text) {
  same(base);
  const tmp = path.join(path.dirname(base.file), '.smooth-' + randomUUID() + '.tmp');
  const fd = fs.openSync(tmp,'wx',base.mode & 0o777);
  try {
    try { fs.writeFileSync(fd,text,'utf8'); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    same(base);
    fs.renameSync(tmp,base.file);
  } catch(e) { try { fs.unlinkSync(tmp); } catch {} throw e; }
}
class Workspace {
  #root = ''; #picked = ''; #selection; #pending; #undo;
  get root(){return this.#root}
  get pending(){return Boolean(this.#pending)}
  cancel(){this.#pending=null}
  open(p) {
    this.#root = realFolder(p);
    this.#picked = path.resolve(p);
    this.#selection = this.#pending = this.#undo = null;
    return this.info();
  }
  info() {
    if (!this.root) return null;
    let branch = '';
    try {
      const dir=path.join(this.root,'.git'),head=path.join(dir,'HEAD');
      if(!fs.lstatSync(dir).isSymbolicLink() && fs.lstatSync(dir).isDirectory() && fs.lstatSync(head).isFile() && fs.statSync(head).size < 4096){
        branch=fs.readFileSync(head,'utf8').trim().replace(/^ref: refs\/heads\//,'').slice(0,70);
      }
    } catch {}
    const files = fs.readdirSync(this.root,{withFileTypes:true}).filter(f=>f.isFile()&&!f.name.startsWith('.')&&editable.test(f.name)).slice(0,50).map(f=>f.name);
    return {name:path.basename(this.root),path:this.root,branch,files,file:this.#selection?path.relative(this.root,this.#selection.file):'',undo:!!this.#undo};
  }
  choose(file) {
    assert(this.root,'Choose a project first.');
    // Windows file pickers can return a short DOS name for the same root.
    // Only expand the original folder prefix. Validate all descendants as usual.
    if(process.platform==='win32'&&this.#picked!==this.root&&file.startsWith(this.#picked+path.sep)){
      assert(realFolder(this.#picked)===this.root,'The project folder changed.');
      file=path.join(this.root,...relative(this.#picked,file));
    }
    const s=snapshot(this.root,file);
    this.#selection=s; this.#pending=this.#undo=null;
    return this.info();
  }
  attach() {
    assert(this.#selection,'Choose a file first.');
    same(this.#selection);
    return this.#selection;
  }
  propose(base, proposed, reason, undo=false) {
    assert(base && base===this.#selection && this.root===base.root,'Selection changed. Start over.');
    same(base);
    assert(!this.#pending,'Review the pending change first.');
    assert(typeof proposed==='string' && (undo || proposed.trim()) && Buffer.from(proposed).toString('utf8')===proposed && !proposed.includes('\0') && Buffer.byteLength(proposed)<=limit, 'Invalid, empty or oversized edit.');
    let after=proposed;
    if (!undo) {
      if(base.text.startsWith('\uFEFF') && !after.startsWith('\uFEFF'))after='\uFEFF'+after;
      if(base.text.includes('\r\n')&&!/(?<!\r)\n/.test(base.text))after=after.replace(/\r?\n/g,'\r\n');
    }
    assert(after!==base.text,'The proposed text is unchanged.');
    const review={id:randomUUID(),path:base.file,before:base.text,after,reason:String(reason).slice(0,300)};
    this.#pending={base,review,undo,expires:Date.now()+10*60*1000};
    return {...review};
  }
  replace(find,replacement) {
    const base=this.attach();
    assert(typeof find==='string'&&find&&typeof replacement==='string'&&base.text.split(find).length===2,'Enter one unique piece of existing text.');
    return this.propose(base,base.text.replace(find,()=>replacement),'Replace one occurrence');
  }
  revert() {
    assert(this.#undo,'There is no edit to undo.');
    return this.propose(this.#undo.base,this.#undo.text,'Undo the last approved edit',true);
  }
  decide(id, allow) {
    const p=this.#pending;
    assert(p && p.review.id===id, 'No such pending review.');
    this.#pending=null;
    if (allow!==true) return {written:false};
    assert(Date.now()<p.expires, 'Review expired. Request a new edit.');
    writeOnce(p.base,p.review.after);
    this.#selection=snapshot(p.base.root,p.base.file);
    this.#undo=p.undo ? null : {base:this.#selection,text:p.base.text};
    return {written:true,undo:!!this.#undo};
  }
}
module.exports={Workspace,realFolder};
