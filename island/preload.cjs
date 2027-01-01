'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('studio',{
  invoke:(name,data)=>ipcRenderer.invoke('studio',name,data),
  listen:fn=>{ipcRenderer.on('signal',(_e,value)=>fn(value));}
});
