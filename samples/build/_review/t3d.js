const q=new URLSearchParams(location.search);window.api=Sthira3D.mount(document.getElementById('c'),{progress:+(q.get('p')||0),noIntro:true,preserve:true,frameX:+(q.get('fx')||0),frameY:+(q.get('fy')||0),parallax:false,config:q.get('cfg')?JSON.parse(q.get('cfg')):undefined});
if(q.get('view')){const v=q.get('view').split(',').map(Number);api.setView({az:v[0],el:v[1],r:v[2],ty:v[3]});}
