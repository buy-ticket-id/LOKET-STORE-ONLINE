import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase-server';
import { safeImageUrl } from '@/lib/safe-image-url';
import { EventCheckout } from './checkout';

type EventRow = {
  id: string; title: string; slug: string; description: string | null;
  category: string | null; venue_name: string | null; address: string | null;
  city: string | null; start_at: string; end_at: string | null; cover_image_url: string | null;
};
type TicketRow = {
  id: string; name: string; description: string | null; price: number;
  currency: string; quantity_total: number; quantity_reserved: number;
  quantity_sold: number; sales_start_at: string | null; sales_end_at: string | null;
};
const dateFormat = (value: string) => new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'full', timeStyle: 'short', timeZone: 'Asia/Jakarta',
}).format(new Date(value));

export default async function EventDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: eventData, error } = await supabase.from('etx_events')
    .select('id,title,slug,description,category,venue_name,address,city,start_at,end_at,cover_image_url')
    .eq('slug', slug).eq('status', 'published').maybeSingle();
  if (error || !eventData) notFound();
  const event = eventData as EventRow;
  const { data: ticketData } = await supabase.from('etx_ticket_types')
    .select('id,name,description,price,currency,quantity_total,quantity_reserved,quantity_sold,sales_start_at,sales_end_at')
    .eq('event_id', event.id).eq('is_active', true).order('price', { ascending: true });
  const tickets = (ticketData || []) as TicketRow[];
  const coverImageUrl = safeImageUrl(event.cover_image_url);
  const date = dateFormat(event.start_at);

  return <main className="wrap section" style={{ maxWidth: 1040 }}>
    <Link href="/events" className="muted">← Kembali ke daftar event</Link>
    <section style={{ marginTop: 20, overflow: 'hidden', borderRadius: 20, background: '#fff', border: '1px solid #e3e9f8', boxShadow: '0 10px 30px rgba(21,44,126,.08)' }}>
      {coverImageUrl ? <img src={coverImageUrl} alt={`Poster ${event.title}`} style={{ display: 'block', width: '100%', maxHeight: 430, objectFit: 'cover', background: '#eaf0fb' }}/> :
        <div style={{ minHeight: 240, display: 'grid', placeItems: 'center', padding: 30, color: '#fff', background: 'linear-gradient(135deg,#12337d,#347cff)' }}><strong style={{ fontSize: 34, textAlign: 'center' }}>{event.title}</strong></div>}
      <div style={{ padding: '22px clamp(18px,4vw,32px)' }}>
        <span className="eyebrow">{event.category || 'EVENT LOKET STORE'}</span>
        <h1 style={{ color: '#172b4d', fontSize: 'clamp(28px,5vw,42px)', lineHeight: 1.12, margin: '9px 0 16px' }}>{event.title}</h1>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 12 }}>
          <div style={{ background: '#f4f7fc', borderRadius: 12, padding: 13 }}><small className="muted">TANGGAL & WAKTU</small><strong style={{ display: 'block', color: '#233b62', marginTop: 5 }}>{date} WIB</strong></div>
          {event.end_at && <div style={{ background: '#f4f7fc', borderRadius: 12, padding: 13 }}><small className="muted">WAKTU SELESAI</small><strong style={{ display: 'block', color: '#233b62', marginTop: 5 }}>{new Intl.DateTimeFormat('id-ID', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(new Date(event.end_at))} WIB</strong></div>}
          <div style={{ background: '#f4f7fc', borderRadius: 12, padding: 13 }}><small className="muted">TEMPAT</small><strong style={{ display: 'block', color: '#233b62', marginTop: 5 }}>{event.venue_name || 'Lokasi akan diumumkan'}</strong></div>
          <div style={{ background: '#f4f7fc', borderRadius: 12, padding: 13 }}><small className="muted">KOTA</small><strong style={{ display: 'block', color: '#233b62', marginTop: 5 }}>{event.city || 'Indonesia'}</strong></div>
        </div>
        {event.address && <p style={{ color: '#53647d', fontSize: 13, lineHeight: 1.7, margin: '13px 0 0' }}>{event.address}</p>}
      </div>
    </section>

    <div className="event-detail-grid" style={{ marginTop: 20 }}>
      <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
        <section className="event-panel" style={{ background: '#fff', borderColor: '#e3e9f8', color: '#172b4d' }}>
          <h2 style={{ color: '#172b4d' }}>Deskripsi event</h2>
          {event.description ? <p style={{ color: '#53647d', lineHeight: 1.85, whiteSpace: 'pre-wrap', margin: 0 }}>{event.description}</p> : <p className="muted">Deskripsi event akan diperbarui oleh penyelenggara.</p>}
        </section>
        <section className="event-panel" style={{ background: '#fff', borderColor: '#e3e9f8', color: '#172b4d' }}>
          <h2 style={{ color: '#172b4d' }}>Syarat dan ketentuan</h2>
          <ul style={{ paddingLeft: 20, margin: 0, color: '#53647d', lineHeight: 1.85, fontSize: 13 }}>
            <li>Pastikan data pemesan yang dimasukkan benar dan dapat dihubungi.</li>
            <li>Tiket berlaku sesuai tanggal, waktu, dan lokasi event yang tertera.</li>
            <li>QR Code e-ticket hanya dapat digunakan satu kali untuk proses check-in.</li>
            <li>Ketentuan khusus dari penyelenggara event mengikuti informasi resmi yang diumumkan untuk event ini.</li>
          </ul>
        </section>
      </div>
      <section className="event-panel" style={{ background: '#fff', borderColor: '#e3e9f8', color: '#172b4d' }}>
        <h2 style={{ color: '#172b4d' }}>Beli tiket</h2>
        {tickets.length ? <EventCheckout eventSlug={event.slug} tickets={tickets.map(t => ({
          id: t.id, name: t.name, description: t.description, price: Number(t.price), currency: t.currency,
          available: Math.max(0, t.quantity_total - t.quantity_reserved - t.quantity_sold),
          salesStartAt: t.sales_start_at, salesEndAt: t.sales_end_at,
        }))} /> : <p className="muted">Tiket belum tersedia untuk event ini.</p>}
        <p className="muted" style={{ fontSize: 11, marginTop: 16 }}>Pembayaran diproses melalui Midtrans. Tiket diterbitkan otomatis setelah pembayaran berhasil dikonfirmasi.</p>
      </section>
    </div>
  </main>;
}
