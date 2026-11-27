/* ==========================================================================
   demo-data.js — TEMPORARY demo content so the frontend can be built and
   reviewed before the PHP/MySQL backend exists.

   Every collection below mirrors a database table from the master prompt
   (website_settings, room_categories, room_images, room_amenities,
   hotel_facilities, gallery_images). When the backend is built, this file is
   removed and api-demo.js is replaced by real fetch() calls.

   NOTE: images use picsum.photos stand-ins (random photos, NOT real hotel
   pictures). Replace them with real photography through the admin later.
   ========================================================================== */
(function () {
  const img = (seed, w = 900, h = 650) => `https://picsum.photos/seed/padela-${seed}/${w}/${h}`;

  // Amenity key -> label + Font Awesome 7 icon (shared by cards and details)
  const AMENITIES = {
    wifi: { label: 'Free Wi-Fi', icon: 'fa-wifi' },
    ac: { label: 'Air conditioning', icon: 'fa-snowflake' },
    tv: { label: 'Smart TV', icon: 'fa-tv' },
    bath: { label: 'Private bathroom', icon: 'fa-bath' },
    breakfast: { label: 'Breakfast', icon: 'fa-mug-hot' },
    desk: { label: 'Work desk', icon: 'fa-laptop' },
    fridge: { label: 'Mini fridge', icon: 'fa-temperature-low' },
    balcony: { label: 'Balcony', icon: 'fa-door-open' },
    service: { label: 'Room service', icon: 'fa-bell-concierge' },
    power: { label: '24/7 power', icon: 'fa-bolt' },
  };

  const settings = {
    hotel_name: 'Padela Hotel',
    slogan: 'Where Comfort Meets Elegance.',
    short_description: 'A calm, comfortable hotel in Nsukka for business travellers, families and weekend guests.',
    about_title: 'A quiet place to rest, close to everything in Nsukka.',
    about_text: 'Padela Hotel is a modern hotel built around simple things done well: clean rooms, steady power, friendly staff and a good night\u2019s sleep. Whether you are in town for the university, for business or for family, we make arriving easy and staying comfortable.',
    address: 'Nsukka, Enugu State, Nigeria',
    phone: '+234 800 000 0000',
    email: 'info@padelahotel.com',
    hours: 'Reception open 24 hours, every day',
    map_embed: 'https://www.google.com/maps?q=Nsukka,+Enugu+State,+Nigeria&output=embed',
    directions_url: 'https://www.google.com/maps/search/?api=1&query=Nsukka,+Enugu+State,+Nigeria',
    facebook: '#', instagram: '#', x_twitter: '#', whatsapp: '#',
    footer_credit: 'Designed & developed by Chiagozie',
  };

  const hero = [
    { title: 'Experience comfort beyond expectations.', text: 'Spacious rooms, attentive service and a restful atmosphere, right in the heart of Nsukka.', image: img('hero1', 1800, 1100) },
    { title: 'Your perfect stay begins here.', text: 'Book online in minutes and pay when you arrive. No card needed to reserve.', image: img('hero2', 1800, 1100) },
    { title: 'Discover a new standard of hospitality.', text: 'From standard rooms to full suites, find the room that fits your trip and your budget.', image: img('hero3', 1800, 1100) },
  ];

  const highlights = [
    { icon: 'fa-bolt', title: 'Steady power and water', text: 'Backup power so your stay is never interrupted.' },
    { icon: 'fa-shield-halved', title: 'Safe and secure', text: 'Secure parking and staff on duty around the clock.' },
    { icon: 'fa-hand-holding-heart', title: 'Warm, helpful staff', text: 'Local knowledge and quick help whenever you need it.' },
  ];

  const categories = [
    { id: 1, name: 'Standard' },
    { id: 2, name: 'Deluxe' },
    { id: 3, name: 'Suite' },
    { id: 4, name: 'Family' },
  ];

  // price in naira per night; available = free physical rooms (demo number)
  const rooms = [
    { id: 'standard-single', name: 'Standard Single', categoryId: 1, price: 18000, maxGuests: 1, beds: '1 single bed', size: '18 m\u00b2', available: 4,
      short: 'A neat, quiet room for one traveller.',
      description: 'A comfortable single room with a firm bed, a work desk and a private bathroom. Ideal for solo business trips and short stays, with fast Wi-Fi and reliable air conditioning.',
      amenities: ['wifi', 'ac', 'tv', 'bath', 'desk', 'power'], images: ['s1', 's2', 's3', 's4'] },
    { id: 'standard-double', name: 'Standard Double', categoryId: 1, price: 25000, maxGuests: 2, beds: '1 queen bed', size: '22 m\u00b2', available: 6,
      short: 'Queen bed, desk and everything you need.',
      description: 'A bright double room with a queen bed, air conditioning and a private bathroom. A good fit for couples or two colleagues travelling together.',
      amenities: ['wifi', 'ac', 'tv', 'bath', 'desk', 'power'], images: ['d1', 'd2', 'd3', 'd4'] },
    { id: 'deluxe-queen', name: 'Deluxe Queen', categoryId: 2, price: 35000, maxGuests: 2, beds: '1 queen bed', size: '28 m\u00b2', available: 3,
      short: 'More space, a sitting area and breakfast included.',
      description: 'A larger room with a sitting area, mini fridge and a better view. Breakfast is included each morning in our restaurant.',
      amenities: ['wifi', 'ac', 'tv', 'bath', 'breakfast', 'fridge', 'power'], images: ['dq1', 'dq2', 'dq3', 'dq4'] },
    { id: 'deluxe-twin', name: 'Deluxe Twin', categoryId: 2, price: 38000, maxGuests: 2, beds: '2 single beds', size: '30 m\u00b2', available: 2,
      short: 'Two single beds with room to spread out.',
      description: 'Two comfortable single beds, a work desk and a private balcony. Perfect for friends or colleagues who want their own space.',
      amenities: ['wifi', 'ac', 'tv', 'bath', 'breakfast', 'balcony', 'desk'], images: ['dt1', 'dt2', 'dt3', 'dt4'] },
    { id: 'executive-suite', name: 'Executive Suite', categoryId: 3, price: 55000, maxGuests: 3, beds: '1 king bed + sofa bed', size: '45 m\u00b2', available: 2,
      short: 'Separate lounge, king bed and room service.',
      description: 'A suite with a separate living room, a king bed and a large bathroom. Includes breakfast and room service for a relaxed, private stay.',
      amenities: ['wifi', 'ac', 'tv', 'bath', 'breakfast', 'service', 'fridge', 'balcony'], images: ['es1', 'es2', 'es3', 'es4'] },
    { id: 'presidential-suite', name: 'Presidential Suite', categoryId: 3, price: 90000, maxGuests: 4, beds: '1 king bed + 2 sofa beds', size: '70 m\u00b2', available: 1,
      short: 'Our largest suite, with a lounge and dining area.',
      description: 'Our finest space: a master bedroom, a lounge, a dining area and a large balcony. Designed for VIP guests and special occasions.',
      amenities: ['wifi', 'ac', 'tv', 'bath', 'breakfast', 'service', 'fridge', 'balcony', 'power'], images: ['ps1', 'ps2', 'ps3', 'ps4'] },
    { id: 'family-room', name: 'Family Room', categoryId: 4, price: 45000, maxGuests: 4, beds: '1 queen bed + 2 single beds', size: '40 m\u00b2', available: 3,
      short: 'Space for the whole family under one roof.',
      description: 'A spacious room with one queen and two single beds, so parents and children can stay together. Breakfast for the family is included.',
      amenities: ['wifi', 'ac', 'tv', 'bath', 'breakfast', 'fridge', 'power'], images: ['f1', 'f2', 'f3', 'f4'] },
    { id: 'family-suite', name: 'Family Suite', categoryId: 4, price: 65000, maxGuests: 5, beds: '2 queen beds + sofa bed', size: '55 m\u00b2', available: 0,
      short: 'Two bedrooms\u2019 worth of space with a shared lounge.',
      description: 'Two queen beds, a lounge and a sofa bed for larger families or small groups. Includes breakfast and a private balcony.',
      amenities: ['wifi', 'ac', 'tv', 'bath', 'breakfast', 'service', 'balcony', 'fridge'], images: ['fs1', 'fs2', 'fs3', 'fs4'] },
  ].map((r) => ({
    ...r,
    category: categories.find((c) => c.id === r.categoryId).name,
    image: img(r.images[0]),                       // main image
    gallery: r.images.map((s) => img(s, 1200, 800)), // all images for details page
  }));

  const facilities = [
    { icon: 'fa-wifi', title: 'Free Wi-Fi', text: 'Fast internet in every room and public area.' },
    { icon: 'fa-utensils', title: 'Restaurant', text: 'Local and continental meals, served daily.' },
    { icon: 'fa-bell-concierge', title: 'Room service', text: 'Food and drinks delivered to your door.' },
    { icon: 'fa-snowflake', title: 'Air conditioning', text: 'Individually controlled in every room.' },
    { icon: 'fa-square-parking', title: 'Secure parking', text: 'Safe, guarded parking for guests.' },
    { icon: 'fa-shirt', title: 'Laundry service', text: 'Same-day washing and pressing on request.' },
    { icon: 'fa-bolt', title: 'Backup power', text: 'Standby power so you are never in the dark.' },
    { icon: 'fa-people-roof', title: 'Meeting space', text: 'A small hall for meetings and events.' },
  ];

  const gallery = [
    { src: img('g1', 1000, 1000), caption: 'Hotel entrance', wide: true },
    { src: img('g2', 800, 800), caption: 'Reception' },
    { src: img('g3', 800, 800), caption: 'Deluxe room' },
    { src: img('g4', 800, 800), caption: 'Restaurant' },
    { src: img('g5', 800, 800), caption: 'Suite lounge' },
    { src: img('g6', 1000, 1000), caption: 'Garden view', wide: true },
    { src: img('g7', 800, 800), caption: 'Bathroom' },
    { src: img('g8', 800, 800), caption: 'Evening exterior' },
  ];

  // Sample bookings so the tracking page can be tried (reference + email must both match).
  // Remove with the rest of this file when the database exists.
  const bookings = [
    { reference: 'PD-DEMOAPPR01', email: 'demo@padela.test', name: 'Ada Okafor', roomName: 'Executive Suite', category: 'Suite', checkIn: '2026-12-10', checkOut: '2026-12-13', adults: 2, children: 1, status: 'approved', createdAt: '2026-11-20T10:30:00' },
    { reference: 'PD-DEMOPEND01', email: 'demo@padela.test', name: 'Ada Okafor', roomName: 'Deluxe Queen', category: 'Deluxe', checkIn: '2026-12-20', checkOut: '2026-12-22', adults: 2, children: 0, status: 'pending', createdAt: '2026-11-24T16:05:00' },
    { reference: 'PD-DEMOREJE01', email: 'demo@padela.test', name: 'Ada Okafor', roomName: 'Family Suite', category: 'Family', checkIn: '2026-12-05', checkOut: '2026-12-07', adults: 3, children: 2, status: 'rejected', createdAt: '2026-11-18T09:12:00' },
  ];

  window.PADELA_DEMO = { bookings, settings, hero, highlights, categories, rooms, facilities, gallery, AMENITIES };
})();
