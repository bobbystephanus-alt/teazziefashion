const $=s=>document.querySelector(s);
let activeCat='All', cart=[], currentProduct=null;
const money=n=>n?new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(n):'Harga cek toko';

function render(){
  const list=activeCat==='All'?PRODUCTS:PRODUCTS.filter(p=>p.category===activeCat);
  $('#currentCat').textContent=activeCat==='All'?'All Products':activeCat;
  $('#sectionTitle').textContent=activeCat==='All'?'All Products':activeCat;
  $('#count').textContent=`${list.length} items`;
  $('#grid').innerHTML=list.length?list.map((p,i)=>`
    <article class="product" data-i="${PRODUCTS.indexOf(p)}">
      <div class="product-img">${p.image?`<img src="${p.image}" alt="" loading="lazy">`:'<div></div>'}</div>
      <div class="product-body"><div class="product-cat">${p.category}</div><div class="product-name">${p.name}</div><div class="product-price">${money(p.price)}</div></div>
    </article>`).join(''):`<div class="empty">Belum ada produk di kategori ini.</div>`;
  document.querySelectorAll('.product').forEach(el=>el.onclick=()=>openProduct(PRODUCTS[+el.dataset.i]));
}
function openProduct(p){currentProduct=p;$('#modalImg').src=p.image||'assets/banner.jpg';$('#modalName').textContent=p.name;$('#modalCat').textContent=p.category;$('#modalPrice').textContent=money(p.price);$('#modalDesc').textContent=p.description;$('#productModal').classList.remove('hidden')}
function renderCart(){
  $('#cartItems').innerHTML=cart.length?cart.map((p,i)=>`<div class="cart-row"><img src="${p.image||'assets/banner.jpg'}"><div><strong>${p.name}</strong><div>${money(p.price)}</div><button class="small" onclick="cart.splice(${i},1);renderCart();updateCart()">Remove</button></div></div>`).join(''):'<p class="small">Your bag is empty.</p>';
}
function updateCart(){$('#cartCount').textContent=cart.length}
document.querySelectorAll('.nav-item').forEach(b=>b.onclick=()=>{activeCat=b.dataset.cat;document.querySelectorAll('.nav-item').forEach(x=>x.classList.remove('active'));b.classList.add('active');render();$('#sidebar').classList.remove('open');});
$('#newBtn').onclick=()=>{activeCat='All';render();window.scrollTo({top:0,behavior:'smooth'})};
$('#shopBtn').onclick=()=>document.querySelector('#catalog').scrollIntoView({behavior:'smooth'});
$('#menuBtn').onclick=()=>$('#sidebar').classList.toggle('open');
$('#cartBtn').onclick=()=>{renderCart();$('#cartModal').classList.remove('hidden')};
$('#addBtn').onclick=()=>{cart.push(currentProduct);updateCart();$('#productModal').classList.add('hidden');renderCart();$('#cartModal').classList.remove('hidden')};
$('#checkoutBtn').onclick=()=>{
  const wa=localStorage.getItem('teazziewa')||'';
  const text='Halo Teazzie Fashion, saya mau order:%0A'+cart.map(p=>`- ${p.name} (${money(p.price)})`).join('%0A');
  if(wa) location.href=`https://wa.me/${wa}?text=${text}`; else alert('Tambahkan nomor WhatsApp melalui Edit Catalog terlebih dahulu.');
};
$('#editBtn').onclick=()=>{ $('#taglineInput').value=localStorage.getItem('teazzietag')||'Elevate Your Style'; $('#waInput').value=localStorage.getItem('teazziewa')||''; $('#igInput').value=localStorage.getItem('teazzieig')||''; $('#editModal').classList.remove('hidden')};
$('#saveSettings').onclick=()=>{localStorage.setItem('teazzietag',$('#taglineInput').value);localStorage.setItem('teazziewa',$('#waInput').value.replace(/\D/g,''));localStorage.setItem('teazzieig',$('#igInput').value);alert('Tersimpan di browser ini.');$('#editModal').classList.add('hidden')};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('.modal').classList.add('hidden'));
render();updateCart();
