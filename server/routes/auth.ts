import { Router } from 'express';
import crypto from 'crypto';
import { db, hashPassword, verifyPassword } from '../db.js';
import {
  generateSessionToken,
  revokeToken,
  authenticate,
  AuthenticatedRequest
} from '../auth.js';

const router = Router();

// Register Customer
router.post('/register', (req, res) => {
  const { name, email, password, phone } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const store = db.getData();
  const normalizedEmail = email.trim().toLowerCase();

  // Check existing in users or managers
  const existingUser = store.users.find(u => u.email.toLowerCase() === normalizedEmail);
  const existingManager = store.managers.find(m => m.email.toLowerCase() === normalizedEmail);

  if (existingUser || existingManager) {
    return res.status(400).json({ error: 'An account with this email already exists.' });
  }

  const { hash, salt } = hashPassword(password);
  const newUser = {
    id: `user-${crypto.randomUUID()}`,
    name: name.trim(),
    email: normalizedEmail,
    phone: phone ? phone.trim() : '',
    role: 'customer' as const,
    addresses: [],
    createdAt: new Date().toISOString(),
    isActive: true,
    totalSpent: 0,
    orderCount: 0,
    passwordHash: hash,
    salt
  };

  store.users.push(newUser);
  store.cart[newUser.id] = [];
  store.wishlist[newUser.id] = [];
  db.save();

  const token = generateSessionToken(newUser.id, 'customer');

  const { passwordHash: _, salt: __, ...safeUser } = newUser;
  res.status(201).json({
    token,
    user: safeUser,
    message: 'Welcome to Kagzi Collection. Your membership has been created.'
  });
});

// Login (Customer, Manager, or Admin)
router.post('/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const store = db.getData();
  const normalizedEmail = email.trim().toLowerCase();

  // Check Managers
  const manager = store.managers.find(m => m.email.toLowerCase() === normalizedEmail);
  if (manager) {
    if (!manager.isActive) {
      return res.status(403).json({ error: 'This manager account has been deactivated. Please contact an Administrator.' });
    }
    const isValid = verifyPassword(password, manager.passwordHash, manager.salt);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const token = generateSessionToken(manager.id, 'manager');
    const { passwordHash: _, salt: __, ...safeManager } = manager;
    return res.json({
      token,
      user: safeManager,
      role: 'manager'
    });
  }

  // Check Users (Customer / Admin)
  const user = store.users.find(u => u.email.toLowerCase() === normalizedEmail);
  if (user) {
    if (!user.isActive) {
      return res.status(403).json({ error: 'This account has been deactivated.' });
    }
    const isValid = verifyPassword(password, user.passwordHash, user.salt);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const token = generateSessionToken(user.id, user.role);
    const { passwordHash: _, salt: __, ...safeUser } = user;
    return res.json({
      token,
      user: safeUser,
      role: user.role
    });
  }

  return res.status(401).json({ error: 'No account found with this email address.' });
});

// Get Current User
router.get('/me', authenticate, (req: AuthenticatedRequest, res) => {
  res.json({
    user: req.user,
    role: req.role
  });
});

// Logout
router.post('/logout', (req, res) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    revokeToken(authHeader.substring(7));
  }
  res.json({ message: 'Logged out successfully.' });
});

// Update Profile
router.put('/profile', authenticate, (req: AuthenticatedRequest, res) => {
  const { name, phone, addresses } = req.body;
  const store = db.getData();

  if (req.role === 'manager') {
    const manager = store.managers.find(m => m.id === req.user?.id);
    if (!manager) return res.status(404).json({ error: 'Manager not found' });
    if (name) manager.name = name.trim();
    if (phone) manager.phone = phone.trim();
    db.save();
    const { passwordHash: _, salt: __, ...safeManager } = manager;
    return res.json({ user: safeManager, message: 'Profile updated successfully.' });
  }

  const user = store.users.find(u => u.id === req.user?.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  if (name) user.name = name.trim();
  if (phone) user.phone = phone.trim();
  if (Array.isArray(addresses)) user.addresses = addresses;

  db.save();
  const { passwordHash: _, salt: __, ...safeUser } = user;
  res.json({ user: safeUser, message: 'Profile updated successfully.' });
});

// Change Password
router.put('/change-password', authenticate, (req: AuthenticatedRequest, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current password and new password are required.' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters.' });
  }

  const store = db.getData();

  if (req.role === 'manager') {
    const manager = store.managers.find(m => m.id === req.user?.id);
    if (!manager) return res.status(404).json({ error: 'Manager not found' });
    const isValid = verifyPassword(currentPassword, manager.passwordHash, manager.salt);
    if (!isValid) return res.status(400).json({ error: 'Current password is incorrect.' });
    const { hash, salt } = hashPassword(newPassword);
    manager.passwordHash = hash;
    manager.salt = salt;
    db.save();
    return res.json({ message: 'Password changed successfully.' });
  }

  const user = store.users.find(u => u.id === req.user?.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const isValid = verifyPassword(currentPassword, user.passwordHash, user.salt);
  if (!isValid) return res.status(400).json({ error: 'Current password is incorrect.' });

  const { hash, salt } = hashPassword(newPassword);
  user.passwordHash = hash;
  user.salt = salt;
  db.save();

  res.json({ message: 'Password changed successfully.' });
});

// Forgot Password / Reset
router.post('/forgot-password', (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email address is required.' });

  const store = db.getData();
  const user = store.users.find(u => u.email.toLowerCase() === email.trim().toLowerCase()) ||
               store.managers.find(m => m.email.toLowerCase() === email.trim().toLowerCase());

  if (!user) {
    // Return friendly generic message for security
    return res.json({ message: 'If an account exists with that email, instructions have been sent.' });
  }

  // Generate demo reset token or instructions
  const resetToken = crypto.randomBytes(16).toString('hex');
  res.json({
    message: `Password reset instructions initiated for ${email}. (Demo reset token: ${resetToken})`,
    demoToken: resetToken
  });
});

export default router;
