"use strict";
(async()=>{
 const p=window.osgPreview,Plugin=window.module.exports,plugin=new Plugin();
 await plugin.onload();p.plugin=plugin;
 p.open=async()=>{p.state.view=p.state.factory({});await p.state.view.onOpen();};
 p.close=async()=>{await p.state.view?.onClose();};
 await p.open();document.body.dataset.ready="true";
})().catch(e=>{document.body.dataset.error=String(e);});
