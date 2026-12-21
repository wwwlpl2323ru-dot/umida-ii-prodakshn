(function(){
  var $=function(s){return [].slice.call(document.querySelectorAll(s))};
  // появление блоков при прокрутке
  if('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches){
    document.documentElement.classList.add('js');
    var ob=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');ob.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px'});
    $('.rv').forEach(function(el){ob.observe(el)});
  }
  // кадр слева меняется вместе с открытой серией программы
  var eps=$('.eps details'),pics=$('.stage img');
  eps.forEach(function(d,i){d.addEventListener('toggle',function(){
    if(!d.open)return;
    eps.forEach(function(o){if(o!==d)o.open=false});
    pics.forEach(function(p,k){p.classList.toggle('on',k===i)});
  })});
  // новогодняя цена до 31 декабря 2026 включительно
  if(Date.now()>=Date.parse('2027-01-01T00:00:00+03:00')){
    $('.promo-only').forEach(function(el){el.hidden=true});
    $('.after-promo').forEach(function(el){el.hidden=false});
  }
  // шапка и кнопка на телефоне
  var top=document.querySelector('.top'),dock=document.querySelector('.dock'),tar=document.getElementById('tarify'),wait=false;
  function upd(){wait=false;top.classList.toggle('solid',scrollY>40);var r=tar.getBoundingClientRect();
    dock.classList.toggle('show',scrollY>innerHeight*.9&&!(r.top<innerHeight&&r.bottom>0))}
  addEventListener('scroll',function(){if(!wait){wait=true;requestAnimationFrame(upd)}},{passive:true});upd();
})();
