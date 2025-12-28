const axios = require('axios');

const API_URL = process.env.API_URL || 'http://localhost:5002';

// Test accounts
const testAccounts = [
  { email: 'admin@ued.com', password: 'Admin123!', role: 'admin' },
  { email: 'manager@ued.com', password: 'Manager123!', role: 'manager' },
  { email: 'staff@ued.com', password: 'Staff123!', role: 'staff' },
  { email: 'user@ued.com', password: 'User123!', role: 'customer' },
];

// Test with wrong password
const wrongPasswordTest = {
  email: 'admin@ued.com',
  password: 'WrongPassword123!',
};

const testLogin = async () => {
  console.log('='.repeat(80));
  console.log('🔐 LOGIN API TESTING');
  console.log('='.repeat(80));
  console.log(`API URL: ${API_URL}/api/users/login\n`);

  let successCount = 0;
  let failCount = 0;

  // Test valid logins
  console.log('📝 Testing Valid Credentials:\n');
  for (const account of testAccounts) {
    try {
      console.log(`🔹 Testing: ${account.email}`);
      console.log(`   Password: ${account.password}`);
      
      const response = await axios.post(`${API_URL}/api/users/login`, {
        email: account.email,
        password: account.password,
      });

      if (response.data.success) {
        console.log(`   ✅ LOGIN SUCCESS`);
        console.log(`   Status: ${response.status}`);
        console.log(`   User: ${response.data.data.name}`);
        console.log(`   Role: ${response.data.data.role}`);
        console.log(`   Token: ${response.data.token.substring(0, 30)}...`);
        successCount++;
      } else {
        console.log(`   ❌ LOGIN FAILED: ${response.data.message}`);
        failCount++;
      }
    } catch (error) {
      console.log(`   ❌ ERROR: ${error.response?.data?.message || error.message}`);
      console.log(`   Status: ${error.response?.status || 'N/A'}`);
      failCount++;
    }
    console.log('');
  }

  // Test wrong password
  console.log('─'.repeat(80));
  console.log('📝 Testing Invalid Credentials (Should Fail):\n');
  try {
    console.log(`🔹 Testing: ${wrongPasswordTest.email}`);
    console.log(`   Password: ${wrongPasswordTest.password} (WRONG)`);
    
    const response = await axios.post(`${API_URL}/api/users/login`, {
      email: wrongPasswordTest.email,
      password: wrongPasswordTest.password,
    });

    console.log(`   ⚠️  UNEXPECTED SUCCESS - This should have failed!`);
  } catch (error) {
    if (error.response?.status === 401) {
      console.log(`   ✅ CORRECTLY REJECTED`);
      console.log(`   Status: ${error.response.status}`);
      console.log(`   Message: ${error.response.data.message}`);
    } else {
      console.log(`   ❌ UNEXPECTED ERROR: ${error.message}`);
    }
  }

  // Summary
  console.log('\n' + '='.repeat(80));
  console.log('📊 SUMMARY');
  console.log('='.repeat(80));
  console.log(`✅ Successful Logins: ${successCount}/${testAccounts.length}`);
  console.log(`❌ Failed Logins: ${failCount}/${testAccounts.length}`);
  
  if (successCount === testAccounts.length) {
    console.log('\n🎉 ALL LOGIN TESTS PASSED!');
  } else {
    console.log('\n⚠️  SOME TESTS FAILED - Check backend server!');
  }
  console.log('='.repeat(80) + '\n');
};

// Check if server is running
const checkServer = async () => {
  try {
    await axios.get(`${API_URL}/api/health`, { timeout: 3000 }).catch(() => {
      // Try root endpoint if health endpoint doesn't exist
      return axios.get(API_URL, { timeout: 3000 });
    });
    return true;
  } catch (error) {
    return false;
  }
};

// Main execution
(async () => {
  console.log('\n🔍 Checking if backend server is running...');
  const serverRunning = await checkServer();
  
  if (!serverRunning) {
    console.log('❌ Backend server is NOT running at', API_URL);
    console.log('💡 Please start the backend server first:');
    console.log('   cd backend');
    console.log('   npm run dev\n');
    process.exit(1);
  }
  
  console.log('✅ Backend server is running!\n');
  await testLogin();
})();
