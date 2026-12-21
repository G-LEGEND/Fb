const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const nodemailer = require('nodemailer');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const SITE_URL = process.env.SITE_URL || 'https://fbworldwide.com';
const DB_FILE = path.join(__dirname, 'db.json');
const VIEWS_DIR = path.join(__dirname, 'views');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.get('/favicon.ico', (req, res) => res.sendFile(path.join(__dirname, 'public', 'favicon.png')));

let db = { shipments: [] };
if (fs.existsSync(DB_FILE)) db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
function saveDB() { fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2)); }

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.zoho.com',
  port: Number(process.env.SMTP_PORT) || 465,
  secure: process.env.SMTP_SECURE === 'true' || Number(process.env.SMTP_PORT) === 465,
  auth: { user: process.env.SMTP_USER || '', pass: process.env.SMTP_PASS || '' }
});

async function sendMail(to, subject, html) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS || process.env.SMTP_PASS === 'YOUR_ZOHO_APP_PASSWORD_HERE') {
    console.log(`[EMAIL SKIPPED - Missing Zoho password in .env] To: ${to} | ${subject}`);
    return;
  }
  try {
    await transporter.sendMail({
      from: `"FB Worldwide Express Delivery" <${process.env.NOREPLY_EMAIL || 'fb.'}>`,
      to, subject, html
    });
    console.log(`Email sent to ${to}`);
  } catch (err) {
    console.error('Email error:', err.message);
  }
}

/* ================= BRANDED EMAIL TEMPLATE ================= */
function brandedEmail({ title, subtitle, badgeText, bodyHtml, ctaText, ctaUrl }) {
  return `
  <div style="background:#eef7f6;padding:28px 12px;font-family:Arial,Helvetica,sans-serif;">
    <div style="max-width:620px;margin:auto;background:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 4px 18px rgba(0,0,0,0.08);border:1px solid #d5e7e6;">
      <div style="background:#e05a00;color:#ffffff;text-align:center;padding:10px;font-size:12px;letter-spacing:0.6px;">
        Fast • Safe • Reliable • On Time
      </div>
      <div style="background:#0d3b3e;padding:22px 24px;text-align:center;">
        <h1 style="margin:0;color:#ffffff;font-size:22px;letter-spacing:0.5px;">FB WORLDWIDE EXPRESS DELIVERY</h1>
        <p style="margin:6px 0 0;color:#b7dedc;font-size:13px;">Global Air, Ocean &amp; Road Logistics</p>
      </div>
      <div style="padding:28px 26px;color:#111111;">
        ${badgeText ? `<div style="display:inline-block;background:#e0f2f1;color:#0d3b3e;font-weight:bold;font-size:12px;padding:5px 12px;border-radius:20px;margin-bottom:14px;">${badgeText}</div>` : ''}
        <h2 style="margin:0 0 8px;color:#0d3b3e;font-size:21px;">${title}</h2>
        ${subtitle ? `<p style="margin:0 0 18px;color:#444;font-size:14.5px;line-height:1.55;">${subtitle}</p>` : ''}
        <div style="font-size:14.5px;line-height:1.65;color:#222;">
          ${bodyHtml}
        </div>
        ${ctaText ? `
        <div style="text-align:center;margin-top:26px;">
          <a href="${ctaUrl}" style="display:inline-block;background:#e05a00;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:13px 26px;border-radius:4px;">${ctaText}</a>
        </div>` : ''}
      </div>
      <div style="background:#0d3b3e;color:#d9efee;padding:18px 24px;font-size:12px;line-height:1.6;text-align:center;">
        <b>FB Worldwide Express Delivery</b><br>
        1920 St Regis Blvd, Dorval, QC H9P 1H6<br>
        WhatsApp: +1 217-497-4283 | <br>
        Support: support@fbworldwide.com
      </div>
    </div>
  </div>`;
}

const footerFile = path.join(VIEWS_DIR, '_footer.html');
const pages = {
  '/': 'index.html',
  '/track': 'track.html',
  '/about': 'about.html',
  '/services': 'services.html',
  '/industries': 'industries.html',
  '/faq': 'faq.html',
  '/contact': 'contact.html',
  '/privacy': 'privacy.html',
  '/terms': 'terms.html'
};

Object.entries(pages).forEach(([route, file]) => {
  app.get(route, (req, res) => {
    const filePath = path.join(VIEWS_DIR, file);
    let html = fs.readFileSync(filePath, 'utf8');
    const footer = fs.readFileSync(footerFile, 'utf8');
    if (!html.includes('site-footer')) html = html.replace(/<\/body>/i, footer + '\n</body>');
    res.send(html);
  });
});

app.get('/dvv/admin', (req, res) => res.sendFile(path.join(VIEWS_DIR, 'admin.html')));
app.get('/admin', (req, res) => res.redirect('/'));

/* ================= API ================= */

// 1. Customer submits Bill of Lading — NO tracking number sent here!
app.post('/api/shipments', async (req, res) => {
  const {
    name, company, email, phone, pickup,
    rName, rPhone, delivery,
    goods, packages, weight, dimensions, value, cargoType, serviceType,
    payer, insurance, instructions
  } = req.body;

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!name || !email || !goods || !delivery) {
    return res.status(400).json({ error: 'Name, Email, Goods Description, and Delivery Address are required.' });
  }
  if (!emailRegex.test(email.trim())) {
    return res.status(400).json({ error: 'Please enter a valid email address (e.g. name@gmail.com).' });
  }

  const newShipment = {
    id: 'BOL-' + Date.now(),
    name, company: company || '', email, phone: phone || '', pickup: pickup || '',
    rName: rName || '', rPhone: rPhone || '', delivery,
    goods, packages: packages || '', weight: weight || '', dimensions: dimensions || '',
    value: value || '', cargoType: cargoType || 'General Cargo', serviceType: serviceType || 'Air Freight',
    payer: payer || 'Sender', insurance: insurance || 'No', instructions: instructions || '',
    status: 'Pending Approval',
    trackingNumber: null, pickupDate: null, totalDeliveryDate: null,
    checkpoints: [], generatedMessage: '', trackingHistory: [],
    createdAt: new Date().toISOString()
  };

  db.shipments.push(newShipment);
  saveDB();

  // Customer confirmation ONLY (no tracking number yet)
  await sendMail(
    email,
    'Bill of Lading Received - FB Worldwide Express Delivery',
    brandedEmail({
      badgeText: 'REQUEST RECEIVED',
      title: `Hello ${name}, we received your Bill of Lading`,
      subtitle: 'Our logistics team is reviewing your shipment details and setting up your official route schedule.',
      bodyHtml: `
        <p><b>Request ID:</b> ${newShipment.id}</p>
        <p><b>Service Type:</b> ${newShipment.serviceType}</p>
        <p><b>Goods:</b> ${goods}</p>
        <p><b>Delivery Destination:</b> ${delivery}</p>
        <p style="margin-top:14px;background:#e0f2f1;padding:12px;border-left:4px solid #e05a00;">
          <b>Next Step:</b> You will receive a separate email with your <b>official Tracking Number</b> shortly when approved.
        </p>`
    })
  );

  // Notify support/info inbox
  await sendMail(
    process.env.SUPPORT_EMAIL || 'support@fbworldwide.com',
    `New Bill of Lading Submitted: ${name} (${newShipment.id})`,
    `<p><b>Customer:</b> ${name} | ${email} | ${phone || 'N/A'}</p>
     <p><b>Goods:</b> ${goods} | Weight: ${weight || 'N/A'}</p>
     <p><b>Pickup:</b> ${pickup || 'N/A'} → <b>Delivery:</b> ${delivery}</p>
     <p>Log in to /dvv/admin to approve and generate tracking.</p>`
  );

  res.json({ message: 'Bill of Lading submitted!', id: newShipment.id });
});

// 2. Public Tracking Lookup
app.get('/api/track/:tn', (req, res) => {
  const tn = req.params.tn.trim().toUpperCase();
  const shipment = db.shipments.find(s => s.trackingNumber && s.trackingNumber.toUpperCase() === tn);
  if (!shipment) return res.status(404).json({ error: 'Tracking number not found.' });
  res.set('Cache-Control', 'no-store');
  res.json(shipment);
});

// 3. Admin Shipments
app.get('/api/admin/shipments', (req, res) => res.json(db.shipments));

// 4. Admin APPROVE → generate tracking + send congratulations mail
app.post('/api/admin/approve/:id', async (req, res) => {
  const shipment = db.shipments.find(s => s.id === req.params.id);
  if (!shipment) return res.status(404).json({ error: 'Shipment not found' });

  const { pickupDate, totalDeliveryDate } = req.body;
  shipment.trackingNumber = `FBW-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
  shipment.status = 'Approved - Scheduled';
  shipment.pickupDate = pickupDate || new Date().toISOString();
  shipment.totalDeliveryDate = totalDeliveryDate || null;
  shipment.generatedMessage = `Congratulations ${shipment.name}! Your shipment has been officially approved and scheduled.\nTracking Number: ${shipment.trackingNumber}`;
  saveDB();

  const routeLines = (shipment.checkpoints || []).map((cp, i) =>
    `<li><b>${cp.location}</b> — ${new Date(cp.time).toLocaleString()}</li>`
  ).join('');

  await sendMail(
    shipment.email,
    `Congratulations! Your Tracking Number is ${shipment.trackingNumber}`,
    brandedEmail({
      badgeText: 'SHIPMENT APPROVED',
      title: `Congratulations, ${shipment.name}! Your shipment is approved.`,
      subtitle: 'Your Bill of Lading has been verified and your official tracking number is now active.',
      bodyHtml: `
        <div style="background:#0d3b3e;color:#f2b705;padding:16px;text-align:center;border-radius:6px;font-size:22px;font-weight:bold;letter-spacing:1px;margin-bottom:16px;">
          ${shipment.trackingNumber}
        </div>
        <p><b>Pickup Date:</b> ${shipment.pickupDate ? new Date(shipment.pickupDate).toLocaleString() : 'TBA'}</p>
        <p><b>Total Delivery Date:</b> ${shipment.totalDeliveryDate ? new Date(shipment.totalDeliveryDate).toLocaleString() : 'TBA'}</p>
        <p><b>Goods:</b> ${shipment.goods}</p>
        ${routeLines ? `<p style="margin-top:12px;"><b>Scheduled Border Checkpoints:</b></p><ul>${routeLines}</ul>` : ''}
        <p style="margin-top:14px;">You can track every movement live on our website using your tracking number above.</p>`,
      ctaText: 'Track Your Shipment Live',
      ctaUrl: `${SITE_URL}/track`
    })
  );

  res.json({ message: 'Approved and congratulations email sent.', shipment });
});

// 5. Admin add checkpoint
app.post('/api/admin/checkpoint/:id', (req, res) => {
  const shipment = db.shipments.find(s => s.id === req.params.id);
  if (!shipment) return res.status(404).json({ error: 'Not found' });
  const { location, time } = req.body;
  if (!location || !time) return res.status(400).json({ error: 'Location and time required' });
  if (!shipment.checkpoints) shipment.checkpoints = [];
  shipment.checkpoints.push({ location, time });
  shipment.checkpoints.sort((a, b) => new Date(a.time) - new Date(b.time));
  shipment.status = 'In Transit';
  saveDB();
  res.json({ message: 'Checkpoint added.', shipment });
});

// 6. Admin delete checkpoint
app.delete('/api/admin/checkpoint/:id/:idx', (req, res) => {
  const shipment = db.shipments.find(s => s.id === req.params.id);
  if (!shipment || !shipment.checkpoints) return res.status(404).json({ error: 'Not found' });
  shipment.checkpoints.splice(Number(req.params.idx), 1);
  saveDB();
  res.json({ message: 'Removed.', shipment });
});

// 7. Admin save custom message
app.post('/api/admin/message/:id', (req, res) => {
  const shipment = db.shipments.find(s => s.id === req.params.id);
  if (!shipment) return res.status(404).json({ error: 'Not found' });
  shipment.generatedMessage = req.body.message || '';
  saveDB();
  res.json({ message: 'Saved.' });
});

// 8. Admin manual/auto send branded update
app.post('/api/admin/send-email/:id', async (req, res) => {
  const shipment = db.shipments.find(s => s.id === req.params.id);
  if (!shipment) return res.status(404).json({ error: 'Not found' });
  const customMessage = req.body.message || shipment.generatedMessage || '';

  await sendMail(
    shipment.email,
    `Shipment Update - ${shipment.trackingNumber}`,
    brandedEmail({
      badgeText: 'SHIPMENT UPDATE',
      title: `Update on your shipment ${shipment.trackingNumber}`,
      subtitle: 'Here is the latest message from our FB Worldwide Express team:',
      bodyHtml: `<div style="background:#f7fbfb;border-left:4px solid #0d3b3e;padding:14px;white-space:pre-wrap;">${customMessage}</div>`,
      ctaText: 'View Live Tracking',
      ctaUrl: `${SITE_URL}/track`
    })
  );

  res.json({ message: 'Email sent to ' + shipment.email });
});

// 9. Contact form → support/info
app.post('/api/contact', async (req, res) => {
  const { name, email, subject, message } = req.body;
  await sendMail(
    process.env.SUPPORT_EMAIL || 'support@fbworldwide.com',
    `Contact Inquiry: ${subject || 'Website Contact'}`,
    `<p><b>From:</b> ${name} (${email})</p><p>${message}</p>`
  );
  res.json({ message: 'Message sent successfully.' });
});


/* ================= ALL 10 SERVICE PAGES ================= */
const servicesData = {
  'air-freight': {
    title: 'Express Air Freight',
    subtitle: 'Access global markets with unmatched speed + cost savings.',
    intro: 'Air freight is a fast and reliable solution for time-sensitive cargo. We ensure shorter transit times for your shipments worldwide.',
    img1: '/images/hero.jpg', img2: '/images/about2.jpg', img3: '/images/truck.jpg',
    expTitle: 'Experience the FB Worldwide way',
    expText: 'With 8 years of expertise in rapid transit, choosing our Express Air Freight gives you:',
    steps: ['Priority cargo recovery from key international airports.','Streamlined air-to-ground injection for mid-mile and final-mile delivery.','Transit to our custom bonded warehouses to avoid airport terminal storage fees.','Dedicated reporting and support 7 days a week, 365 days a year.'],
    processTitle: 'Deliver for your clients using our expedited process',
    process: ['Craft a plan with our dedicated team according to your transit requirements.','Send a shipment according to your consolidation profile.','Email pre-alert with on-forwarding details.','Track while clearing through our bonded customs process.'],
    benefits: [
      { title: 'B2B wholesale rates', desc: 'Low-volume consolidators still get access to wholesale rates globally.', icon: 'box' },
      { title: 'Technology forward', desc: 'Book, manage, and track shipments and documentation from our portal.', icon: 'bulb' },
      { title: 'Cost efficient', desc: 'Avoid unnecessary airport terminal or storage fees via bonded warehouses.', icon: 'chart' },
      { title: 'Local expertise', desc: 'Skilled experts in airfreight ensure fast and reliable solutions.', icon: 'ribbon' }
    ],
    ctaTitle: 'Our team will be there for every lift off. Experience the express wholesale difference.',
    faqs: [
      { q: 'What airports does FB Worldwide Express serve?', a: 'We service all major international airports with bonded customs warehouses at key strategic hubs.' },
      { q: 'Can you provide customs clearance out of airport terminals?', a: 'Yes. We perform rapid customs clearance and transfer goods through bonded warehouses.' },
      { q: 'Can you provide urgent international airfreight service?', a: 'Yes. As an international freight forwarding agent, we offer express international air freight options.' },
      { q: 'Which documents do I need to ship my cargo?', a: 'Airway Bill, proforma invoice, and customs declaration. Our team assists with all paperwork.' }
    ]
  },
  'ocean-freight': {
    title: 'Ocean & Sea Freight',
    subtitle: 'Reliable container shipping across major global ports.',
    intro: 'Ocean freight is the most cost-effective solution for bulk and large-volume cargo with full port-to-door visibility.',
    img1: '/images/about2.jpg', img2: '/images/parcel.jpg', img3: '/images/truck.jpg',
    expTitle: 'Experience the FB Worldwide way',
    expText: 'Our ocean freight team manages port operations, container tracking, and customs clearance:',
    steps: ['Priority container booking with major shipping lines.','FCL and LCL container consolidation.','Bonded port warehousing and rapid customs brokerage.','End-to-end tracking from origin port to final destination.'],
    processTitle: 'Deliver for your clients using our expedited process',
    process: ['Book your container space with our ocean team.','Deliver cargo to consolidation warehouse or port.','Receive bill of lading and live tracking number.','Clear customs and dispatch for final-mile delivery.'],
    benefits: [
      { title: 'B2B wholesale rates', desc: 'Competitive ocean rates for small and large shippers.', icon: 'box' },
      { title: 'Technology forward', desc: 'Real-time vessel and container tracking online.', icon: 'bulb' },
      { title: 'Cost efficient', desc: 'Best rate per kilogram for bulk cargo over long distances.', icon: 'chart' },
      { title: 'Local expertise', desc: 'Experienced port agents and licensed customs brokers.', icon: 'ribbon' }
    ],
    ctaTitle: 'Our team will be there for every port arrival.',
    faqs: [
      { q: 'Do you handle FCL and LCL shipping?', a: 'Yes, we handle both Full Container Load and Less than Container Load.' },
      { q: 'Can you clear customs at the port?', a: 'Yes, our licensed brokers clear cargo directly through port bonded facilities.' }
    ]
  },
  'road-freight': {
    title: 'Road & Trucking Freight',
    subtitle: 'Fast regional and cross-border ground transport.',
    intro: 'Our road freight network delivers reliable truckload and courier services across cities and international borders.',
    img1: '/images/truck.jpg', img2: '/images/about1.jpg', img3: '/images/about3.jpg',
    expTitle: 'Experience the FB Worldwide way',
    expText: 'By choosing our Road Freight service, you benefit from:',
    steps: ['Dedicated trucks and flexible pickup schedules.','Cross-border documentation and customs support.','Real-time driver and cargo location updates.','Direct door-to-door delivery with proof of receipt.'],
    processTitle: 'Deliver for your clients using our expedited process',
    process: ['Schedule pickup at your warehouse or home address.','Load and seal cargo with security checks.','In-transit updates via GPS tracking.','Final delivery and electronic signature.'],
    benefits: [
      { title: 'B2B wholesale rates', desc: 'Affordable truckload and partial-load pricing.', icon: 'box' },
      { title: 'Technology forward', desc: 'Live GPS route tracking and status alerts.', icon: 'bulb' },
      { title: 'Cost efficient', desc: 'Direct routing avoids unnecessary handling fees.', icon: 'chart' },
      { title: 'Local expertise', desc: 'Experienced drivers familiar with border clearance rules.', icon: 'ribbon' }
    ],
    ctaTitle: 'Our team will be there for every mile on the road.',
    faqs: [{ q: 'Do you offer door-to-door trucking?', a: 'Yes, we pick up and deliver directly at your address.' }]
  },
  'door-delivery': {
    title: 'Door-to-Door Delivery',
    subtitle: 'Pickup from your address to the final doorstep.',
    intro: 'No need to visit depots or terminals. FB Worldwide picks up directly from your location and delivers straight to your recipient.',
    img1: '/images/parcel.jpg', img2: '/images/truck.jpg', img3: '/images/about2.jpg',
    expTitle: 'Experience the FB Worldwide way',
    expText: 'By choosing Door-to-Door Delivery, you benefit from:',
    steps: ['Convenient home or office pickup.','Secure packing and labeling assistance.','Full customs clearance included.','Direct handover to recipient with confirmation.'],
    processTitle: 'Deliver for your clients using our expedited process',
    process: ['Book online and get your request ID.','Our courier collects the parcel from your address.','Transit and customs clearance handled by us.','Delivered directly to the recipient doorstep.'],
    benefits: [
      { title: 'B2B wholesale rates', desc: 'Transparent all-in-one pricing.', icon: 'box' },
      { title: 'Technology forward', desc: 'Automated email and status updates.', icon: 'bulb' },
      { title: 'Cost efficient', desc: 'No extra transport costs to reach a depot.', icon: 'chart' },
      { title: 'Local expertise', desc: 'Professional couriers in every service area.', icon: 'ribbon' }
    ],
    ctaTitle: 'We deliver to every doorstep with care and speed.',
    faqs: [{ q: 'Do you pick up from residential addresses?', a: 'Yes, we pick up from homes, offices, and warehouses.' }]
  },
  'ecommerce': {
    title: 'Cross-border eCommerce',
    subtitle: 'Move low-value shipments with high speed.',
    intro: 'We provide fast customs clearance and final-mile delivery built to move at the speed of global eCommerce.',
    img1: '/images/news3.jpg', img2: '/images/parcel.jpg', img3: '/images/news2.jpg',
    expTitle: 'Experience the FB Worldwide way',
    expText: 'Built for online retailers and marketplaces:',
    steps: ['Bulk parcel consolidation and labeling.','Fast customs clearance for eCommerce shipments.','Final-mile delivery to customer doors.','Easy tracking portal for buyers and sellers.'],
    processTitle: 'Deliver for your clients using our expedited process',
    process: ['Integrate your store or submit shipping manifest.','Drop off or schedule pickup of parcels.','Automated customs and duty handling.','Last-mile delivery with live tracking.'],
    benefits: [
      { title: 'B2B wholesale rates', desc: 'Volume discounts for online sellers.', icon: 'box' },
      { title: 'Technology forward', desc: 'Automated tracking number generation.', icon: 'bulb' },
      { title: 'Cost efficient', desc: 'Low per-parcel pricing with no hidden fees.', icon: 'chart' },
      { title: 'Local expertise', desc: 'Specialized eCommerce customs rules expertise.', icon: 'ribbon' }
    ],
    ctaTitle: 'Grow your online store with reliable global fulfillment.',
    faqs: [{ q: 'Do you handle duties and taxes for eCommerce?', a: 'Yes, we calculate and process duty/taxes transparently.' }]
  },
  'customs-clearance': {
    title: 'Customs Clearance & Brokerage',
    subtitle: 'Rapid clearance while your goods are in transit.',
    intro: 'We offer rapid customs clearance and arrange the payments of duties and taxes for you, working closely with border agencies.',
    img1: '/images/custom-clearance.jpg', img2: '/images/about1.jpg', img3: '/images/truck.jpg',
    expTitle: 'Experience the FB Worldwide way',
    expText: 'By choosing our Customs Brokerage, you benefit from:',
    steps: ['Licensed customs brokers handling all paperwork.','Pre-clearance while cargo is still in transit.','Transparent duty and tax calculation.','Bonded warehouse storage to avoid penalties.'],
    processTitle: 'Deliver for your clients using our expedited process',
    process: ['Submit commercial invoice and packing list.','We prepare customs declaration forms.','Duties and taxes assessed and paid.','Cargo released for final delivery.'],
    benefits: [
      { title: 'B2B wholesale rates', desc: 'Competitive brokerage fees.', icon: 'box' },
      { title: 'Technology forward', desc: 'Digital document upload and clearance tracking.', icon: 'bulb' },
      { title: 'Cost efficient', desc: 'Avoid costly border delays and storage penalties.', icon: 'chart' },
      { title: 'Local expertise', desc: 'Deep knowledge of international compliance laws.', icon: 'ribbon' }
    ],
    ctaTitle: 'Clear customs quickly and confidently with our brokerage team.',
    faqs: [{ q: 'Can you clear shipments before arrival?', a: 'Yes, we can pre-clear while goods are in transit.' }]
  },
  'time-critical': {
    title: 'Time Critical Express',
    subtitle: 'Priority handling for urgent shipments.',
    intro: 'When every hour counts, our Time Critical Express service guarantees priority pickup, fast-track customs clearance, and direct delivery.',
    img1: '/images/hero.jpg', img2: '/images/truck.jpg', img3: '/images/about3.jpg',
    expTitle: 'Experience the FB Worldwide way',
    expText: 'For urgent cargo that cannot wait:',
    steps: ['Immediate dispatch and priority flight booking.','Dedicated courier on board or next-flight-out.','Fast-track customs clearance.','Direct handover to the recipient.'],
    processTitle: 'Deliver for your clients using our expedited process',
    process: ['Call or book urgent request online.','We pick up immediately from your location.','Priority transit with continuous monitoring.','Delivery within the promised deadline.'],
    benefits: [
      { title: 'B2B wholesale rates', desc: 'Urgent service at fair priority rates.', icon: 'box' },
      { title: 'Technology forward', desc: 'Real-time minute-by-minute tracking.', icon: 'bulb' },
      { title: 'Cost efficient', desc: 'Prevents downtime losses from delayed parts.', icon: 'chart' },
      { title: 'Local expertise', desc: 'Experienced team available 24/7/365.', icon: 'ribbon' }
    ],
    ctaTitle: 'Urgent shipment? Our team is ready right now.',
    faqs: [{ q: 'How fast can you pick up an urgent parcel?', a: 'We can dispatch a courier within hours depending on your location.' }]
  },
  'warehousing': {
    title: 'Warehousing & Fulfillment',
    subtitle: 'Scale your business with our infrastructure and wholesale rates.',
    intro: 'We bring the capabilities to scale pick, pack, and fulfillment operations with secure bonded warehouses.',
    img1: '/images/about1.jpg', img2: '/images/parcel.jpg', img3: '/images/truck.jpg',
    expTitle: 'Experience the FB Worldwide way',
    expText: 'By choosing our Warehousing service, you benefit from:',
    steps: ['Secure bonded storage at strategic ports.','Pick and pack fulfillment for online orders.','Inventory management and real-time reporting.','Same-day dispatch for orders before cut-off.'],
    processTitle: 'Deliver for your clients using our expedited process',
    process: ['Send inventory to our bonded warehouse.','We store, manage, and track your stock.','Receive order and pick/pack automatically.','Dispatch directly to your customers.'],
    benefits: [
      { title: 'B2B wholesale rates', desc: 'Affordable storage and handling fees.', icon: 'box' },
      { title: 'Technology forward', desc: 'Live inventory dashboard and status reports.', icon: 'bulb' },
      { title: 'Cost efficient', desc: 'Save on rent and staff by outsourcing fulfillment.', icon: 'chart' },
      { title: 'Local expertise', desc: 'Experienced warehouse team and customs compliance.', icon: 'ribbon' }
    ],
    ctaTitle: 'Store, pack, and ship with confidence.',
    faqs: [{ q: 'Are your warehouses bonded?', a: 'Yes, our warehouses are strategically located near ports and customs hubs.' }]
  },
  'cargo-insurance': {
    title: 'Cargo Insurance & Secure Handling',
    subtitle: 'Full protection for your high-value goods.',
    intro: 'Protect your shipment against loss or damage with comprehensive cargo insurance and monitored handling.',
    img1: '/images/parcel.jpg', img2: '/images/truck.jpg', img3: '/images/about2.jpg',
    expTitle: 'Experience the FB Worldwide way',
    expText: 'Why insure your cargo with us:',
    steps: ['All-risk coverage for high-value cargo.','Tamper-proof sealing and monitored transit.','Fast claims support if anything happens.','Clear documentation at every checkpoint.'],
    processTitle: 'Deliver for your clients using our expedited process',
    process: ['Declare cargo value when booking.','We seal and inspect shipment before transit.','Monitored tracking throughout journey.','Claim resolution support if needed.'],
    benefits: [
      { title: 'B2B wholesale rates', desc: 'Affordable insurance premiums.', icon: 'box' },
      { title: 'Technology forward', desc: 'Digital inspection logs and photos.', icon: 'bulb' },
      { title: 'Cost efficient', desc: 'Protect your business from unexpected losses.', icon: 'chart' },
      { title: 'Local expertise', desc: 'Trusted global insurance partners.', icon: 'ribbon' }
    ],
    ctaTitle: 'Ship with total peace of mind.',
    faqs: [{ q: 'What does cargo insurance cover?', a: 'It covers physical loss or damage to your goods during transit.' }]
  },
  'special-cargo': {
    title: 'Special & Dangerous Goods Cargo',
    subtitle: 'Compliant handling for fragile, restricted, or hazardous shipments.',
    intro: 'We safely document, label, and clear special or hazardous goods under international safety regulations.',
    img1: '/images/about3.jpg', img2: '/images/hero.jpg', img3: '/images/custom-clearance.jpg',
    expTitle: 'Experience the FB Worldwide way',
    expText: 'For shipments requiring special compliance:',
    steps: ['Certified dangerous goods packaging and labeling.','Compliance checks before transit.','Specialized handling and temperature control if needed.','End-to-end documentation and clearance.'],
    processTitle: 'Deliver for your clients using our expedited process',
    process: ['Inform us about the nature of your goods.','We advise on proper labeling and documents.','Specialized handlers manage transit.','Compliant clearance and delivery.'],
    benefits: [
      { title: 'B2B wholesale rates', desc: 'Fair rates for specialized handling.', icon: 'box' },
      { title: 'Technology forward', desc: 'Digital compliance checklists.', icon: 'bulb' },
      { title: 'Cost efficient', desc: 'Avoid fines and delays from non-compliance.', icon: 'chart' },
      { title: 'Local expertise', desc: 'Experts in international dangerous goods rules.', icon: 'ribbon' }
    ],
    ctaTitle: 'Special cargo handled safely and legally.',
    faqs: [{ q: 'What counts as dangerous goods?', a: 'Batteries, chemicals, aerosols, and flammable items.' }]
  }
};

app.get('/services/:slug', (req, res) => {
  const s = servicesData[req.params.slug];
  if (!s) return res.status(404).send('Service not found');
  const icons = {
    box: '<svg viewBox="0 0 64 64"><path d="M12 22l20-10 20 10v24L32 56 12 46z" stroke-linejoin="round"/><path d="M12 22l20 10 20-10M32 32v24" stroke-linejoin="round"/></svg>',
    bulb: '<svg viewBox="0 0 64 64"><path d="M32 10a16 16 0 0 0-10 28c2 2 3 4 3 6h14c0-2 1-4 3-6a16 16 0 0 0-10-28z" stroke-linejoin="round"/><path d="M27 50h10M29 55h6" stroke-linecap="round"/><path d="M27 30l4 4 7-8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    chart: '<svg viewBox="0 0 64 64"><path d="M10 50h44M14 44l12-12 10 8 14-18" stroke-linecap="round" stroke-linejoin="round"/><path d="M44 22h8v8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    ribbon: '<svg viewBox="0 0 64 64"><circle cx="32" cy="26" r="14"/><path d="M27 26l4 4 7-8" stroke-linecap="round" stroke-linejoin="round"/><path d="M24 40l-4 14 12-6 12 6-4-14" stroke-linejoin="round"/></svg>'
  };
  const stepsHtml = s.steps.map((st, i) => `<div style="display:flex;gap:14px;align-items:flex-start;margin-bottom:18px;"><div style="flex-shrink:0;width:30px;height:30px;border-radius:50%;border:2px solid #e05a00;color:#e05a00;font-weight:bold;display:flex;align-items:center;justify-content:center;font-size:14px;">${i+1}</div><p style="font-size:15px;line-height:1.5;color:#111;">${st}</p></div>`).join('');
  const processHtml = s.process.map((p, i) => `<div style="background:#0d3b3e;color:#fff;padding:24px 20px;min-width:220px;flex:1;"><div style="font-size:26px;font-weight:bold;margin-bottom:14px;">${i+1}</div><p style="font-size:14px;line-height:1.5;">${p}</p></div>`).join('');
  const benefitsHtml = s.benefits.map(b => `<div><div style="width:56px;height:56px;margin-bottom:10px;"><svg viewBox="0 0 64 64" style="width:56px;height:56px;stroke:#e05a00;fill:none;stroke-width:1.8;">${icons[b.icon]}</svg></div><h4 style="color:#e05a00;font-size:16px;margin-bottom:6px;">${b.title}</h4><p style="font-size:14px;line-height:1.55;color:#333;">${b.desc}</p></div>`).join('');
  const faqsHtml = s.faqs.map(f => `<div style="border-bottom:1px solid #b8d8d5;padding:16px 0;"><h4 style="color:#e05a00;font-size:15px;margin-bottom:8px;">${f.q}</h4><p style="font-size:15px;line-height:1.55;color:#111;">${f.a}</p></div>`).join('');
  const footer = fs.readFileSync(footerFile, 'utf8');

  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${s.title} - FB Worldwide Express Delivery</title><link rel="icon" href="/favicon.png"><style>
  *{box-sizing:border-box;margin:0;padding:0;font-family:Arial,Helvetica,sans-serif;}body{color:#111;background:#fff;overflow-x:hidden;}
  .topbar{background:#e05a00;color:#fff;text-align:center;padding:8px;font-size:13px;}
  header{display:flex;justify-content:space-between;align-items:center;padding:14px 22px;border-bottom:1px solid #eee;background:#fff;}
  header img{height:52px;}header a{color:#0d3b3e;font-weight:bold;text-decoration:none;font-size:14px;}
  .overlap-wrap{max-width:1050px;margin:30px auto;padding:0 20px;position:relative;display:flex;justify-content:flex-end;}
  .overlap-img{width:62%;height:300px;background-size:cover;background-position:center;}
  .overlap-box{background:#0d3b3e;color:#fff;padding:30px;width:52%;position:absolute;left:0;top:30px;box-shadow:0 8px 25px rgba(0,0,0,0.2);}
  .overlap-box h1{font-size:26px;margin-bottom:10px;}.overlap-box h2{font-size:19px;margin-bottom:14px;color:#f2b705;}.overlap-box p{font-size:14px;line-height:1.55;}
  .exp-section{max-width:1050px;margin:60px auto;padding:0 20px;display:flex;gap:34px;align-items:center;flex-wrap:wrap;}
  .exp-img{width:42%;height:360px;background-size:cover;background-position:center;border-left:12px solid #e05a00;}
  .exp-text{flex:1;min-width:280px;}.exp-text h2{color:#0d3b3e;font-size:27px;margin-bottom:12px;}.exp-text p{font-size:15px;line-height:1.55;margin-bottom:20px;}
  .process-section{max-width:1100px;margin:40px auto;padding:0 20px;text-align:center;}
  .process-section h2{color:#0d3b3e;font-size:25px;margin-bottom:24px;}
  .process-row{display:flex;gap:14px;overflow-x:auto;padding-bottom:12px;text-align:left;border-bottom:3px solid #e05a00;}
  .expert-title{max-width:1000px;margin:50px auto 20px;padding:0 20px;color:#0d3b3e;font-size:27px;line-height:1.3;}
  .benefits-grid{max-width:1000px;margin:20px auto 50px;padding:0 20px;display:grid;grid-template-columns:1fr 1fr;gap:34px 30px;}
  .cta-block{background:#e0f2f1;padding:50px 20px;}
  .cta-inner{max-width:1050px;margin:auto;position:relative;display:flex;justify-content:flex-end;}
  .cta-pic{width:56%;height:280px;background-size:cover;background-position:center;}
  .cta-box{background:#0d3b3e;color:#fff;padding:30px;width:50%;position:absolute;left:0;top:50%;transform:translateY(-50%);box-shadow:0 8px 24px rgba(0,0,0,0.25);}
  .cta-box h3{font-size:20px;margin-bottom:18px;line-height:1.4;}
  .cta-box .b1{background:#fff;color:#0d3b3e;padding:10px 18px;font-weight:bold;text-decoration:none;margin-right:10px;display:inline-block;font-size:13px;}
  .cta-box .b2{background:transparent;color:#fff;border:1.5px solid #fff;padding:10px 18px;font-weight:bold;text-decoration:none;display:inline-block;font-size:13px;}
  .faq-section{background:#e0f2f1;padding:46px 22px;}
  .faq-inner{max-width:1050px;margin:auto;display:flex;gap:30px;flex-wrap:wrap;}
  .faq-left{width:230px;}.faq-left h2{color:#0d3b3e;font-size:24px;margin-bottom:16px;}
  .faq-left a{display:inline-block;background:#e05a00;color:#fff;padding:10px 16px;font-weight:bold;font-size:13px;text-decoration:none;}
  .faq-list{flex:1;min-width:280px;}
  @media(max-width:780px){.overlap-box,.cta-box{position:relative;width:100%;top:auto;transform:none;}.overlap-img,.exp-img,.cta-pic{width:100%;}.benefits-grid{grid-template-columns:1fr;}}
  </style></head><body>
  <div class="topbar">FB Worldwide Express Delivery — Fast • Safe • Reliable • On Time</div>
  <header><img src="/images/logo.png" alt="FB Worldwide Express Delivery" onclick="location.href='/'"><a href="/services">All Services</a></header>
  <div class="overlap-wrap"><div class="overlap-box"><h1>${s.title}</h1><h2>${s.subtitle}</h2><p>${s.intro}</p></div><div class="overlap-img" style="background-image:url('${s.img1}');"></div></div>
  <div class="exp-section"><div class="exp-img" style="background-image:url('${s.img2}');"></div><div class="exp-text"><h2>${s.expTitle}</h2><p>${s.expText}</p>${stepsHtml}</div></div>
  <div class="process-section"><h2>${s.processTitle}</h2><div class="process-row">${processHtml}</div></div>
  <h2 class="expert-title">Whatever your freight needs, our team of experts is here to meet your needs.</h2>
  <div class="benefits-grid">${benefitsHtml}</div>
  <div class="cta-block"><div class="cta-inner"><div class="cta-box"><h3>${s.ctaTitle}</h3><a href="https://wa.me/12174974283" target="_blank" class="b1">Chat on WhatsApp</a><a href="/" class="b2">Send A Test Shipment</a></div><div class="cta-pic" style="background-image:url('${s.img3}');"></div></div></div>
  <div class="faq-section"><div class="faq-inner"><div class="faq-left"><h2>Frequently Asked Questions</h2><a href="/faq">Explore More Questions</a></div><div class="faq-list">${faqsHtml}</div></div></div>
  ${footer}</body></html>`;
  res.send(html);
});


// Admin: Clear tracking
app.delete('/api/admin/clear/:id', (req, res) => {
  const shipment = db.shipments.find(s => s.id === req.params.id);
  if (!shipment) return res.status(404).json({ error: 'Shipment not found' });
  shipment.trackingNumber = null;
  shipment.status = 'Pending Approval';
  shipment.pickupDate = null;
  shipment.totalDeliveryDate = null;
  shipment.checkpoints = [];
  shipment.generatedMessage = '';
  saveDB();
  res.json({ message: 'Tracking cleared.', shipment });
});










// Admin: Manual tracking creation (sender/receiver/boxes/optional email/checkpoints)
app.post('/api/admin/manual-tracking', async (req, res) => {
  const { sName, sPhone, sAddress, rName, rPhone, rAddress, email, boxes, pickupDate, arrivalDate, checkpoints, message } = req.body;
  if (!sName || !rName || !rAddress) return res.status(400).json({ error: 'Sender Name, Receiver Name, and Delivery Address are required.' });

  let cleanEmail = (email || '').trim();
  if (cleanEmail) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^@\s]{2,}$/;
    if (!emailRegex.test(cleanEmail)) return res.status(400).json({ error: 'Invalid email address format.' });
  }

  const trackingNumber = `FBW-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
  const cleanCps = (Array.isArray(checkpoints) ? checkpoints : [])
    .filter(cp => cp && cp.location && cp.time)
    .sort((a, b) => new Date(a.time) - new Date(b.time));

  const newShipment = {
    id: 'MAN-' + Date.now(),
    name: sName, sName, sPhone: sPhone || '', pickup: sAddress || '',
    rName, rPhone: rPhone || '', delivery: rAddress,
    email: cleanEmail, phone: sPhone || '',
    goods: (boxes && boxes.length) ? boxes.map(b => `${b.name}: ${b.desc}`).join(' | ') : 'Shipment',
    boxes: Array.isArray(boxes) ? boxes : [],
    status: 'Approved - Scheduled',
    onHold: false, holdReason: '',
    trackingNumber,
    pickupDate: pickupDate || new Date().toISOString(),
    totalDeliveryDate: arrivalDate || null,
    checkpoints: cleanCps,
    generatedMessage: message || `Tracking Number: ${trackingNumber}`,
    trackingHistory: [],
    createdAt: new Date().toISOString()
  };

  db.shipments.push(newShipment);
  saveDB();

  if (cleanEmail) {
    const custom = message || `Your shipment tracking number is ${trackingNumber}`;
    await sendMail(
      cleanEmail,
      `Shipment Tracking Number: ${trackingNumber}`,
      brandedEmail({
        badgeText: 'SHIPMENT CREATED',
        title: `Hello ${rName}, your shipment is on the way`,
        subtitle: 'Use your tracking number to follow live movement.',
        bodyHtml: `<div style="background:#0d3b3e;color:#f2b705;padding:14px;text-align:center;font-size:20px;font-weight:bold;">${trackingNumber}</div><p style="margin-top:12px;">${custom}</p>`,
        ctaText: 'Track Your Shipment',
        ctaUrl: `${SITE_URL}/track`
      })
    );
  }

  res.json({ message: 'Manual tracking created.', trackingNumber, shipment: newShipment });
});

// Admin: Hold / Release
app.post('/api/admin/hold/:id', (req, res) => {
  const s = db.shipments.find(x => x.id === req.params.id);
  if (!s) return res.status(404).json({ error: 'Not found' });
  const { hold, reason } = req.body;
  s.onHold = !!hold;
  s.holdReason = hold ? (reason || 'Shipment temporarily on hold') : '';
  s.status = hold ? 'On Hold' : (s.status === 'On Hold' ? 'In Transit' : s.status);
  if (hold) {
    s.checkpoints.push({ location: 'ON HOLD: ' + s.holdReason, time: new Date().toISOString(), isHold: true });
  } else {
    s.checkpoints.push({ location: 'Hold Released - Back In Transit', time: new Date().toISOString(), isRelease: true });
  }
  saveDB();
  res.json({ message: s.onHold ? 'Shipment put on hold.' : 'Hold released.', shipment: s });
});

// Admin: Mark Delivered
app.post('/api/admin/delivered/:id', (req, res) => {
  const s = db.shipments.find(x => x.id === req.params.id);
  if (!s) return res.status(404).json({ error: 'Not found' });
  s.status = 'Delivered';
  s.onHold = false;
  s.holdReason = '';
  s.deliveredAt = new Date().toISOString();
  s.checkpoints.push({ location: 'DELIVERED - Package delivered to recipient', time: s.deliveredAt, isDelivered: true });
  saveDB();
  res.json({ message: 'Marked as Delivered.', shipment: s });
});


// Admin: Delete shipment completely
app.delete('/api/admin/delete/:id', (req, res) => {
  const idx = db.shipments.findIndex(s => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Shipment not found' });
  db.shipments.splice(idx, 1);
  saveDB();
  res.json({ message: 'Shipment deleted.' });
});


// Admin: Undo Delivered
app.post('/api/admin/undo-delivered/:id', (req, res) => {
  const s = db.shipments.find(x => x.id === req.params.id);
  if (!s) return res.status(404).json({ error: 'Not found' });
  s.status = 'In Transit';
  s.deliveredAt = null;
  if (s.checkpoints) {
    s.checkpoints = s.checkpoints.filter(cp => !cp.isDelivered);
  }
  saveDB();
  res.json({ message: 'Delivery undone.', shipment: s });
});


// Admin: Full edit of shipment details
app.post('/api/admin/edit/:id', (req, res) => {
  const s = db.shipments.find(x => x.id === req.params.id);
  if (!s) return res.status(404).json({ error: 'Shipment not found' });

  const b = req.body;
  if (b.sName !== undefined) s.sName = b.sName;
  if (b.name !== undefined) s.name = b.name;
  if (b.sPhone !== undefined) s.sPhone = b.sPhone;
  if (b.phone !== undefined) s.phone = b.phone;
  if (b.sAddress !== undefined) s.sAddress = b.sAddress;
  if (b.pickup !== undefined) s.pickup = b.pickup;
  if (b.rName !== undefined) s.rName = b.rName;
  if (b.rPhone !== undefined) s.rPhone = b.rPhone;
  if (b.rAddress !== undefined) s.rAddress = b.rAddress;
  if (b.delivery !== undefined) s.delivery = b.delivery;
  if (b.email !== undefined) s.email = b.email;
  if (b.pickupDate !== undefined) s.pickupDate = b.pickupDate;
  if (b.totalDeliveryDate !== undefined) s.totalDeliveryDate = b.totalDeliveryDate;
  if (b.trackingNumber !== undefined) s.trackingNumber = b.trackingNumber;
  if (b.boxes !== undefined) s.boxes = b.boxes;
  if (b.goods !== undefined) s.goods = b.goods;
  if (b.checkpoints !== undefined && Array.isArray(b.checkpoints)) s.checkpoints = b.checkpoints;

  saveDB();
  res.json({ message: 'Shipment updated successfully.', shipment: s });
});


// Admin: Edit existing checkpoint
app.post('/api/admin/edit-checkpoint/:id/:idx', (req, res) => {
  const s = db.shipments.find(x => x.id === req.params.id);
  if (!s || !s.checkpoints) return res.status(404).json({ error: 'Not found' });
  const idx = Number(req.params.idx);
  if (!s.checkpoints[idx]) return res.status(404).json({ error: 'Checkpoint not found' });
  const { location, time } = req.body;
  if (location) s.checkpoints[idx].location = location;
  if (time) s.checkpoints[idx].time = time;
  s.checkpoints.sort((a, b) => new Date(a.time) - new Date(b.time));
  saveDB();
  res.json({ message: 'Checkpoint updated.', shipment: s });
});

app.listen(PORT, () => {
  console.log(`FB Worldwide running at http://localhost:${PORT}`);
  console.log(`Secret Admin: http://localhost:${PORT}/dvv/admin`);
});
