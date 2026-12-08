const { setupDatabase, query, getDbType } = require('../config/db');

/**
 * Non-destructive reference data synchronization script.
 * Updates verified public Recycling Centres (Dehradun & Uttarakhand)
 * and the 10-module Waste Segregation Academy educational content.
 * Does NOT insert or modify user accounts, complaints, pickups, or demo records.
 */
async function syncReferenceData() {
  console.log('🌍 Synchronizing verified Civic Impact reference data...');
  await setupDatabase();
  const isPostgres = getDbType() === 'PostgreSQL';
  const sampleFalse = isPostgres ? false : 0;

  // 1. 10 Comprehensive Educational Topics (Requirement 9)
  const educationTopics = [
    {
      title: 'Wet Waste (Organic & Kitchen Scraps)',
      category: 'Wet Waste',
      description: 'Biodegradable organic waste from kitchens and gardens that breaks down naturally through microbial composting into soil nutrients.',
      examples: 'Vegetable and fruit peels, leftover cooked food, tea leaves, coffee grounds, eggshells, dried leaves, garden prunings.',
      disposal_action: 'Use a green bin WITHOUT lining it with plastic bags. Hand over daily to municipal wet-waste collection or compost at home.',
      tips: 'Drain excess liquid from curries or tea leaves before placing in the green bin to prevent odour and leachate.',
      icon: 'Apple',
      image_url: '/images/education/wet-waste.svg'
    },
    {
      title: 'Dry Waste (Clean Recyclable Solids)',
      category: 'Dry Waste',
      description: 'Non-biodegradable solid packaging and materials that retain material value when kept clean, dry, and uncontaminated by food.',
      examples: 'Cardboard boxes, newspapers, clean PET bottles, metal cans, milk cartons, clean polybags, glass jars.',
      disposal_action: 'Rinse, dry, flatten boxes, and keep in a blue recyclables bin or schedule a doorstep Dry Waste pickup.',
      tips: 'One soiled gravy container can contaminate an entire bale of paper recycling—always rinse and air-dry first!',
      icon: 'Package',
      image_url: '/images/education/dry-waste.jpg'
    },
    {
      title: 'Plastic Waste & Polymer Packaging',
      category: 'Plastic Waste',
      description: 'Thermoplastic containers and packaging films graded by resin codes (PET #1, HDPE #2, PP #5) for mechanical recycling and upcycling.',
      examples: 'Water and soda PET bottles, shampoo and detergent HDPE jugs, clean yogurt tubs, grocery bags, plastic caps.',
      disposal_action: 'Empty contents, rinse grease away, crush bottles to save space, and send to Material Recovery Facilities (MRFs).',
      tips: 'Keep bottle caps screwed back onto crushed PET bottles so small caps do not get lost during mechanical sorting.',
      icon: 'Package',
      image_url: '/images/education/plastic-waste.jpg'
    },
    {
      title: 'Paper & Cardboard',
      category: 'Paper & Cardboard',
      description: 'Cellulose-based fibers that can be repulped 5 to 7 times to manufacture notebooks, kraft paper, and shipping cartons while saving trees.',
      examples: 'Corrugated shipping boxes, newspapers, magazines, old study notebooks, office printer paper, egg trays.',
      disposal_action: 'Keep strictly dry and free from oil stains. Flatten cartons and tie newspapers into neat bundles before pickup.',
      tips: 'Pizza boxes with heavy oil stains go into wet waste/compost, whereas clean box lids belong in paper recycling.',
      icon: 'BookOpen',
      image_url: '/images/education/paper-cardboard.svg'
    },
    {
      title: 'Glass & Scrap Metal',
      category: 'Glass & Metal',
      description: 'Infinitely recyclable mineral and alloy resources that drastically cut mining energy consumption (up to 95% savings for aluminum).',
      examples: 'Glass beverage bottles, jam jars, aluminum soda cans, tin food tins, discarded steel utensils, copper wire.',
      disposal_action: 'Rinse clean. Never mix broken glass loosely—wrap shards in thick layers of newspaper marked "Broken Glass".',
      tips: 'Labeling wrapped broken glass protects municipal sanitation workers from severe hand injuries.',
      icon: 'Package',
      image_url: '/images/education/glass-metal.svg'
    },
    {
      title: 'E-Waste (Electronics & Batteries)',
      category: 'E-Waste',
      description: 'End-of-life electrical and electronic appliances containing recoverable precious metals alongside toxic lead, mercury, and cadmium.',
      examples: 'Old smartphones, laptops, circuit boards, lithium-ion batteries, damaged chargers, headphones, computer monitors.',
      disposal_action: 'NEVER dispose in regular trash or burn cables. Channelize through UKPCB-authorized E-Waste collection centres or book an E-waste pickup.',
      tips: 'Perform a factory reset and remove SIM/SD memory cards before handing over phones or computers for recycling.',
      icon: 'Cpu',
      image_url: '/images/education/ewaste.svg'
    },
    {
      title: 'Domestic Hazardous & Sanitary Waste',
      category: 'Hazardous Waste',
      description: 'Household chemicals, expired pharmaceuticals, sharp objects, and sanitary hygiene items requiring isolated safe handling.',
      examples: 'Expired medicines, syringes/razors, paint tins, toilet cleaner bottles, CFL/fluorescent bulbs, sanitary napkins, diapers.',
      disposal_action: 'Wrap sanitary waste in newspaper marked with a clear red dot. Seal sharps in rigid puncture-proof containers before handover.',
      tips: 'Never flush expired antibiotics or syrups down sinks or toilets—they contaminate groundwater and harm aquatic life.',
      icon: 'AlertTriangle',
      image_url: '/images/education/hazardous-waste.jpg'
    },
    {
      title: 'Home Composting',
      category: 'Composting',
      description: 'Aerobic decomposition of daily kitchen organics in a terracotta khamba or aerated bin, producing rich dark humus in 40–50 days.',
      examples: 'Fruit peels, vegetable trimmings, coffee grounds, crushed eggshells, dried autumn leaves, shredded brown paper.',
      disposal_action: 'Layer 1 part wet green kitchen scraps with 2 parts dry brown carbon (dried leaves/cocopeat) and turn weekly for airflow.',
      tips: 'Avoid adding meat, dairy, or oily cooked leftovers to home balcony composters to keep pests away.',
      icon: 'Apple',
      image_url: '/images/education/composting.svg'
    },
    {
      title: 'Circular Recycling Process',
      category: 'Recycling',
      description: 'The end-to-end recovery loop where segregated dry streams are sorted at Material Recovery Facilities and remanufactured into new goods.',
      examples: 'Sorted PET flakes turned into polyester fiber, recycled aluminum cans, repulped kraft cardboard, recovered copper.',
      disposal_action: 'Always segregate into Wet, Dry, and Domestic Hazardous streams at the household doorstep so MRFs achieve high recovery rates.',
      tips: 'Check the Civic Impact Recycling Directory to match specific waste streams with authorized Dehradun & Uttarakhand drop-off facilities.',
      icon: 'Recycle',
      image_url: '/images/education/recycling.jpg'
    },
    {
      title: 'Waste Reduction & Reuse',
      category: 'Waste Reduction & Reuse',
      description: 'Preventing waste before it is created by choosing durable reusables, repairing items, and donating usable goods to neighbors.',
      examples: 'Usable textbooks, outgrown clothes, study desks, cloth shopping bags, refillable stainless steel water bottles.',
      disposal_action: 'Before discarding functional items, list them on the Civic Impact Reuse & Donate Marketplace so neighbors can adopt them.',
      tips: 'Every donated or reused item avoids manufacturing emissions and earns you +15 to +30 Green Points!',
      icon: 'Sparkles',
      image_url: '/images/education/reuse-reduction.jpg'
    }
  ];

  // Remove obsolete legacy topic names that were renamed/split into the 10-topic curriculum
  await query("DELETE FROM educational_content WHERE title IN ('Wet Waste (Organic / Biodegradable)', 'Dry Waste (Recyclable Solids)', 'E-Waste (Electrical & Electronics)', 'Plastics & Polymer Packaging', 'Paper, Books & Corrugated Cartons', 'Glass & Scrap Metals', 'Domestic Hazardous Waste', 'Home Composting & Organic Gardening')");

  for (const topic of educationTopics) {
    const existing = await query('SELECT id FROM educational_content WHERE title = $1', [topic.title]);
    if (existing.rows.length === 0) {
      await query(
        `INSERT INTO educational_content (title, category, description, examples, disposal_action, tips, icon, image_url, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP)`,
        [topic.title, topic.category, topic.description, topic.examples, topic.disposal_action, topic.tips, topic.icon, topic.image_url]
      );
    } else {
      await query(
        `UPDATE educational_content
         SET title = $1, category = $2, description = $3, examples = $4, disposal_action = $5, tips = $6, icon = $7, image_url = $8
         WHERE id = $9`,
        [topic.title, topic.category, topic.description, topic.examples, topic.disposal_action, topic.tips, topic.icon, topic.image_url, existing.rows[0].id]
      );
    }
  }

  // 2. Genuine Publicly Documented Recycling & Waste Facilities (Dehradun & Uttarakhand)
  // No fabricated phone numbers, emails, or operating hours! Unverified fields are left null / explicitly noted.
  const verifiedCentres = [
    {
      name: 'Shishambara Solid Waste Management Plant (Nagar Nigam Dehradun)',
      address: 'Village Shishambara, Pargana Pachhwadoon, Tehsil Vikasnagar, P.O. Sherpur, Chakrata Road, Dehradun, Uttarakhand 248197',
      location_lat: 30.3345,
      location_lng: 77.8920,
      accepted_materials: 'Wet Waste, Dry Waste, Municipal Solid Waste, Composting & RDF',
      contact_phone: null,
      contact_email: null,
      opening_hours: null,
      description: 'Official municipal integrated solid waste processing and disposal site serving Nagar Nigam Dehradun. Confirm direct public drop-off access with Nagar Nigam Dehradun Office (Near Doon Hospital, New Road, Dehradun 248001).',
      source_reference: 'Uttarakhand Government Portal (uk.gov.in) & Environmental Clearance Filing (environmentclearance.nic.in)',
      verification_status: 'Address Verified (Hours/Contact Confirmation Required)'
    },
    {
      name: 'Uttarakhand Pollution Control Board (UKPCB / UEPPCB) E-Waste Registry Desk',
      address: 'Gaura Devi Bhawan, 46 B, IT Park, Sahastradhara Road, Dehradun, Uttarakhand 248001',
      location_lat: 30.3602,
      location_lng: 78.0816,
      accepted_materials: 'E-Waste Guidance, Authorized Recycler Verification, Hazardous Waste Compliance',
      contact_phone: '0135-2976157, 0135-2607092',
      contact_email: 'msukpcb@yahoo.com',
      opening_hours: 'Mon-Fri: Government Office Hours (Confirmation Recommended)',
      description: 'Official State Pollution Control Board headquarters maintaining the statutory list of authorized e-waste dismantlers and recyclers across Dehradun, Haridwar, and Uttarakhand.',
      source_reference: 'Official UEPPCB / UKPCB Portal (ueppcb.uk.gov.in / uk.gov.in)',
      verification_status: 'Verified Public Office'
    },
    {
      name: 'Dev Bhoomi Recycling Pvt. Ltd.',
      address: 'Khata No. 003, Khasra No. 225K, Mauza Danda Dhoran, Sahastradhara Road (Near IT Park), Govind Vihar, Dehradun, Uttarakhand 248001',
      location_lat: 30.3620,
      location_lng: 78.0840,
      accepted_materials: 'E-waste, Electronic Equipment, Recyclable Waste Streams',
      contact_phone: null,
      contact_email: null,
      opening_hours: null,
      description: 'Registered e-waste and recycling company operating in the Sahastradhara Road / IT Park belt of Dehradun. Confirm drop-off schedule and accepted item categories before visiting.',
      source_reference: 'Corporate & Environmental Registry Records (zaubacorp.com / earth5r.org)',
      verification_status: 'Address Verified (Hours/Contact Confirmation Required)'
    },
    {
      name: 'Attero Recycling Private Limited (Uttarakhand Recycling Facility)',
      address: 'Near Raipur Industrial Area, Bhagwanpur, Roorkee, District Haridwar, Uttarakhand 247661',
      location_lat: 29.9367,
      location_lng: 77.8105,
      accepted_materials: 'E-waste, Lithium-ion Batteries, IT Hardware, Consumer Electronics',
      contact_phone: null,
      contact_email: null,
      opening_hours: null,
      description: 'Large-scale authorized e-waste and battery recycling facility located in Uttarakhand (registered Dehradun footprint at 2, Green Park, Saharanpur Road, Dehradun 248001). Prior scheduling required for deliveries.',
      source_reference: 'Public Corporate & Authorized Recycler Directories',
      verification_status: 'Address Verified (Hours/Contact Confirmation Required)'
    },
    {
      name: 'E Waste Recyclers India (Dehradun Collection Point)',
      address: '22/136, Narayan Vihar, THDC Colony, Dehradun, Uttarakhand 248001',
      location_lat: 30.2925,
      location_lng: 78.0195,
      accepted_materials: 'E-waste, IT Waste, Computers, Peripherals, Office Electronics',
      contact_phone: null,
      contact_email: null,
      opening_hours: null,
      description: 'E-waste collection and IT asset disposal service point listed in Dehradun. Call/verify drop-off confirmation prior to transport.',
      source_reference: 'Public Local Business Directory Listing',
      verification_status: 'Requires Confirmation'
    },
    {
      name: 'Brand-Authorized E-Waste EPR Drop-off (Connaught Place, Dehradun)',
      address: 'Ground Floor, 27/1, Nari Shilp Mandir Marg, Connaught Place, Dehradun, Uttarakhand 248001',
      location_lat: 30.3264,
      location_lng: 78.0347,
      accepted_materials: 'E-waste, Consumer Electronics under Extended Producer Responsibility (EPR)',
      contact_phone: null,
      contact_email: null,
      opening_hours: null,
      description: 'Consumer electronics Extended Producer Responsibility (EPR) collection drop-off point in central Dehradun. Confirm supported brands and operating timings before drop-off.',
      source_reference: 'Producer EPR Authorized Collection Directory (zebronics.com)',
      verification_status: 'Address Verified (Hours/Contact Confirmation Required)'
    }
  ];

  // Clean out legacy placeholder / synthetic facilities safely
  await query("DELETE FROM recycling_centres WHERE name LIKE '%Sample Demo Centre%' OR contact_email LIKE '%@civicimpact.org%'");

  for (const c of verifiedCentres) {
    const existing = await query('SELECT id FROM recycling_centres WHERE name = $1', [c.name]);
    if (existing.rows.length === 0) {
      await query(
        `INSERT INTO recycling_centres (
          name, address, location_lat, location_lng, accepted_materials,
          contact_phone, contact_email, opening_hours, description,
          source_reference, verification_status, is_sample, created_at
        )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, CURRENT_TIMESTAMP)`,
        [
          c.name, c.address, c.location_lat, c.location_lng, c.accepted_materials,
          c.contact_phone, c.contact_email, c.opening_hours, c.description,
          c.source_reference, c.verification_status, sampleFalse
        ]
      );
    } else {
      await query(
        `UPDATE recycling_centres
         SET address = $1, location_lat = $2, location_lng = $3, accepted_materials = $4,
             contact_phone = $5, contact_email = $6, opening_hours = $7, description = $8,
             source_reference = $9, verification_status = $10, is_sample = $11
         WHERE id = $12`,
        [
          c.address, c.location_lat, c.location_lng, c.accepted_materials,
          c.contact_phone, c.contact_email, c.opening_hours, c.description,
          c.source_reference, c.verification_status, sampleFalse, existing.rows[0].id
        ]
      );
    }
  }

  console.log('✅ Verified Dehradun/Uttarakhand recycling centres and 10 educational modules synced cleanly!');
}

if (require.main === module) {
  syncReferenceData()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('❌ Reference sync error:', err);
      process.exit(1);
    });
}

module.exports = { syncReferenceData };
