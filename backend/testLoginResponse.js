const axios = require('axios');

const testLogin = async () => {
  try {
    console.log('Testing login API...\n');
    
    const response = await axios.post('http://localhost:5002/api/users/login', {
      email: 'admin@ued.com',
      password: 'Admin123!'
    });
    
    console.log('✅ Login successful!');
    console.log('\n📦 Full Response:');
    console.log(JSON.stringify(response.data, null, 2));
    
    console.log('\n👤 User Data:');
    console.log('  - Email:', response.data.data.email);
    console.log('  - Role:', response.data.data.role);
    console.log('  - Role type:', typeof response.data.data.role);
    console.log('  - Role === "Admin":', response.data.data.role === 'Admin');
    console.log('  - Role === "admin":', response.data.data.role === 'admin');
    
  } catch (error) {
    console.error('❌ Login failed:');
    console.error('  Status:', error.response?.status);
    console.error('  Message:', error.response?.data?.message);
  }
};

testLogin();
