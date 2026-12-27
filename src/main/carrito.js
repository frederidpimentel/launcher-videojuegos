'use strict';
/* Carrito de la cuenta de Steam: el mismo que se ve en su tienda. El launcher lo lee, añade y quita; nunca paga ni toca los datos de pago,
   eso se hace siempre en la página de Steam. */
const NUM = /^\d{1,20}$/, dinero = m => String((m && m.formatted_amount) || '').replace(/[<>"]/g, '').trim();

function crearCarrito({ sesion, tienda, anotar = () => {} }){
  const pide = async (metodo, q, post) => { const r = await sesion.llamar('IAccountCartService/' + metodo, { user_country: await sesion.pais(), ...q }, post); if (!r.ok) anotar(`carrito ${metodo}: ${r.error}${r.codigo ? ' ' + r.codigo : ''}`); return r; };
  /* Lo que contesta Steam trae solo números de paquete: los nombres y las imágenes salen de la tienda */
  async function presentar(c = {}){
    const l = (c.line_items || []).filter(x => NUM.test(String(x.line_item_id))).slice(0, 100), p = l.map(x => ({ packageid: +x.packageid || 0, bundleid: +x.bundleid || 0 }));
    const m = p.length ? await tienda.paquetes(p, await sesion.pais()) : new Map();
    const items = l.map((x, i) => { const d = m.get(p[i].bundleid ? 'b' + p[i].bundleid : 'p' + p[i].packageid) || {}, precio = dinero(x.price_when_added) || d.p || '';
      return { linea: String(x.line_item_id), id: d.id || '', juegos: d.juegos || [], lote: !!p[i].bundleid, t: d.t || 'Artículo de Steam', p: precio, p0: d.off && d.p === precio ? d.p0 : '', off: d.off && d.p === precio ? d.off : 0, regalo: !!(x.flags || {}).is_gift, vale: x.is_valid !== false }; });
    return { items, total: dinero(c.subtotal) };
  }
  async function ver(){ const r = await pide('GetCart', {}); return r.ok ? { ok: true, v: await presentar(r.v.cart) } : r; }
  async function poner(id){
    const o = await tienda.opcion(id, await sesion.pais()).catch(() => null); if (!o) return { ok: false, error: 'red' }; if (o.gratis) return { ok: false, error: 'gratis' }; if (!o.packageid && !o.bundleid) return { ok: false, error: 'venta' };
    const r = await pide('AddItemsToCart', { items: [{ ...(o.bundleid ? { bundleid: o.bundleid } : { packageid: o.packageid }), gift_info: null, flags: { is_gift: false, is_private: false } }] }, true); if (!r.ok) return r;
    if (!(r.v.line_item_ids || []).length && !((r.v.cart || {}).line_items || []).length) return { ok: false, error: 'rechazo' }; return r.v.cart ? { ok: true, v: await presentar(r.v.cart) } : ver();
  }
  async function quitar(linea){ if (!NUM.test(String(linea))) return { ok: false, error: 'rechazo' }; const r = await pide('RemoveItemFromCart', { line_item_id: String(linea) }, true); return r.ok ? r.v.cart ? { ok: true, v: await presentar(r.v.cart) } : ver() : r; }
  async function vaciar(){ const r = await pide('DeleteCart', {}, true); return r.ok ? { ok: true, v: { items: [], total: '' } } : r; }
  return { ver, poner, quitar, vaciar };
}
module.exports = { crearCarrito };
