var A=window.AAR;var p=document.getElementById('plans');
['A','B','C','D'].forEach(function(k){var t=A.TYPES[k];var d=document.createElement('div');d.innerHTML=A.unitPlanSVG(k,{dims:false})+'<h3>'+t.short+'</h3><p>'+t.carpet.toLocaleString('en-IN')+' sq ft RERA carpet · '+t.bal+' sq ft balconies<br>'+t.line+'</p>';p.insertBefore(d,p.lastElementChild);});
var rows=['A','B','C','D'].map(function(k){var us=A.UNITS.filter(function(u){return u.type===k;}),pr=us.map(function(u){return A.price(u).total;});return '<tr><td>'+A.TYPES[k].name+'</td><td>'+A.TYPES[k].carpet.toLocaleString('en-IN')+' sq ft</td><td>'+us.length+'</td><td>'+A.inr(Math.min.apply(0,pr))+'</td><td>'+A.inr(Math.max.apply(0,pr))+'</td></tr>';}).join('');
document.getElementById('pl').innerHTML='<tr><th>Residence</th><th>Carpet</th><th>Homes</th><th>From</th><th>To</th></tr>'+rows;
document.getElementById('gen').textContent=new Date().toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'});
