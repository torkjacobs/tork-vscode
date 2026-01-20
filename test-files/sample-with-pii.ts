/**
 * Sample file with various PII patterns for testing Tork detection
 * This file intentionally contains sensitive data patterns for testing purposes only
 */

// Configuration with hardcoded secrets (BAD PRACTICE - for testing)
const config = {
  // SSN - should trigger error
  ssn: "123-45-6789",

  // Email - should trigger warning
  email: "john.doe@example.com",

  // Phone - should trigger warning
  phone: "+1 (555) 123-4567",

  // Credit Card - should trigger error
  creditCard: "4111-1111-1111-1111",

  // Alternative credit card format
  creditCard2: "4532 1234 5678 9012",

  // API Key pattern - should trigger error
  apiKey: "sk-1234567890abcdefghijklmnopqrstuvwxyz",

  // IP Address - should trigger info
  serverIp: "192.168.1.100",
};

// AWS credentials (NEVER DO THIS - for testing only)
const awsConfig = {
  accessKeyId: "AKIAIOSFODNN7EXAMPLE",
  secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
};

// JWT Token (should trigger error)
const authToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c";

// GitHub token (should trigger error)
const githubToken = "ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx";

// Stripe key pattern (should trigger error) - using test prefix
const stripeKey = "sk_test_EXAMPLE1234567890abcdefgh";

// Google API key (should trigger error)
const googleApiKey = "AIzaSyA1234567890abcdefghijklmnopqrstuv";

// Database connection with password
const dbConfig = {
  host: "db.example.com",
  user: "admin",
  password: "super_secret_password_123!", // This won't trigger - not a pattern
  database: "production"
};

// Private key header (should trigger error)
const privateKey = `-----BEGIN RSA PRIVATE KEY-----
MIIEpAIBAAKCAQEA0Z3VS5JJcds3xfn/ygWyF8PbnGy...
-----END RSA PRIVATE KEY-----`;

// Function that logs sensitive data (bad practice)
function processUserData(userData: any) {
  console.log(`Processing user: ${userData.email}`);
  console.log(`SSN: ${userData.ssn}`); // Should trigger in string

  // This should also be flagged
  const userEmail = "another.user@company.org";
  const userPhone = "555-987-6543";

  return {
    ...userData,
    processed: true
  };
}

// Multiple PII in one line
const multiPii = "Contact: jane@example.com, Tel: (555) 111-2222, SSN: 987-65-4321";

export { config, awsConfig, processUserData };
