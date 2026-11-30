const jwt = require('./node_modules/jsonwebtoken');

// Generate token for admin user
const token = jwt.sign(
  { id: '6ae9ba982ed670f157cb32aa', shopId: '6ae9ba982ed670f157cb32bb', role: 'admin' },
  'billsaathi_super_secret_jwt_key_2026_xyz987', // or whatever JWT_SECRET is
  { expiresIn: '1d' }
);

async function testApi() {
  const res = await fetch('http://localhost:5000/api/offers', {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await res.json();
  console.log('Status:', res.status, '| Success:', data.success, '| Offers count:', data.count);
  if (data.offers) {
    data.offers.forEach(o => console.log(' ->', o.title, '| Min:', o.minBillAmount));
  }
}

testApi().catch(console.error);

