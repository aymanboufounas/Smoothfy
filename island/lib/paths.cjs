'use strict';
const fs=require('node:fs'),path=require('node:path');

// Windows can give us a DOS short name (notably for %TEMP%). Resolve aliases
// only on first selection. Keep later identity checks against the saved path.
function directPath(file){
  const real=fs.realpathSync.native(file);
  if(real===file)return file;
  if(process.platform!=='win32'||!path.isAbsolute(file)||path.normalize(file)!==file||
      file.startsWith('\\\\')||real.startsWith('\\\\'))throw Error('Indirect path.');
  let at=path.parse(file).root;
  for(const part of file.slice(at.length).split(path.sep)){
    if(!part)continue;
    at=path.join(at,part);
    if(fs.lstatSync(at).isSymbolicLink())throw Error('Indirect path.');
  }
  return real;
}
module.exports={directPath};
