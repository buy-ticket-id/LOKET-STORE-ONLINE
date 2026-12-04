'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent, type CSSProperties } from 'react';
import { createClient } from '@/lib/supabase-browser';

type Application = { id: string; user_id: string; organization_name: string; contact_email: string; description: string | null; status: string; created_at: string };
type PendingEvent = { id: string; title: string; slug: string; city: string | null; start_at: string; organizer_name: string; active_ticket_types: number; created_at: string };
type Organizer = { id: string; name: string };
type EventRow = { id: string; title: string; slug: string; city: string | null; venue_name: string | null; address?: string | null; description?: string | null; category?: string | null; start_at: string; end_at?: string | null; status: string; cover_image_url: string | null };
type Banner = { id: string; title: string; image_url: string; target_url: string | null; sort_order: number; is_active: boolean; storage_path: string | null };
type Order = { id: string; order_number: string; buyer_name: string; buyer_email: string; total_amount: number; status: string; created_at: string; event_id: string; event?: { title: string } | null };
type Ticket = { id: string; ticket_code: string; status: string; created_at: string; event?: { title: string } | null };
type TicketType = { id: string; event_id: string; name: string; description: string | null; price: number; quantity_total: number; quantity_reserved: number; quantity_sold: number; is_active: boolean; sales_start_at: string | null; sales_end_at: string | null };

const ERRORS: Record<string, string> = {
  'event has no active ticket types': 'Event belum memiliki kategori tiket aktif.',
  'organizer is not verified': 'Organizer belum berstatus terverifikasi.',
  'event not found or not pending review': 'Event tidak ditemukan atau sudah diproses.',
  'application not found or already reviewed': 'Pengajuan tidak ditemukan atau sudah diproses.',
};
const errText = (e: unknown, fallback: string) => {
  const m = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : '';
  return m ? (ERRORS[m] || m) : fallback;
};
const money = (v: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(v || 0));
const date = (v: string) => new Date(v).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
const slugify = (v: string) => v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 55);

const panel: CSSProperties = { background: 'var(--surface, #fff)', border: '1px solid var(--line, #e6eaf2)', borderRadius: 18, padding: 20, marginTop: 16 };
const field: CSSProperties = { width: '100%', minWidth: 0, padding: '11px 12px', borderRadius: 10, border: '1px solid var(--line, #dce2ed)', background: 'var(--surface, #fff)', color: 'inherit', font: 'inherit' };
const label: CSSProperties = { display: 'grid', gap: 7, fontSize: 13, fontWeight: 650 };
const button: CSSProperties = { border: 0, borderRadius: 10, padding: '10px 15px', cursor: 'pointer', fontWeight: 700, background: '#173b86', color: '#fff' };
const secondary: CSSProperties = { ...button, background: '#eef2fa', color: '#18356e' };
const danger: CSSProperties = { ...button, background: '#fff0f0', color: '#a32626' };

export default function AdminDashboard() {
  const [apps, setApps] = useState<Application[]>([]);
  const [pending, setPending] = useState<PendingEvent[]>([]);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [organizers, setOrganizers] = useState<Organizer[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [ticketTypes, setTicketTypes] = useState<TicketType[]>([]);
  const [ticketEventId, setTicketEventId] = useState('');
  const [ticketForm, setTicketForm] = useState({ name: '', description: '', price: '150000', quantity: '100' });
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState('');
  const [tab, setTab] = useState<'overview'|'events'|'banners'|'buyers'|'tickets'|'review'>('overview');
  const [eventForm, setEventForm] = useState({ title: '', description: '', category: 'Musik', city: '', venue: '', address: '', start: '', end: '', organizer: '', ticketName: 'Presale', price: '150000', quantity: '100' });
  const [eventCover, setEventCover] = useState<File | null>(null);
  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerTarget, setBannerTarget] = useState('');
  const [bannerFile, setBannerFile] = useState<File | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const sb = createClient();
      const { data: { user } } = await sb.auth.getUser();
      if (!user) throw new Error('Silakan login dengan akun admin.');
      const { data: profile, error: pe } = await sb.from('etx_profiles').select('platform_role').eq('id', user.id).single();
      if (pe) throw pe;
      if (profile.platform_role !== 'admin') throw new Error('Akses ditolak. Halaman ini khusus Super Admin.');
      const [a, p, ev, org, bn, od, tk, tt] = await Promise.all([
        sb.rpc('etx_admin_list_organizer_applications'),
        sb.rpc('etx_admin_list_pending_events'),
        sb.from('etx_events').select('id,title,slug,city,venue_name,address,description,category,start_at,end_at,status,cover_image_url').order('created_at', { ascending: false }).limit(250),
        sb.from('etx_organizers').select('id,name').eq('verification_status','verified').order('name'),
        sb.from('etx_site_banners').select('*').order('sort_order').order('created_at',{ascending:false}),
        sb.from('etx_orders').select('id,order_number,buyer_name,buyer_email,total_amount,status,created_at,event_id,event:etx_events(title)').order('created_at',{ascending:false}).limit(500),
        sb.from('etx_issued_tickets').select('id,ticket_code,status,created_at,event:etx_events(title)').order('created_at',{ascending:false}).limit(500),
        sb.from('etx_ticket_types').select('id,event_id,name,description,price,quantity_total,quantity_reserved,quantity_sold,is_active,sales_start_at,sales_end_at').order('created_at',{ascending:false}).limit(1000),
      ]);
      if (a.error) throw a.error;
      if (p.error) throw p.error;
      if (ev.error) throw ev.error;
      if (org.error) throw org.error;
      if (bn.error) throw bn.error;
      if (od.error) throw od.error;
      if (tk.error) throw tk.error;
      if (tt.error) throw tt.error;
      setApps((a.data || []) as Application[]);
      setPending((p.data || []) as PendingEvent[]);
      setEvents((ev.data || []) as EventRow[]);
      setOrganizers((org.data || []) as Organizer[]);
      setBanners((bn.data || []) as Banner[]);
      setOrders(((od.data || []) as unknown as Order[]).map(o => ({...o, event: Array.isArray(o.event) ? o.event[0] : o.event})));
      setTickets(((tk.data || []) as unknown as Ticket[]).map(t => ({...t, event: Array.isArray(t.event) ? t.event[0] : t.event})));
      setTicketTypes((tt.data || []) as TicketType[]);
      setTicketEventId(current => current || ev.data?.[0]?.id || '');
      if (!eventForm.organizer && org.data?.[0]) setEventForm(f => ({ ...f, organizer: org.data[0].id }));
    } catch (e) { setMessage(errText(e, 'Gagal memuat data admin. Pastikan migration 001–010 yang diperlukan sudah dijalankan.')); }
    finally { setLoading(false); }
  }, [eventForm.organizer]);
  useEffect(() => { void load(); }, [load]);

  async function ensurePlatformOrganizer() {
    setBusy('platform-organizer'); setMessage('');
    try {
      const sb = createClient();
      const { data, error } = await sb.rpc('etx_admin_ensure_platform_organizer');
      if (error) throw error;
      const organizerId = typeof data === 'string' ? data : data?.organizer_id;
      await load();
      if (organizerId) setEventForm(f => ({ ...f, organizer: organizerId }));
      setMessage('Organizer resmi LOKET STORE siap digunakan untuk event milik Super Admin.');
    } catch (e) { setMessage(errText(e, 'Gagal menyiapkan organizer LOKET STORE.')); }
    finally { setBusy(''); }
  }
  async function addTicketType(e: FormEvent) {
    e.preventDefault();
    if (!ticketEventId) { setMessage('Pilih event terlebih dahulu.'); return; }
    setBusy('ticket-type'); setMessage('');
    try {
      const sb = createClient();
      const { error } = await sb.from('etx_ticket_types').insert({ event_id: ticketEventId, name: ticketForm.name.trim(), description: ticketForm.description.trim() || null, price: Number(ticketForm.price), quantity_total: Number(ticketForm.quantity), currency: 'IDR', is_active: true });
      if (error) throw error;
      setTicketForm({ name: '', description: '', price: '150000', quantity: '100' });
      setMessage('Kategori tiket berhasil ditambahkan.'); await load();
    } catch (e) { setMessage(errText(e, 'Gagal menambahkan kategori tiket.')); }
    finally { setBusy(''); }
  }
  async function editTicketType(t: TicketType) {
    const name = window.prompt('Nama kategori tiket:', t.name); if (name === null) return;
    const price = window.prompt('Harga tiket (IDR):', String(t.price)); if (price === null) return;
    const quantity = window.prompt(`Total kuota (minimal ${t.quantity_reserved + t.quantity_sold} karena sudah dipesan/terjual):`, String(t.quantity_total)); if (quantity === null) return;
    const nextPrice = Number(price), nextQuantity = Number(quantity);
    if (!name.trim() || !Number.isFinite(nextPrice) || nextPrice < 0 || !Number.isInteger(nextQuantity) || nextQuantity < t.quantity_reserved + t.quantity_sold) { setMessage('Nama, harga, atau kuota tidak valid.'); return; }
    setBusy(t.id); setMessage('');
    try { const sb = createClient(); const { error } = await sb.from('etx_ticket_types').update({ name: name.trim(), price: nextPrice, quantity_total: nextQuantity, updated_at: new Date().toISOString() }).eq('id', t.id); if (error) throw error; setMessage('Kategori tiket diperbarui.'); await load(); }
    catch (e) { setMessage(errText(e, 'Gagal mengubah kategori tiket.')); } finally { setBusy(''); }
  }
  async function toggleTicketType(t: TicketType) {
    setBusy(t.id); setMessage('');
    try { const sb = createClient(); const { error } = await sb.from('etx_ticket_types').update({ is_active: !t.is_active, updated_at: new Date().toISOString() }).eq('id', t.id); if (error) throw error; await load(); }
    catch (e) { setMessage(errText(e, 'Gagal mengubah status kategori tiket.')); } finally { setBusy(''); }
  }
  async function deleteTicketType(t: TicketType) {
    if (t.quantity_reserved || t.quantity_sold) { setMessage('Kategori ini sudah memiliki pesanan/penjualan. Nonaktifkan kategori agar riwayat transaksi tetap aman.'); return; }
    if (!confirm(`Hapus kategori tiket "${t.name}"?`)) return;
    setBusy(t.id); setMessage('');
    try { const sb = createClient(); const { error } = await sb.from('etx_ticket_types').delete().eq('id', t.id); if (error) throw error; setMessage('Kategori tiket dihapus.'); await load(); }
    catch (e) { setMessage(errText(e, 'Gagal menghapus kategori tiket.')); } finally { setBusy(''); }
  }

  async function reviewApplication(id: string, decision: 'approved' | 'rejected') {
    setBusy(id); setMessage('');
    try { const sb = createClient(); const { error } = await sb.rpc('etx_admin_review_organizer_application', { p_application_id: id, p_decision: decision }); if (error) throw error; setMessage(decision === 'approved' ? 'Organizer disetujui.' : 'Pengajuan ditolak.'); await load(); }
    catch (e) { setMessage(errText(e, 'Proses review gagal.')); } finally { setBusy(''); }
  }
  async function reviewEvent(id: string, decision: 'approved' | 'rejected') {
    setBusy(id); setMessage('');
    try { const sb = createClient(); const { error } = await sb.rpc('etx_admin_review_event', { p_event_id: id, p_decision: decision }); if (error) throw error; setMessage(decision === 'approved' ? 'Event disetujui dan ditayangkan.' : 'Event ditolak.'); await load(); }
    catch (e) { setMessage(errText(e, 'Review event gagal.')); } finally { setBusy(''); }
  }
  async function uploadImage(file: File, folder: string) {
    if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type)) throw new Error('Gunakan gambar JPG, PNG, WEBP, atau AVIF.');
    if (file.size > 5 * 1024 * 1024) throw new Error('Ukuran gambar maksimal 5 MB.');
    const sb = createClient();
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `${folder}/${crypto.randomUUID()}.${ext}`;
    const { error } = await sb.storage.from('etx-site-media').upload(path, file, { upsert: false, contentType: file.type });
    if (error) throw error;
    const { data } = sb.storage.from('etx-site-media').getPublicUrl(path);
    return { path, url: data.publicUrl };
  }
  async function createEvent(e: FormEvent) {
    e.preventDefault(); setBusy('create-event'); setMessage('');
    try {
      if (!eventForm.organizer) throw new Error('Pilih organizer atau siapkan organizer resmi LOKET STORE terlebih dahulu.');
      const sb = createClient();
      const slug = `${slugify(eventForm.title)}-${crypto.randomUUID().slice(0,6)}`;
      const uploadedCover = eventCover ? await uploadImage(eventCover, 'event-covers/admin') : null;
      const { data: event, error } = await sb.from('etx_events').insert({
        organizer_id: eventForm.organizer, title: eventForm.title.trim(), slug,
        description: eventForm.description.trim(), category: eventForm.category,
        city: eventForm.city.trim(), venue_name: eventForm.venue.trim(), address: eventForm.address.trim(),
        start_at: new Date(eventForm.start).toISOString(), end_at: eventForm.end ? new Date(eventForm.end).toISOString() : null,
        cover_image_url: uploadedCover?.url || null, status: 'draft'
      }).select('id').single();
      if (error) { if (uploadedCover) await sb.storage.from('etx-site-media').remove([uploadedCover.path]); throw error; }
      const { error: ticketError } = await sb.from('etx_ticket_types').insert({
        event_id: event.id, name: eventForm.ticketName.trim(), price: Number(eventForm.price),
        quantity_total: Number(eventForm.quantity), is_active: true, currency: 'IDR'
      });
      if (ticketError) { await sb.from('etx_events').delete().eq('id', event.id); if (uploadedCover) await sb.storage.from('etx-site-media').remove([uploadedCover.path]); throw ticketError; }
      setMessage('Event dan kategori tiket berhasil dibuat sebagai draft. Periksa detailnya lalu terbitkan saat siap.');
      setEventForm(f => ({...f, title:'',description:'',city:'',venue:'',address:'',start:'',end:'',price:'150000',quantity:'100'})); setEventCover(null);
      await load();
    } catch (err) { setMessage(errText(err, 'Gagal membuat event.')); } finally { setBusy(''); }
  }
  async function publishEvent(ev: EventRow) {
    if (!confirm(`Terbitkan event "${ev.title}"? Event akan terlihat publik.`)) return;
    setBusy(ev.id); setMessage('');
    try {
      const sb = createClient();
      const { data: ticketTypes, error: te } = await sb.from('etx_ticket_types').select('id').eq('event_id', ev.id).eq('is_active',true).limit(1);
      if (te) throw te;
      if (!ticketTypes?.length) throw new Error('Tambahkan kategori tiket aktif sebelum menerbitkan event.');
      const { error: submitError } = await sb.from('etx_events').update({ status:'pending_review', updated_at:new Date().toISOString() }).eq('id',ev.id);
      if (submitError) throw submitError;
      const { error } = await sb.rpc('etx_admin_review_event', { p_event_id: ev.id, p_decision: 'approved' });
      if (error) throw error;
      setMessage('Event berhasil diterbitkan.'); await load();
    } catch (err) { setMessage(errText(err,'Gagal menerbitkan event.')); } finally { setBusy(''); }
  }
  async function editEvent(ev: EventRow) {
    const title = window.prompt('Nama event:', ev.title); if (title === null) return;
    const city = window.prompt('Kota:', ev.city || ''); if (city === null) return;
    const venue = window.prompt('Nama venue:', ev.venue_name || ''); if (venue === null) return;
    const address = window.prompt('Alamat venue:', ev.address || ''); if (address === null) return;
    const category = window.prompt('Kategori event:', ev.category || 'Lainnya'); if (category === null) return;
    const description = window.prompt('Deskripsi event:', ev.description || ''); if (description === null) return;
    if (!title.trim()) { setMessage('Nama event wajib diisi.'); return; }
    setBusy(ev.id); setMessage('');
    try {
      const sb = createClient();
      const { error } = await sb.from('etx_events').update({ title: title.trim(), city: city.trim(), venue_name: venue.trim(), address: address.trim(), category: category.trim(), description: description.trim(), updated_at: new Date().toISOString() }).eq('id', ev.id);
      if (error) throw error;
      setMessage('Detail event berhasil diperbarui.'); await load();
    } catch (err) { setMessage(errText(err, 'Gagal mengedit event.')); } finally { setBusy(''); }
  }
  async function deleteEvent(ev: EventRow) {
    if (!confirm(`Hapus event "${ev.title}"? Tindakan ini permanen dan dapat ditolak database jika sudah memiliki transaksi.`)) return;
    setBusy(ev.id); setMessage('');
    try { const sb=createClient(); const {error}=await sb.from('etx_events').delete().eq('id',ev.id); if(error) throw error; setMessage('Event berhasil dihapus.'); await load(); }
    catch(err){setMessage(errText(err,'Gagal menghapus event. Event dengan transaksi tidak dapat dihapus demi menjaga riwayat pembelian.'));} finally{setBusy('');}
  }
  async function saveBanner(e: FormEvent) {
    e.preventDefault(); if(!bannerFile) {setMessage('Pilih file banner terlebih dahulu.');return;}
    setBusy('banner'); setMessage('');
    try {
      const sb=createClient(); const uploaded=await uploadImage(bannerFile,'banners');
      const {error}=await sb.from('etx_site_banners').insert({title:bannerTitle.trim(),image_url:uploaded.url,storage_path:uploaded.path,target_url:bannerTarget.trim()||null,sort_order:banners.length,is_active:true});
      if(error){await sb.storage.from('etx-site-media').remove([uploaded.path]);throw error;}
      setBannerFile(null);setBannerTitle('');setBannerTarget('');setMessage('Banner berhasil diunggah dan diaktifkan.');await load();
    }catch(err){setMessage(errText(err,'Upload banner gagal.'));}finally{setBusy('');}
  }
  async function toggleBanner(b:Banner) {
    setBusy(b.id);try{const sb=createClient();const {error}=await sb.from('etx_site_banners').update({is_active:!b.is_active,updated_at:new Date().toISOString()}).eq('id',b.id);if(error)throw error;await load();}catch(err){setMessage(errText(err,'Gagal mengubah banner.'));}finally{setBusy('');}
  }
  async function deleteBanner(b:Banner) {
    if(!confirm('Hapus banner ini dari website?'))return;setBusy(b.id);
    try{const sb=createClient();const {error}=await sb.from('etx_site_banners').delete().eq('id',b.id);if(error)throw error;if(b.storage_path)await sb.storage.from('etx-site-media').remove([b.storage_path]);setMessage('Banner dihapus.');await load();}
    catch(err){setMessage(errText(err,'Gagal menghapus banner.'));}finally{setBusy('');}
  }

  const paidOrders = useMemo(()=>orders.filter(o=>o.status==='paid'),[orders]);
  const revenue = useMemo(()=>paidOrders.reduce((n,o)=>n+Number(o.total_amount||0),0),[paidOrders]);
  const tabs: {id:typeof tab;name:string}[] = [{id:'overview',name:'Ringkasan'},{id:'events',name:'Event'},{id:'banners',name:'Banner'},{id:'buyers',name:'Pembeli'},{id:'tickets',name:'E-ticket'},{id:'review',name:'Review'}];

  return <main className="wrap section" style={{paddingBottom:80}}>
    <p className="eyebrow" style={{marginTop:30}}>PLATFORM CONTROL</p>
    <h1>Super Admin</h1>
    <p className="muted">Pusat kendali seluruh konten, event, transaksi, dan tiket LOKET STORE.</p>
    {message && <p role="status" aria-live="polite" style={{...panel,marginTop:12,color:message.toLowerCase().includes('gagal')||message.toLowerCase().includes('ditolak')?'#a32626':'#17633c'}}>{message}</p>}
    <nav aria-label="Menu admin" style={{display:'flex',gap:8,overflowX:'auto',padding:'14px 0 6px'}}>
      {tabs.map(t=><button key={t.id} onClick={()=>setTab(t.id)} style={{...secondary,whiteSpace:'nowrap',background:tab===t.id?'#173b86':'#eef2fa',color:tab===t.id?'#fff':'#18356e'}}>{t.name}</button>)}
      <button onClick={()=>void load()} style={{...secondary,marginLeft:'auto'}}>↻ Refresh</button>
    </nav>
    {loading?<p className="muted">Memuat data dashboard…</p>:<>
      {tab==='overview'&&<>
        <div className="grid" style={{gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:12,marginTop:12}}>
          {[['Total event',events.length],['Banner aktif',banners.filter(b=>b.is_active).length],['Total pesanan',orders.length],['Pembayaran sukses',paidOrders.length],['Tiket diterbitkan',tickets.length],['Total omzet',money(revenue)]].map(([k,v])=><section key={String(k)} style={panel}><span className="muted" style={{fontSize:12}}>{k}</span><h2 style={{margin:'8px 0 0',fontSize:24}}>{v}</h2></section>)}
        </div>
        <section style={panel}><h2 style={{marginTop:0}}>Aktivitas terbaru</h2>{orders.slice(0,6).map(o=><div key={o.id} style={{display:'flex',justifyContent:'space-between',gap:12,padding:'10px 0',borderBottom:'1px solid var(--line,#eee)'}}><div><strong>{o.buyer_name}</strong><div className="muted" style={{fontSize:12}}>{o.event?.title||'Event'} · {o.order_number}</div></div><div style={{textAlign:'right'}}><strong>{money(o.total_amount)}</strong><div className="muted" style={{fontSize:12}}>{o.status}</div></div></div>)}{!orders.length&&<p className="muted">Belum ada transaksi.</p>}</section>
      </>}
      {tab==='events'&&<>
        <section style={panel}><h2 style={{marginTop:0}}>Buat event baru</h2><form onSubmit={createEvent} style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))',gap:13}}>
          <label style={label}>Nama event<input required maxLength={120} style={field} value={eventForm.title} onChange={e=>setEventForm(f=>({...f,title:e.target.value}))}/></label>
          <label style={label}>Organizer event<select required style={field} value={eventForm.organizer} onChange={e=>setEventForm(f=>({...f,organizer:e.target.value}))}><option value="">Pilih organizer</option>{organizers.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select></label>
          <label style={label}>Kategori<select style={field} value={eventForm.category} onChange={e=>setEventForm(f=>({...f,category:e.target.value}))}>{['Musik','Festival','Olahraga','Pameran','Teater','Konferensi','Komunitas','Lainnya'].map(v=><option key={v}>{v}</option>)}</select></label>
          <label style={label}>Tanggal & jam mulai<input required type="datetime-local" style={field} value={eventForm.start} onChange={e=>setEventForm(f=>({...f,start:e.target.value}))}/></label>
          <label style={label}>Tanggal & jam selesai (opsional)<input type="datetime-local" min={eventForm.start || undefined} style={field} value={eventForm.end} onChange={e=>setEventForm(f=>({...f,end:e.target.value}))}/></label>
          <label style={label}>Kota<input required style={field} value={eventForm.city} onChange={e=>setEventForm(f=>({...f,city:e.target.value}))}/></label>
          <label style={label}>Nama venue<input style={field} value={eventForm.venue} onChange={e=>setEventForm(f=>({...f,venue:e.target.value}))}/></label>
          <label style={label}>Alamat venue<input style={field} value={eventForm.address} onChange={e=>setEventForm(f=>({...f,address:e.target.value}))}/></label>
          <label style={label}>Nama kategori tiket<input required style={field} value={eventForm.ticketName} onChange={e=>setEventForm(f=>({...f,ticketName:e.target.value}))}/></label>
          <label style={label}>Harga tiket (IDR)<input required type="number" min="0" style={field} value={eventForm.price} onChange={e=>setEventForm(f=>({...f,price:e.target.value}))}/></label>
          <label style={label}>Kuota tiket<input required type="number" min="1" style={field} value={eventForm.quantity} onChange={e=>setEventForm(f=>({...f,quantity:e.target.value}))}/></label>
          <label style={{...label,gridColumn:'1/-1'}}>Banner / cover event (JPG, PNG, WEBP, AVIF · maks. 5 MB)<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" style={field} onChange={e=>setEventCover(e.target.files?.[0]||null)}/></label>
          {eventCover&&<img src={URL.createObjectURL(eventCover)} alt="Preview banner event" style={{gridColumn:'1/-1',width:'100%',maxHeight:240,objectFit:'contain',borderRadius:12,background:'#f2f4f8'}}/>}
          <label style={{...label,gridColumn:'1/-1'}}>Deskripsi lengkap acara<textarea rows={5} style={field} value={eventForm.description} onChange={e=>setEventForm(f=>({...f,description:e.target.value}))}/></label>
          <div style={{gridColumn:'1/-1',display:'flex',gap:10,flexWrap:'wrap',alignItems:'center'}}><button disabled={busy==='create-event'||!organizers.length} style={button}>{busy==='create-event'?'Menyimpan…':'Buat event + kategori tiket'}</button><button type="button" disabled={busy==='platform-organizer'} style={secondary} onClick={()=>void ensurePlatformOrganizer()}>{busy==='platform-organizer'?'Menyiapkan…':'Buat / gunakan organizer LOKET STORE'}</button>{!organizers.length&&<p className="muted">Klik tombol organizer LOKET STORE agar Super Admin dapat membuat event sendiri.</p>}</div>
        </form></section>
        <section style={panel}><h2 style={{marginTop:0}}>Semua event ({events.length})</h2>{events.map(ev=><article key={ev.id} style={{padding:'14px 0',borderBottom:'1px solid var(--line,#eee)',display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap'}}><div style={{display:'flex',gap:12,alignItems:'center'}}>{ev.cover_image_url&&<img src={ev.cover_image_url} alt={ev.title} style={{width:92,height:62,objectFit:'cover',borderRadius:9}}/>}<div><strong>{ev.title}</strong><p className="muted" style={{margin:'4px 0',fontSize:12}}>{ev.city||'—'} · {date(ev.start_at)} · /{ev.slug}</p><span className="eyebrow">{ev.status}</span></div></div><div style={{display:'flex',gap:8,flexWrap:'wrap'}}>{ev.status!=='published'&&<button disabled={!!busy} style={button} onClick={()=>void publishEvent(ev)}>Terbitkan</button>}<button disabled={!!busy} style={secondary} onClick={()=>void editEvent(ev)}>Edit</button><a href={`/events/${ev.slug}`} target="_blank" rel="noreferrer" style={{...secondary,textDecoration:'none'}}>Lihat</a><button disabled={!!busy} style={danger} onClick={()=>void deleteEvent(ev)}>Hapus</button></div></article>)}{!events.length&&<p className="muted">Belum ada event.</p>}</section>
        <section style={panel}><h2 style={{marginTop:0}}>Kelola kategori tiket</h2><label style={label}>Pilih event<select style={field} value={ticketEventId} onChange={e=>setTicketEventId(e.target.value)}><option value="">Pilih event</option>{events.map(ev=><option key={ev.id} value={ev.id}>{ev.title}</option>)}</select></label>
          <form onSubmit={addTicketType} style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:10,marginTop:14}}><label style={label}>Nama kategori<input required style={field} value={ticketForm.name} onChange={e=>setTicketForm(f=>({...f,name:e.target.value}))} placeholder="VIP / Reguler / Presale"/></label><label style={label}>Harga (IDR)<input required type="number" min="0" style={field} value={ticketForm.price} onChange={e=>setTicketForm(f=>({...f,price:e.target.value}))}/></label><label style={label}>Total kuota<input required type="number" min="1" style={field} value={ticketForm.quantity} onChange={e=>setTicketForm(f=>({...f,quantity:e.target.value}))}/></label><label style={{...label,gridColumn:'1/-1'}}>Deskripsi (opsional)<input style={field} value={ticketForm.description} onChange={e=>setTicketForm(f=>({...f,description:e.target.value}))}/></label><div><button disabled={!ticketEventId||busy==='ticket-type'} style={button}>{busy==='ticket-type'?'Menyimpan…':'Tambah kategori tiket'}</button></div></form>
          <div style={{marginTop:16}}>{ticketTypes.filter(t=>t.event_id===ticketEventId).map(t=><article key={t.id} style={{padding:'12px 0',borderTop:'1px solid var(--line,#eee)',display:'flex',justifyContent:'space-between',gap:12,flexWrap:'wrap'}}><div><strong>{t.name}</strong><p className="muted" style={{margin:'4px 0',fontSize:12}}>{money(Number(t.price))} · Kuota {t.quantity_total} · Terpesan {t.quantity_reserved} · Terjual {t.quantity_sold} · {t.is_active?'Aktif':'Nonaktif'}</p></div><div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button style={secondary} disabled={!!busy} onClick={()=>void editTicketType(t)}>Edit</button><button style={secondary} disabled={!!busy} onClick={()=>void toggleTicketType(t)}>{t.is_active?'Nonaktifkan':'Aktifkan'}</button><button style={danger} disabled={!!busy||!!(t.quantity_reserved||t.quantity_sold)} onClick={()=>void deleteTicketType(t)}>Hapus</button></div></article>)}{ticketEventId&&!ticketTypes.some(t=>t.event_id===ticketEventId)&&<p className="muted">Belum ada kategori tiket untuk event ini.</p>}</div>
        </section>
      </>}
      {tab==='banners'&&<>
        <section style={panel}><h2 style={{marginTop:0}}>Upload banner website</h2><p className="muted">Format JPG, PNG, WEBP, AVIF. Maksimal 5 MB per file.</p><form onSubmit={saveBanner} style={{display:'grid',gap:12}}>
          <label style={label}>Judul banner<input style={field} value={bannerTitle} onChange={e=>setBannerTitle(e.target.value)} placeholder="Promo event akhir tahun"/></label>
          <label style={label}>File banner<input required type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={e=>setBannerFile(e.target.files?.[0]||null)}/></label>
          {bannerFile&&<img src={URL.createObjectURL(bannerFile)} alt="Preview banner" style={{width:'100%',maxHeight:220,objectFit:'contain',borderRadius:12,background:'#f2f4f8'}}/>}
          <label style={label}>Link tujuan (opsional)<input type="url" style={field} value={bannerTarget} onChange={e=>setBannerTarget(e.target.value)} placeholder="https://..."/></label>
          <div><button disabled={busy==='banner'} style={button}>{busy==='banner'?'Mengunggah…':'Upload & tampilkan banner'}</button></div>
        </form></section>
        <section style={panel}><h2 style={{marginTop:0}}>Banner tersimpan ({banners.length})</h2>{banners.map(b=><article key={b.id} style={{display:'grid',gridTemplateColumns:'minmax(110px,180px) 1fr',gap:14,padding:'14px 0',borderBottom:'1px solid var(--line,#eee)'}}><img src={b.image_url} alt={b.title||'Banner'} style={{width:'100%',aspectRatio:'16/9',objectFit:'cover',borderRadius:10}}/><div><strong>{b.title||'Banner tanpa judul'}</strong><p className="muted" style={{fontSize:12}}>{b.is_active?'Aktif':'Nonaktif'} · Urutan {b.sort_order}</p><div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button disabled={!!busy} style={secondary} onClick={()=>void toggleBanner(b)}>{b.is_active?'Nonaktifkan':'Aktifkan'}</button><button disabled={!!busy} style={danger} onClick={()=>void deleteBanner(b)}>Hapus</button></div></div></article>)}{!banners.length&&<p className="muted">Belum ada banner yang diunggah.</p>}</section>
      </>}
      {tab==='buyers'&&<section style={panel}><h2 style={{marginTop:0}}>Database pembeli & pesanan</h2><div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:13,minWidth:720}}><thead><tr>{['Pembeli','Email','Nomor pesanan','Event','Total','Status','Waktu'].map(x=><th key={x} style={{textAlign:'left',padding:10,borderBottom:'1px solid var(--line,#ddd)'}}>{x}</th>)}</tr></thead><tbody>{orders.map(o=><tr key={o.id}>{[o.buyer_name,o.buyer_email,o.order_number,o.event?.title||'—',money(o.total_amount),o.status,date(o.created_at)].map((v,i)=><td key={i} style={{padding:10,borderBottom:'1px solid var(--line,#eee)'}}>{v}</td>)}</tr>)}</tbody></table></div>{!orders.length&&<p className="muted">Belum ada data pembelian.</p>}</section>}
      {tab==='tickets'&&<section style={panel}><h2 style={{marginTop:0}}>E-ticket diterbitkan</h2><p className="muted">Tiket dibuat otomatis oleh webhook Midtrans setelah pembayaran terverifikasi.</p><div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:13,minWidth:580}}><thead><tr>{['Kode tiket','Event','Status','Diterbitkan'].map(x=><th key={x} style={{textAlign:'left',padding:10,borderBottom:'1px solid var(--line,#ddd)'}}>{x}</th>)}</tr></thead><tbody>{tickets.map(t=><tr key={t.id}>{[t.ticket_code,t.event?.title||'—',t.status,date(t.created_at)].map((v,i)=><td key={i} style={{padding:10,borderBottom:'1px solid var(--line,#eee)',fontFamily:i===0?'monospace':'inherit'}}>{v}</td>)}</tr>)}</tbody></table></div>{!tickets.length&&<p className="muted">Belum ada e-ticket diterbitkan.</p>}</section>}
      {tab==='review'&&<>
        <h2 style={{marginTop:24}}>Pengajuan organizer</h2>{apps.length===0?<section style={panel}><p className="muted">Tidak ada pengajuan tertunda.</p></section>:apps.map(a=><article key={a.id} style={panel}><div className="section-head"><div><h3 style={{margin:0}}>{a.organization_name}</h3><p className="muted">{a.contact_email} · {date(a.created_at)}</p></div><span className="eyebrow">PENDING</span></div><p className="muted">{a.description||'Tidak ada deskripsi.'}</p><div style={{display:'flex',gap:10,flexWrap:'wrap'}}><button disabled={!!busy} style={button} onClick={()=>void reviewApplication(a.id,'approved')}>Setujui organizer</button><button disabled={!!busy} style={danger} onClick={()=>void reviewApplication(a.id,'rejected')}>Tolak</button></div></article>)}
        <h2 style={{marginTop:32}}>Event menunggu review</h2>{pending.length===0?<section style={panel}><p className="muted">Tidak ada event menunggu review.</p></section>:pending.map(ev=><article key={ev.id} style={panel}><div className="section-head"><div><h3 style={{margin:0}}>{ev.title}</h3><p className="muted">{ev.organizer_name} · {ev.city||'Kota belum diisi'} · {date(ev.start_at)}</p></div><span className="eyebrow">REVIEW</span></div><p className="muted">/{ev.slug} · {ev.active_ticket_types} kategori tiket aktif</p><div style={{display:'flex',gap:10,flexWrap:'wrap'}}><button disabled={!!busy} style={button} onClick={()=>void reviewEvent(ev.id,'approved')}>Setujui & tayangkan</button><button disabled={!!busy} style={danger} onClick={()=>void reviewEvent(ev.id,'rejected')}>Tolak</button></div></article>)}
      </>}
    </>}
  </main>;
}
