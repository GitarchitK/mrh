const { pool } = require('./db.cjs');

const INITIAL_ACCESSORIES = [
  {
    id: 'acc-fast-charger-25w',
    name: '25W USB-C Fast Charger Adapter',
    category: 'chargers',
    brand: 'Samsung Compatible',
    description: 'Compact USB-C PD fast wall charger suitable for modern Android phones and supported iPhones.',
    pricePaise: 49900,
    inStock: true,
    featured: true,
  },
  {
    id: 'acc-type-c-cable-braided',
    name: 'Heavy Duty Braided USB Type-C Cable (1m)',
    category: 'chargers',
    brand: 'Quality Accessories',
    description: 'Durable nylon braided Type-C to Type-C cable supporting fast charging and high-speed data transfer.',
    pricePaise: 19900,
    inStock: true,
    featured: true,
  },
  {
    id: 'acc-earphones-35mm',
    name: 'In-Ear Wired Earphones with Microphone (3.5mm Jack)',
    category: 'earphones',
    brand: 'Audio Essentials',
    description: 'Comfortable in-ear headphones with inline microphone and call answer button for crystal clear calling.',
    pricePaise: 24900,
    inStock: true,
    featured: true,
  },
  {
    id: 'acc-powerbank-10000mah',
    name: '10,000 mAh Dual Output Slim Power Bank',
    category: 'power_banks',
    brand: 'Power Plus',
    description: 'Portable compact power bank with dual USB outputs and LED battery charge level indicators.',
    pricePaise: 89900,
    inStock: true,
    featured: true,
  },
  {
    id: 'acc-tempered-glass',
    name: 'Edge-to-Edge 9H Tempered Glass Screen Protector',
    category: 'protection',
    brand: 'Armor Shield',
    description: 'High-clarity impact-resistant tempered glass for popular Android and iPhone models. Applied in-shop.',
    pricePaise: 14900,
    inStock: true,
    featured: false,
  },
];

async function seedAccessories() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const item of INITIAL_ACCESSORIES) {
      await client.query(`
        INSERT INTO mrh_accessories (id, name, category, brand, data, updated_at)
        VALUES ($1, $2, $3, $4, $5, NOW())
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          category = EXCLUDED.category,
          brand = EXCLUDED.brand,
          data = EXCLUDED.data,
          updated_at = NOW();
      `, [item.id, item.name, item.category, item.brand, JSON.stringify(item)]);
    }
    await client.query('COMMIT');
    console.log(`Seeded ${INITIAL_ACCESSORIES.length} accessories into mrh_accessories table in Neon DB!`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error seeding accessories:', err);
  } finally {
    client.release();
    await pool.end();
  }
}

seedAccessories();
