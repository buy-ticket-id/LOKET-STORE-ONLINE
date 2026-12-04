import Link from 'next/link';
import { createClient } from '@/lib/supabase-server';
import { safeImageUrl } from '@/lib/safe-image-url';

type PublicEvent = { id: string; title: string; slug: string; city: string | null; start_at: string; cover_image_url: string | null };
type PublicBanner = { id: string; title: string; image_url: string; target_url: string | null };

const categories = [
  { label: 'Musik', icon: '♫', query: 'Musik' },
  { label: 'Pameran', icon: '▦', query: 'Pameran' },
  { label: 'Teater', icon: '▣', query: 'Teater' },
  { label: 'Olahraga', icon: '⚽', query: 'Olahraga' },
  { label: 'Festival', icon: '✦', query: 'Festival' },
  { label: 'Konferensi', icon: '▤', query: 'Konferensi' },
];

function formatDate(value: string) {
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(value));
}

export default async function Home() {
  let events: PublicEvent[] = [];
  let catalogUnavailable = false;
  let banners: PublicBanner[] = [];
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('etx_events')
      .select('id,title,slug,city,start_at,cover_image_url')
      .eq('status', 'published')
      .order('start_at', { ascending: true })
      .limit(12);
    if (error) throw error;
    events = (data || []) as PublicEvent[];
    const { data: bannerData } = await supabase.from('etx_site_banners').select('id,title,image_url,target_url').eq('is_active', true).order('sort_order').order('created_at', { ascending: false }).limit(5);
    banners = (bannerData || []) as PublicBanner[];
  } catch {
    catalogUnavailable = true;
  }

  const featured = events.slice(0, 5);
  const popular = events.slice(0, 8);

  return (
    <main className="home-page">
      <div className="home-container">
        <section className="home-hero-banner" aria-label="Promosi LOKET STORE" style={banners[0] && safeImageUrl(banners[0].image_url) ? { backgroundImage: `linear-gradient(90deg,rgba(10,28,76,.94),rgba(10,28,76,.72) 55%,rgba(10,28,76,.18)),url("${safeImageUrl(banners[0].image_url)}")`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}>
          <div className="hero-banner-copy">
            <span className="home-kicker">TEMUKAN MOMEN TERBAIKMU</span>
            <h1>Semua pengalaman seru, <span>dalam satu tempat.</span></h1>
            <p>Temukan konser, festival, pameran, dan acara menarik. Pilih event favoritmu dan pesan tiket dengan mudah bersama LOKET STORE.</p>
            <Link href="/events" className="home-primary-button">Jelajahi Event <span aria-hidden="true">→</span></Link>
          </div>
          <div className="hero-banner-art" aria-hidden="true">
            <span className="art-orbit orbit-one" /><span className="art-orbit orbit-two" />
            <div className="art-ticket"><span>LOKET STORE</span><strong>LIVE<br/>THE<br/>MOMENT</strong><small>DISCOVER · BOOK · EXPERIENCE</small></div>
            <span className="art-spark spark-one">✦</span><span className="art-spark spark-two">✧</span>
          </div>
        </section>

        <section className="home-section" aria-labelledby="recommend-title">
          <div className="home-section-heading"><div><span className="home-kicker">PILIHAN UNTUKMU</span><h2 id="recommend-title">Rekomendasi Event</h2></div><Link href="/events" className="home-see-all">Lihat semua <span>→</span></Link></div>
          {featured.length ? <div className="home-event-row">
            {featured.map((event) => <Link className="home-event-card" href={`/events/${event.slug}`} key={event.id}>
              <div className="home-event-image" style={safeImageUrl(event.cover_image_url) ? { backgroundImage: `linear-gradient(0deg,rgba(10,28,76,.12),rgba(10,28,76,.02)),url("${safeImageUrl(event.cover_image_url)}")` } : undefined}>
                {!safeImageUrl(event.cover_image_url) && <span className="home-image-placeholder">{event.title}</span>}
              </div>
              <div className="home-event-info"><h3>{event.title}</h3><p><span aria-hidden="true">▦</span> {formatDate(event.start_at)}</p><strong>{event.city || 'Indonesia'}</strong><small>Selengkapnya →</small></div>
            </Link>)}
          </div> : <div className="home-empty-state"><strong>{catalogUnavailable ? 'Katalog event belum terhubung' : 'Event segera hadir!'}</strong><span>{catalogUnavailable ? 'Periksa konfigurasi Supabase untuk menampilkan event.' : 'Belum ada event yang dipublikasikan. Event baru akan tampil di sini.'}</span>{!catalogUnavailable && <Link href="/events">Lihat katalog event →</Link>}</div>}
        </section>

        <section className="home-section home-trending" aria-labelledby="trending-title">
          <div className="home-centered-heading"><span className="home-kicker">YANG SEDANG DINANTI</span><h2 id="trending-title">Laris Manis</h2><p>Kumpulan event pilihan LOKET STORE yang mungkin kamu sukai.</p></div>
          <div className="trending-strip">
            {popular.slice(0, 4).map((event, index) => <Link href={`/events/${event.slug}`} className={`trending-tile tile-${index + 1}`} key={event.id}>
              <span className="trending-label">{event.city || 'EVENT PILIHAN'}</span><strong>{event.title}</strong><small>{formatDate(event.start_at)}</small>
            </Link>)}
            {!popular.length && <div className="trending-placeholder"><strong>Temukan event favoritmu</strong><span>Konser, festival, komunitas, dan banyak pengalaman menarik.</span></div>}
          </div>
        </section>

        <section className="home-section" aria-labelledby="concert-title">
          <div className="home-centered-heading"><span className="home-kicker">PENGALAMAN PILIHAN</span><h2 id="concert-title">Konser Kita</h2><p>Musik dan pertunjukan yang menyatukan kita.</p></div>
          <div className="concert-feature">
            <div><span className="concert-tag">LIVE EXPERIENCE</span><h3>Rasakan energi<br/>di setiap panggung.</h3><p>Jangan lewatkan momen seru bersama musisi dan komunitas favoritmu.</p><Link href="/events" className="home-light-button">Cari Konser <span>→</span></Link></div>
            <div className="concert-graphic" aria-hidden="true"><span>♫</span><i>✦</i><b>LIVE</b></div>
          </div>
        </section>

        <section className="home-section" aria-labelledby="category-title">
          <div className="home-section-heading"><div><span className="home-kicker">JELAJAHI MINATMU</span><h2 id="category-title">Kategori Event</h2></div><Link href="/events" className="home-see-all">Semua kategori →</Link></div>
          <div className="home-categories">{categories.map(category => <Link href={`/events?search=${encodeURIComponent(category.query)}`} className="home-category" key={category.label}><span>{category.icon}</span><strong>{category.label}</strong></Link>)}</div>
        </section>

        <section className="home-section home-nearby" aria-labelledby="nearby-title">
          <div className="home-section-heading"><div><span className="home-kicker">JANGAN SAMPAI TERLEWAT</span><h2 id="nearby-title">Event Terdekat</h2></div><Link href="/events" className="home-see-all">Lihat semua →</Link></div>
          {events.length ? <div className="nearby-list">{events.slice(0, 4).map(event => <Link href={`/events/${event.slug}`} key={event.id} className="nearby-item"><span className="nearby-date">{new Date(event.start_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })}</span><span className="nearby-details"><strong>{event.title}</strong><small>{event.city || 'Indonesia'}</small></span><span className="nearby-arrow">→</span></Link>)}</div> : <div className="home-empty-state compact">Belum ada event terdekat yang dipublikasikan.</div>}
        </section>
      </div>
      <footer className="home-footer"><div className="home-container"><strong>ETA <span>TIX</span></strong><p>Temukan event. Ciptakan pengalaman.</p><small>© {new Date().getFullYear()} LOKET STORE. Seluruh hak cipta dilindungi.</small></div></footer>
    </main>
  );
}
