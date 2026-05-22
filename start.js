// start.js - Simple server starter
const { exec } = require('child_process');

console.log('🚀 Starting Patient Dashboard...');

// Kill any existing Node processes
exec('taskkill /f /im node.exe', () => {
  // Start the server
  const serverProcess = exec('node backend/server.js', (error, stdout, stderr) => {
    if (error) {
      console.error('Error:', error);
      return;
    }
  });

  serverProcess.stdout.on('data', (data) => {
    console.log(data.toString());
  });

  serverProcess.stderr.on('data', (data) => {
    console.error('Error:', data.toString());
  });
});