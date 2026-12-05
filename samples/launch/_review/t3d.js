var q=new URLSearchParams(location.search);var mode=q.get('mode')||'hero';
var api=Aaranya3D.mount(document.getElementById('c'),{mode:mode});
window.api=api;
if(q.get('sx')||q.get('sy'))api.setShift(+(q.get('sx')||0),+(q.get('sy')||0),true);
if(q.get('p'))api.setProgress(+q.get('p'));if(q.get('t'))api.setTime(+q.get('t'));
if(q.get('floor'))api.selectFloor(q.get('tower')||'A',+q.get('floor'));
if(q.get('unit')){api.balcony(q.get('unit'),{instant:true});}
if(q.get('cam')){var c=q.get('cam').split(',').map(Number);api.freeCam(c.slice(0,3),c.slice(3,6));}
