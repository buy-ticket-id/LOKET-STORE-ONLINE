'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase-browser';
import { readFunctionError, translateCode } from '@/lib/function-error';

type Ticket = {
  id: string; name: string; description: string | null; price: number; currency: string;
  available: number; salesStartAt: string | null; salesEndAt: string | null;
};
const money = (value: number) => new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
}).format(value);
const inputStyle = {
  width: '100%', minHeight: 48, background: '#fff', border: '1px solid #dbe3f1',
  borderRadius: 12, padding: '12px 14px', color: '#172b4d', font: 'inherit',
};
const labelStyle = { display: 'grid', gap: 7, color: '#344765', fontSize: 13, fontWeight: 700 as const };
const primaryStyle = {
  border: 0, borderRadius: 12, background: 'linear-gradient(135deg,#1769d2,#104aa7)',
  color: '#fff', padding: '14px 20px', font: 'inherit', fontWeight: 800 as const,
  cursor: 'pointer', minHeight: 50,
};
const secondaryStyle = {
  border: '1px solid #d5deed', borderRadius: 12, background: '#fff', color: '#25436f',
  padding: '13px 18px', font: 'inherit', fontWeight: 700 as const, cursor: 'pointer', minHeight: 48,
};

export function EventCheckout({ eventSlug, tickets }: { eventSlug: string; tickets: Ticket[] }) {
  const [step, setStep] = useState(0);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [identityType, setIdentityType] = useState('KTP');
  const [identityNumber, setIdentityNumber] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [address, setAddress] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const now = Date.now();
  const selected = useMemo(() => tickets.filter(t => (quantities[t.id] || 0) > 0)
    .map(t => ({ ...t, quantity: quantities[t.id] || 0 })), [tickets, quantities]);
  const totalQuantity = selected.reduce((sum, t) => sum + t.quantity, 0);
  const total = selected.reduce((sum, t) => sum + t.price * t.quantity, 0);
  const setQuantity = (ticket: Ticket, quantity: number) => {
    setError('');
    setQuantities(old => {
      const next = { ...old };
      if (quantity <= 0) delete next[ticket.id];
      else next[ticket.id] = quantity;
      return next;
    });
  };

  function chooseStep(next: number) {
    setError('');
    if (next === 1) {
      if (!selected.length) { setError('Pilih minimal satu kategori tiket.'); return; }
      if (totalQuantity > 20) { setError('Maksimal 20 tiket dalam satu transaksi.'); return; }
      const unavailable = selected.find(t => t.quantity > t.available ||
        (t.salesStartAt && new Date(t.salesStartAt).getTime() > now) ||
        (t.salesEndAt && new Date(t.salesEndAt).getTime() < now));
      if (unavailable) { setError(`Kategori ${unavailable.name} sudah tidak tersedia atau penjualannya ditutup.`); return; }
    }
    if (next === 2 && (buyerName.trim().length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail) || identityNumber.trim().length < 4 ||
      whatsapp.replace(/\D/g, '').length < 9 || address.trim().length < 8)) {
      setError('Lengkapi seluruh data pemesan dengan benar sebelum melanjutkan.'); return;
    }
    setStep(next);
  }

  async function createOrder() {
    setError('');
    if (!selected.length || totalQuantity < 1 || totalQuantity > 20 ||
      selected.some(t => t.quantity > t.available ||
        (t.salesStartAt && new Date(t.salesStartAt).getTime() > Date.now()) ||
        (t.salesEndAt && new Date(t.salesEndAt).getTime() < Date.now()))) {
      setError('Periksa kembali kategori dan jumlah tiket. Kuota mungkin berubah.'); return;
    }
    if (!agreed) { setError('Mohon setujui syarat pemesanan terlebih dahulu.'); return; }
    setBusy(true);
    try {
      const supabase = createClient();
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!sessionData.session) {
        window.location.assign(`/login?next=${encodeURIComponent(`/events/${eventSlug}`)}`);
        return;
      }
      const { data, error: invokeError } = await supabase.functions.invoke('etx-create-order', {
        body: {
          items: selected.map(t => ({ ticket_type_id: t.id, quantity: t.quantity })),
          buyer_name: buyerName.trim(), buyer_email: buyerEmail.trim(),
          buyer_identity_type: identityType, buyer_identity_number: identityNumber.trim(),
          buyer_whatsapp: whatsapp.trim(), buyer_address: address.trim(),
        },
      });
      if (invokeError) throw new Error(await readFunctionError(invokeError, 'Tidak dapat menghubungi layanan pembayaran.'));
      if (!data?.success || !data?.payment?.redirect_url) {
        throw new Error(translateCode(String(data?.message || data?.error || 'Transaksi belum berhasil dibuat.')));
      }
      window.location.assign(data.payment.redirect_url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout gagal. Silakan coba kembali.');
      setBusy(false);
    }
  }

  const steps = ['Pilih tiket', 'Data pemesan', 'Pembayaran'];
  return <section style={{ display: 'grid', gap: 18 }}>
    <div aria-label="Tahapan pemesanan" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 7 }}>
      {steps.map((name, index) => <div key={name} style={{
        borderBottom: step === index ? '3px solid #1769d2' : '3px solid #e2e8f2',
        padding: '8px 3px 11px', textAlign: 'center', color: step === index ? '#124b9b' : '#8190a8',
        fontSize: 12, fontWeight: 800,
      }}><span style={{ display: 'inline-grid', placeItems: 'center', width: 23, height: 23, borderRadius: 99,
        background: step >= index ? '#e7f0ff' : '#f0f2f6', marginRight: 5 }}>{index + 1}</span>{name}</div>)}
    </div>

    {step === 0 && <div style={{ display: 'grid', gap: 12 }}>
      <div><h3 style={{ margin: '0 0 5px', color: '#172b4d' }}>Pilih kategori tiket</h3>
        <p className="muted" style={{ margin: 0, fontSize: 13 }}>Pilih satu atau beberapa kategori. Semua kategori akan dibayar dalam satu transaksi.</p></div>
      {tickets.map(ticket => {
        const quantity = quantities[ticket.id] || 0;
        const soldOut = ticket.available < 1;
        const closed = (ticket.salesStartAt && new Date(ticket.salesStartAt).getTime() > now) ||
          (ticket.salesEndAt && new Date(ticket.salesEndAt).getTime() < now);
        return <div key={ticket.id} style={{ textAlign: 'left', padding: 15, borderRadius: 14,
          border: quantity ? '2px solid #1769d2' : '1px solid #dbe3f1',
          background: quantity ? '#f0f6ff' : '#fff', color: '#172b4d', opacity: soldOut || closed ? .55 : 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'start' }}>
            <span><strong style={{ display: 'block', fontSize: 15 }}>{ticket.name}</strong>
              {ticket.description && <small style={{ display: 'block', marginTop: 5, color: '#66758c', lineHeight: 1.5 }}>{ticket.description}</small>}
              <small style={{ display: 'block', marginTop: 6, color: '#66758c' }}>{soldOut ? 'Kuota habis' : closed ? 'Penjualan belum dibuka / sudah ditutup' : `${ticket.available} tiket tersedia`}</small>
            </span>
            <strong style={{ whiteSpace: 'nowrap', color: '#1457b5' }}>{money(ticket.price)}</strong>
          </div>
          {!soldOut && !closed && <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
            <span style={{ fontSize: 12, color: '#53647d' }}>{quantity ? 'Jumlah dipilih' : 'Tambahkan tiket'}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button type="button" aria-label={`Kurangi ${ticket.name}`} onClick={() => setQuantity(ticket, quantity - 1)} disabled={quantity <= 0} style={secondaryStyle}>−</button>
              <strong style={{ minWidth: 18, textAlign: 'center' }}>{quantity}</strong>
              <button type="button" aria-label={`Tambah ${ticket.name}`} onClick={() => setQuantity(ticket, quantity + 1)} disabled={quantity >= ticket.available || totalQuantity >= 20} style={secondaryStyle}>+</button>
            </div>
          </div>}
        </div>;
      })}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderTop: '1px solid #e6ebf3', color: '#344765' }}>
        <span>Total {totalQuantity} tiket</span><strong style={{ fontSize: 19, color: '#1457b5' }}>{money(total)}</strong>
      </div>
      <button type="button" style={primaryStyle} onClick={() => chooseStep(1)}>Lanjutkan ke data pemesan →</button>
    </div>}

    {step === 1 && <div style={{ display: 'grid', gap: 13 }}>
      <div><h3 style={{ margin: '0 0 5px', color: '#172b4d' }}>Data pemesan</h3>
        <p className="muted" style={{ margin: 0, fontSize: 13 }}>Isi data yang benar untuk kebutuhan transaksi dan penerbitan e-ticket.</p></div>
      <label style={labelStyle}>Nama lengkap<input required minLength={2} maxLength={100} autoComplete="name" value={buyerName} onChange={e => setBuyerName(e.target.value)} placeholder="Nama sesuai identitas" style={inputStyle}/></label>
      <label style={labelStyle}>Email aktif<input required type="email" maxLength={254} autoComplete="email" value={buyerEmail} onChange={e => setBuyerEmail(e.target.value)} placeholder="nama@email.com" style={inputStyle}/></label>
      <label style={labelStyle}>Nomor WhatsApp<input required type="tel" minLength={9} maxLength={20} autoComplete="tel" value={whatsapp} onChange={e => setWhatsapp(e.target.value)} placeholder="08xxxxxxxxxx" style={inputStyle}/></label>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,.8fr) minmax(0,1.2fr)', gap: 10 }}>
        <label style={labelStyle}>Jenis identitas<select value={identityType} onChange={e => setIdentityType(e.target.value)} style={inputStyle}><option value="KTP">KTP</option><option value="SIM">SIM</option><option value="PASPOR">Paspor</option><option value="KARTU_PELAJAR">Kartu Pelajar</option><option value="LAINNYA">Lainnya</option></select></label>
        <label style={labelStyle}>Nomor identitas<input required minLength={4} maxLength={50} value={identityNumber} onChange={e => setIdentityNumber(e.target.value)} placeholder="Nomor identitas" style={inputStyle}/></label>
      </div>
      <label style={labelStyle}>Alamat lengkap<textarea required minLength={8} maxLength={500} autoComplete="street-address" value={address} onChange={e => setAddress(e.target.value)} placeholder="Alamat lengkap" style={{ ...inputStyle, minHeight: 88, resize: 'vertical' }}/></label>
      <div style={{ display: 'flex', gap: 10 }}>
        <button type="button" style={{ ...secondaryStyle, flex: 1 }} onClick={() => setStep(0)}>← Kembali</button>
        <button type="button" style={{ ...primaryStyle, flex: 1 }} onClick={() => chooseStep(2)}>Periksa pesanan →</button>
      </div>
    </div>}

    {step === 2 && <div style={{ display: 'grid', gap: 14 }}>
      <div><h3 style={{ margin: '0 0 5px', color: '#172b4d' }}>Konfirmasi & pembayaran</h3>
        <p className="muted" style={{ margin: 0, fontSize: 13 }}>Semua kategori di bawah ini dibayar sekaligus dalam satu transaksi.</p></div>
      <div style={{ border: '1px solid #dbe3f1', borderRadius: 14, padding: 16, background: '#f8faff' }}>
        {selected.map(t => <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 10, color: '#344765', fontSize: 13 }}>
          <span>{t.name} × {t.quantity}</span><strong>{money(t.price * t.quantity)}</strong>
        </div>)}
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginTop: 14, paddingTop: 13, borderTop: '1px solid #dbe3f1', color: '#1457b5' }}>
          <strong>Total {totalQuantity} tiket</strong><strong style={{ fontSize: 20 }}>{money(total)}</strong>
        </div>
      </div>
      <div style={{ border: '1px solid #dbe3f1', borderRadius: 14, padding: 15 }}>
        <strong style={{ color: '#172b4d' }}>Data pemesan</strong>
        <p style={{ margin: '8px 0 0', color: '#53647d', lineHeight: 1.7, fontSize: 13 }}>
          {buyerName}<br/>{buyerEmail}<br/>{whatsapp}<br/>{identityType}: {identityNumber}<br/>{address}
        </p>
      </div>
      <div style={{ padding: 14, background: '#fff8e9', border: '1px solid #f1dfb4', borderRadius: 12, color: '#74551b', fontSize: 12, lineHeight: 1.65 }}>
        Setelah menekan tombol pembayaran, Anda akan diarahkan ke halaman pembayaran aman Midtrans. Satu invoice mencakup seluruh kategori tiket yang dipilih. E-ticket diterbitkan setelah pembayaran berhasil dikonfirmasi.
      </div>
      <label style={{ display: 'flex', gap: 10, alignItems: 'start', fontSize: 12, lineHeight: 1.6, color: '#53647d' }}>
        <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} style={{ marginTop: 3, width: 17, height: 17 }}/>
        Saya telah memeriksa data pemesanan dan menyetujui ketentuan transaksi serta kebijakan penyelenggara event.
      </label>
      <div style={{ display: 'flex', gap: 10 }}>
        <button type="button" style={{ ...secondaryStyle, flex: 1 }} onClick={() => setStep(1)} disabled={busy}>← Ubah data</button>
        <button type="button" style={{ ...primaryStyle, flex: 1 }} onClick={createOrder} disabled={busy || !agreed}>{busy ? 'Menyiapkan pembayaran…' : 'Bayar semua tiket'}</button>
      </div>
    </div>}

    {error && <p role="alert" style={{ color: '#b42318', background: '#fff1f0', border: '1px solid #ffd5d2', borderRadius: 10, padding: 12, margin: 0, fontSize: 13 }}>{error}</p>}
    <p className="muted" style={{ fontSize: 11, margin: 0 }}>Butuh bantuan? Kembali ke <Link href="/events" style={{ color: '#1769d2', fontWeight: 700 }}>daftar event LOKET STORE</Link>.</p>
  </section>;
}
