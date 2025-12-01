#!/usr/bin/env node

/**
 * Generate self-signed SSL certificates for localhost development
 * Run: node generate-certs.js
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const certPath = path.join(__dirname, 'cert.pem');
const keyPath = path.join(__dirname, 'key.pem');

// Check if certificates already exist
if (fs.existsSync(certPath) && fs.existsSync(keyPath)) {
    console.log('✓ SSL certificates already exist');
    process.exit(0);
}

console.log('Generating self-signed SSL certificates for localhost...');

try {
    // Generate private key and certificate
    execSync(`openssl req -x509 -newkey rsa:2048 -keyout ${keyPath} -out ${certPath} -days 365 -nodes -subj "/CN=localhost"`, {
        stdio: 'inherit'
    });
    
    console.log('✓ Certificates generated successfully!');
    console.log(`  Certificate: ${certPath}`);
    console.log(`  Private Key: ${keyPath}`);
    console.log('\nYour HTTPS server is ready to run!');
} catch (error) {
    console.error('✗ Error generating certificates:', error.message);
    console.log('\nAlternative: Use PowerShell to generate certificates:');
    console.log(`$cert = New-SelfSignedCertificate -CertStoreLocation Cert:\\CurrentUser\\My -DnsName "localhost" -NotAfter (Get-Date).AddDays(365) -FriendlyName "Localhost Dev Cert"`);
    process.exit(1);
}
